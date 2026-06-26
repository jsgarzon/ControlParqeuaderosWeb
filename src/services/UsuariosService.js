/**
 * Servicio de usuarios: login (validar) y CRUD.
 * validar es público; el resto usa apiClient con token Bearer.
 * Todas las respuestas usan envelope { success, data, message, errors }.
 */
import API_BASE_URL from "config/api";
import { requestJson, parseEnvelopeResponse } from "config/apiClient";

const BASE = "/usuarios";
const VALIDAR_URL = `${API_BASE_URL}/Usuarios/validar`;

/**
 * Login: valida usuario y contraseña en el API (sin token).
 * El backend espera ValidarUsuarioDto: Usuario, Password y opcional IdConjunto (PascalCase).
 * Si el usuario no es super administrador (perfil global 1), debe enviarse IdConjunto del conjunto elegido.
 * @param {string} usuario
 * @param {string} password
 * @param {number|undefined} [idConjunto] - Obligatorio para usuarios con alcance por conjunto.
 * @returns {Promise<{ token: string, usuario: object }>}
 */
export async function validar(usuario, password, idConjunto) {
  const payload = { Usuario: usuario, Password: password };
  const idC = idConjunto != null ? Number(idConjunto) : NaN;
  if (Number.isFinite(idC) && idC > 0) {
    payload.IdConjunto = idC;
  }
  const res = await fetch(VALIDAR_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseEnvelopeResponse(res);
  return {
    token: data?.Token ?? data?.token ?? "",
    usuario: data?.Usuario ?? data?.usuario ?? data,
  };
}

/** Lista todos los usuarios (requiere token). */
export async function getAll() {
  return requestJson(BASE);
}

/** Obtiene un usuario por id. */
export async function getById(id) {
  return requestJson(`${BASE}/${id}`);
}

/** Crea un usuario (payload PascalCase: Nombres, ConjuntosPerfiles, Superadmin, …). */
export async function create(data) {
  return requestJson(BASE, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/** Actualiza un usuario. PUT /api/Usuarios/{id}. */
export async function update(id, data) {
  const payload = {
    Nombres: data.nombres ?? data.Nombres,
    Apellidos: data.apellidos ?? data.Apellidos,
    NombreUsuario: data.nombreUsuario ?? data.NombreUsuario,
    Password: data.password ?? data.Password ?? "",
    Rol: data.rol ?? data.Rol,
    Email: data.email ?? data.Email,
    Telefono: data.telefono ?? data.Telefono,
    AcercaDeMi: data.acercaDeMi ?? data.AcercaDeMi,
  };
  const s = data.superadmin ?? data.Superadmin;
  if (s !== undefined && s !== null) payload.Superadmin = s;
  const cp = data.conjuntosPerfiles ?? data.ConjuntosPerfiles;
  if (cp !== undefined) payload.ConjuntosPerfiles = cp;

  return requestJson(`${BASE}/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/** Elimina un usuario. */
export async function remove(id) {
  return requestJson(`${BASE}/${id}`, { method: "DELETE" });
}

/** Guarda el color de la tabla del usuario. PATCH /api/Usuarios/{id}/color */
export async function saveColor(idUsuario, color) {
  return requestJson(`${BASE}/${idUsuario}/color`, {
    method: "PATCH",
    body: JSON.stringify({ Color: color, color: color }),
  });
}

function boolExiste(data) {
  return data?.existe === true || data?.Existe === true;
}

/** GET /api/Usuarios/existe-nombre-usuario */
export async function existeNombreUsuario(nombre, idExcluir) {
  const params = new URLSearchParams({ nombre: String(nombre ?? "").trim() });
  if (idExcluir != null && idExcluir !== "") {
    params.set("idExcluir", String(idExcluir));
  }
  const data = await requestJson(`${BASE}/existe-nombre-usuario?${params.toString()}`);
  return boolExiste(data);
}

/** GET /api/Usuarios/existe-correo */
export async function existeCorreo(email, idExcluir) {
  const params = new URLSearchParams({ email: String(email ?? "").trim() });
  if (idExcluir != null && idExcluir !== "") {
    params.set("idExcluir", String(idExcluir));
  }
  const data = await requestJson(`${BASE}/existe-correo?${params.toString()}`);
  return boolExiste(data);
}
