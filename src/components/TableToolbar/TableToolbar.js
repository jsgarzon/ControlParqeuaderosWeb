/**
 * Barra de herramientas para tablas: buscador y texto de resumen (Mostrando X-Y de Z).
 * El focus del buscador usa el color configurado por el usuario (TableColorContext).
 */
import React from "react";
import { FaSearch } from "react-icons/fa";
import { useTableColor } from "context/TableColorContext";
import "./TableToolbar.css";

function hexToRgb(hex) {
  if (!hex || typeof hex !== "string") return null;
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null;
}

function TableToolbar({
  placeholder = "Buscar...",
  value = "",
  onChange,
  totalFiltered = 0,
  currentPage = 1,
  pageSize = 10,
  className = "",
}) {
  const { tableColor } = useTableColor();
  const rgb = hexToRgb(tableColor || "#D4BB7D");
  const focusBorder = rgb ? `rgb(${rgb[0]},${rgb[1]},${rgb[2]})` : "#D4BB7D";
  const focusShadow = rgb ? `0 0 0 0.2rem rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.25)` : "0 0 0 0.2rem rgba(212,187,125,0.25)";

  const from = totalFiltered === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, totalFiltered);
  const summary =
    totalFiltered === 0
      ? "Ningún resultado"
      : totalFiltered <= pageSize && currentPage === 1
      ? `${totalFiltered} ${totalFiltered === 1 ? "resultado" : "resultados"}`
      : `Mostrando ${from} a ${to} de ${totalFiltered} resultados`;

  return (
    <div className={`table-toolbar ${className}`.trim()}>
      <style>{`
        .table-toolbar__search-input:focus {
          border-color: ${focusBorder} !important;
          box-shadow: ${focusShadow} !important;
        }
      `}</style>
      <div className="table-toolbar__search-wrap">
        <FaSearch className="table-toolbar__search-icon" aria-hidden />
        <input
          type="search"
          className="table-toolbar__search-input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Buscar en la tabla"
        />
      </div>
      <span className="table-toolbar__summary">{summary}</span>
    </div>
  );
}

export default TableToolbar;
