/**
 * Modal reutilizable para mostrar el mensaje de error del API (success: false).
 * Usar en catch: setApiError(err.message) y <ApiErrorModal message={apiError} onClose={() => setApiError(null)} />
 */
import React from "react";
import MessageModal from "components/MessageModal/MessageModal";

const ERROR_TITLE = "Error";
const ERROR_TITLE_COLOR = "#721c24";

function ApiErrorModal({ message, onClose }) {
  if (!message) return null;

  return (
    <MessageModal
      isOpen={!!message}
      onClose={onClose}
      title={ERROR_TITLE}
      titleColor={ERROR_TITLE_COLOR}
      buttonLabel="Aceptar"
      closeOnlyWithButton
    >
      {message}
    </MessageModal>
  );
}

export default ApiErrorModal;
