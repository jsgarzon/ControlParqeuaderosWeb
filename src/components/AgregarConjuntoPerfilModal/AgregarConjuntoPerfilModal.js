/**
 * Modal para elegir conjunto y perfil (asociación usuario–conjunto–perfil).
 */
import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { Button, Form, Spinner } from "react-bootstrap";
import { useTableColor } from "context/TableColorContext";
import { getModalHeaderStyle, getButtonStyle } from "context/TableColorContext";
import * as ConjuntosService from "services/ConjuntosService";

const WRAPPER_STYLE = {
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "center",
  minHeight: "100vh",
  paddingTop: "12vh",
  background: "rgba(0,0,0,0.5)",
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 1050,
};

const get = (obj, ...keys) => {
  if (!obj) return "";
  for (const k of keys) {
    const v = obj[k] ?? obj[k.charAt(0).toUpperCase() + k.slice(1)];
    if (v != null && v !== "") return String(v);
  }
  return "";
};

function AgregarConjuntoPerfilModal({
  isOpen,
  onClose,
  perfiles,
  /** @param {{ idConjunto: string, idPerfil: string, activo: boolean }} payload @returns {void|Promise<void>} */
  onGuardar,
  title = "Agregar conjunto",
  /** Valores iniciales al editar (ids como string) */
  initialIdConjunto = "",
  initialIdPerfil = "",
  initialActivo = true,
  modoEdicion = false,
  /** Al agregar: idConjunto que el usuario ya tiene (no se ofrecen en el desplegable). */
  idConjuntosExcluir = [],
}) {
  const { tableColor } = useTableColor();
  const headerStyle = getModalHeaderStyle(tableColor);
  const primaryButtonStyle = getButtonStyle(tableColor);

  const [conjuntos, setConjuntos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [idConjunto, setIdConjunto] = useState("");
  const [idPerfil, setIdPerfil] = useState("");
  const [activo, setActivo] = useState(true);
  const [localError, setLocalError] = useState(null);

  const conjuntosFiltrados = useMemo(() => {
    if (!Array.isArray(conjuntos)) return [];
    if (modoEdicion) return conjuntos;
    const excl = new Set(
      (Array.isArray(idConjuntosExcluir) ? idConjuntosExcluir : []).map((x) =>
        String(x)
      )
    );
    return conjuntos.filter((c) => {
      const cid = c.idConjunto ?? c.id ?? c.IdConjunto ?? "";
      return !excl.has(String(cid));
    });
  }, [conjuntos, idConjuntosExcluir, modoEdicion]);

  useEffect(() => {
    if (!isOpen) return;
    setLocalError(null);
    if (modoEdicion) {
      setIdConjunto(initialIdConjunto != null ? String(initialIdConjunto) : "");
      setIdPerfil(initialIdPerfil != null ? String(initialIdPerfil) : "");
      setActivo(initialActivo !== false);
    } else {
      setIdConjunto("");
      setIdPerfil("");
      setActivo(true);
    }
    let cancelled = false;
    setLoading(true);
    ConjuntosService.getAll()
      .then((data) => {
        if (!cancelled) setConjuntos(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!cancelled) setLocalError(err.message || "Error al cargar conjuntos.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, modoEdicion, initialIdConjunto, initialIdPerfil, initialActivo]);

  useEffect(() => {
    if (!isOpen || modoEdicion || loading) return;
    const ok = conjuntosFiltrados.some(
      (c) =>
        String(c.idConjunto ?? c.id ?? c.IdConjunto ?? "") === String(idConjunto)
    );
    if (idConjunto && !ok) setIdConjunto("");
  }, [isOpen, modoEdicion, loading, conjuntosFiltrados, idConjunto]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.body.classList.add("modal-open");
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.classList.remove("modal-open");
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handlePrimary = () => {
    if (!modoEdicion && conjuntosFiltrados.length === 0) {
      setLocalError("No hay conjuntos disponibles: ya están todos asignados a este usuario.");
      return;
    }
    if (!idConjunto || !idPerfil) {
      setLocalError("Seleccione conjunto y perfil.");
      return;
    }
    setLocalError(null);
    const payload = {
      idConjunto,
      idPerfil,
      activo: modoEdicion ? activo : true,
    };
    const ret = onGuardar(payload);
    if (ret != null && typeof ret.then === "function") {
      ret
        .then(() => onClose())
        .catch((err) => {
          setLocalError(err?.message || "No se pudo guardar.");
        });
    } else {
      onClose();
    }
  };

  const modal = (
    <div
      className="modal fade show"
      style={WRAPPER_STYLE}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="agregar-conjunto-modal-title"
      onClick={handleBackdropClick}
    >
      <div
        className="modal-dialog"
        role="document"
        onClick={(e) => e.stopPropagation()}
        style={{ margin: 0, maxWidth: "420px", width: "100%" }}
      >
        <div className="modal-content">
          <div
            className="modal-header"
            style={{
              ...headerStyle,
              display: "flex",
              alignItems: "center",
              flexWrap: "nowrap",
              paddingTop: "0.35rem",
              paddingBottom: "0.35rem",
              minHeight: 0,
            }}
          >
            <h5
              className="modal-title mb-0"
              id="agregar-conjunto-modal-title"
              style={{
                color: headerStyle.color,
                fontWeight: 600,
                flex: 1,
                fontSize: "1rem",
                lineHeight: 1.3,
              }}
            >
              {title}
            </h5>
            <button
              type="button"
              className="close d-flex align-items-center justify-content-center p-0"
              aria-label="Cerrar"
              onClick={onClose}
              style={{
                color: headerStyle.color,
                marginLeft: "auto",
                fontSize: "1.25rem",
                lineHeight: 1,
              }}
            >
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
          <div className="modal-body">
            {loading ? (
              <div className="d-flex justify-content-center py-3">
                <Spinner animation="border" size="sm" variant="primary" />
              </div>
            ) : (
              <>
                {localError && (
                  <div className="alert alert-warning py-2 small mb-3">{localError}</div>
                )}
                <Form.Group className="mb-3">
                  <Form.Label>Conjunto</Form.Label>
                  <Form.Control
                    as="select"
                    value={idConjunto}
                    onChange={(e) => setIdConjunto(e.target.value)}
                    disabled={loading || modoEdicion}
                    title={
                      modoEdicion
                        ? "Para cambiar de conjunto, elimine esta asignación y agregue otra."
                        : undefined
                    }
                  >
                    <option value="">— Seleccione conjunto —</option>
                    {conjuntosFiltrados.map((c) => {
                      const cid = c.idConjunto ?? c.id ?? c.IdConjunto ?? "";
                      const cnombre =
                        c.nombreConjunto ?? c.NombreConjunto ?? c.nombre ?? c.Nombre ?? cid;
                      return (
                        <option key={cid} value={cid}>
                          {cnombre}
                        </option>
                      );
                    })}
                  </Form.Control>
                  {!modoEdicion && conjuntosFiltrados.length === 0 && !loading && (
                    <Form.Text className="text-muted d-block mt-1">
                      Todos los conjuntos ya están asignados. Cada conjunto solo puede
                      asignarse una vez por usuario.
                    </Form.Text>
                  )}
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Perfil</Form.Label>
                  <Form.Control
                    as="select"
                    value={idPerfil}
                    onChange={(e) => setIdPerfil(e.target.value)}
                  >
                    <option value="">— Seleccione perfil —</option>
                    {(Array.isArray(perfiles) ? perfiles : []).map((p) => {
                      const id = p.idPerfil ?? p.id ?? p.IdPerfil;
                      const nombre = get(p, "nombre", "nombrePerfil", "Nombre");
                      return (
                        <option key={id} value={id}>
                          {nombre || id}
                        </option>
                      );
                    })}
                  </Form.Control>
                </Form.Group>
                {modoEdicion && (
                  <Form.Group className="mb-0">
                    {/* Tema LBD: oculta el checkbox nativo y pinta el control con .form-check-sign. */}
                    <Form.Check className="mb-1 pl-0">
                      <Form.Check.Label htmlFor="usuario-conjunto-activo">
                        <Form.Check.Input
                          id="usuario-conjunto-activo"
                          type="checkbox"
                          checked={activo}
                          onChange={(e) => setActivo(e.target.checked)}
                        />
                        <span className="form-check-sign" aria-hidden />
                        Activo
                      </Form.Check.Label>
                    </Form.Check>
                  </Form.Group>
                )}
              </>
            )}
          </div>
          <div className="modal-footer justify-content-end d-flex flex-wrap" style={{ gap: "0.75rem" }}>
            <Button type="button" variant="outline-danger" className="admin-btn-cancelar" onClick={onClose}>
              <i className="fas fa-times mr-1" aria-hidden />
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              className="btn-fill"
              onClick={handlePrimary}
              disabled={
                loading || (!modoEdicion && conjuntosFiltrados.length === 0)
              }
              style={{
                backgroundColor: primaryButtonStyle.backgroundColor,
                borderColor: primaryButtonStyle.borderColor,
                color: primaryButtonStyle.color,
              }}
            >
              <i className="fas fa-save mr-1" aria-hidden />
              Guardar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

export default AgregarConjuntoPerfilModal;
