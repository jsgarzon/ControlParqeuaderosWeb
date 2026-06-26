/**
 * Autenticación JWT: constantes y funciones para token y usuario en localStorage.
 */

export const AUTH_KEY = "reporteador_mp_logged";
export const TOKEN_KEY = "token";
export const USUARIO_KEY = "usuario";
/** Conjunto elegido en login (no aplica si idPerfil === 1 administrador global). */
export const CONJUNTO_SESION_KEY = "conjuntoSesion";
/** Superadmin (perfil 1): conjunto elegido en la barra para actuar como admin de ese conjunto. */
export const SUPERADMIN_ALCANCE_KEY = "superadminAlcanceConjunto";

/** Obtiene el token guardado. */
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

/** Obtiene el objeto usuario guardado (parseado desde JSON). */
export function getUsuario() {
  try {
    const raw = localStorage.getItem(USUARIO_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Payload JWT (sin verificar firma). Refuerzo cuando el objeto usuario no incluye superadmin. */
function getJwtPayload() {
  try {
    const token = getToken();
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const pad = base64.length % 4;
    const padded = pad ? base64 + "=".repeat(4 - pad) : base64;
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function jwtClaimsSuperAdmin() {
  const p = getJwtPayload();
  return p != null && String(p.super_admin ?? "").toLowerCase() === "true";
}

/**
 * Datos del conjunto activo en sesión (o null si administrador global sin filtro).
 * Incluye idPerfil / nombrePerfil de la asignación usuario–conjunto elegida en login.
 */
export function getConjuntoSesion() {
  try {
    const raw = localStorage.getItem(CONJUNTO_SESION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Cuenta súper administrador: flag en BD (superadmin) o legado perfil id 1. */
export function esSuperAdminCuenta() {
  const u = getUsuario();
  if (u?.superadmin === true || u?.Superadmin === true) return true;
  if (jwtClaimsSuperAdmin()) return true;
  const id = Number(
    u?.idPerfil ?? u?.IdPerfil ?? u?.perfil?.idPerfil ?? u?.Perfil?.IdPerfil ?? 0
  );
  return id === 1;
}

/**
 * Súper administrador por bit en usuario o claim JWT (no incluye legado id perfil 1).
 * Selector de alcance en navbar y almacenamiento de alcance súper admin.
 */
export function esSuperadminMarcadoEnCuenta() {
  const u = getUsuario();
  if (u?.superadmin === true || u?.Superadmin === true) return true;
  return jwtClaimsSuperAdmin();
}

/** Alcance opcional del superadmin (selector en navbar). No usar para login de admin de conjunto. */
export function getSuperadminAlcanceConjunto() {
  if (!esSuperadminMarcadoEnCuenta()) return null;
  try {
    const raw = localStorage.getItem(SUPERADMIN_ALCANCE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSuperadminAlcanceConjunto(conjunto) {
  if (conjunto == null) {
    localStorage.removeItem(SUPERADMIN_ALCANCE_KEY);
    return;
  }
  localStorage.setItem(SUPERADMIN_ALCANCE_KEY, JSON.stringify(conjunto));
}

/**
 * Conjunto de sesión de login o, para superadmin, el elegido en la barra.
 * Usar para filtros y etiquetas como «admin de conjunto».
 */
export function getConjuntoAlcance() {
  const login = getConjuntoSesion();
  if (login != null) return login;
  return getSuperadminAlcanceConjunto();
}

/** Valor del header HTTP X-Conjunto-Alcance (solo superadmin con conjunto elegido en barra). */
export function getSuperadminAlcanceHeaderValue() {
  const sup = getSuperadminAlcanceConjunto();
  if (sup == null) return null;
  const id = sup.idConjunto ?? sup.IdConjunto;
  if (id == null || id === "") return null;
  const n = Number(id);
  return Number.isFinite(n) && n > 0 ? String(n) : null;
}

/** Sesión JWT de portal residente (claim cuenta=residente en token; datos en usuario guardado). */
export function esResidente() {
  const u = getUsuario();
  if (u?.esResidente === true || u?.EsResidente === true) return true;
  if (u?.idResidente != null && Number(u.idResidente) > 0) return true;
  if (u?.IdResidente != null && Number(u.IdResidente) > 0) return true;
  const jwt = getJwtPayload();
  if (String(jwt?.cuenta ?? "").toLowerCase() === "residente") return true;
  if (jwt?.id_residente != null && Number(jwt.id_residente) > 0) return true;
  return false;
}

export function isAdministrador() {
  const u = getUsuario();
  if (u?.superadmin === true || u?.Superadmin === true) return true;
  if (jwtClaimsSuperAdmin()) return true;
  const id = Number(
    u?.idPerfil ?? u?.IdPerfil ?? u?.perfil?.idPerfil ?? u?.Perfil?.IdPerfil ?? 0
  );
  if (id === 1) return true;
  const nombrePerfil =
    (u && (u.nombrePerfil || u.NombrePerfil || u.perfil?.nombre || u.Perfil?.Nombre)) || "";
  return /administrador/i.test(String(nombrePerfil));
}

/**
 * Modo «solo superadmin global»: cuenta súper admin (bit o perfil 1 legado), sin conjunto en login ni alcance en barra.
 */
export function isAdministradorPerfil1() {
  if (!esSuperAdminCuenta()) return false;
  if (getConjuntoSesion() != null) return false;
  return getSuperadminAlcanceConjunto() == null;
}

/** Perfil efectivo en el conjunto seleccionado (login o alcance superadmin), o null. */
export function getPerfilConjuntoSesion() {
  const c = getConjuntoAlcance();
  if (!c) return null;
  const idPerfil = c.idPerfil ?? c.IdPerfil ?? null;
  const nombrePerfil = c.nombrePerfil ?? c.NombrePerfil ?? "";
  if (idPerfil == null && !nombrePerfil) return null;
  return { idPerfil: idPerfil != null ? Number(idPerfil) : null, nombrePerfil };
}

export function setConjuntoSesion(conjunto) {
  if (conjunto == null) {
    localStorage.removeItem(CONJUNTO_SESION_KEY);
    return;
  }
  localStorage.setItem(CONJUNTO_SESION_KEY, JSON.stringify(conjunto));
}

/** Indica si hay sesión activa (token y flag de login). */
export function isLoggedIn() {
  return localStorage.getItem(AUTH_KEY) === "true" && !!getToken();
}

/**
 * Guarda sesión tras login correcto.
 * @param {string} token - JWT devuelto por el API
 * @param {object} usuario - Datos del usuario (opcional)
 */
export function setSession(token, usuario) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USUARIO_KEY, JSON.stringify(usuario || {}));
  localStorage.setItem(AUTH_KEY, "true");
}

/**
 * Cierra sesión: borra token, usuario y flag. Opcionalmente redirige a /login.
 * @param {boolean} redirect - Si true, redirige a /login (por defecto true)
 */
export function clearSession(redirect = true) {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USUARIO_KEY);
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(CONJUNTO_SESION_KEY);
  localStorage.removeItem(SUPERADMIN_ALCANCE_KEY);
  if (redirect) {
    window.location.href = "/login";
  }
}
