import React, { useState } from "react";
import { FaWhatsapp, FaEnvelope } from "react-icons/fa";
import EnviarCorreoModal from "components/EnviarCorreoModal/EnviarCorreoModal";
import MessageModal from "components/MessageModal/MessageModal";
import * as ResidentesService from "services/ResidentesService";
import { abrirWhatsApp, telefonoParaWhatsApp } from "utils/telefonoWhatsApp";

/**
 * Iconos WhatsApp y correo para filas de residente (tabla residentes o apartamentos).
 */
function ResidenteContactoAcciones({
  idResidente,
  telefono,
  email,
  nombreDestinatario = "",
  onError,
}) {
  const [showCorreoModal, setShowCorreoModal] = useState(false);
  const [enviandoCorreo, setEnviandoCorreo] = useState(false);
  const [showExitoCorreo, setShowExitoCorreo] = useState(false);

  const tel = String(telefono ?? "").trim();
  const correo = String(email ?? "").trim();
  const whatsappHabilitado = Boolean(telefonoParaWhatsApp(tel));
  const correoHabilitado = Boolean(correo) && idResidente != null && idResidente !== "";

  const handleEnviarCorreo = async ({ asunto, cuerpo }) => {
    if (!correoHabilitado) return;
    setEnviandoCorreo(true);
    try {
      await ResidentesService.enviarCorreo(idResidente, { asunto, cuerpo });
      setShowCorreoModal(false);
      setShowExitoCorreo(true);
    } catch (err) {
      const msg = err.message || "No se pudo enviar el correo.";
      if (onError) onError(msg);
      throw err;
    } finally {
      setEnviandoCorreo(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn btn-sm btn-outline-success usuarios-btn-whatsapp"
        disabled={!whatsappHabilitado}
        onClick={() => abrirWhatsApp(tel)}
        title={
          whatsappHabilitado
            ? `Escribir por WhatsApp a ${tel}`
            : "Sin teléfono registrado"
        }
        aria-label={whatsappHabilitado ? "Abrir WhatsApp" : "WhatsApp no disponible"}
      >
        <FaWhatsapp size={14} aria-hidden />
      </button>
      <button
        type="button"
        className="btn btn-sm btn-outline-primary usuarios-btn-correo"
        disabled={!correoHabilitado}
        onClick={() => setShowCorreoModal(true)}
        title={
          correoHabilitado
            ? `Enviar correo a ${correo}`
            : "Sin correo registrado"
        }
        aria-label={correoHabilitado ? "Enviar correo" : "Correo no disponible"}
      >
        <FaEnvelope size={14} aria-hidden />
      </button>

      <EnviarCorreoModal
        isOpen={showCorreoModal}
        onClose={() => !enviandoCorreo && setShowCorreoModal(false)}
        destinatarioEmail={correo}
        destinatarioNombre={nombreDestinatario}
        onEnviar={handleEnviarCorreo}
        enviando={enviandoCorreo}
      />

      <MessageModal
        isOpen={showExitoCorreo}
        onClose={() => setShowExitoCorreo(false)}
        title="Correo enviado"
        buttonLabel="Aceptar"
        titleColor="#155724"
      >
        El correo se envió correctamente.
      </MessageModal>
    </>
  );
}

export default ResidenteContactoAcciones;
