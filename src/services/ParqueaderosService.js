/** Servicio API para Parqueaderos. GET/POST/PUT/DELETE /api/Parqueaderos. */
import {
  requestJson,
  requestBlob,
  requestJsonMultipart,
  getApiErrorMessage,
} from "config/apiClient";

const BASE = "/Parqueaderos";

export async function getAll() {
  return requestJson(BASE);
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

export async function downloadPlantillaXlsxBlob() {
  const res = await requestBlob(`${BASE}/plantilla`);
  if (!res.ok) {
    let msg = res.statusText || "Error al descargar plantilla";
    try {
      const body = JSON.parse(await res.text());
      msg = getApiErrorMessage(body, msg);
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  return res.blob();
}

export async function uploadCargaMasiva(file) {
  const fd = new FormData();
  fd.append("archivo", file);
  return requestJsonMultipart(`${BASE}/carga-masiva`, fd);
}
