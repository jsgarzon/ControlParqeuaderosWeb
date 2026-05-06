import React from "react";

/**
 * Checkbox compatible con light-bootstrap-dashboard: input + span.form-check-sign dentro del label.
 * React-Bootstrap Form.Check no incluye .form-check-sign y los checks quedan invisibles.
 */
export function ThemeFormCheck({
  id,
  label,
  checked,
  onChange,
  disabled,
  className = "",
  inline = false,
}) {
  return (
    <div className={`form-check${inline ? " checkbox-inline" : ""} ${className}`.trim()}>
      <label className="form-check-label" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          className="form-check-input"
          checked={checked}
          onChange={(e) => onChange?.(e.target.checked)}
          disabled={disabled}
        />
        <span className="form-check-sign" />
        {label != null && label !== "" ? label : null}
      </label>
    </div>
  );
}

/** Centrado en celdas de tabla (solo el ícono del check). */
export function ThemeFormCheckCell({
  id,
  checked,
  onChange,
  disabled,
  "aria-label": ariaLabel,
}) {
  return (
    <div className="form-check d-flex justify-content-center mb-0">
      <label className="form-check-label mb-0" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          className="form-check-input"
          checked={checked}
          onChange={(e) => onChange?.(e.target.checked)}
          disabled={disabled}
          aria-label={ariaLabel}
        />
        <span className="form-check-sign" />
      </label>
    </div>
  );
}
