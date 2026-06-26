/** Servicio API para Residentes. Respuestas con envelope { success, data, message, errors }. */
import API_BASE_URL from "config/api";
import {
  requestJson,
  requestBlob,
  requestJsonMultipart,
  getApiErrorMessage,
  parseEnvelopeResponse,
} from "config/apiClient";

const BASE = "/Residentes";

/**
 * Preview conjuntos donde el correo coincide con residente portal (público).
 * @returns {Promise<Array<{ idConjunto: number, nombreConjunto: string }>>}
 */
export async function getConjuntosPorCorreo(correo) {
  const c = String(correo || "").trim();
  if (!c) return [];
  const qs = new URLSearchParams({ correo: c });
  const res = await fetch(`${API_BASE_URL}/Residentes/conjuntos-por-correo?${qs}`, {
    headers: { "Content-Type": "application/json" },
  });
  const data = await parseEnvelopeResponse(res);
  const list = Array.isArray(data) ? data : [];
  return list.map((row) => ({
    idConjunto: Number(row.idConjunto ?? row.IdConjunto ?? 0),
    nombreConjunto:
      row.nombreConjunto ?? row.NombreConjunto ?? row.nombre ?? row.Nombre ?? "",
  }));
}

/**
 * Login portal residentes (conjunto + correo + contraseña).
 * @returns {Promise<{ token: string, usuario: object }>}
 */
export async function validarPortal(correo, password, idConjunto) {
  const res = await fetch(`${API_BASE_URL}/Residentes/validar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      IdConjunto: Number(idConjunto),
      Email: String(correo || "").trim(),
      Password: password,
    }),
  });
  const data = await parseEnvelopeResponse(res);
  return {
    token: data?.Token ?? data?.token ?? "",
    usuario: data?.Usuario ?? data?.usuario ?? data,
  };
}

/** Perfil propio cuando la sesión es residente JWT. */
export async function getMiPerfil() {
  return requestJson(`${BASE}/mi-perfil`);
}

export async function updateMiPerfil(body) {
  return requestJson(`${BASE}/mi-perfil`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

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

/** POST /api/Residentes/{id}/enviar-correo */
export async function enviarCorreo(id, { asunto, cuerpo }) {
  return requestJson(`${BASE}/${id}/enviar-correo`, {
    method: "POST",
    body: JSON.stringify({
      Asunto: asunto,
      Cuerpo: cuerpo,
    }),
  });
}

/** Descarga plantilla Excel .xlsx (columnas según rol en el servidor). */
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

/** Sube archivo .xlsx; devuelve data = ResidenteCargaMasivaResultadoDto. */
export async function uploadCargaMasiva(file) {
  const fd = new FormData();
  fd.append("archivo", file);
  return requestJsonMultipart(`${BASE}/carga-masiva`, fd);
}
