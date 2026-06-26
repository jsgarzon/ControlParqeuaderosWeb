export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function validateEmail(value, { required = false } = {}) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) {
    if (required) {
      return { valid: false, value: trimmed, message: "El correo es obligatorio." };
    }
    return { valid: true, value: trimmed, message: null };
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return { valid: false, value: trimmed, message: "Ingrese un correo electrónico válido." };
  }
  return { valid: true, value: trimmed, message: null };
}
