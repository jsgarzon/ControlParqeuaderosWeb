/**
 * Configuración de la URL base del API.
 * Se puede cambiar en .env con REACT_APP_API_URL (en desarrollo /api usa el proxy).
 */
const API_BASE_URL =
  process.env.REACT_APP_API_URL || "https://localhost:7281/api";

export { API_BASE_URL };
export default API_BASE_URL;
