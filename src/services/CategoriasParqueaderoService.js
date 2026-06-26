/** Servicio API catálogo de categorías de parqueadero. GET /api/CategoriasParqueadero */
import { requestJson } from "config/apiClient";

const BASE = "/CategoriasParqueadero";

export async function getAll() {
  return requestJson(BASE);
}

export async function getById(id) {
  return requestJson(`${BASE}/${id}`);
}
