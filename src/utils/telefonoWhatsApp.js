/** Dígitos E.164 para wa.me; números locales de 10 dígitos (Colombia) reciben prefijo 57. */
export function telefonoParaWhatsApp(telefono) {
  if (!telefono) return null;
  let digits = String(telefono).replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 10) digits = `57${digits}`;
  return digits;
}

export function abrirWhatsApp(telefono) {
  const num = telefonoParaWhatsApp(telefono);
  if (!num) return;
  window.open(`https://wa.me/${num}`, "_blank", "noopener,noreferrer");
}
