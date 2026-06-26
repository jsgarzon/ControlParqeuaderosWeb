/**
 * Listado de usuarios. Carga GET /api/Usuarios y muestra tabla con acciones editar/eliminar.
 * El color de la tabla se toma de la paleta del navbar (TableColorContext).
 */
import React, { useState, useEffect, useMemo } from "react";
import { useHistory } from "react-router-dom";
import { Card, Table, Container, Row, Col } from "react-bootstrap";
import { FaPencilAlt, FaTrash, FaWhatsapp } from "react-icons/fa";
import { abrirWhatsApp, telefonoParaWhatsApp } from "utils/telefonoWhatsApp";
import * as UsuariosService from "services/UsuariosService";
import { useTableColor, getButtonStyle } from "context/TableColorContext";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import MessageModal from "components/MessageModal/MessageModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import TableToolbar from "components/TableToolbar/TableToolbar";
import TablePagination from "components/TablePagination/TablePagination";
import "./usuarios-tabla.css";
import { isAdministrador } from "config/auth";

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

function getTelefonoRaw(u) {
  const tel = u?.telefono ?? u?.Telefono ?? "";
  return String(tel).trim();
}

function UsuariosLista() {
  const history = useHistory();
  const { tableColor } = useTableColor();
  const [usuarios, setUsuarios] = useState([]);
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

  /* Incluye súper admin (superadmin en sesión), perfil 1 legado y nombre «Administrador». */
  const puedeGestionarUsuarios = isAdministrador();
  const nuevoUsuarioButtonStyle = getButtonStyle(tableColor);

  const filteredUsuarios = useMemo(() => {
    if (!searchText.trim()) return usuarios;
    const q = searchText.trim().toLowerCase();
    return usuarios.filter((u) => {
      const nombre = (u.nombre ?? "").toString().toLowerCase();
      const usuario = (u.nombreUsuario ?? "").toString().toLowerCase();
      const perfil = (u.nombrePerfil ?? u.NombrePerfil ?? "").toString().toLowerCase();
      const email = (u.email ?? "").toString().toLowerCase();
      const telefono = (u.telefono ?? "").toString().toLowerCase();
      const id = (u.idUsuario ?? "").toString().toLowerCase();
      return [nombre, usuario, perfil, email, telefono, id].some((s) => s.includes(q));
    });
  }, [usuarios, searchText]);

  const totalPages = Math.max(1, Math.ceil(filteredUsuarios.length / PAGE_SIZE));
  const paginatedUsuarios = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredUsuarios.slice(start, start + PAGE_SIZE);
  }, [filteredUsuarios, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText]);

  useEffect(() => {
    let cancelled = false;
    UsuariosService.getAll()
      .then((dataUsuarios) => {
        if (!cancelled) {
          const lista = Array.isArray(dataUsuarios) ? dataUsuarios : [];
          const soloActivos = lista.filter((u) => {
            const activo = u.activo ?? u.Activo;
            const estado = u.estado ?? u.Estado;
            if (activo === false) return false;
            if (estado === "INACTIVO" || estado === "inactivo") return false;
            return true;
          });
          setUsuarios(soloActivos);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Error al cargar usuarios");
          setUsuarios([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const handleEditar = (idUsuario) => {
    history.push("/admin/user", { editUserId: idUsuario });
  };

  const openDeleteModal = (id, nombre) => {
    setDeleteModal({ show: true, id, nombre: nombre || "" });
  };

  const confirmEliminar = () => {
    const { id, nombre } = deleteModal;
    if (!id) return;
    setDeleteModal({ show: false, id: null, nombre: "" });
    UsuariosService.remove(id)
      .then(() => {
        setUsuarios((prev) => prev.filter((u) => u.idUsuario !== id));
        setShowDeletedModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al eliminar");
      });
  };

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

  if (loading) {
    return (
      <Container fluid>
        <Row>
          <Col md="12">
            <Card>
              <Card.Body className="text-center py-5">Cargando usuarios...</Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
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
      <Container fluid>
        <Row>
          <Col md="12">
            <Card className="strpied-tabled-with-hover">
              <Card.Header className="d-flex justify-content-between align-items-center">
                <div>
                  <Card.Title as="h4">Usuarios</Card.Title>
                  <p className="card-category mb-0">Listado de usuarios del sistema</p>
                </div>
                {puedeGestionarUsuarios && (
                  <button
                    type="button"
                    className="btn btn-primary btn-fill"
                    style={{
                      backgroundColor: nuevoUsuarioButtonStyle.backgroundColor,
                      borderColor: nuevoUsuarioButtonStyle.borderColor,
                      color: nuevoUsuarioButtonStyle.color,
                    }}
                    onClick={() => history.push("/admin/usuarios/nuevo")}
                  >
                    Nuevo usuario&nbsp;+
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
                      totalFiltered={filteredUsuarios.length}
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
                        <th style={theadStyle}>Usuario</th>
                        <th style={theadStyle}>Alcance</th>
                        <th style={theadStyle}>Email</th>
                        <th style={theadStyle}>Teléfono</th>
                        <th style={theadStyle}>Creado</th>
                        <th style={{ ...theadStyle, width: "130px", textAlign: "right" }}>
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedUsuarios.length === 0 ? (
                        <tr>
                          <td colSpan="8" className="text-center text-muted py-4">
                            {searchText.trim() ? "No hay resultados para la búsqueda" : "No hay usuarios"}
                          </td>
                        </tr>
                      ) : (
                        paginatedUsuarios.map((u, index) => {
                          const telefono = getTelefonoRaw(u);
                          const whatsappHabilitado = Boolean(telefonoParaWhatsApp(telefono));
                          return (
                          <tr
                            key={u.idUsuario}
                            style={index % 2 === 0 ? rowEven : rowOdd}
                            className="usuarios-tabla-row"
                          >
                            <td>{cell(u.idUsuario)}</td>
                            <td>{cell(u.nombre)}</td>
                            <td>{cell(u.nombreUsuario)}</td>
                            <td>
                              {u.superadmin || u.Superadmin
                                ? "Súper administrador"
                                : cell(u.nombrePerfil ?? u.NombrePerfil) ||
                                  "Por conjunto"}
                            </td>
                            <td>{cell(u.email)}</td>
                            <td>{cell(telefono)}</td>
                            <td>{formatDate(u.createdAt)}</td>
                            <td className="text-right">
                              <div className="usuarios-tabla-acciones">
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-success usuarios-btn-whatsapp"
                                  disabled={!whatsappHabilitado}
                                  onClick={() => abrirWhatsApp(telefono)}
                                  title={
                                    whatsappHabilitado
                                      ? `Escribir por WhatsApp a ${telefono}`
                                      : "Sin teléfono registrado"
                                  }
                                  aria-label={
                                    whatsappHabilitado
                                      ? "Abrir WhatsApp"
                                      : "WhatsApp no disponible"
                                  }
                                >
                                  <FaWhatsapp size={14} aria-hidden />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm usuarios-btn-editar"
                                  onClick={() => handleEditar(u.idUsuario)}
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
                                  onClick={() =>
                                    openDeleteModal(u.idUsuario, u.nombre || u.nombreUsuario)
                                  }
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
                      totalItems={filteredUsuarios.length}
                      pageSize={PAGE_SIZE}
                    />
                  </>
                )}
                <ApiErrorModal message={error} onClose={() => setError(null)} />
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      <ConfirmModal
        isOpen={deleteModal.show}
        toggle={() => setDeleteModal({ show: false, id: null, nombre: "" })}
        title="Confirmar eliminar usuario"
        primaryLabel="Aceptar"
        onPrimaryClick={confirmEliminar}
        secondaryLabel="Cancelar"
      >
        ¿Confirma eliminar el usuario <strong>{deleteModal.nombre || deleteModal.id}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showDeletedModal}
        onClose={() => setShowDeletedModal(false)}
        title="Usuario eliminado"
        buttonLabel="Aceptar"
      >
        El usuario ha sido eliminado correctamente.
      </MessageModal>
    </>
  );
}

export default UsuariosLista;
