/**
 * CRUD de la tabla perfiles (solo super administrador global; pestaña en /admin/permisos).
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useHistory } from "react-router-dom";
import { Card, Table, Button, Spinner } from "react-bootstrap";
import { FaPencilAlt, FaTrash } from "react-icons/fa";
import { useTableColor, getButtonStyle } from "context/TableColorContext";
import * as PerfilesService from "services/PerfilesService";
import { isAdministradorPerfil1 } from "config/auth";
import { esPerfilResidente } from "utils/perfilesUsuario";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import MessageModal from "components/MessageModal/MessageModal";
import TableToolbar from "components/TableToolbar/TableToolbar";
import TablePagination from "components/TablePagination/TablePagination";
import "pages/Admin/Usuarios/usuarios-tabla.css";

const PAGE_SIZE = 10;

function hexToRgb(hex) {
  const m = String(hex || "")
    .replace(/^#/, "")
    .match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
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

export default function PerfilesCrudPage() {
  const history = useHistory();
  const { tableColor } = useTableColor();
  const btnStyle = getButtonStyle(tableColor);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteModal, setDeleteModal] = useState({ show: false, row: null });
  const [okModal, setOkModal] = useState(false);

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
  const rowOdd = { backgroundColor: "#fff" };

  const loadRows = useCallback(() => {
    if (!isAdministradorPerfil1()) return Promise.resolve();
    return PerfilesService.getAll()
      .then((data) => {
        setRows(Array.isArray(data) ? data : []);
        setError(null);
      })
      .catch((err) => setError(err.message || "Error al cargar perfiles."));
  }, []);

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

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText]);

  const filtered = useMemo(() => {
    if (!searchText.trim()) return rows;
    const q = searchText.trim().toLowerCase();
    return rows.filter((r) => {
      const blob = [
        r.idPerfil ?? r.IdPerfil,
        r.nombrePerfil ?? r.NombrePerfil,
        r.descripcion ?? r.Descripcion,
      ]
        .map((x) => String(x ?? "").toLowerCase())
        .join(" ");
      return blob.includes(q);
    });
  }, [rows, searchText]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  const irNuevo = () => history.push("/admin/permisos/perfil/nuevo");

  const irEditar = (row) => {
    const id = row.idPerfil ?? row.IdPerfil;
    history.push(`/admin/permisos/perfil/editar/${id}`);
  };

  const confirmEliminar = () => {
    const row = deleteModal.row;
    if (!row) return;
    const id = row.idPerfil ?? row.IdPerfil;
    setDeleteModal({ show: false, row: null });
    PerfilesService.remove(id)
      .then(() => {
        setOkModal(true);
        return loadRows();
      })
      .catch((err) => setError(err.message || "No se pudo eliminar el perfil."));
  };

  if (!isAdministradorPerfil1()) {
    return (
      <Card>
        <Card.Body className="py-4 text-center text-muted">
          Solo el super administrador global puede gestionar perfiles.
        </Card.Body>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card>
        <Card.Body className="text-center py-5">
          <Spinner animation="border" variant="primary" className="mr-2" />
          Cargando perfiles…
        </Card.Body>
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
      <ApiErrorModal message={error} onClose={() => setError(null)} />
      <ConfirmModal
        isOpen={deleteModal.show}
        toggle={() => setDeleteModal({ show: false, row: null })}
        title="Eliminar perfil"
        primaryLabel="Eliminar"
        onPrimaryClick={confirmEliminar}
        secondaryLabel="Cancelar"
      >
        ¿Eliminar el perfil <strong>{deleteModal.row?.nombrePerfil ?? deleteModal.row?.NombrePerfil}</strong>? Esta
        acción no se puede deshacer si hay datos asociados.
      </ConfirmModal>
      <MessageModal
        isOpen={okModal}
        onClose={() => setOkModal(false)}
        title="Listo"
        buttonLabel="Aceptar"
      >
        Operación realizada correctamente.
      </MessageModal>

      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center flex-wrap">
          <div>
            <Card.Title as="h4">Perfiles</Card.Title>
            <p className="card-category mb-0">Catálogo de perfiles para permisos y asignaciones</p>
          </div>
          <Button
            type="button"
            className="btn-fill"
            style={{
              backgroundColor: btnStyle.backgroundColor,
              borderColor: btnStyle.borderColor,
              color: btnStyle.color,
            }}
            onClick={irNuevo}
          >
            Nuevo perfil +
          </Button>
        </Card.Header>
        <Card.Body className="table-full-width table-responsive px-0">
          <>
            <TableToolbar
              value={searchText}
              onChange={setSearchText}
              totalFiltered={filtered.length}
              currentPage={currentPage}
              pageSize={PAGE_SIZE}
            />
            <Table responsive style={{ fontSize: "13px" }} className="usuarios-tabla usuarios-tabla-dinamica mb-0">
              <thead>
                <tr>
                  <th style={theadStyle}>Id</th>
                  <th style={theadStyle}>Nombre</th>
                  <th style={theadStyle}>Descripción</th>
                  <th style={theadStyle}>Creación</th>
                  <th style={{ ...theadStyle, width: "100px", textAlign: "right" }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center text-muted py-4">
                      {searchText.trim() ? "Sin resultados" : "No hay perfiles"}
                    </td>
                  </tr>
                ) : (
                  paginated.map((r, idx) => {
                    const id = r.idPerfil ?? r.IdPerfil;
                    const nombre = r.nombrePerfil ?? r.NombrePerfil ?? "";
                    const desc = r.descripcion ?? r.Descripcion ?? "";
                    const fc = r.fechaCreacion ?? r.FechaCreacion;
                    const fechaStr =
                      fc != null
                        ? (() => {
                            try {
                              const d = new Date(fc);
                              return Number.isNaN(d.getTime()) ? String(fc) : d.toLocaleString("es-ES");
                            } catch {
                              return String(fc);
                            }
                          })()
                        : "—";
                    const bloqueado = esPerfilResidente(r);
                    return (
                      <tr key={id} style={idx % 2 === 0 ? rowEven : rowOdd}>
                        <td>{cell(id)}</td>
                        <td>{cell(nombre)}</td>
                        <td>{cell(desc)}</td>
                        <td>{fechaStr}</td>
                        <td className="text-right">
                          <div className="usuarios-tabla-acciones">
                            <button
                              type="button"
                              className="btn btn-sm usuarios-btn-editar"
                              title={
                                bloqueado ? "No editable (portal residentes)" : "Editar"
                              }
                              style={{ color: palette.editButton, borderColor: palette.editButton }}
                              disabled={bloqueado}
                              onClick={() => irEditar(r)}
                            >
                              <FaPencilAlt size={14} aria-hidden />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              title={bloqueado ? "No eliminable (portal residentes)" : "Eliminar"}
                              disabled={bloqueado}
                              onClick={() => setDeleteModal({ show: true, row: r })}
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
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </>
        </Card.Body>
      </Card>
    </>
  );
}
