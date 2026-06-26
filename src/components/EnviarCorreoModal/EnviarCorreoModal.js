import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Button, Form } from "react-bootstrap";
import { useTableColor, getModalHeaderStyle, getButtonStyle } from "context/TableColorContext";

const MODAL_STYLE = {
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "center",
  minHeight: "100vh",
  paddingTop: "10vh",
  background: "rgba(0,0,0,0.5)",
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 1060,
};

function EnviarCorreoModal({
  isOpen,
  onClose,
  destinatarioEmail,
  destinatarioNombre,
  onEnviar,
  enviando = false,
}) {
  const { tableColor } = useTableColor();
  const headerStyle = getModalHeaderStyle(tableColor);
  const buttonStyle = getButtonStyle(tableColor);
  const [asunto, setAsunto] = useState("");
  const [cuerpo, setCuerpo] = useState("");
  const [errorLocal, setErrorLocal] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setAsunto("");
    setCuerpo("");
    setErrorLocal(null);
    document.body.classList.add("modal-open");
    return () => document.body.classList.remove("modal-open");
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const asuntoTrim = asunto.trim();
    const cuerpoTrim = cuerpo.trim();
    if (!asuntoTrim) {
      setErrorLocal("Ingrese el asunto del correo.");
      return;
    }
    if (!cuerpoTrim) {
      setErrorLocal("Ingrese el cuerpo del correo.");
      return;
    }
    setErrorLocal(null);
    try {
      await onEnviar({ asunto: asuntoTrim, cuerpo: cuerpoTrim });
    } catch (err) {
      setErrorLocal(err.message || "No se pudo enviar el correo.");
    }
  };

  if (!isOpen) return null;

  const modal = (
    <div
      className="modal fade show"
      style={MODAL_STYLE}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !enviando) onClose();
      }}
    >
      <div className="modal-dialog" role="document" style={{ margin: 0, maxWidth: "480px", width: "100%" }}>
        <div className="modal-content">
          <div className="modal-header border-bottom" style={headerStyle}>
            <h5 className="modal-title mb-0">Enviar correo</h5>
            <button
              type="button"
              className="close"
              aria-label="Cerrar"
              disabled={enviando}
              onClick={onClose}
            >
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
          <Form onSubmit={handleSubmit}>
            <div className="modal-body">
              <p className="small text-muted mb-3">
                Para:{" "}
                <strong>
                  {destinatarioNombre ? `${destinatarioNombre} ` : ""}
                  &lt;{destinatarioEmail}&gt;
                </strong>
              </p>
              {errorLocal && (
                <div className="alert alert-warning py-2 small mb-3">{errorLocal}</div>
              )}
              <Form.Group className="mb-3">
                <Form.Label>Asunto</Form.Label>
                <Form.Control
                  value={asunto}
                  onChange={(e) => setAsunto(e.target.value)}
                  maxLength={200}
                  disabled={enviando}
                  autoFocus
                />
              </Form.Group>
              <Form.Group>
                <Form.Label>Cuerpo</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={6}
                  value={cuerpo}
                  onChange={(e) => setCuerpo(e.target.value)}
                  maxLength={8000}
                  disabled={enviando}
                />
              </Form.Group>
            </div>
            <div className="modal-footer border-0 pt-0">
              <Button variant="secondary" type="button" disabled={enviando} onClick={onClose}>
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="btn-fill"
                disabled={enviando}
                style={{
                  backgroundColor: buttonStyle.backgroundColor,
                  borderColor: buttonStyle.borderColor,
                  color: buttonStyle.color,
                }}
              >
                {enviando ? "Enviando..." : "Enviar"}
              </Button>
            </div>
          </Form>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

export default EnviarCorreoModal;
