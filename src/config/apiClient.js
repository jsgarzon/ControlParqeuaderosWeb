/**
 * Cliente HTTP para llamadas al API.
 * Añade automáticamente el header Authorization: Bearer <token> y maneja 401.
 * Formato de respuesta del API: { success, data, message, errors }.
 */
import API_BASE_URL from "config/api";
import { getToken, clearSession, getSuperadminAlcanceHeaderValue } from "config/auth";

export function buildAuthHeaders(extra = {}) {
  const headers = { ...extra };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const alcance = getSuperadminAlcanceHeaderValue();
  if (alcance) {
    headers["X-Conjunto-Alcance"] = alcance;
  }
  return headers;
}

const DEFAULT_ERROR_MESSAGE = "Error en la solicitud";

function mensajeRespuestaNoJson(res, text) {
  const snippet = (text || "").trim();
  if (res.status === 401) return "No autorizado. Inicie sesión nuevamente.";
  if (res.status === 403) return "No tiene permiso para realizar esta acción.";
  if (res.status === 404) return "El recurso solicitado no fue encontrado.";
  if (res.status >= 500) {
    return "Error interno del servidor. Verifique que la API esté en ejecución e intente de nuevo.";
  }
  if (/^Microsoft\./i.test(snippet) || snippet.startsWith("<")) {
    return "La respuesta del servidor no es válida. Contacte al administrador del sistema.";
  }
  if (snippet.length > 160) {
    return `Respuesta inesperada del servidor (${res.status}).`;
  }
  return snippet || `Error en la solicitud (${res.status}).`;
}

/**
 * Parsea el cuerpo de la respuesta como JSON. Cuerpo vacío devuelve {}.
 * @param {Response} res
 * @returns {Promise<object>}
 */
async function parseBody(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(mensajeRespuestaNoJson(res, text));
  }
}

/**
 * Extrae el mensaje de error del envelope del API.
 * @param {object} body - Cuerpo parseado
 * @param {string} fallback - Mensaje si no hay message en el envelope
 * @returns {string}
 */
export function getApiErrorMessage(body, fallback = DEFAULT_ERROR_MESSAGE) {
  if (body && typeof body.message === "string" && body.message.trim()) {
    return body.message.trim();
  }
  if (body?.errors && Array.isArray(body.errors) && body.errors.length > 0) {
    return body.errors.filter(Boolean).join(" ");
  }
  return fallback;
}

/**
 * Si el cuerpo tiene formato envelope con success: false, lanza Error con message.
 * Si success: true, devuelve data (o body si no es envelope).
 * @param {object} body - Cuerpo parseado
 * @param {Response} res - Response (para fallback de statusText)
 * @returns {*} data del envelope o body
 */
function unwrapEnvelope(body, res) {
  if (body && typeof body.success === "boolean") {
    if (!body.success) {
      throw new Error(getApiErrorMessage(body, res?.statusText || DEFAULT_ERROR_MESSAGE));
    }
    return body.data;
  }
  return body;
}

/**
 * Realiza una petición fetch al API con token JWT.
 * - Añade Bearer token si existe.
 * - Si el servidor responde 401 (y no es validar), limpia sesión y redirige a login.
 * @param {string} path - Ruta relativa al API (ej: /apartamentos)
 * @param {RequestInit} options - Opciones de fetch (method, body, etc.)
 * @returns {Promise<Response>}
 */
export async function request(path, options = {}) {
  const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
  const headers = buildAuthHeaders({
    "Content-Type": "application/json",
    ...options.headers,
  });

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (res.status === 401 && !path.includes("validar")) {
    clearSession(true);
    throw new Error("No autorizado");
  }

  return res;
}

/**
 * Petición al API que interpreta el envelope { success, data, message, errors }.
 * - Si success === true: resuelve con data.
 * - Si success === false o res.ok === false: lanza Error con message (para mostrar en modal).
 * Reutilizable en todos los servicios.
 * @param {string} path - Ruta relativa al API
 * @param {RequestInit} options - method, body, etc.
 * @returns {Promise<*>} data del envelope
 */
export async function requestJson(path, options = {}) {
  const res = await request(path, options);
  const body = await parseBody(res);

  if (!res.ok) {
    throw new Error(getApiErrorMessage(body, res.statusText || DEFAULT_ERROR_MESSAGE));
  }

  return unwrapEnvelope(body, res);
}

/**
 * Parsea una respuesta fetch (sin token) con formato envelope.
 * Útil para login/validar. Si success false o !res.ok lanza Error con message.
 * @param {Response} res
 * @returns {Promise<*>} data del envelope
 */
export async function parseEnvelopeResponse(res) {
  const body = await parseBody(res);

  if (!res.ok) {
    throw new Error(getApiErrorMessage(body, res.statusText || DEFAULT_ERROR_MESSAGE));
  }

  return unwrapEnvelope(body, res);
}

/**
 * GET u otra petición sin forzar Content-Type (p. ej. descarga Excel).
 */
export async function requestBlob(path, options = {}) {
  const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
  const headers = buildAuthHeaders({ ...options.headers });
  const res = await fetch(url, {
    ...options,
    headers,
  });
  if (res.status === 401 && !path.includes("validar")) {
    clearSession(true);
    throw new Error("No autorizado");
  }
  return res;
}

/**
 * POST multipart/form-data; respuesta JSON con envelope estándar.
 */
export async function requestJsonMultipart(path, formData) {
  const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
  const headers = buildAuthHeaders({});
  const res = await fetch(url, {
    method: "POST",
    body: formData,
    headers,
  });

  if (res.status === 401 && !path.includes("validar")) {
    clearSession(true);
    throw new Error("No autorizado");
  }

  const body = await parseBody(res);

  if (!res.ok) {
    throw new Error(getApiErrorMessage(body, res.statusText || DEFAULT_ERROR_MESSAGE));
  }

  return unwrapEnvelope(body, res);
}
