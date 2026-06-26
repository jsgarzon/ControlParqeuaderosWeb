import React from "react";
import { Spinner, Table } from "react-bootstrap";
import { FaEye, FaPencilAlt, FaTrash } from "react-icons/fa";
import { formatApiDateTime } from "utils/formatApiDateTime";

function estadoBadgeVariant(estado) {
  const u = String(estado || "").toUpperCase();
  if (u === "ABIERTO") return "success";
  if (u === "CERRADO") return "secondary";
  return "warning";
}

export default function SorteoConvocatoriasTable({
  convocatorias,
  loading,
  theadStyle,
  rowEven,
  rowOdd,
  editButtonColor,
  onVer,
  onEditar,
  onEliminar,
}) {
  if (loading) {
    return (
      <div className="px-4 py-5 text-center text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Cargando sorteos…
      </div>
    );
  }

  const thAcciones = { ...theadStyle, width: "120px" };

  return (
    <Table
      responsive
      className="usuarios-tabla usuarios-tabla-dinamica sorteo-convocatorias-tabla mb-0"
      style={{ fontSize: "13px" }}
    >
      <thead>
        <tr>
          <th style={{ ...theadStyle, width: "56px" }}>#</th>
          <th style={theadStyle}>Nombre</th>
          <th style={{ ...theadStyle, width: "110px" }}>Estado</th>
          <th style={theadStyle}>Fecha inicio inscripción</th>
          <th style={theadStyle}>Fecha fin inscripción</th>
          <th style={theadStyle}>Sorteo</th>
          <th style={theadStyle}>Creado</th>
          <th style={{ ...theadStyle, width: "90px" }}>Ganadores</th>
          <th className="th-acciones" style={{ ...theadStyle, width: "120px" }}>Acciones</th>
        </tr>
      </thead>
      <tbody>
        {convocatorias.length === 0 ? (
          <tr>
            <td colSpan={9} className="text-center text-muted py-4">
              No hay sorteos registrados. Use «Nuevo sorteo» para crear uno.
            </td>
          </tr>
        ) : (
          convocatorias.map((c, index) => (
            <tr key={c.idSorteoConvocatoria} style={index % 2 === 0 ? rowEven : rowOdd}>
              <td>{c.numeroSorteo}</td>
              <td>{c.nombre}</td>
              <td>
                <span className={`badge bg-${estadoBadgeVariant(c.estado)}`}>
                  {c.estadoNombre || c.estado}
                </span>
              </td>
              <td className="text-nowrap">{formatApiDateTime(c.fechaInicioInscripcion)}</td>
              <td className="text-nowrap">{formatApiDateTime(c.fechaFinInscripcion)}</td>
              <td className="text-nowrap">{formatApiDateTime(c.fechaSorteo)}</td>
              <td className="text-nowrap">{formatApiDateTime(c.fechaCreacion)}</td>
              <td>{c.cantidadGanadores}</td>
              <td className="td-acciones">
                <div className="usuarios-tabla-acciones justify-content-end">
                  <button
                    type="button"
                    className="btn btn-sm usuarios-btn-editar"
                    title="Ver detalle"
                    aria-label="Ver detalle"
                    style={{
                      color: editButtonColor,
                      borderColor: editButtonColor,
                    }}
                    onClick={() => onVer?.(c)}
                  >
                    <FaEye size={14} aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm usuarios-btn-editar"
                    title="Editar"
                    aria-label="Editar"
                    style={{
                      color: editButtonColor,
                      borderColor: editButtonColor,
                    }}
                    onClick={() => onEditar?.(c)}
                  >
                    <FaPencilAlt size={14} aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    title="Eliminar"
                    aria-label="Eliminar"
                    onClick={() => onEliminar?.(c)}
                  >
                    <FaTrash size={14} aria-hidden />
                  </button>
                </div>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </Table>
  );
}
