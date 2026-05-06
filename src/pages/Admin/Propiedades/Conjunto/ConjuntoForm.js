import React, { useState, useEffect, useMemo } from "react";
import { useHistory } from "react-router-dom";
import { Card, Table, Button } from "react-bootstrap";
import { FaPencilAlt, FaTrash } from "react-icons/fa";

import * as ConjuntosService from "services/ConjuntosService";
import { isAdministradorPerfil1 } from "config/auth";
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

function ConjuntoForm() {
  const history = useHistory();
  const { tableColor } = useTableColor();
  const [conjuntos, setConjuntos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteModal, setDeleteModal] = useState({ show: false, id: null, nombre: "" });
  const [showDeletedModal, setShowDeletedModal] = useState(false);

  const esSuperAdmin = isAdministradorPerfil1();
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

  const filteredConjuntos = useMemo(() => {
    if (!searchText.trim()) return conjuntos;
    const q = searchText.trim().toLowerCase();
    return conjuntos.filter((c) => {
      const id = (c.idConjunto ?? c.id ?? c.IdConjunto ?? "").toString().toLowerCase();
      const nombre = (c.nombreConjunto ?? c.NombreConjunto ?? c.nombre ?? c.Nombre ?? "").toString().toLowerCase();
      const codigo = (c.codigo ?? c.Codigo ?? "").toString().toLowerCase();
      const direccion = (c.direccion ?? c.Direccion ?? "").toString().toLowerCase();
      const telefono = (c.telefono ?? c.Telefono ?? "").toString().toLowerCase();
      const barrio = (c.nombreBarrio ?? c.NombreBarrio ?? "").toString().toLowerCase();
      return [id, nombre, codigo, direccion, telefono, barrio].some((s) => s.includes(q));
    });
  }, [conjuntos, searchText]);

  const totalPages = Math.max(1, Math.ceil(filteredConjuntos.length / PAGE_SIZE));
  const paginatedConjuntos = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredConjuntos.slice(start, start + PAGE_SIZE);
  }, [filteredConjuntos, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText]);

  useEffect(() => {
    let cancelled = false;
    ConjuntosService.getAll()
      .then((data) => {
        if (!cancelled) {
          const lista = Array.isArray(data) ? data : [];
          setConjuntos(lista);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Error al cargar conjuntos");
          setConjuntos([]);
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
    ConjuntosService.remove(id)
      .then(() => {
        setConjuntos((prev) => prev.filter((c) => (c.idConjunto ?? c.id ?? c.IdConjunto) !== id));
        setShowDeletedModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al eliminar conjunto");
      });
  };

  if (loading) {
    return (
      <Card>
        <Card.Header>
          <Card.Title as="h4">Conjunto</Card.Title>
        </Card.Header>
        <Card.Body className="text-center py-5">Cargando conjuntos...</Card.Body>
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
            <Card.Title as="h4">Conjunto</Card.Title>
            <p className="card-category mb-0">Listado de conjuntos</p>
          </div>
          {esSuperAdmin && (
            <button
              type="button"
              className="btn btn-primary btn-fill"
              style={{
                backgroundColor: nuevoButtonStyle.backgroundColor,
                borderColor: nuevoButtonStyle.borderColor,
                color: nuevoButtonStyle.color,
              }}
              onClick={() => history.push("/admin/propiedades/conjunto/form")}
            >
              Nuevo conjunto&nbsp;+
            </button>
          )}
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
                totalFiltered={filteredConjuntos.length}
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
                  <th style={theadStyle}>Nombre</th>
                  <th style={theadStyle}>Código</th>
                  <th style={theadStyle}>Dirección</th>
                  <th style={theadStyle}>Teléfono</th>
                  <th style={theadStyle}>Barrio</th>
                  <th style={{ ...theadStyle, width: "100px", textAlign: "right" }}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedConjuntos.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center text-muted py-4">
                      {searchText.trim() ? "No hay resultados para la búsqueda" : "No hay conjuntos"}
                    </td>
                  </tr>
                ) : (
                  paginatedConjuntos.map((c, index) => {
                    const id = c.idConjunto ?? c.id ?? c.IdConjunto;
                    const nombre =
                      c.nombreConjunto ?? c.NombreConjunto ?? c.nombre ?? c.Nombre ?? "";
                    const codigo = c.codigo ?? c.Codigo ?? "";
                    const direccion = c.direccion ?? c.Direccion ?? "";
                    const telefono = c.telefono ?? c.Telefono ?? "";
                    const nombreBarrio = c.nombreBarrio ?? c.NombreBarrio ?? "";
                    return (
                      <tr
                        key={id}
                        style={index % 2 === 0 ? rowEven : rowOdd}
                      >
                        <td>{cell(id)}</td>
                        <td>{cell(nombre)}</td>
                        <td>{cell(codigo)}</td>
                        <td>{cell(direccion)}</td>
                        <td>{cell(telefono)}</td>
                        <td>{cell(nombreBarrio)}</td>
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
                                history.push("/admin/propiedades/conjunto/form", {
                                  editConjuntoId: id,
                                })
                              }
                            >
                              <FaPencilAlt size={14} aria-hidden />
                            </button>
                            {esSuperAdmin && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => openDeleteModal(id, nombre)}
                                title="Eliminar"
                                aria-label="Eliminar"
                              >
                                <FaTrash size={14} aria-hidden />
                              </button>
                            )}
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
                totalItems={filteredConjuntos.length}
                pageSize={PAGE_SIZE}
              />
            </>
          )}
        </Card.Body>
      </Card>

      <ConfirmModal
        isOpen={deleteModal.show}
        toggle={() => setDeleteModal({ show: false, id: null, nombre: "" })}
        title="Confirmar eliminar conjunto"
        primaryLabel="Aceptar"
        onPrimaryClick={confirmEliminar}
        secondaryLabel="Cancelar"
      >
        ¿Confirma eliminar el conjunto{" "}
        <strong>{deleteModal.nombre || deleteModal.id}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showDeletedModal}
        onClose={() => setShowDeletedModal(false)}
        title="Conjunto eliminado"
        buttonLabel="Aceptar"
      >
        El conjunto ha sido eliminado correctamente.
      </MessageModal>

      <ApiErrorModal message={error} onClose={() => setError(null)} />
    </>
  );
}

export default ConjuntoForm;
