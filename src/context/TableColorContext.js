/**
 * Contexto para el color de la tabla de Usuarios.
 * Se carga desde los datos del usuario al iniciar sesión; la paleta lo actualiza y persiste en el API.
 */
import React, { createContext, useContext, useState, useEffect } from "react";
import { getUsuario, getToken, setSession } from "config/auth";
import * as UsuariosService from "services/UsuariosService";

const STORAGE_KEY = "usuarios_tabla_color";
const DEFAULT_COLOR = "#D4BB7D";

const NOMBRE_A_HEX = {
  blue: "#004085",
  azul: "#004085",
  green: "#28a745",
  verde: "#28a745",
  yellow: "#D4BB7D",
  amarillo: "#D4BB7D",
  purple: "#6f42c1",
  morado: "#6f42c1",
  red: "#dc3545",
  rojo: "#dc3545",
  orange: "#fd7e14",
  naranja: "#fd7e14",
};

function normalizeColor(value) {
  if (!value || typeof value !== "string") return null;
  const s = value.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(s)) return s.toUpperCase();
  const hex = NOMBRE_A_HEX[s.toLowerCase()];
  return hex || null;
}

/** Color más oscuro para botones (ej. Actualizar en perfil). Devuelve { backgroundColor, color } para botón relleno. */
export function getButtonStyle(hex) {
  if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return { backgroundColor: "#004085", color: "#fff", borderColor: "#004085" };
  }
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  if (!m) return { backgroundColor: "#004085", color: "#fff", borderColor: "#004085" };
  const r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
  const darker = [r * 0.78, g * 0.78, b * 0.78].map((x) => Math.round(Math.max(0, Math.min(255, x))));
  const bg = `rgb(${darker[0]},${darker[1]},${darker[2]})`;
  return { backgroundColor: bg, color: "#fff", borderColor: bg };
}

/** Estilo del header de modales (ConfirmModal, MessageModal) según el color del usuario. */
export function getModalHeaderStyle(hex) {
  if (!hex || !/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return { backgroundColor: "#cce5ff", color: "#004085", borderBottom: "1px solid #b8daff" };
  }
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  if (!m) return { backgroundColor: "#cce5ff", color: "#004085", borderBottom: "1px solid #b8daff" };
  const r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
  const rgba = (a) => `rgba(${r},${g},${b},${a})`;
  const dark = [r * 0.55, g * 0.55, b * 0.55].map((x) => Math.round(Math.max(0, x)));
  return {
    backgroundColor: rgba(0.14),
    color: `rgb(${dark[0]},${dark[1]},${dark[2]})`,
    borderBottom: `1px solid ${rgba(0.4)}`,
  };
}

const TableColorContext = createContext(null);

export function TableColorProvider({ children }) {
  const [color, setColorState] = useState(DEFAULT_COLOR);

  useEffect(() => {
    const usuario = getUsuario();
    const colorUsuario = usuario?.color != null ? normalizeColor(String(usuario.color)) : null;

    // 1) Si el usuario en sesión ya tiene color, usarlo y persistirlo en localStorage
    if (colorUsuario) {
      setColorState(colorUsuario);
      try {
        localStorage.setItem(STORAGE_KEY, colorUsuario);
      } catch (_) {}
      return;
    }

    // 2) Si hay un color guardado localmente, usarlo (reemplaza al anterior al seleccionar otro)
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && /^#[0-9A-Fa-f]{6}$/.test(saved)) {
        setColorState(saved.toUpperCase());
        return;
      }
    } catch (_) {}

    // 3) Como fuente de verdad final, consultar el API del usuario para obtener el color guardado en BD
    const idUsuario = usuario?.idUsuario ?? usuario?.id;
    if (idUsuario == null) return;

    (async () => {
      try {
        const data = await UsuariosService.getById(idUsuario);
        const apiColorRaw = data?.color != null ? String(data.color) : data?.Color != null ? String(data.Color) : "";
        const apiColor = normalizeColor(apiColorRaw);
        if (apiColor) {
          setColorState(apiColor);
          try {
            localStorage.setItem(STORAGE_KEY, apiColor);
          } catch (_) {}
        }
      } catch (_) {
        // Si falla, se mantiene el color por defecto
      }
    })();
  }, []);

  const setColor = (hex) => {
    if (!hex || typeof hex !== "string") return;
    let norm = normalizeColor(hex) ?? (hex.startsWith("#") ? hex : `#${hex}`);
    if (!/^#[0-9A-Fa-f]{6}$/.test(norm)) return;
    // Normalizar a mayúsculas para consistencia (localStorage y comparaciones)
    norm = norm.toUpperCase();
    setColorState(norm);
    // Actualizar localStorage de la tabla de usuarios de inmediato
    try {
      localStorage.setItem(STORAGE_KEY, norm);
    } catch (_) {}
    // Actualizar el usuario en sesión para que al recargar tenga el color
    const usuario = getUsuario();
    if (usuario && getToken()) {
      const usuarioActualizado = { ...usuario, color: norm };
      setSession(getToken(), usuarioActualizado);
    }
    const idUsuario = usuario?.idUsuario ?? usuario?.id;
    if (idUsuario != null) {
      UsuariosService.saveColor(idUsuario, norm).catch(() => {
        // Fallo silencioso; el color ya quedó en estado y localStorage
      });
    }
  };

  return (
    <TableColorContext.Provider value={{ tableColor: color, setTableColor: setColor }}>
      {children}
    </TableColorContext.Provider>
  );
}

export function useTableColor() {
  const ctx = useContext(TableColorContext);
  if (!ctx) return { tableColor: DEFAULT_COLOR, setTableColor: () => {} };
  return ctx;
}
