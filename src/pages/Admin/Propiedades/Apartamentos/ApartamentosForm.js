import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useHistory } from "react-router-dom";
import { Card, Table } from "react-bootstrap";
import { FaPencilAlt, FaTrash } from "react-icons/fa";

import * as ApartamentosService from "services/ApartamentosService";
import ResidenteContactoAcciones from "components/ResidenteContactoAcciones/ResidenteContactoAcciones";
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

function ApartamentosForm() {
  const history = useHistory();
  const { tableColor } = useTableColor();
  const [apartamentos, setApartamentos] = useState([]);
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

  const filteredApartamentos = useMemo(() => {
    if (!searchText.trim()) return apartamentos;
    const q = searchText.trim().toLowerCase();
    return apartamentos.filter((a) => {
      const id = (a.idApartamento ?? a.id ?? a.IdApartamento ?? "").toString().toLowerCase();
      const torre = (a.torre ?? a.Torre ?? "").toString().toLowerCase();
      const num = (a.numeroApartamento ?? a.NumeroApartamento ?? "").toString().toLowerCase();
      const piso = (a.piso ?? a.Piso ?? "").toString().toLowerCase();
      const nomRes = (a.residenteNombreCompleto ?? a.ResidenteNombreCompleto ?? "").toString().toLowerCase();
      const conjunto = (a.nombreConjunto ?? a.NombreConjunto ?? "").toString().toLowerCase();
      return [id, torre, num, piso, nomRes, conjunto].some((s) => s.includes(q));
    });
  }, [apartamentos, searchText]);

  const totalPages = Math.max(1, Math.ceil(filteredApartamentos.length / PAGE_SIZE));
  const paginatedApartamentos = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredApartamentos.slice(start, start + PAGE_SIZE);
  }, [filteredApartamentos, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchText]);

  const recargarApartamentos = useCallback(() => {
    setLoading(true);
    ApartamentosService.getAll()
      .then((data) => {
        const lista = Array.isArray(data) ? data : [];
        setApartamentos(lista);
        setError(null);
      })
      .catch((err) => {
        setError(err.message || "Error al cargar apartamentos");
        setApartamentos([]);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    recargarApartamentos();
  }, [recargarApartamentos]);

  const openDeleteModal = (id, nombre) => {
    setDeleteModal({ show: true, id, nombre: nombre || "" });
  };

  const confirmEliminar = () => {
    const { id } = deleteModal;
    if (!id) return;
    setDeleteModal({ show: false, id: null, nombre: "" });
    ApartamentosService.remove(id)
      .then(() => {
        setApartamentos((prev) => prev.filter((a) => (a.idApartamento ?? a.id ?? a.IdApartamento) !== id));
        setShowDeletedModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al eliminar apartamento");
      });
  };

  if (loading) {
    return (
      <Card>
        <Card.Header>
          <Card.Title as="h4">Apartamentos</Card.Title>
        </Card.Header>
        <Card.Body className="text-center py-5">Cargando apartamentos...</Card.Body>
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
            <Card.Title as="h4">Apartamentos</Card.Title>
            <p className="card-category mb-0">Listado de apartamentos</p>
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
              onClick={() =>
                history.push("/admin/propiedades/apartamentos/carga-masiva")
              }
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
              onClick={() => history.push("/admin/propiedades/apartamento/form")}
            >
              Nuevo apartamento&nbsp;+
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
                totalFiltered={filteredApartamentos.length}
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
                  <th style={theadStyle}>Torre</th>
                  <th style={theadStyle}>Número</th>
                  <th style={theadStyle}>Piso</th>
                  <th style={theadStyle}>Residente</th>
                  <th style={theadStyle}>Conjunto</th>
                  <th style={theadStyle}>Creado</th>
                  <th style={{ ...theadStyle, width: "180px", textAlign: "right" }}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedApartamentos.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center text-muted py-4">
                      {searchText.trim() ? "No hay resultados para la búsqueda" : "No hay apartamentos"}
                    </td>
                  </tr>
                ) : (
                  paginatedApartamentos.map((a, index) => {
                    const id = a.idApartamento ?? a.id ?? a.IdApartamento;
                    const torre = a.torre ?? a.Torre ?? "";
                    const num = a.numeroApartamento ?? a.NumeroApartamento ?? "";
                    const piso = a.piso ?? a.Piso ?? "";
                    const nombreResidente =
                      a.residenteNombreCompleto ?? a.ResidenteNombreCompleto ?? "";
                    const idResidente = a.idResidente ?? a.IdResidente ?? null;
                    const emailResidente = a.residenteEmail ?? a.ResidenteEmail ?? "";
                    const telResidente = a.residenteTelefono ?? a.ResidenteTelefono ?? "";
                    const nombreConjunto = a.nombreConjunto ?? a.NombreConjunto ?? "";
                    const createdAt = a.createdAt ?? a.CreatedAt;
                    const displayNombre = [torre, num].filter(Boolean).join(" ") || id;
                    return (
                      <tr
                        key={id}
                        style={index % 2 === 0 ? rowEven : rowOdd}
                      >
                        <td>{cell(id)}</td>
                        <td>{cell(torre)}</td>
                        <td>{cell(num)}</td>
                        <td>{cell(piso)}</td>
                        <td>{cell(nombreResidente)}</td>
                        <td>{cell(nombreConjunto)}</td>
                        <td>{formatDate(createdAt)}</td>
                        <td className="text-right">
                          <div className="usuarios-tabla-acciones">
                            <ResidenteContactoAcciones
                              idResidente={idResidente}
                              telefono={telResidente}
                              email={emailResidente}
                              nombreDestinatario={nombreResidente}
                              onError={setError}
                            />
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
                                history.push("/admin/propiedades/apartamento/form", {
                                  editApartamentoId: id,
                                })
                              }
                            >
                              <FaPencilAlt size={14} aria-hidden />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => openDeleteModal(id, displayNombre)}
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
                totalItems={filteredApartamentos.length}
                pageSize={PAGE_SIZE}
              />
            </>
          )}
        </Card.Body>
      </Card>

      <ConfirmModal
        isOpen={deleteModal.show}
        toggle={() => setDeleteModal({ show: false, id: null, nombre: "" })}
        title="Confirmar eliminar apartamento"
        primaryLabel="Aceptar"
        onPrimaryClick={confirmEliminar}
        secondaryLabel="Cancelar"
      >
        ¿Confirma eliminar el apartamento{" "}
        <strong>{deleteModal.nombre || deleteModal.id}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showDeletedModal}
        onClose={() => setShowDeletedModal(false)}
        title="Apartamento eliminado"
        buttonLabel="Aceptar"
      >
        El apartamento ha sido eliminado correctamente.
      </MessageModal>

      <ApiErrorModal message={error} onClose={() => setError(null)} />
    </>
  );
}

export default ApartamentosForm;
