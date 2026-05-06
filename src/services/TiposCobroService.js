/** Servicio API para Tipos de Cobro (TiposCobroParqueadero). GET/POST/PUT/DELETE /api/TiposCobroParqueadero. */
import { requestJson } from "config/apiClient";

const BASE = "/TiposCobroParqueadero";

export async function getAll() {
  return requestJson(BASE);
}

export async function getByConjunto(idConjunto) {
  return requestJson(`${BASE}/por-conjunto/${idConjunto}`);
}

export async function getById(id) {
  return requestJson(`${BASE}/${id}`);
}

export async function create(data) {
  return requestJson(BASE, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function update(id, data) {
  return requestJson(`${BASE}/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function remove(id) {
  return requestJson(`${BASE}/${id}`, { method: "DELETE" });
}
