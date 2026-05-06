/** API ConfiguracionesCobroParqueadero. GET/POST/PUT/DELETE /api/ConfiguracionesCobroParqueadero. */
import { requestJson } from "config/apiClient";

const BASE = "/ConfiguracionesCobroParqueadero";

export async function getAll() {
  return requestJson(BASE);
}

export async function getById(id) {
  return requestJson(`${BASE}/${id}`);
}

export async function getByConjuntoYTipo(idConjunto, idTipoCobro) {
  return requestJson(`${BASE}/por-conjunto-tipo/${idConjunto}/${idTipoCobro}`);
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
