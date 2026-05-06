/** Menú lateral: GET /api/Menu/sidebar (JWT). */
import { requestJson } from "config/apiClient";

const BASE = "/menu";

export async function getSidebar() {
  return requestJson(`${BASE}/sidebar`);
}

export async function getAdminCatalogo() {
  return requestJson(`${BASE}/admin/catalogo`);
}

export async function crearMenuItem(data) {
  return requestJson(`${BASE}/admin`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function actualizarMenuItem(idMenu, data) {
  return requestJson(`${BASE}/admin/${idMenu}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function eliminarMenuItem(idMenu) {
  return requestJson(`${BASE}/admin/${idMenu}`, {
    method: "DELETE",
  });
}

function normalizeItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const hijosRaw = raw.hijos ?? raw.Hijos ?? [];
  return {
    idMenu: raw.idMenu ?? raw.IdMenu,
    nombre: raw.nombre ?? raw.Nombre ?? "",
    icono: raw.icono ?? raw.Icono ?? "",
    ruta: raw.ruta ?? raw.Ruta ?? "",
    esGrupo: Boolean(raw.esGrupo ?? raw.EsGrupo),
    requiereAdmin: Boolean(raw.requiereAdmin ?? raw.RequiereAdmin),
    hijos: Array.isArray(hijosRaw) ? hijosRaw.map(normalizeItem).filter(Boolean) : [],
  };
}

/** Normaliza respuesta del API (.NET camelCase o PascalCase). */
export function normalizeSidebarTree(data) {
  const arr = Array.isArray(data) ? data : [];
  return arr.map(normalizeItem).filter(Boolean);
}

/**
 * Rutas permitidas según el árbol de menú (mismo orden visual: raíz y luego hijos).
 * Sirve para validar la URL actual frente a permisos de perfil (perfil_menu).
 */
export function collectRutasPermitidasDesdeMenu(menuTree) {
  const out = [];
  const walk = (nodes) => {
    if (!Array.isArray(nodes)) return;
    for (const n of nodes) {
      if (n.ruta) out.push(n.ruta);
      if (n.hijos?.length) walk(n.hijos);
    }
  };
  walk(menuTree);
  return out;
}

/**
 * Indica si pathname está cubierto por alguna ruta del menú (igual o subruta).
 * Ej.: /admin/usuarios/nuevo con permiso en /admin/usuarios.
 */
export function isRutaPermitida(pathname, rutas) {
  if (!pathname || !Array.isArray(rutas) || rutas.length === 0) return false;
  const p = pathname.split("?")[0].replace(/\/$/, "") || pathname;
  return rutas.some((r) => {
    if (!r) return false;
    const base = String(r).replace(/\/$/, "");
    return p === base || p.startsWith(`${base}/`);
  });
}

/** Ruta por defecto al entrar a /admin (dashboard si está permitido, si no la primera del menú). */
export function defaultAdminHomePath(
  rutas,
  preferDashboard = true,
  preferResidentHome = false
) {
  if (preferResidentHome) return "/admin/residentes/form";
  if (!Array.isArray(rutas) || rutas.length === 0) return "/admin/dashboard";
  if (preferDashboard && rutas.includes("/admin/dashboard")) return "/admin/dashboard";
  return rutas[0];
}
