import React, { useState, useEffect, useMemo } from "react";
import { useHistory } from "react-router-dom";
import { Card, Table } from "react-bootstrap";
import { FaPencilAlt, FaTrash } from "react-icons/fa";

import * as ConfiguracionesCobroService from "services/ConfiguracionesCobroParqueaderoService";
import { useTableColor, getButtonStyle } from "context/TableColorContext";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import MessageModal from "components/MessageModal/MessageModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import TableToolbar from "components/TableToolbar/TableToolbar";
import TablePagination from "components/TablePagination/TablePagination";
import "pages/Admin/Usuarios/usuarios-tabla.css";

const tableStyles = { fontSize: "13px" };
const rowOdd = { backgroundColor: "#fff" };
const PAGE_SIZE = 10;

function hexToRgb(hex) {
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function tablaPalette(hex) {
  const [r, g, b] = hexToRgb(hex);
  const rgba = (a) => `rgba(${r},${g},${b},${a})`;
  const dark = [Math.max(0, r * 0.55), Math.max(0, g * 0.55), Math.max(0, b * 0.55)];
  const darker = [Math.max(0, r * 0.78), Math.max(0, g * 0.78), Math.max(0, b * 0.78)];
  return {
    headerBg: rgba(0.14),
    headerText: `rgb(${dark[0]},${dark[1]},${dark[2]})`,
    border: rgba(0.4),
    borderLight: rgba(0.2),
    rowEven: rgba(0.08),
    hover: rgba(0.22),
    editButton: `rgb(${darker[0]},${darker[1]},${darker[2]})`,
    editButtonHover: rgba(0.12),
  };
}

const cell = (val) => (val != null && val !== "" ? String(val) : "—");

const formatDate = (str) => {
  if (!str) return "—";
  try {
    const d = new Date(str);
    return Number.isNaN(d.getTime()) ? str : d.toLocaleDateString("es-ES");
  } catch {
    return str;
  }
};

function TipoCobroForm() {
  const history = useHistory();
  const { tableColor } = useTableColor();
  const [configuraciones, setConfiguraciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteModal, setDeleteModal] = useState({ show: false, id: null, nombre: "" });
  const [showDeletedModal, setShowDeletedModal] = useState(false);

  const palette = useMemo(() => tablaPalette(tableColor), [tableColor]);
  const theadStyle = useMemo(
    () => ({
      backgroundColor: palette.headerBg,
      color: palette.headerText,
      fontSize: "12px",
      fontWeight: 600,
      textAlign: "center",
      borderBottom: `1px solid ${palette.border}`,
    }),
    [palette]
  );
  const rowEven = useMemo(() => ({ backgroundColor: palette.rowEven }), [palette]);
  const nuevoButtonStyle = getButtonStyle(tableColor);

  const filteredConfiguraciones = useMemo(() => {
    if (!searchText.trim()) return configuraciones;
    const q = searchText.trim().toLowerCase();
    return configuraciones.filter((c) => {
      const id = (c.idConfiguracion ?? c.id ?? c.IdConfiguracion ?? "").toString().toLowerCase();
      const conjunto = (c.nombreConjunto ?? c.NombreConjunto ?? "").toString().toLowerCase();
      const tipo = (c.nombreTipoCobro ?? c.NombreTipoCobro ?? "").toString().toLowerCase();
      const valor = (c.valor ?? c.Valor ?? "").toString().toLowerCase();
      return id.includes(q) || conjunto.includes(q) || tipo.includes(q) || valor.includes(q);
    });
  }, [configuraciones, searchText]);

  const totalPages = Math.max(1, Math.ceil(filteredConfiguraciones.length / PAGE_SIZE));
  const paginatedConfiguraciones = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredConfiguraciones.slice(start, start + PAGE_SIZE);
  }, [filteredConfiguraciones, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText]);

  useEffect(() => {
    let cancelled = false;
    ConfiguracionesCobroService.getAll()
      .then((data) => {
        if (!cancelled) {
          const lista = Array.isArray(data) ? data : [];
          setConfiguraciones(lista);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Error al cargar pagos");
          setConfiguraciones([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const openDeleteModal = (id, nombre) => {
    setDeleteModal({ show: true, id, nombre: nombre || "" });
  };

  const confirmEliminar = () => {
    const { id } = deleteModal;
    if (!id) return;
    setDeleteModal({ show: false, id: null, nombre: "" });
    ConfiguracionesCobroService.remove(id)
      .then(() => {
        setConfiguraciones((prev) => prev.filter((c) => (c.idConfiguracion ?? c.id ?? c.IdConfiguracion) !== id));
        setShowDeletedModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al eliminar pago");
      });
  };

  if (loading) {
    return (
      <Card>
        <Card.Header>
          <Card.Title as="h4">Pago</Card.Title>
        </Card.Header>
        <Card.Body className="text-center py-5">Cargando pagos...</Card.Body>
      </Card>
    );
  }

  return (
    <>
      <style>{`
        .usuarios-tabla.usuarios-tabla-dinamica thead th { border-bottom-color: ${palette.border} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody td { border-bottom-color: ${palette.borderLight} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody tr:hover { background-color: ${palette.hover} !important; }
        .usuarios-btn-editar:hover { background-color: ${palette.editButtonHover} !important; border-color: ${palette.editButton} !important; color: ${palette.editButton} !important; }
      `}</style>
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <div>
            <Card.Title as="h4">Pago</Card.Title>
            <p className="card-category mb-0">Listado de pagos</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-fill"
            style={{
              backgroundColor: nuevoButtonStyle.backgroundColor,
              borderColor: nuevoButtonStyle.borderColor,
              color: nuevoButtonStyle.color,
            }}
            onClick={() => history.push("/admin/parqueaderos/tipo-cobro/form")}
          >
            Nuevo pago&nbsp;+
          </button>
        </Card.Header>
        <Card.Body className="table-full-width table-responsive px-0">
          {error && (
            <div className="px-4 py-3 text-danger small">{error}</div>
          )}
          {!error && (
            <>
              <TableToolbar
                value={searchText}
                onChange={setSearchText}
                totalFiltered={filteredConfiguraciones.length}
                currentPage={currentPage}
                pageSize={PAGE_SIZE}
              />
              <Table
                responsive
                style={tableStyles}
                className="usuarios-tabla usuarios-tabla-dinamica mb-0"
              >
                <thead>
                  <tr>
                    <th style={theadStyle}>Id</th>
                    <th style={theadStyle}>Conjunto</th>
                    <th style={theadStyle}>Tipo de cobro</th>
                    <th style={theadStyle}>Valor</th>
                    <th style={theadStyle}>Fecha creación</th>
                    <th style={{ ...theadStyle, width: "100px", textAlign: "right" }}>
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedConfiguraciones.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center text-muted py-4">
                        {searchText.trim() ? "No hay resultados para la búsqueda" : "No hay pagos"}
                      </td>
                    </tr>
                  ) : (
                    paginatedConfiguraciones.map((c, index) => {
                      const id = c.idConfiguracion ?? c.id ?? c.IdConfiguracion;
                      const conjunto = c.nombreConjunto ?? c.NombreConjunto ?? "";
                      const tipo = c.nombreTipoCobro ?? c.NombreTipoCobro ?? "";
                      const valor = c.valor ?? c.Valor ?? "";
                      const fechaCreacion = c.fechaCreacion ?? c.FechaCreacion;
                      return (
                        <tr
                          key={id}
                          style={index % 2 === 0 ? rowEven : rowOdd}
                        >
                          <td>{cell(id)}</td>
                          <td>{cell(conjunto)}</td>
                          <td>{cell(tipo)}</td>
                          <td>{cell(valor)}</td>
                          <td>{formatDate(fechaCreacion)}</td>
                          <td className="text-right">
                            <div className="usuarios-tabla-acciones">
                              <button
                                type="button"
                                className="btn btn-sm usuarios-btn-editar"
                                title="Editar"
                                aria-label="Editar"
                                style={{
                                  color: palette.editButton,
                                  borderColor: palette.editButton,
                                }}
                                onClick={() =>
                                  history.push("/admin/parqueaderos/tipo-cobro/form", {
                                    editConfiguracionId: id,
                                  })
                                }
                              >
                                <FaPencilAlt size={14} aria-hidden />
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => openDeleteModal(id, tipo || conjunto)}
                                title="Eliminar"
                                aria-label="Eliminar"
                              >
                                <FaTrash size={14} aria-hidden />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
              <TablePagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                totalItems={filteredConfiguraciones.length}
                pageSize={PAGE_SIZE}
              />
            </>
          )}
        </Card.Body>
      </Card>

      <ConfirmModal
        isOpen={deleteModal.show}
        toggle={() => setDeleteModal({ show: false, id: null, nombre: "" })}
        title="Confirmar eliminar pago"
        primaryLabel="Aceptar"
        onPrimaryClick={confirmEliminar}
        secondaryLabel="Cancelar"
      >
        ¿Confirma eliminar el pago{" "}
        <strong>{deleteModal.nombre || deleteModal.id}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showDeletedModal}
        onClose={() => setShowDeletedModal(false)}
        title="Pago eliminado"
        buttonLabel="Aceptar"
      >
        El pago ha sido eliminado correctamente.
      </MessageModal>

      <ApiErrorModal message={error} onClose={() => setError(null)} />
    </>
  );
}

export default TipoCobroForm;
