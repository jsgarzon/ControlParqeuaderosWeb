import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useHistory } from "react-router-dom";
import { Alert, Badge, Spinner, Table } from "react-bootstrap";
import { FaEye } from "react-icons/fa";
import * as SorteoAdminService from "services/SorteoAdminService";
import { formatApiDateTime } from "utils/formatApiDateTime";

function estadoBadgeVariant(estado) {
  const u = String(estado || "").toUpperCase();
  if (u === "ABIERTO") return "success";
  if (u === "CERRADO") return "secondary";
  return "warning";
}

export default function SorteoConvocatoriaDetallePanel({
  idSorteoConvocatoria,
  theadStyle,
  rowEven,
  rowOdd,
  editButtonColor,
}) {
  const history = useHistory();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [vista, setVista] = useState(null);

  const cargar = useCallback(async () => {
    if (!idSorteoConvocatoria) return;
    setLoading(true);
    setError(null);
    try {
      const data = await SorteoAdminService.obtenerVistaAsociadaConvocatoria(idSorteoConvocatoria);
      setVista(data);
    } catch (e) {
      setError(e.message || "No se pudo cargar el detalle del sorteo.");
      setVista(null);
    } finally {
      setLoading(false);
    }
  }, [idSorteoConvocatoria]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const conv = vista?.convocatoria;
  const esResultado = vista?.tipoContenido === "RESULTADO";
  const inscripciones = useMemo(
    () => (Array.isArray(vista?.inscripciones) ? vista.inscripciones : []),
    [vista]
  );
  const resultado = vista?.resultado;
  const ganadores = useMemo(
    () => (Array.isArray(resultado?.ganadores) ? resultado.ganadores : []),
    [resultado]
  );

  if (loading) {
    return (
      <div className="px-4 py-5 text-center text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Cargando detalle…
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="danger" className="mx-3">
        {error}
      </Alert>
    );
  }

  if (!conv) {
    return (
      <Alert variant="warning" className="mx-3">
        Sorteo no encontrado.
      </Alert>
    );
  }

  return (
    <div className="px-3 pb-3">
      <div className="mb-3 p-3 border rounded bg-light">
        <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
          <h5 className="mb-0">
            #{conv.numeroSorteo} — {conv.nombre}
          </h5>
          <Badge bg={estadoBadgeVariant(conv.estado)}>{conv.estadoNombre || conv.estado}</Badge>
          {!conv.activo && <Badge bg="secondary">Inactivo</Badge>}
        </div>
        {conv.descripcion && <p className="text-muted small mb-2">{conv.descripcion}</p>}
        <div className="small text-muted">
          Inscripción: {formatApiDateTime(conv.fechaInicioInscripcion)} —{" "}
          {formatApiDateTime(conv.fechaFinInscripcion)} · Sorteo: {formatApiDateTime(conv.fechaSorteo)} ·
          Ganadores previstos: {conv.cantidadGanadores}
        </div>
      </div>

      {esResultado ? (
        <>
          <h6 className="mb-2">Resultado del sorteo</h6>
          {!resultado ? (
            <p className="text-muted">No hay ejecución registrada para este sorteo cerrado.</p>
          ) : (
            <>
              <p className="small text-muted mb-2">
                Ejecutado: {formatApiDateTime(resultado.fechaEjecucion)} · Inscritos aprobados:{" "}
                {resultado.cantInscritosAprobadosSnap} · Parqueaderos: {resultado.cantParqueaderosSnap}
                {resultado.observaciones ? ` · ${resultado.observaciones}` : ""}
              </p>
              <Table responsive className="usuarios-tabla usuarios-tabla-dinamica mb-0" style={{ fontSize: "13px" }}>
                <thead>
                  <tr>
                    <th style={theadStyle}>#</th>
                    <th style={theadStyle}>Residente</th>
                    <th style={theadStyle}>Apartamento</th>
                    <th style={theadStyle}>Parqueadero</th>
                  </tr>
                </thead>
                <tbody>
                  {ganadores.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-muted py-4">
                        Sin ganadores registrados.
                      </td>
                    </tr>
                  ) : (
                    ganadores.map((g, index) => (
                      <tr key={`${g.idInscripcion}-${g.orden}`} style={index % 2 === 0 ? rowEven : rowOdd}>
                        <td>{g.orden}</td>
                        <td>{g.ganadorNombreCompleto || "—"}</td>
                        <td>{g.ganadorApartamentoEtiqueta || "—"}</td>
                        <td>{g.parqueaderoNumero || g.idParqueadero || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </>
          )}
        </>
      ) : (
        <>
          <h6 className="mb-2">Inscritos ({inscripciones.length})</h6>
          <Table responsive className="usuarios-tabla usuarios-tabla-dinamica mb-0" style={{ fontSize: "13px" }}>
            <thead>
              <tr>
                <th style={theadStyle}>Residente</th>
                <th style={theadStyle}>Apartamento</th>
                <th style={theadStyle}>Vehículo</th>
                <th style={theadStyle}>Estado</th>
                <th style={theadStyle}>Inscrito</th>
                <th style={{ ...theadStyle, width: "72px" }} className="th-acciones">
                  Ver
                </th>
              </tr>
            </thead>
            <tbody>
              {inscripciones.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    No hay inscripciones para este sorteo.
                  </td>
                </tr>
              ) : (
                inscripciones.map((row, index) => (
                  <tr key={row.idInscripcion} style={index % 2 === 0 ? rowEven : rowOdd}>
                    <td>{row.residenteNombreCompleto || "—"}</td>
                    <td>{row.apartamentoEtiqueta || "—"}</td>
                    <td>
                      {[row.tipoVehiculoNombre, row.placaVehiculo].filter(Boolean).join(" · ") || "—"}
                      {(row.esDiscapacitado === true || row.EsDiscapacitado === true) && (
                        <>
                          <br />
                          <Badge bg="info" className="mt-1">
                            Discapacidad
                          </Badge>
                        </>
                      )}
                    </td>
                    <td>{row.estadoNombre || row.estado || "—"}</td>
                    <td className="text-nowrap">{row.creadoEn ? formatApiDateTime(row.creadoEn) : "—"}</td>
                    <td className="td-acciones">
                      <div className="usuarios-tabla-acciones justify-content-end">
                        <button
                          type="button"
                          className="btn btn-sm usuarios-btn-editar"
                          title="Ver inscripción"
                          aria-label="Ver inscripción"
                          style={{
                            color: editButtonColor,
                            borderColor: editButtonColor,
                          }}
                          onClick={() =>
                            history.push(
                              `/admin/parqueaderos/sorteo-admin/inscripcion/${row.idInscripcion}`
                            )
                          }
                        >
                          <FaEye size={14} aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </>
      )}
    </div>
  );
}
