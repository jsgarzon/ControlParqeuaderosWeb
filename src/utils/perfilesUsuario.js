/**
 * El perfil «Residente» es exclusivo del portal/módulo de residentes; no se asigna en alta/edición de usuarios administrativos.
 */

export function esPerfilResidente(p) {
  const n = String(
    p?.nombrePerfil ?? p?.NombrePerfil ?? p?.nombre ?? p?.Nombre ?? ""
  )
    .trim()
    .toLowerCase();
  return n === "residente";
}

export function filtrarPerfilesParaUsuarios(perfiles) {
  if (!Array.isArray(perfiles)) return [];
  return perfiles.filter((p) => !esPerfilResidente(p));
}
