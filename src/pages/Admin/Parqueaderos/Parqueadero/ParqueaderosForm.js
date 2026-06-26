import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useHistory } from "react-router-dom";
import { Card, Table } from "react-bootstrap";
import { FaPencilAlt, FaTrash } from "react-icons/fa";

import * as ParqueaderosService from "services/ParqueaderosService";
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

function ParqueaderosForm() {
  const history = useHistory();
  const { tableColor } = useTableColor();
  const [parqueaderos, setParqueaderos] = useState([]);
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

  const filteredParqueaderos = useMemo(() => {
    if (!searchText.trim()) return parqueaderos;
    const q = searchText.trim().toLowerCase();
    return parqueaderos.filter((p) => {
      const id = (p.idParqueadero ?? p.id ?? p.IdParqueadero ?? "").toString().toLowerCase();
      const numero = (p.numero ?? p.Numero ?? "").toString().toLowerCase();
      const estado = (p.estado ?? p.Estado ?? "").toString().toLowerCase();
      const conjunto = (p.nombreConjunto ?? p.NombreConjunto ?? "").toString().toLowerCase();
      const ubicacion = (p.nombreUbicacion ?? p.NombreUbicacion ?? "").toString().toLowerCase();
      const categoria = (p.nombreCategoria ?? p.NombreCategoria ?? "").toString().toLowerCase();
      return (
        id.includes(q) ||
        numero.includes(q) ||
        estado.includes(q) ||
        conjunto.includes(q) ||
        ubicacion.includes(q) ||
        categoria.includes(q)
      );
    });
  }, [parqueaderos, searchText]);

  const totalPages = Math.max(1, Math.ceil(filteredParqueaderos.length / PAGE_SIZE));
  const paginatedParqueaderos = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredParqueaderos.slice(start, start + PAGE_SIZE);
  }, [filteredParqueaderos, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText]);

  const recargarParqueaderos = useCallback(() => {
    setLoading(true);
    ParqueaderosService.getAll()
      .then((data) => {
        const lista = Array.isArray(data) ? data : [];
        setParqueaderos(lista);
        setError(null);
      })
      .catch((err) => {
        setError(err.message || "Error al cargar parqueaderos");
        setParqueaderos([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    recargarParqueaderos();
  }, [recargarParqueaderos]);

  const openDeleteModal = (id, nombre) => {
    setDeleteModal({ show: true, id, nombre: nombre || "" });
  };

  const confirmEliminar = () => {
    const { id } = deleteModal;
    if (!id) return;
    setDeleteModal({ show: false, id: null, nombre: "" });
    ParqueaderosService.remove(id)
      .then(() => {
        setParqueaderos((prev) =>
          prev.filter((p) => (p.idParqueadero ?? p.id ?? p.IdParqueadero) !== id)
        );
        setShowDeletedModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al eliminar parqueadero");
      });
  };

  if (loading) {
    return (
      <Card>
        <Card.Header>
          <Card.Title as="h4">Parqueaderos</Card.Title>
        </Card.Header>
        <Card.Body className="text-center py-5">Cargando parqueaderos...</Card.Body>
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
        <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <Card.Title as="h4">Parqueaderos</Card.Title>
            <p className="card-category mb-0">Listado de parqueaderos</p>
          </div>
          <div className="d-flex flex-wrap align-items-center" style={{ gap: "0.5rem" }}>
            <button
              type="button"
              className="btn btn-primary btn-fill"
              style={{
                backgroundColor: nuevoButtonStyle.backgroundColor,
                borderColor: nuevoButtonStyle.borderColor,
                color: nuevoButtonStyle.color,
              }}
              onClick={() => history.push("/admin/parqueaderos/carga-masiva")}
            >
              Carga masiva
            </button>
            <button
              type="button"
              className="btn btn-primary btn-fill"
              style={{
                backgroundColor: nuevoButtonStyle.backgroundColor,
                borderColor: nuevoButtonStyle.borderColor,
                color: nuevoButtonStyle.color,
              }}
              onClick={() => history.push("/admin/parqueaderos/parqueadero/form")}
            >
              Nuevo parqueadero&nbsp;+
            </button>
          </div>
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
                totalFiltered={filteredParqueaderos.length}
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
                    <th style={theadStyle}>Número</th>
                    <th style={theadStyle}>Estado</th>
                    <th style={theadStyle}>Conjunto</th>
                    <th style={theadStyle}>Ubicación</th>
                    <th style={theadStyle}>Categoría</th>
                    <th style={{ ...theadStyle, width: "100px", textAlign: "right" }}>
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedParqueaderos.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center text-muted py-4">
                        {searchText.trim() ? "No hay resultados para la búsqueda" : "No hay parqueaderos"}
                      </td>
                    </tr>
                  ) : (
                    paginatedParqueaderos.map((p, index) => {
                      const id = p.idParqueadero ?? p.id ?? p.IdParqueadero;
                      const numero = p.numero ?? p.Numero ?? "";
                      const estado = p.estado ?? p.Estado ?? "";
                      const conjunto = p.nombreConjunto ?? p.NombreConjunto ?? "";
                      const ubicacion = p.nombreUbicacion ?? p.NombreUbicacion ?? "";
                      const categoria = p.nombreCategoria ?? p.NombreCategoria ?? "";
                      return (
                        <tr
                          key={id}
                          style={index % 2 === 0 ? rowEven : rowOdd}
                        >
                          <td>{cell(id)}</td>
                          <td>{cell(numero)}</td>
                          <td>{cell(estado)}</td>
                          <td>{cell(conjunto)}</td>
                          <td>{cell(ubicacion)}</td>
                          <td>{cell(categoria)}</td>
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
                                  history.push("/admin/parqueaderos/parqueadero/form", {
                                    editParqueaderoId: id,
                                  })
                                }
                              >
                                <FaPencilAlt size={14} aria-hidden />
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => openDeleteModal(id, numero)}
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
                totalItems={filteredParqueaderos.length}
                pageSize={PAGE_SIZE}
              />
            </>
          )}
        </Card.Body>
      </Card>

      <ConfirmModal
        isOpen={deleteModal.show}
        toggle={() => setDeleteModal({ show: false, id: null, nombre: "" })}
        title="Confirmar eliminar parqueadero"
        primaryLabel="Aceptar"
        onPrimaryClick={confirmEliminar}
        secondaryLabel="Cancelar"
      >
        ¿Confirma eliminar el parqueadero{" "}
        <strong>{deleteModal.nombre || deleteModal.id}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showDeletedModal}
        onClose={() => setShowDeletedModal(false)}
        title="Parqueadero eliminado"
        buttonLabel="Aceptar"
      >
        El parqueadero ha sido eliminado correctamente.
      </MessageModal>

      <ApiErrorModal message={error} onClose={() => setError(null)} />
    </>
  );
}

export default ParqueaderosForm;
