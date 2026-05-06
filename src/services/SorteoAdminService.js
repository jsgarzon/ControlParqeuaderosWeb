import { requestJson } from "config/apiClient";

const BASE = "/SorteoAdmin";

export function listarInscripciones() {
  return requestJson(`${BASE}/inscripciones`);
}

export function obtenerInscripcion(idInscripcion) {
  return requestJson(`${BASE}/inscripciones/${idInscripcion}`);
}

/**
 * @param {object} payload - { codigoEstado?: string, observaciones?: string|null }
 * codigoEstado vacío = no cambiar estado; omitir observaciones = no cambiar comentario guardado.
 */
export function cambiarEstadoInscripcion(idInscripcion, payload) {
  const body = {};
  if (payload.codigoEstado != null && String(payload.codigoEstado).trim() !== "") {
    body.codigoEstado = String(payload.codigoEstado).trim();
  }
  if ("observaciones" in payload) {
    body.observaciones =
      payload.observaciones == null ? null : String(payload.observaciones);
  }
  return requestJson(`${BASE}/inscripciones/${idInscripcion}/estado`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function ejecutarSorteo(observaciones) {
  return requestJson(`${BASE}/ejecutar`, {
    method: "POST",
    body: JSON.stringify({ observaciones: observaciones || null }),
  });
}

export function listarHistorial(take = 15) {
  return requestJson(`${BASE}/historial?take=${take}`);
}
