/**
 * Modal de mensaje/confirmación con un solo botón (ej. éxito, aviso).
 * El header usa el color del usuario (TableColorContext); titleColor permite override (ej. verde éxito).
 */
import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Button } from "react-bootstrap";
import { useTableColor } from "context/TableColorContext";
import { getModalHeaderStyle, getButtonStyle } from "context/TableColorContext";

const MODAL_STYLE = {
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
  zIndex: 1060,
};

const DIALOG_STYLE_BASE = {
  margin: 0,
  maxWidth: "360px",
  width: "100%",
};

function MessageModal({
  isOpen,
  onClose,
  title,
  children,
  buttonLabel = "Aceptar",
  closeOnlyWithButton = false,
  /** Override del color del título (ej. "#28a745" para éxito). Si no se pasa, se usa el color del usuario. */
  titleColor,
  /** Ancho máximo del diálogo (p. ej. "720px") para contenido amplio */
  dialogMaxWidth,
}) {
  const { tableColor } = useTableColor();
  const headerStyle = getModalHeaderStyle(tableColor);
  const buttonStyle = getButtonStyle(tableColor);
  const titleColorFinal = titleColor != null ? titleColor : headerStyle.color;

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add("modal-open");
    return () => document.body.classList.remove("modal-open");
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || closeOnlyWithButton) return;
    const handleEscape = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, closeOnlyWithButton, onClose]);

  const handleBackdropClick = (e) => {
    if (closeOnlyWithButton) return;
    if (e.target === e.currentTarget) onClose();
  };

  if (!isOpen) return null;

  const dialogStyle =
    dialogMaxWidth != null && String(dialogMaxWidth).trim() !== ""
      ? { ...DIALOG_STYLE_BASE, maxWidth: String(dialogMaxWidth).trim() }
      : DIALOG_STYLE_BASE;

  const modal = (
    <div
      className="modal fade show"
      style={MODAL_STYLE}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      onClick={handleBackdropClick}
    >
      <div
        className="modal-dialog"
        role="document"
        onClick={(e) => e.stopPropagation()}
        style={dialogStyle}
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
            <h5 className="modal-title mb-0 d-flex align-items-center" style={{ color: titleColorFinal, fontWeight: 600, flex: 1, fontSize: "1rem", lineHeight: 1.3 }}>
              {title}
            </h5>
            <button
              type="button"
              className="close d-flex align-items-center justify-content-center p-0"
              aria-label="Cerrar"
              onClick={onClose}
              style={{ color: titleColorFinal, marginLeft: "auto", fontSize: "1.25rem", lineHeight: 1 }}
            >
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
          <div className="modal-body">{children}</div>
          <div className="modal-footer justify-content-end">
            <Button
              variant="primary"
              onClick={onClose}
              style={{
                backgroundColor: buttonStyle.backgroundColor,
                borderColor: buttonStyle.borderColor,
                color: buttonStyle.color,
              }}
            >
              {buttonLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

export default MessageModal;
