/** Servicio API para Barrios. Respuestas con envelope { success, data, message, errors }. */
import { requestJson } from "config/apiClient";

const BASE = "/barrios";

export async function getAll() {
  return requestJson(BASE);
}

/** Lista completa de barrios para asignar al conjunto (admin de conjunto o super admin). */
export async function getAllParaSelectorConjunto() {
  return requestJson(`${BASE}/selector`);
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
