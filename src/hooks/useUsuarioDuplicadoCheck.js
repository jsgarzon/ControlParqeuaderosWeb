import { useState, useCallback } from "react";

import * as UsuariosService from "services/UsuariosService";
import { sanitizeNombreUsuario, validateNombreUsuario } from "utils/nombreUsuario";
import { validateEmail } from "utils/email";

/**
 * Validación en blur de usuario/correo duplicados vía API.
 * @param {number|null|undefined} idExcluir - Id del usuario en edición (excluir de la búsqueda).
 */
export function useUsuarioDuplicadoCheck(idExcluir = null) {
  const [fieldErrors, setFieldErrors] = useState({ nombreUsuario: null, email: null });

  const validarNombreUsuarioBlur = useCallback(
    async (nombreRaw) => {
      const nombre = sanitizeNombreUsuario(nombreRaw);
      if (!nombre) {
        setFieldErrors((prev) => ({ ...prev, nombreUsuario: null }));
        return { valid: true, message: null };
      }
      const formato = validateNombreUsuario(nombre);
      if (!formato.valid) {
        setFieldErrors((prev) => ({ ...prev, nombreUsuario: formato.message }));
        return { valid: false, message: formato.message };
      }
      try {
        const existe = await UsuariosService.existeNombreUsuario(nombre, idExcluir);
        if (existe) {
          const message = "El nombre de usuario ya está registrado.";
          setFieldErrors((prev) => ({ ...prev, nombreUsuario: message }));
          return { valid: false, message };
        }
        setFieldErrors((prev) => ({ ...prev, nombreUsuario: null }));
        return { valid: true, message: null };
      } catch (err) {
        const message = err.message || "No se pudo verificar el nombre de usuario.";
        setFieldErrors((prev) => ({ ...prev, nombreUsuario: message }));
        return { valid: false, message };
      }
    },
    [idExcluir]
  );

  const validarEmailBlur = useCallback(
    async (emailRaw) => {
      const emailVal = validateEmail(emailRaw);
      if (!emailVal.valid) {
        setFieldErrors((prev) => ({ ...prev, email: emailVal.message }));
        return { valid: false, message: emailVal.message };
      }
      if (!emailVal.value) {
        setFieldErrors((prev) => ({ ...prev, email: null }));
        return { valid: true, message: null };
      }
      try {
        const existe = await UsuariosService.existeCorreo(emailVal.value, idExcluir);
        if (existe) {
          const message = "El correo electrónico ya está registrado.";
          setFieldErrors((prev) => ({ ...prev, email: message }));
          return { valid: false, message };
        }
        setFieldErrors((prev) => ({ ...prev, email: null }));
        return { valid: true, message: null };
      } catch (err) {
        const message = err.message || "No se pudo verificar el correo electrónico.";
        setFieldErrors((prev) => ({ ...prev, email: message }));
        return { valid: false, message };
      }
    },
    [idExcluir]
  );

  const limpiarErrorCampo = useCallback((campo) => {
    setFieldErrors((prev) => ({ ...prev, [campo]: null }));
  }, []);

  const tieneErroresDuplicado = Boolean(fieldErrors.nombreUsuario || fieldErrors.email);

  return {
    fieldErrors,
    validarNombreUsuarioBlur,
    validarEmailBlur,
    limpiarErrorCampo,
    tieneErroresDuplicado,
  };
}
