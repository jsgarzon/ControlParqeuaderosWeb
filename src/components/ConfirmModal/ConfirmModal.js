/**
 * Modal de confirmación reutilizable (único componente recomendado para confirmar acciones).
 * Header y botón primario con color de tema desde TableColorContext.
 */
import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Button } from "react-bootstrap";
import { useTableColor } from "context/TableColorContext";
import { getModalHeaderStyle, getButtonStyle } from "context/TableColorContext";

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

const DIALOG_STYLE_BASE = {
  margin: 0,
  maxWidth: "360px",
  width: "100%",
};

function ConfirmModal({
  isOpen,
  toggle,
  title,
  children,
  primaryLabel = "Aceptar",
  onPrimaryClick,
  secondaryLabel = "Cancelar",
  onSecondaryClick,
  primaryDisabled = false,
  /** Ancho máximo del diálogo (p. ej. "480px") para textos largos */
  dialogMaxWidth,
}) {
  const { tableColor } = useTableColor();
  const headerStyle = getModalHeaderStyle(tableColor);
  const primaryButtonStyle = getButtonStyle(tableColor);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e) => {
      if (e.key === "Escape") toggle();
    };
    document.body.classList.add("modal-open");
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.body.classList.remove("modal-open");
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, toggle]);

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) toggle();
  };

  const handlePrimary = (e) => {
    e.stopPropagation();
    if (onPrimaryClick) onPrimaryClick();
    else toggle();
  };

  const handleSecondary = () => {
    if (onSecondaryClick) onSecondaryClick();
    else toggle();
  };

  if (!isOpen) return null;

  const dialogStyle =
    dialogMaxWidth != null && String(dialogMaxWidth).trim() !== ""
      ? { ...DIALOG_STYLE_BASE, maxWidth: String(dialogMaxWidth).trim() }
      : DIALOG_STYLE_BASE;

  const primaryText = String(primaryLabel || "");
  const primaryEsGuardarTipo = /^Guardar|^Actualizar/i.test(primaryText);
  const muestraIconoPrimario = primaryEsGuardarTipo
    ? "save"
    : primaryText.trim()
      ? "check"
      : null;


  const modal = (
    <div
      className="modal fade show"
      style={WRAPPER_STYLE}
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
            <h5 className="modal-title mb-0 d-flex align-items-center" style={{ color: headerStyle.color, fontWeight: 600, flex: 1, fontSize: "1rem", lineHeight: 1.3 }}>
              {title}
            </h5>
            <button
              type="button"
              className="close d-flex align-items-center justify-content-center p-0"
              aria-label="Cerrar"
              onClick={toggle}
              style={{ color: headerStyle.color, marginLeft: "auto", fontSize: "1.25rem", lineHeight: 1 }}
            >
              <span aria-hidden="true">&times;</span>
            </button>
          </div>
          <div className="modal-body">{children}</div>
          <div
            className="modal-footer justify-content-end d-flex flex-wrap"
            style={{ gap: "0.75rem" }}
          >
            <Button
              type="button"
              variant="outline-danger"
              className="admin-btn-cancelar"
              onClick={(e) => {
                e.stopPropagation();
                handleSecondary();
              }}
            >
              <i className="fas fa-times mr-1" aria-hidden />
              {secondaryLabel}
            </Button>
            <Button
              type="button"
              variant="primary"
              className="btn-fill"
              onClick={handlePrimary}
              disabled={primaryDisabled}
              style={{
                backgroundColor: primaryButtonStyle.backgroundColor,
                borderColor: primaryButtonStyle.borderColor,
                color: primaryButtonStyle.color,
              }}
            >
              {muestraIconoPrimario === "save" ? (
                <i className="fas fa-save mr-1" aria-hidden />
              ) : muestraIconoPrimario === "check" ? (
                <i className="fas fa-check mr-1" aria-hidden />
              ) : null}
              {primaryLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

export default ConfirmModal;
