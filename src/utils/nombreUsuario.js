export const MAX_NOMBRE_USUARIO = 15;

/** Elimina espacios y limita a 15 caracteres. */
export function sanitizeNombreUsuario(value) {
  if (value == null) return "";
  return String(value).replace(/\s/g, "").slice(0, MAX_NOMBRE_USUARIO);
}

export function validateNombreUsuario(value) {
  const sanitized = sanitizeNombreUsuario(value);
  if (!sanitized) {
    return {
      valid: false,
      value: sanitized,
      message: "El usuario es obligatorio.",
    };
  }
  if (sanitized.length > MAX_NOMBRE_USUARIO) {
    return {
      valid: false,
      value: sanitized,
      message: `El usuario no puede superar ${MAX_NOMBRE_USUARIO} caracteres.`,
    };
  }
  return { valid: true, value: sanitized, message: null };
}
