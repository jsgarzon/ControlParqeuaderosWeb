/**
 * Listado de residentes (CRUD). Estilos alineados con Usuarios y color de tabla del usuario.
 */
import React, { useState, useEffect, useMemo } from "react";
import { useHistory } from "react-router-dom";
import { Card, Table } from "react-bootstrap";
import { FaPencilAlt, FaTrash } from "react-icons/fa";
import ResidenteContactoAcciones from "components/ResidenteContactoAcciones/ResidenteContactoAcciones";
import * as ResidentesService from "services/ResidentesService";
import { useTableColor, getButtonStyle } from "context/TableColorContext";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import MessageModal from "components/MessageModal/MessageModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import TableToolbar from "components/TableToolbar/TableToolbar";
import TablePagination from "components/TablePagination/TablePagination";
import { isAdministrador, esResidente } from "config/auth";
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

function ResidentesLista() {
  const history = useHistory();
  const { tableColor } = useTableColor();
  const [filas, setFilas] = useState([]);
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

  const puedeGestionarResidentes = isAdministrador() && !esResidente();
  const nuevoButtonStyle = getButtonStyle(tableColor);

  const filtered = useMemo(() => {
    if (!searchText.trim()) return filas;
    const q = searchText.trim().toLowerCase();
    return filas.filter((r) => {
      const nombres = (r.nombres ?? r.Nombres ?? "").toString().toLowerCase();
      const apellidos = (r.apellidos ?? r.Apellidos ?? "").toString().toLowerCase();
      const doc = (r.numeroDocumento ?? r.NumeroDocumento ?? "").toString().toLowerCase();
      const email = (r.email ?? r.Email ?? "").toString().toLowerCase();
      const tel = (r.telefono ?? r.Telefono ?? "").toString().toLowerCase();
      const conj = (r.nombreConjunto ?? r.NombreConjunto ?? "").toString().toLowerCase();
      const id = (r.idResidente ?? r.IdResidente ?? "").toString().toLowerCase();
      return [nombres, apellidos, doc, email, tel, conj, id].some((s) => s.includes(q));
    });
  }, [filas, searchText]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText]);

  useEffect(() => {
    let cancelled = false;
    ResidentesService.getAll()
      .then((data) => {
        if (!cancelled) {
          setFilas(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Error al cargar residentes");
          setFilas([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const formatDate = (str) => {
    if (!str) return "—";
    try {
      const d = new Date(str);
      return Number.isNaN(d.getTime()) ? str : d.toLocaleDateString("es-ES");
    } catch {
      return str;
    }
  };

  const cell = (val) => (val != null && val !== "" ? String(val) : "—");

  const openDeleteModal = (id, nombre) => {
    setDeleteModal({ show: true, id, nombre: nombre || "" });
  };

  const confirmEliminar = () => {
    const { id } = deleteModal;
    if (!id) return;
    setDeleteModal({ show: false, id: null, nombre: "" });
    ResidentesService.remove(id)
      .then(() => {
        setFilas((prev) => prev.filter((r) => (r.idResidente ?? r.IdResidente) !== id));
        setShowDeletedModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al eliminar");
      });
  };

  if (loading) {
    return (
      <Card>
        <Card.Body className="text-center py-5">Cargando residentes...</Card.Body>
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
      <Card className="strpied-tabled-with-hover">
        <Card.Header className="d-flex justify-content-between align-items-center">
          <div>
            <Card.Title as="h4">Listado</Card.Title>
            <p className="card-category mb-0">Personas asociadas a conjuntos</p>
          </div>
          {puedeGestionarResidentes && (
            <button
              type="button"
              className="btn btn-primary btn-fill"
              style={{
                backgroundColor: nuevoButtonStyle.backgroundColor,
                borderColor: nuevoButtonStyle.borderColor,
                color: nuevoButtonStyle.color,
              }}
              onClick={() => history.push("/admin/residentes/nuevo")}
            >
              Nuevo residente&nbsp;+
            </button>
          )}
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
              <Table
                      responsive
                      style={tableStyles}
                      className="usuarios-tabla usuarios-tabla-dinamica mb-0"
                    >
                      <thead>
                        <tr>
                          <th style={theadStyle}>Id</th>
                          <th style={theadStyle}>Nombres</th>
                          <th style={theadStyle}>Apellidos</th>
                          <th style={theadStyle}>Documento</th>
                          <th style={theadStyle}>Email</th>
                          <th style={theadStyle}>Teléfono</th>
                          <th style={theadStyle}>Conjunto</th>
                          <th style={theadStyle}>Propietario</th>
                          <th style={theadStyle}>Creado</th>
                          <th style={{ ...theadStyle, width: "150px", textAlign: "right" }}>
                            Acciones
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginated.length === 0 ? (
                          <tr>
                            <td colSpan="10" className="text-center text-muted py-4">
                              {searchText.trim()
                                ? "No hay resultados para la búsqueda"
                                : "No hay residentes"}
                            </td>
                          </tr>
                        ) : (
                          paginated.map((r, index) => {
                            const id = r.idResidente ?? r.IdResidente;
                            const nom = r.nombres ?? r.Nombres ?? "";
                            const ape = r.apellidos ?? r.Apellidos ?? "";
                            const tipo = r.tipoDocumento ?? r.TipoDocumento ?? "";
                            const numDoc = r.numeroDocumento ?? r.NumeroDocumento ?? "";
                            const docStr = [tipo, numDoc].filter(Boolean).join(" ");
                            const email = r.email ?? r.Email ?? "";
                            const tel = r.telefono ?? r.Telefono ?? "";
                            const conj = r.nombreConjunto ?? r.NombreConjunto ?? "";
                            const prop =
                              (r.esPropietario ?? r.EsPropietario) === true ||
                              (r.esPropietario ?? r.EsPropietario) === "true";
                            const fc = r.fechaCreacion ?? r.FechaCreacion ?? r.createdAt ?? r.CreatedAt;
                            const labelNombre = [nom, ape].filter(Boolean).join(" ") || id;
                            return (
                              <tr
                                key={id}
                                style={index % 2 === 0 ? rowEven : rowOdd}
                                className="usuarios-tabla-row"
                              >
                                <td>{cell(id)}</td>
                                <td>{cell(nom)}</td>
                                <td>{cell(ape)}</td>
                                <td>{cell(docStr)}</td>
                                <td>{cell(email)}</td>
                                <td>{cell(tel)}</td>
                                <td>{cell(conj)}</td>
                                <td className="text-center">{prop ? "Sí" : "No"}</td>
                                <td>{formatDate(fc)}</td>
                                <td className="text-right">
                                  <div className="usuarios-tabla-acciones">
                                    <ResidenteContactoAcciones
                                      idResidente={id}
                                      telefono={tel}
                                      email={email}
                                      nombreDestinatario={labelNombre}
                                      onError={setError}
                                    />
                                    <button
                                      type="button"
                                      className="btn btn-sm usuarios-btn-editar"
                                      onClick={() =>
                                        history.push("/admin/residentes/form", {
                                          editResidenteId: id,
                                        })
                                      }
                                      title="Editar"
                                      aria-label="Editar"
                                      style={{
                                        color: palette.editButton,
                                        borderColor: palette.editButton,
                                      }}
                                    >
                                      <FaPencilAlt size={14} aria-hidden />
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-danger"
                                      onClick={() => openDeleteModal(id, labelNombre)}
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
                      totalItems={filtered.length}
                      pageSize={PAGE_SIZE}
              />
            </>
          )}
          <ApiErrorModal message={error} onClose={() => setError(null)} />
        </Card.Body>
      </Card>

      <ConfirmModal
        isOpen={deleteModal.show}
        toggle={() => setDeleteModal({ show: false, id: null, nombre: "" })}
        title="Confirmar eliminar residente"
        primaryLabel="Aceptar"
        onPrimaryClick={confirmEliminar}
        secondaryLabel="Cancelar"
      >
        ¿Confirma eliminar al residente <strong>{deleteModal.nombre || deleteModal.id}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showDeletedModal}
        onClose={() => setShowDeletedModal(false)}
        title="Residente eliminado"
        buttonLabel="Aceptar"
      >
        El residente ha sido eliminado correctamente.
      </MessageModal>
    </>
  );
}

export default ResidentesLista;
