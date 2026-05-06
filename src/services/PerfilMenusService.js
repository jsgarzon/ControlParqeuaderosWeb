/** Permisos menú por perfil y conjunto: GET/PUT /api/PerfilMenus/... */
import { requestJson } from "config/apiClient";

const BASE = "/perfilMenus";

export async function getCatalogo() {
  return requestJson(`${BASE}/catalogo`);
}

/**
 * @param {number} idConjunto
 * @param {number} idPerfil
 */
export async function getAsignaciones(idConjunto, idPerfil) {
  return requestJson(`${BASE}/conjunto/${idConjunto}/perfil/${idPerfil}`);
}

/**
 * @param {number} idConjunto
 * @param {number} idPerfil
 * @param {Array<{ idMenu: number, puedeVer: boolean, puedeCrear: boolean, puedeEditar: boolean, puedeEliminar: boolean }>} filas
 */
export async function guardarAsignaciones(idConjunto, idPerfil, filas) {
  return requestJson(`${BASE}/conjunto/${idConjunto}/perfil/${idPerfil}`, {
    method: "PUT",
    body: JSON.stringify({ filas }),
  });
}
