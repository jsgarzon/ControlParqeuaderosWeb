/**
 * Tabla local de asignaciones pendientes (antes de crear el usuario en API).
 */
import React, { useMemo } from "react";
import { Card, Table, Button } from "react-bootstrap";
import { FaTrash } from "react-icons/fa";

import { useTableColor } from "context/TableColorContext";
import "./usuarios-tabla.css";

const tableStyles = { fontSize: "13px" };
const rowOdd = { backgroundColor: "#fff" };

function hexToRgb(hex) {
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function tablaPalette(hex) {
  const [r, g, b] = hexToRgb(hex);
  const rgba = (a) => `rgba(${r},${g},${b},${a})`;
  const dark = [Math.max(0, r * 0.55), Math.max(0, g * 0.55), Math.max(0, b * 0.55)];
  return {
    headerBg: rgba(0.14),
    headerText: `rgb(${dark[0]},${dark[1]},${dark[2]})`,
    border: rgba(0.4),
    borderLight: rgba(0.2),
    rowEven: rgba(0.08),
    hover: rgba(0.22),
  };
}

const cell = (val) => (val != null && val !== "" ? String(val) : "—");

const get = (obj, ...keys) => {
  if (!obj) return "";
  for (const k of keys) {
    const v = obj[k] ?? obj[k.charAt(0).toUpperCase() + k.slice(1)];
    if (v != null && v !== "") return String(v);
  }
  return "";
};

function UsuarioConjuntosPendientesTabla({
  filas,
  conjuntos,
  perfiles,
  onEliminar,
  puedeEliminarFilas = true,
}) {
  const { tableColor } = useTableColor();
  const palette = useMemo(() => tablaPalette(tableColor), [tableColor]);
  const theadStyle = useMemo(
    () => ({
      backgroundColor: palette.headerBg,
      color: palette.headerText,
      fontSize: "12px",
      fontWeight: 600,
      textAlign: "center",
      borderBottom: `1px solid ${palette.border}`,
    }),
    [palette]
  );
  const rowEven = useMemo(() => ({ backgroundColor: palette.rowEven }), [palette]);

  if (!filas.length) return null;

  const nombreConjunto = (idC) => {
    const idStr = String(idC ?? "");
    const c = conjuntos.find(
      (x) => String(x.idConjunto ?? x.id ?? x.IdConjunto) === idStr
    );
    return (
      c?.nombreConjunto ?? c?.NombreConjunto ?? c?.nombre ?? c?.Nombre ?? ""
    );
  };

  const nombrePerfil = (idP) => {
    const idStr = String(idP ?? "");
    const p = perfiles.find(
      (x) => String(x.idPerfil ?? x.id ?? x.IdPerfil) === idStr
    );
    return get(p, "nombre", "nombrePerfil", "Nombre");
  };

  return (
    <>
      <style>{`
        .usuarios-tabla.usuarios-tabla-dinamica thead th { border-bottom-color: ${palette.border} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody td { border-bottom-color: ${palette.borderLight} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody tr:hover { background-color: ${palette.hover} !important; }
      `}</style>
      <Card className="mt-3">
        <Card.Header>
          <Card.Title as="h4">Conjuntos y perfiles</Card.Title>
          <p className="card-category mb-0">
            Se guardarán al crear el usuario (pendientes)
          </p>
        </Card.Header>
        <Card.Body className="table-full-width table-responsive px-0">
          <Table
            responsive
            style={tableStyles}
            className="usuarios-tabla usuarios-tabla-dinamica mb-0"
          >
            <thead>
              <tr>
                <th style={theadStyle}>Conjunto</th>
                <th style={theadStyle}>Perfil</th>
                <th style={theadStyle}>Activo</th>
                {puedeEliminarFilas && (
                  <th style={{ ...theadStyle, width: "80px", textAlign: "right" }}>
                    Acciones
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {filas.map((row, index) => {
                const activoStr =
                  row.activo === false ? "No" : "Sí";
                return (
                  <tr
                    key={`${row.idConjunto}-${row.idPerfil}-${index}`}
                    style={index % 2 === 0 ? rowEven : rowOdd}
                  >
                    <td>{cell(nombreConjunto(row.idConjunto))}</td>
                    <td>{cell(nombrePerfil(row.idPerfil))}</td>
                    <td>{activoStr}</td>
                    {puedeEliminarFilas && (
                      <td className="text-right">
                        <Button
                          type="button"
                          variant="outline-danger"
                          size="sm"
                          title="Quitar"
                          aria-label="Quitar"
                          onClick={() => onEliminar(index)}
                        >
                          <FaTrash size={14} aria-hidden />
                        </Button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
    </>
  );
}

export default UsuarioConjuntosPendientesTabla;
