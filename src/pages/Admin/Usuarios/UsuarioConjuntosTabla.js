/**
 * Tabla de asignaciones usuario–conjunto–perfil (estilo módulo administración).
 */
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Card, Table } from "react-bootstrap";
import { FaPencilAlt, FaTrash } from "react-icons/fa";

import * as UsuarioConjuntosService from "services/UsuarioConjuntosService";
import * as ConjuntosService from "services/ConjuntosService";
import { useTableColor, getButtonStyle } from "context/TableColorContext";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import MessageModal from "components/MessageModal/MessageModal";
import "./usuarios-tabla.css";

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

const cell = (val) => (val != null && val !== "" ? String(val) : "—");

const get = (obj, ...keys) => {
  if (!obj) return "";
  for (const k of keys) {
    const v = obj[k] ?? obj[k.charAt(0).toUpperCase() + k.slice(1)];
    if (v != null && v !== "") return String(v);
  }
  return "";
};

export function rowPkUsuarioConjunto(row) {
  return row.idUsuarioConjunto ?? row.IdUsuarioConjunto ?? row.id ?? row.Id ?? null;
}

function UsuarioConjuntosTabla({
  idUsuario,
  perfiles = [],
  refreshKey = 0,
  showAcciones = true,
  onEditar,
  /** Se invoca al cargar o refrescar filas (para excluir conjuntos ya asignados en modales). */
  onFilasCargadas,
}) {
  const { tableColor } = useTableColor();
  const [filas, setFilas] = useState([]);
  const [conjuntos, setConjuntos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteModal, setDeleteModal] = useState({
    show: false,
    idUsuario: null,
    idConjunto: null,
    label: "",
  });
  const [showOkModal, setShowOkModal] = useState(false);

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

  const nombreConjunto = useCallback(
    (idC) => {
      const idStr = String(idC ?? "");
      const c = conjuntos.find(
        (x) => String(x.idConjunto ?? x.id ?? x.IdConjunto) === idStr
      );
      return (
        c?.nombreConjunto ?? c?.NombreConjunto ?? c?.nombre ?? c?.Nombre ?? ""
      );
    },
    [conjuntos]
  );

  const nombrePerfil = useCallback(
    (idP) => {
      const idStr = String(idP ?? "");
      const p = perfiles.find(
        (x) => String(x.idPerfil ?? x.id ?? x.IdPerfil) === idStr
      );
      return get(p, "nombre", "nombrePerfil", "Nombre");
    },
    [perfiles]
  );

  useEffect(() => {
    if (idUsuario == null || idUsuario === "") {
      setFilas([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    Promise.all([UsuarioConjuntosService.getByUsuario(idUsuario), ConjuntosService.getAll()])
      .then(([lista, conjuntosData]) => {
        if (cancelled) return;
        const arr = Array.isArray(lista) ? lista : [];
        setFilas(arr);
        setConjuntos(Array.isArray(conjuntosData) ? conjuntosData : []);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Error al cargar asignaciones");
          setFilas([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [idUsuario, refreshKey]);

  useEffect(() => {
    if (idUsuario == null || idUsuario === "") {
      onFilasCargadas?.([]);
      return;
    }
    if (loading || error) return;
    onFilasCargadas?.(filas);
  }, [filas, loading, error, idUsuario, onFilasCargadas]);

  const openDelete = (row) => {
    const idU = row.idUsuario ?? row.IdUsuario;
    const idC = row.idConjunto ?? row.IdConjunto;
    const label = nombreConjunto(idC) || `conjunto ${idC}`;
    setDeleteModal({ show: true, idUsuario: idU, idConjunto: idC, label });
  };

  const confirmEliminar = () => {
    const { idUsuario, idConjunto } = deleteModal;
    if (idUsuario == null || idConjunto == null) return;
    setDeleteModal({
      show: false,
      idUsuario: null,
      idConjunto: null,
      label: "",
    });
    UsuarioConjuntosService.remove(idUsuario, idConjunto)
      .then(() => {
        setFilas((prev) =>
          prev.filter(
            (r) =>
              !(
                (r.idUsuario ?? r.IdUsuario) === idUsuario &&
                (r.idConjunto ?? r.IdConjunto) === idConjunto
              )
          )
        );
        setShowOkModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al eliminar");
      });
  };

  if (idUsuario == null || idUsuario === "") {
    return null;
  }

  if (loading) {
    return (
      <Card className="mt-3">
        <Card.Header>
          <Card.Title as="h4">Conjuntos y perfiles</Card.Title>
          <p className="card-category mb-0">Asignaciones del usuario</p>
        </Card.Header>
        <Card.Body className="text-center py-4 text-muted small">Cargando…</Card.Body>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="mt-3">
        <Card.Header>
          <Card.Title as="h4">Conjuntos y perfiles</Card.Title>
        </Card.Header>
        <Card.Body className="text-danger small py-3">{error}</Card.Body>
      </Card>
    );
  }

  if (!filas.length) {
    return null;
  }

  return (
    <>
      <style>{`
        .usuarios-tabla.usuarios-tabla-dinamica thead th { border-bottom-color: ${palette.border} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody td { border-bottom-color: ${palette.borderLight} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody tr:hover { background-color: ${palette.hover} !important; }
        .usuarios-btn-editar:hover { background-color: ${palette.editButtonHover} !important; border-color: ${palette.editButton} !important; color: ${palette.editButton} !important; }
      `}</style>
      <Card className="mt-3">
        <Card.Header>
          <Card.Title as="h4">Conjuntos y perfiles</Card.Title>
          <p className="card-category mb-0">Asignaciones del usuario</p>
        </Card.Header>
        <Card.Body className="table-full-width table-responsive px-0">
          <Table
            responsive
            style={tableStyles}
            className="usuarios-tabla usuarios-tabla-dinamica mb-0"
          >
            <thead>
              <tr>
                <th style={theadStyle}>Id</th>
                <th style={theadStyle}>Conjunto</th>
                <th style={theadStyle}>Perfil</th>
                <th style={theadStyle}>Activo</th>
                {showAcciones && (
                  <th style={{ ...theadStyle, width: "100px", textAlign: "right" }}>
                    Acciones
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {filas.map((row, index) => {
                const pk = rowPkUsuarioConjunto(row);
                const idC = row.idConjunto ?? row.IdConjunto;
                const idP = row.idPerfil ?? row.IdPerfil;
                const a = row.activo ?? row.Activo;
                const activoStr = a === true || a === "true" || a === 1 ? "Sí" : "No";
                const nc = row.nombreConjunto ?? row.NombreConjunto ?? nombreConjunto(idC);
                const np = row.nombrePerfil ?? row.NombrePerfil ?? nombrePerfil(idP);
                return (
                  <tr key={pk != null ? pk : index} style={index % 2 === 0 ? rowEven : rowOdd}>
                    <td>{cell(pk)}</td>
                    <td>{cell(nc)}</td>
                    <td>{cell(np)}</td>
                    <td>{activoStr}</td>
                    {showAcciones && (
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
                            onClick={() => onEditar && onEditar(row)}
                          >
                            <FaPencilAlt size={14} aria-hidden />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => openDelete(row)}
                            title="Eliminar"
                            aria-label="Eliminar"
                          >
                            <FaTrash size={14} aria-hidden />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      <ConfirmModal
        isOpen={deleteModal.show}
        toggle={() =>
          setDeleteModal({
            show: false,
            idUsuario: null,
            idConjunto: null,
            label: "",
          })
        }
        title="Confirmar eliminar asignación"
        primaryLabel="Aceptar"
        onPrimaryClick={confirmEliminar}
        secondaryLabel="Cancelar"
      >
        ¿Confirma eliminar la asignación{" "}
        <strong>{deleteModal.label}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showOkModal}
        onClose={() => setShowOkModal(false)}
        title="Eliminado"
        buttonLabel="Aceptar"
      >
        La asignación se eliminó correctamente.
      </MessageModal>
    </>
  );
}

export default UsuarioConjuntosTabla;
