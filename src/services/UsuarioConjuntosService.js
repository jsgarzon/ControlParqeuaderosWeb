/** Servicio API para UsuarioConjuntos. Respuestas con envelope { success, data, message, errors }. */
import API_BASE_URL from "config/api";
import { requestJson, parseEnvelopeResponse } from "config/apiClient";

const BASE = "/usuarioConjuntos";

/**
 * Normaliza la respuesta del preview de login (objeto o lista de asignaciones).
 * Cada ítem incluye idPerfil / nombrePerfil de esa asignación usuario–conjunto (no el del usuario en general).
 * @returns {{ idPerfil: number|null, esSuperadmin: boolean, conjuntos: Array<object> }}
 */
function mapRowLogin(row) {
  const idPerfilRow = row.idPerfil ?? row.IdPerfil ?? null;
  return {
    idConjunto: Number(row.idConjunto ?? row.IdConjunto ?? 0),
    nombreConjunto:
      row.nombreConjunto ??
      row.NombreConjunto ??
      row.nombre ??
      row.Nombre ??
      "",
    idUsuarioConjunto:
      row.idUsuarioConjunto ?? row.IdUsuarioConjunto ?? row.id ?? row.Id,
    idPerfil: idPerfilRow != null ? Number(idPerfilRow) : null,
    nombrePerfil:
      row.nombrePerfil ??
      row.NombrePerfil ??
      row.perfil?.nombre ??
      row.Perfil?.Nombre ??
      "",
  };
}

export function normalizeConjuntosAlLogin(data) {
  if (data == null) {
    return { idPerfil: null, esSuperadmin: false, conjuntos: [] };
  }
  if (Array.isArray(data)) {
    const conjuntos = data.map((row) => mapRowLogin(row));
    const idPerfilTop =
      data[0]?.idPerfilUsuario ??
      data[0]?.IdPerfilUsuario ??
      data[0]?.idPerfil ??
      data[0]?.IdPerfil ??
      null;
    const idP = idPerfilTop != null ? Number(idPerfilTop) : null;
    const esSuper =
      data[0]?.esSuperadmin === true ||
      data[0]?.EsSuperadmin === true ||
      idP === 1;
    return {
      idPerfil: idP,
      esSuperadmin: esSuper,
      conjuntos,
    };
  }
  const idPerfilRaw = data.idPerfil ?? data.IdPerfil ?? null;
  const idP = idPerfilRaw != null ? Number(idPerfilRaw) : null;
  const esSuperApi =
    data.esSuperadmin === true ||
    data.EsSuperadmin === true ||
    idP === 1;
  const rawList = data.conjuntos ?? data.Conjuntos ?? data.items ?? data.data ?? [];
  const list = Array.isArray(rawList) ? rawList : [];
  const conjuntos = list.map((row) => mapRowLogin(row));
  return {
    idPerfil: idP,
    esSuperadmin: esSuperApi,
    conjuntos,
  };
}

/**
 * GET público (sin token): conjuntos del usuario para el login.
 * Debe existir en el API, p. ej. GET /api/UsuarioConjuntos/al-login/{nombreUsuario}
 */
export async function getConjuntosAlLogin(nombreUsuario) {
  const u = String(nombreUsuario || "").trim();
  if (!u) {
    return { idPerfil: null, esSuperadmin: false, conjuntos: [] };
  }
  const res = await fetch(
    `${API_BASE_URL}/usuarioConjuntos/al-login/${encodeURIComponent(u)}`,
    { headers: { "Content-Type": "application/json" } }
  );
  const data = await parseEnvelopeResponse(res);
  return normalizeConjuntosAlLogin(data);
}

/** Cuerpo esperado por POST /api/UsuarioConjuntos */
export function buildPayload(idUsuario, idConjunto, idPerfil, activo = true) {
  return {
    idUsuario: Number(idUsuario),
    idConjunto: Number(idConjunto),
    idPerfil: Number(idPerfil),
    activo: activo !== false,
  };
}

export async function getAll() {
  return requestJson(BASE);
}

/** GET /api/UsuarioConjuntos/usuario/{idUsuario} */
export async function getByUsuario(idUsuario) {
  return requestJson(`${BASE}/usuario/${idUsuario}`);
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

/** PUT /api/UsuarioConjuntos/{idUsuario}/{idConjunto} — clave compuesta (no idUsuarioConjunto). */
export async function update(idUsuario, idConjunto, data) {
  return requestJson(`${BASE}/${idUsuario}/${idConjunto}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

/** DELETE /api/UsuarioConjuntos/{idUsuario}/{idConjunto} */
export async function remove(idUsuario, idConjunto) {
  return requestJson(`${BASE}/${idUsuario}/${idConjunto}`, { method: "DELETE" });
}
