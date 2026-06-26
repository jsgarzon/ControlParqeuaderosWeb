import { requestJson, requestJsonMultipart } from "config/apiClient";

const BASE = "/Sorteo";

export function listarApartamentos() {
  return requestJson(`${BASE}/apartamentos`);
}

/**
 * @param {number|undefined} idApartamento
 * @param {number|undefined} idSorteoConvocatoria
 */
export function obtenerMiInscripcion(idApartamento, idSorteoConvocatoria) {
  const params = new URLSearchParams();
  if (idApartamento != null && idApartamento !== "") {
    params.set("idApartamento", String(idApartamento));
  }
  if (idSorteoConvocatoria != null && idSorteoConvocatoria !== "") {
    params.set("idSorteoConvocatoria", String(idSorteoConvocatoria));
  }
  const q = params.toString() ? `?${params.toString()}` : "";
  return requestJson(`${BASE}/mi-inscripcion${q}`);
}

export function listarPublicaciones() {
  return requestJson(`${BASE}/publicaciones`);
}

export function listarTiposVehiculoSorteo() {
  return requestJson(`${BASE}/tipos-vehiculo`);
}

export function listarConvocatoriasAbiertas() {
  return requestJson(`${BASE}/convocatorias-abiertas`);
}

export function obtenerContextoInscripcion() {
  return requestJson(`${BASE}/contexto-inscripcion`);
}

export function listarMisInscripciones() {
  return requestJson(`${BASE}/mis-inscripciones`);
}

/**
 * @param {number} idApartamento
 * @param {number} idSorteoTipoVehiculo
 * @param {string} placaVehiculo
 * @param {File} soat
 * @param {File} tecnomecanica
 * @param {File} tarjetaPropiedad
 * @param {File} documento
 */
export function enviarInscripcion(
  idSorteoConvocatoria,
  idApartamento,
  idSorteoTipoVehiculo,
  placaVehiculo,
  esDiscapacitado,
  soat,
  tecnomecanica,
  tarjetaPropiedad,
  documento,
  confirmarReemplazo = false
) {
  const fd = new FormData();
  fd.append("idSorteoConvocatoria", String(idSorteoConvocatoria));
  fd.append("idApartamento", String(idApartamento));
  fd.append("confirmarReemplazo", confirmarReemplazo ? "true" : "false");
  fd.append("idSorteoTipoVehiculo", String(idSorteoTipoVehiculo));
  fd.append("placaVehiculo", placaVehiculo ?? "");
  fd.append("esDiscapacitado", esDiscapacitado ? "true" : "false");
  fd.append("soat", soat);
  fd.append("tecnomecanica", tecnomecanica);
  fd.append("tarjetaPropiedad", tarjetaPropiedad);
  fd.append("documento", documento);
  return requestJsonMultipart(`${BASE}/inscripcion`, fd);
}
