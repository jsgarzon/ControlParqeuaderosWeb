import { requestJson } from "config/apiClient";

const BASE = "/SorteoAdmin";

export function listarConvocatorias() {
  return requestJson(`${BASE}/convocatorias`);
}

export function crearConvocatoria(payload) {
  return requestJson(`${BASE}/convocatorias`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function obtenerConvocatoria(idSorteoConvocatoria) {
  return requestJson(`${BASE}/convocatorias/${idSorteoConvocatoria}`);
}

export function actualizarConvocatoria(idSorteoConvocatoria, payload) {
  return requestJson(`${BASE}/convocatorias/${idSorteoConvocatoria}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function eliminarConvocatoria(idSorteoConvocatoria) {
  return requestJson(`${BASE}/convocatorias/${idSorteoConvocatoria}`, {
    method: "DELETE",
  });
}

export function obtenerVistaAsociadaConvocatoria(idSorteoConvocatoria) {
  return requestJson(`${BASE}/convocatorias/${idSorteoConvocatoria}/vista-asociada`);
}

export function listarInscripciones(idSorteoConvocatoria) {
  const q =
    idSorteoConvocatoria != null && idSorteoConvocatoria !== ""
      ? `?idSorteoConvocatoria=${encodeURIComponent(String(idSorteoConvocatoria))}`
      : "";
  return requestJson(`${BASE}/inscripciones${q}`);
}

export function obtenerInscripcion(idInscripcion) {
  return requestJson(`${BASE}/inscripciones/${idInscripcion}`);
}

/**
 * @param {object} payload - { codigoEstado?: string, observaciones?: string|null }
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

export function ejecutarSorteo(idSorteoConvocatoria, observaciones) {
  return requestJson(`${BASE}/ejecutar`, {
    method: "POST",
    body: JSON.stringify({
      idSorteoConvocatoria: Number(idSorteoConvocatoria),
      observaciones: observaciones || null,
    }),
  });
}

export function listarHistorial(take = 15) {
  return requestJson(`${BASE}/historial?take=${take}`);
}
