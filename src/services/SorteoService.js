import { requestJson, requestJsonMultipart } from "config/apiClient";

const BASE = "/Sorteo";

export function listarApartamentos() {
  return requestJson(`${BASE}/apartamentos`);
}

/**
 * @param {number|undefined} [idApartamento] - Si se indica, devuelve la inscripción de ese apartamento; si no, la más reciente.
 */
export function obtenerMiInscripcion(idApartamento) {
  const q =
    idApartamento != null && idApartamento !== ""
      ? `?idApartamento=${encodeURIComponent(String(idApartamento))}`
      : "";
  return requestJson(`${BASE}/mi-inscripcion${q}`);
}

export function listarPublicaciones() {
  return requestJson(`${BASE}/publicaciones`);
}

export function listarTiposVehiculoSorteo() {
  return requestJson(`${BASE}/tipos-vehiculo`);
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
  idApartamento,
  idSorteoTipoVehiculo,
  placaVehiculo,
  soat,
  tecnomecanica,
  tarjetaPropiedad,
  documento,
  confirmarReemplazo = false
) {
  const fd = new FormData();
  fd.append("idApartamento", String(idApartamento));
  fd.append("confirmarReemplazo", confirmarReemplazo ? "true" : "false");
  fd.append("idSorteoTipoVehiculo", String(idSorteoTipoVehiculo));
  fd.append("placaVehiculo", placaVehiculo ?? "");
  fd.append("soat", soat);
  fd.append("tecnomecanica", tecnomecanica);
  fd.append("tarjetaPropiedad", tarjetaPropiedad);
  fd.append("documento", documento);
  return requestJsonMultipart(`${BASE}/inscripcion`, fd);
}
