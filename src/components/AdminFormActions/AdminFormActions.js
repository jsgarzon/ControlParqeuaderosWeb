/**
 * Cancelar: borde/texto danger, fondo blanco (`.admin-btn-cancelar` en SCSS) + icono.
 * Guardar: color de tabla del usuario (TableColorContext) + icono fa-save.
 */
import React from "react";
import { Button } from "react-bootstrap";
import { useTableColor, getButtonStyle } from "context/TableColorContext";

export function AdminCancelButton({ children = "Cancelar", className = "", ...props }) {
  return (
    <Button type="button" variant="outline-danger" className={`admin-btn-cancelar ${className}`.trim()} {...props}>
      <i className="fas fa-times mr-1" aria-hidden />
      {children}
    </Button>
  );
}

/** type="submit" por defecto; pasar type="button" y onClick si no es envío de formulario */
export function AdminGuardarButton({
  children,
  className = "",
  type = "submit",
  style: styleProp,
  ...props
}) {
  const { tableColor } = useTableColor();
  const themed = getButtonStyle(tableColor);
  return (
    <Button
      type={type}
      variant="primary"
      className={`btn-fill ${className}`.trim()}
      style={{
        backgroundColor: themed.backgroundColor,
        borderColor: themed.borderColor,
        color: themed.color,
        ...styleProp,
      }}
      {...props}
    >
      <i className="fas fa-save mr-1" aria-hidden />
      {children}
    </Button>
  );
}
