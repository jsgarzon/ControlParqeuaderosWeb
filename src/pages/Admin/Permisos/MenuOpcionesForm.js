import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useHistory } from "react-router-dom";
import { Card, Table } from "react-bootstrap";
import { FaPencilAlt, FaTrash } from "react-icons/fa";
import { useTableColor, getButtonStyle } from "context/TableColorContext";
import * as MenuService from "services/MenuService";
import { isAdministradorPerfil1 } from "config/auth";
import TableToolbar from "components/TableToolbar/TableToolbar";
import TablePagination from "components/TablePagination/TablePagination";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import MessageModal from "components/MessageModal/MessageModal";
import "pages/Admin/Usuarios/usuarios-tabla.css";

const PAGE_SIZE = 10;
const tableStyles = { fontSize: "13px" };
const rowOdd = { backgroundColor: "#fff" };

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

const cell = (v) => (v != null && v !== "" ? String(v) : "—");

function normalizeCatalogo(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    idMenu: r.idMenu ?? r.IdMenu,
    idMenuPadre: r.idMenuPadre ?? r.IdMenuPadre ?? null,
    orden: r.orden ?? r.Orden ?? 0,
    nombre: r.nombre ?? r.Nombre ?? "",
    icono: r.icono ?? r.Icono ?? "",
    ruta: r.ruta ?? r.Ruta ?? "",
    esGrupo: Boolean(r.esGrupo ?? r.EsGrupo),
    requiereAdmin: Boolean(r.requiereAdmin ?? r.RequiereAdmin),
    activo: Boolean(r.activo ?? r.Activo),
  }));
}

function MenuOpcionesForm() {
  const history = useHistory();
  const { tableColor } = useTableColor();
  const nuevoButtonStyle = getButtonStyle(tableColor);
  const [rows, setRows] = useState([]);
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

  const loadRows = useCallback(() => {
    if (!isAdministradorPerfil1()) return Promise.resolve();
    return MenuService.getAdminCatalogo()
      .then((data) => {
        setRows(normalizeCatalogo(data));
        setError(null);
      })
      .catch((err) => setError(err.message || "Error al cargar menú"));
  }, []);

  const filtered = useMemo(() => {
    if (!searchText.trim()) return rows;
    const q = searchText.trim().toLowerCase();
    return rows.filter((r) =>
      [r.idMenu, r.nombre, r.icono, r.ruta, r.orden, r.idMenuPadre]
        .map((x) => String(x ?? "").toLowerCase())
        .some((x) => x.includes(q))
    );
  }, [rows, searchText]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText]);

  useEffect(() => {
    if (!isAdministradorPerfil1()) {
      setLoading(false);
      setRows([]);
      return;
    }
    let cancelled = false;
    loadRows().finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [loadRows]);

  const openDeleteModal = (id, nombre) => {
    setDeleteModal({ show: true, id, nombre: nombre || "" });
  };

  const confirmEliminar = () => {
    const id = deleteModal.id;
    if (!id) return;
    setDeleteModal({ show: false, id: null, nombre: "" });
    MenuService.eliminarMenuItem(id)
      .then(() => {
        setShowDeletedModal(true);
        return loadRows();
      })
      .catch((err) => setError(err.message || "Error al eliminar opción de menú"));
  };

  if (!isAdministradorPerfil1()) {
    return (
      <Card>
        <Card.Body className="py-4 text-muted text-center">
          Solo el super administrador global puede administrar opciones de menú.
        </Card.Body>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card>
        <Card.Body className="text-center py-5">Cargando opciones de menú...</Card.Body>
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
      <ConfirmModal
        isOpen={deleteModal.show}
        toggle={() => setDeleteModal({ show: false, id: null, nombre: "" })}
        title="Desactivar opción de menú"
        primaryLabel="Desactivar"
        onPrimaryClick={confirmEliminar}
        secondaryLabel="Cancelar"
      >
        ¿Desactivar la opción <strong>{deleteModal.nombre || deleteModal.id}</strong>? Dejará de
        mostrarse en el panel lateral (la fila queda inactiva en base de datos).
      </ConfirmModal>
      <MessageModal
        isOpen={showDeletedModal}
        onClose={() => setShowDeletedModal(false)}
        title="Listo"
        buttonLabel="Aceptar"
      >
        La opción de menú se desactivó correctamente.
      </MessageModal>
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <div>
            <Card.Title as="h4">Menú</Card.Title>
            <p className="card-category mb-0">Listado de opciones de menú</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-fill"
            style={{
              backgroundColor: nuevoButtonStyle.backgroundColor,
              borderColor: nuevoButtonStyle.borderColor,
              color: nuevoButtonStyle.color,
            }}
            onClick={() => history.push("/admin/permisos/nuevo-menu")}
          >
            Nuevo menú +
          </button>
        </Card.Header>
        <Card.Body className="table-full-width table-responsive px-0">
          {error && <div className="px-4 py-3 text-danger small">{error}</div>}
          {!error && (
            <>
              <TableToolbar
                value={searchText}
                onChange={setSearchText}
                totalFiltered={filtered.length}
                currentPage={currentPage}
                pageSize={PAGE_SIZE}
              />
              <Table responsive style={tableStyles} className="usuarios-tabla usuarios-tabla-dinamica mb-0">
                <thead>
                  <tr>
                    <th style={theadStyle}>Id</th>
                    <th style={theadStyle}>Padre</th>
                    <th style={theadStyle}>Orden</th>
                    <th style={theadStyle}>Nombre</th>
                    <th style={theadStyle}>Icono</th>
                    <th style={theadStyle}>Ruta</th>
                    <th style={theadStyle}>Grupo</th>
                    <th style={theadStyle}>Req. admin</th>
                    <th style={theadStyle}>Activo</th>
                    <th style={{ ...theadStyle, width: "100px", textAlign: "right" }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr>
                      <td colSpan="10" className="text-center text-muted py-4">
                        {searchText.trim() ? "No hay resultados para la búsqueda" : "No hay opciones de menú"}
                      </td>
                    </tr>
                  ) : (
                    paginated.map((r, idx) => (
                      <tr key={r.idMenu} style={idx % 2 === 0 ? rowEven : rowOdd}>
                        <td>{cell(r.idMenu)}</td>
                        <td>{cell(r.idMenuPadre)}</td>
                        <td>{cell(r.orden)}</td>
                        <td>{cell(r.nombre)}</td>
                        <td>{cell(r.icono)}</td>
                        <td>{cell(r.ruta)}</td>
                        <td>{r.esGrupo ? "Sí" : "No"}</td>
                        <td>{r.requiereAdmin ? "Sí" : "No"}</td>
                        <td>{r.activo ? "Sí" : "No"}</td>
                        <td className="text-right">
                          <div className="usuarios-tabla-acciones">
                            <button
                              type="button"
                              className="btn btn-sm usuarios-btn-editar"
                              title="Editar"
                              aria-label="Editar"
                              style={{ color: palette.editButton, borderColor: palette.editButton }}
                              onClick={() =>
                                history.push("/admin/permisos/nuevo-menu", {
                                  editMenuId: r.idMenu,
                                })
                              }
                            >
                              <FaPencilAlt size={14} aria-hidden />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              title="Desactivar"
                              aria-label="Desactivar"
                              onClick={() => openDeleteModal(r.idMenu, r.nombre)}
                              disabled={!r.activo}
                            >
                              <FaTrash size={14} aria-hidden />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
              <TablePagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </Card.Body>
      </Card>
    </>
  );
}

export default MenuOpcionesForm;
