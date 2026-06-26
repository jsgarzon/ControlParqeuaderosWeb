import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Nav,
  Row,
  Spinner,
  Table,
} from "react-bootstrap";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import MessageModal from "components/MessageModal/MessageModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import { AdminGuardarButton } from "components/AdminFormActions/AdminFormActions";
import { useTableColor, getButtonStyle } from "context/TableColorContext";
import * as SorteoService from "services/SorteoService";
import { esResidente } from "config/auth";
import { formatApiDateTime } from "utils/formatApiDateTime";
import "pages/Admin/Usuarios/usuarios-tabla.css";

function hexToRgb(hex) {
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function ArchivoSorteoFila({ id, label, file, onChange, disabled, btnStyle }) {
  return (
    <tr className="sorteo-doc-row">
      <td className="sorteo-doc-label">{label}</td>
      <td className="sorteo-doc-btn">
        <Form.Control
          id={id}
          type="file"
          className="d-none"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(ev) => onChange(ev.target.files?.[0] || null)}
          disabled={disabled}
        />
        <Button
          as="label"
          htmlFor={id}
          variant="primary"
          className="btn-fill btn-sm mb-0 sorteo-doc-upload-btn"
          style={{
            cursor: disabled ? "not-allowed" : "pointer",
            backgroundColor: btnStyle.backgroundColor,
            borderColor: btnStyle.borderColor,
            color: btnStyle.color,
            opacity: disabled ? 0.65 : 1,
          }}
          disabled={disabled}
        >
          <i className="fas fa-paperclip mr-1" aria-hidden />
          {file ? "Cambiar archivo" : "Seleccionar archivo"}
        </Button>
      </td>
      <td className="sorteo-doc-status text-muted small">
        {file ? <strong className="text-body">{file.name}</strong> : "Ningún archivo seleccionado"}
      </td>
    </tr>
  );
}

function DocumentacionSorteo({ archivos, disabled }) {
  const { tableColor } = useTableColor();
  const btnStyle = getButtonStyle(tableColor);

  return (
    <Table borderless responsive className="sorteo-docs-table mb-0">
      <tbody>
        {archivos.map((item) => (
          <ArchivoSorteoFila key={item.id} {...item} disabled={disabled} btnStyle={btnStyle} />
        ))}
      </tbody>
    </Table>
  );
}

function normalizeArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeConvocatoriaReferencia(c) {
  if (!c || typeof c !== "object") return null;
  return {
    nombre: c.nombre ?? c.Nombre ?? "",
    numeroSorteo: c.numeroSorteo ?? c.NumeroSorteo,
    fechaInicioInscripcion: c.fechaInicioInscripcion ?? c.FechaInicioInscripcion,
    fechaFinInscripcion: c.fechaFinInscripcion ?? c.FechaFinInscripcion,
    fechaSorteo: c.fechaSorteo ?? c.FechaSorteo,
  };
}

function normalizeContextoInscripcion(raw) {
  if (!raw || typeof raw !== "object") return null;
  const convAbiertas = normalizeArray(raw.convocatoriasAbiertas ?? raw.ConvocatoriasAbiertas);
  return {
    puedeInscribirse: Boolean(raw.puedeInscribirse ?? raw.PuedeInscribirse),
    codigo: raw.codigo ?? raw.Codigo ?? "SIN_SORTEO",
    convocatoriasAbiertas: convAbiertas,
    convocatoriaReferencia: normalizeConvocatoriaReferencia(
      raw.convocatoriaReferencia ?? raw.ConvocatoriaReferencia
    ),
  };
}

function buildMensajeContextoInscripcion(ctx) {
  if (!ctx) return null;
  if (ctx.puedeInscribirse) return null;

  const c = ctx.convocatoriaReferencia;
  const nombreSorteo = c?.nombre?.trim()
    ? `«${c.nombre.trim()}»`
    : c?.numeroSorteo
      ? `sorteo #${c.numeroSorteo}`
      : "el sorteo";
  const inicio = formatApiDateTime(c?.fechaInicioInscripcion);
  const fin = formatApiDateTime(c?.fechaFinInscripcion);
  const fechaSorteo = formatApiDateTime(c?.fechaSorteo);

  switch ((ctx.codigo || "").toUpperCase()) {
    case "SIN_SORTEO":
      return {
        variant: "info",
        titulo: "Sin sorteo disponible",
        mensaje:
          "En este momento no hay sorteos programados en su conjunto. Cuando la administración publique una convocatoria, podrá inscribirse desde esta sección.",
      };
    case "CERRADO":
      return {
        variant: "secondary",
        titulo: "Sorteo cerrado",
        mensaje: `El ${nombreSorteo} ya finalizó y las inscripciones están cerradas.${
          fechaSorteo !== "—"
            ? ` El sorteo se realizó el ${fechaSorteo} (hora de Bogotá). Revise la pestaña «Resultados» si ya hay publicación.`
            : ""
        }`,
      };
    case "EN_ESPERA":
      return {
        variant: "info",
        titulo: "Inscripciones próximamente",
        mensaje: `El ${nombreSorteo} aún no está abierto para inscripciones. Podrá registrarse del ${inicio} al ${fin} (hora de Bogotá).`,
      };
    case "INSCRIPCION_PENDIENTE":
      return {
        variant: "info",
        titulo: "Inscripciones aún no abiertas",
        mensaje: `El ${nombreSorteo} ya está publicado, pero las inscripciones abren el ${inicio} y estarán disponibles hasta el ${fin} (hora de Bogotá).`,
      };
    case "INSCRIPCION_CERRADA":
      return {
        variant: "warning",
        titulo: "Periodo de inscripción finalizado",
        mensaje: `El periodo de inscripción al ${nombreSorteo} finalizó el ${fin} (hora de Bogotá). Si el sorteo aún no se ha realizado, consulte con la administración.`,
      };
    case "INACTIVO":
      return {
        variant: "secondary",
        titulo: "Sorteo no disponible",
        mensaje: `El ${nombreSorteo} no está activo en este momento. Consulte con la administración para más información.`,
      };
    default:
      return {
        variant: "warning",
        titulo: "Inscripción no disponible",
        mensaje:
          "No hay sorteos abiertos para inscripción en este momento. Consulte con la administración.",
      };
  }
}

function SorteoInscripcionNoDisponibleAlert({ contexto }) {
  const msg = buildMensajeContextoInscripcion(contexto) ?? {
    variant: "warning",
    titulo: "Inscripción no disponible",
    mensaje:
      "No hay sorteos abiertos para inscripción en este momento. Consulte con la administración.",
  };

  return (
    <Alert variant={msg.variant} className="mb-0">
      <strong className="d-block mb-2">{msg.titulo}</strong>
      <p className="mb-0">{msg.mensaje}</p>
    </Alert>
  );
}

function estadoBadgeSorteo(estado) {
  const u = String(estado ?? "").toUpperCase();
  if (u === "APROBADO") return "success";
  if (u === "RECHAZADO") return "danger";
  if (u === "REVISION") return "info";
  return "warning";
}

function textoObservacionesInscripcion(ins) {
  return String(
    ins?.observacionesEstado ??
      ins?.ObservacionesEstado ??
      ins?.observaciones_estado ??
      ""
  ).trim();
}

function SorteoInscripcionDetalleView({ inscripcion }) {
  if (!inscripcion) return null;

  return (
    <div>
      {(inscripcion.sorteoNombre || inscripcion.sorteoNumero) && (
        <p>
          <strong>Sorteo:</strong>{" "}
          {inscripcion.sorteoNumero ? `#${inscripcion.sorteoNumero}` : ""}
          {inscripcion.sorteoNumero && inscripcion.sorteoNombre ? " — " : ""}
          {inscripcion.sorteoNombre || ""}
        </p>
      )}
      <p>
        <strong>Apartamento:</strong>{" "}
        {inscripcion.etiquetaApartamento ?? inscripcion.EtiquetaApartamento}
      </p>
      <p>
        <strong>Vehículo:</strong>{" "}
        {inscripcion.tipoVehiculoNombre || inscripcion.placaVehiculo ? (
          <>
            {inscripcion.tipoVehiculoNombre ? <span>{inscripcion.tipoVehiculoNombre}</span> : null}
            {inscripcion.tipoVehiculoNombre && inscripcion.placaVehiculo ? " · " : null}
            {inscripcion.placaVehiculo ? (
              <span className="font-monospace">{inscripcion.placaVehiculo}</span>
            ) : null}
          </>
        ) : (
          "—"
        )}
      </p>
      <p>
        <strong>Discapacidad:</strong>{" "}
        {inscripcion.esDiscapacitado === true || inscripcion.EsDiscapacitado === true ? "Sí" : "No"}
      </p>
      <p className="d-flex align-items-center gap-2 flex-wrap">
        <strong>Estado:</strong>{" "}
        <Badge bg={estadoBadgeSorteo(inscripcion.estado ?? inscripcion.Estado)}>
          {inscripcion.estadoNombre ||
            inscripcion.EstadoNombre ||
            inscripcion.estado ||
            inscripcion.Estado ||
            "—"}
        </Badge>
      </p>
      <p>
        <strong>Registrado:</strong>{" "}
        {inscripcion.creadoEn ? formatApiDateTime(inscripcion.creadoEn) : "—"}
      </p>
      <div className="mb-3">
        <div className="text-muted small">Observaciones guardadas (vista previa)</div>
        <div className="mt-1" style={{ whiteSpace: "pre-wrap" }}>
          {textoObservacionesInscripcion(inscripcion) || "—"}
        </div>
      </div>
      <p className="small text-muted mb-0">
        Documentos cargados: SOAT {inscripcion.tieneSoat ? "sí" : "no"}, tecnomecánica{" "}
        {inscripcion.tieneTecnomecanica ? "sí" : "no"}, tarjeta de propiedad{" "}
        {inscripcion.tieneTarjetaPropiedad ? "sí" : "no"}, documento{" "}
        {inscripcion.tieneDocumento ? "sí" : "no"}.
      </p>
    </div>
  );
}

function seleccionarIdSorteoAbierto(convs, prevId) {
  const ids = convs.map((c) => String(c.idSorteoConvocatoria ?? c.IdSorteoConvocatoria));
  if (prevId && ids.includes(String(prevId))) return String(prevId);
  return ids[0] ?? "";
}

function idConvocatoriaRow(row) {
  return Number(row?.idSorteoConvocatoria ?? row?.IdSorteoConvocatoria ?? 0);
}

function idApartamentoRow(row) {
  return Number(row?.idApartamento ?? row?.IdApartamento ?? 0);
}

function buscarInscripcionPorAptoSorteo(filas, idApto, idConv) {
  const apto = parseInt(idApto, 10);
  const conv = parseInt(idConv, 10);
  if (!apto || !conv) return null;
  return (
    normalizeArray(filas).find(
      (row) => idApartamentoRow(row) === apto && idConvocatoriaRow(row) === conv
    ) ?? null
  );
}

function combinarSorteosConsulta(convsAbiertas, historial, idApto) {
  const map = new Map();
  normalizeArray(convsAbiertas).forEach((c) => {
    const id = c.idSorteoConvocatoria ?? c.IdSorteoConvocatoria;
    if (id != null) map.set(Number(id), c);
  });
  const apto = parseInt(idApto, 10);
  normalizeArray(historial).forEach((row) => {
    if (apto && idApartamentoRow(row) !== apto) return;
    const id = idConvocatoriaRow(row);
    if (!id || map.has(id)) return;
    map.set(id, {
      idSorteoConvocatoria: id,
      numeroSorteo: row.sorteoNumero ?? row.SorteoNumero,
      nombre: row.sorteoNombre ?? row.SorteoNombre ?? "",
    });
  });
  return Array.from(map.values()).sort(
    (a, b) => (a.numeroSorteo ?? a.NumeroSorteo ?? 0) - (b.numeroSorteo ?? b.NumeroSorteo ?? 0)
  );
}

function SorteoPage() {
  const { tableColor } = useTableColor();
  const location = useLocation();
  const portalResidente = esResidente();
  const enRutaParqueaderos = (location.pathname || "").startsWith("/parqueaderos/");
  const puedeUsarSorteoResidente = portalResidente || enRutaParqueaderos;

  const [activeTab, setActiveTab] = useState("inscripcion");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [apartamentos, setApartamentos] = useState([]);
  const [inscripcion, setInscripcion] = useState(null);
  const [publicaciones, setPublicaciones] = useState([]);

  const [idApartamento, setIdApartamento] = useState("");
  const [convocatoriasAbiertas, setConvocatoriasAbiertas] = useState([]);
  const [contextoInscripcion, setContextoInscripcion] = useState(null);
  const [idSorteoConvocatoria, setIdSorteoConvocatoria] = useState("");
  const [soat, setSoat] = useState(null);
  const [tecnomecanica, setTecnomecanica] = useState(null);
  const [tarjetaPropiedad, setTarjetaPropiedad] = useState(null);
  const [documento, setDocumento] = useState(null);
  const [tiposVehiculo, setTiposVehiculo] = useState([]);
  const [idSorteoTipoVehiculo, setIdSorteoTipoVehiculo] = useState("");
  const [placaVehiculo, setPlacaVehiculo] = useState("");
  const [esDiscapacitado, setEsDiscapacitado] = useState(false);
  const [showModalReemplazo, setShowModalReemplazo] = useState(false);
  const [historialInscripciones, setHistorialInscripciones] = useState([]);
  const [detalleHistorial, setDetalleHistorial] = useState(null);

  const tabStyles = useMemo(() => {
    const [r, g, b] = hexToRgb(tableColor || "#D4BB7D");
    const rgba = (a) => `rgba(${r},${g},${b},${a})`;
    const dark = [Math.max(0, r * 0.55), Math.max(0, g * 0.55), Math.max(0, b * 0.55)];
    const darker = [Math.max(0, r * 0.78), Math.max(0, g * 0.78), Math.max(0, b * 0.78)];
    return {
      borderColor: rgba(0.4),
      inactiveBg: rgba(0.08),
      inactiveColor: `rgb(${dark[0]},${dark[1]},${dark[2]})`,
      activeBg: `rgb(${darker[0]},${darker[1]},${darker[2]})`,
      activeColor: "#fff",
      hoverBg: rgba(0.18),
    };
  }, [tableColor]);

  const navLinkStyle = (eventKey) => ({
    border: "none",
    borderBottom: "3px solid transparent",
    borderRadius: "0.25rem 0.25rem 0 0",
    padding: "0.6rem 1.25rem",
    fontWeight: 600,
    fontSize: "0.95rem",
    backgroundColor: activeTab === eventKey ? tabStyles.activeBg : tabStyles.inactiveBg,
    color: activeTab === eventKey ? tabStyles.activeColor : tabStyles.inactiveColor,
    marginRight: "0.25rem",
    cursor: "pointer",
    transition: "background-color 0.2s, color 0.2s, border-color 0.2s",
  });

  const cargarDatos = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      if (puedeUsarSorteoResidente) {
        let aptos = [];
        try {
          aptos = normalizeArray(await SorteoService.listarApartamentos());
          setApartamentos(aptos);
        } catch (e) {
          setApartamentos([]);
          if (portalResidente) {
            setError(e.message || "No se pudieron cargar sus apartamentos.");
          }
        }

        try {
          const tipos = await SorteoService.listarTiposVehiculoSorteo();
          setTiposVehiculo(normalizeArray(tipos));
        } catch {
          setTiposVehiculo([]);
        }

        try {
          const convs = normalizeArray(await SorteoService.listarConvocatoriasAbiertas());
          setConvocatoriasAbiertas(convs);
          setIdSorteoConvocatoria((prev) => seleccionarIdSorteoAbierto(convs, prev));
        } catch (e) {
          setConvocatoriasAbiertas([]);
          if (portalResidente) {
            setError((prev) => prev || e.message || "No se pudieron cargar los sorteos abiertos.");
          }
        }

        try {
          const ctx = normalizeContextoInscripcion(await SorteoService.obtenerContextoInscripcion());
          setContextoInscripcion(ctx);
          if (ctx?.convocatoriasAbiertas?.length > 0) {
            setConvocatoriasAbiertas(ctx.convocatoriasAbiertas);
            setIdSorteoConvocatoria((prev) =>
              seleccionarIdSorteoAbierto(ctx.convocatoriasAbiertas, prev)
            );
          }
        } catch {
          setContextoInscripcion(null);
        }

        if (portalResidente) {
          try {
            const historial = normalizeArray(await SorteoService.listarMisInscripciones());
            setHistorialInscripciones(historial);
          } catch {
            setHistorialInscripciones([]);
          }

          try {
            const aptosHint = aptos.length === 1 ? aptos : [];
            const hint = await SorteoService.obtenerMiInscripcion();
            if (hint?.idApartamento ?? hint?.IdApartamento) {
              setIdApartamento(String(hint.idApartamento ?? hint.IdApartamento));
            } else if (aptosHint.length === 1) {
              setIdApartamento(String(aptosHint[0].idApartamento ?? aptosHint[0].IdApartamento));
            }
          } catch {
            /* sin inscripción previa */
          }
        }
      }

      try {
        const pubs = await SorteoService.listarPublicaciones();
        setPublicaciones(normalizeArray(pubs));
      } catch {
        setPublicaciones([]);
      }
    } catch (e) {
      setError(e.message || "No se pudo cargar la información del sorteo.");
    } finally {
      setLoading(false);
    }
  }, [puedeUsarSorteoResidente, portalResidente]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  useEffect(() => {
    if (!portalResidente || loading) return;
    const idNum = parseInt(idApartamento, 10);
    const idConv = parseInt(idSorteoConvocatoria, 10);
    if (!idNum || !idConv) {
      setInscripcion(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const ins = await SorteoService.obtenerMiInscripcion(idNum, idConv);
        if (!cancelled) {
          setInscripcion(ins);
          if (ins) {
            if (ins.idSorteoTipoVehiculo != null || ins.IdSorteoTipoVehiculo != null) {
              setIdSorteoTipoVehiculo(String(ins.idSorteoTipoVehiculo ?? ins.IdSorteoTipoVehiculo));
            }
            if (ins.placaVehiculo ?? ins.PlacaVehiculo) {
              setPlacaVehiculo(ins.placaVehiculo ?? ins.PlacaVehiculo);
            }
            setEsDiscapacitado(Boolean(ins.esDiscapacitado ?? ins.EsDiscapacitado));
          } else {
            setIdSorteoTipoVehiculo("");
            setPlacaVehiculo("");
            setEsDiscapacitado(false);
            setSoat(null);
            setTecnomecanica(null);
            setTarjetaPropiedad(null);
            setDocumento(null);
          }
        }
      } catch {
        if (!cancelled) setInscripcion(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idApartamento, idSorteoConvocatoria, portalResidente, loading]);

  const aptosLista = normalizeArray(apartamentos);
  const convsAbiertas = normalizeArray(convocatoriasAbiertas);

  const inscripcionSorteoActual = useMemo(() => {
    const convSel = parseInt(idSorteoConvocatoria, 10);
    const idApto = parseInt(idApartamento, 10);
    if (!convSel || !idApto) return null;

    if (inscripcion && idConvocatoriaRow(inscripcion) === convSel && idApartamentoRow(inscripcion) === idApto) {
      return inscripcion;
    }

    return buscarInscripcionPorAptoSorteo(historialInscripciones, idApto, convSel);
  }, [inscripcion, idSorteoConvocatoria, idApartamento, historialInscripciones]);

  const sorteosParaConsulta = useMemo(
    () => combinarSorteosConsulta(convsAbiertas, historialInscripciones, idApartamento),
    [convsAbiertas, historialInscripciones, idApartamento]
  );

  const otrasInscripcionesMismoApto = useMemo(() => {
    const idApto = parseInt(idApartamento, 10);
    const convSel = parseInt(idSorteoConvocatoria, 10);
    if (!idApto) return [];
    return normalizeArray(historialInscripciones).filter((row) => {
      if (idApartamentoRow(row) !== idApto) return false;
      return !convSel || idConvocatoriaRow(row) !== convSel;
    });
  }, [historialInscripciones, idApartamento, idSorteoConvocatoria]);

  const puedeEditarInscripcion = useMemo(() => {
    if (!inscripcionSorteoActual) return true;
    const est = String(inscripcionSorteoActual.estado ?? inscripcionSorteoActual.Estado ?? "").toUpperCase();
    if (est === "APROBADO") return false;
    return est === "PENDIENTE" || est === "RECHAZADO" || est === "REVISION" || est === "";
  }, [inscripcionSorteoActual]);

  const enTabInscripcion = activeTab === "inscripcion";

  const enviarDocumentacion = async (idConvocatoriaNum, idApartamentoNum, confirmarReemplazo) => {
    const idTipo = parseInt(idSorteoTipoVehiculo, 10);
    const data = await SorteoService.enviarInscripcion(
      idConvocatoriaNum,
      idApartamentoNum,
      idTipo,
      placaVehiculo,
      esDiscapacitado,
      soat,
      tecnomecanica,
      tarjetaPropiedad,
      documento,
      confirmarReemplazo
    );
    setInscripcion(data);
    setSoat(null);
    setTecnomecanica(null);
    setTarjetaPropiedad(null);
    setDocumento(null);
    try {
      const historial = await SorteoService.listarMisInscripciones();
      setHistorialInscripciones(normalizeArray(historial));
    } catch {
      /* historial opcional */
    }
    const pubs = await SorteoService.listarPublicaciones();
    setPublicaciones(pubs || []);
    setActiveTab("estado");
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    if (!portalResidente) return;
    const id = parseInt(idApartamento, 10);
    const idConv = parseInt(idSorteoConvocatoria, 10);
    if (!idConv) {
      setError("Seleccione el sorteo al que desea inscribirse.");
      return;
    }
    if (!id) {
      setError("Seleccione el apartamento al que aplica la inscripción.");
      return;
    }
    if (!idSorteoTipoVehiculo) {
      setError("Seleccione el tipo de vehículo.");
      return;
    }
    if (!String(placaVehiculo || "").trim()) {
      setError("Indique la placa del vehículo.");
      return;
    }
    if (!soat || !tecnomecanica || !tarjetaPropiedad || !documento) {
      setError("Debe adjuntar los cuatro documentos: SOAT, tecnomecánica, tarjeta de propiedad y documento de identidad.");
      return;
    }
    setError(null);

    try {
      let existente = buscarInscripcionPorAptoSorteo(historialInscripciones, id, idConv);
      if (!existente) {
        existente = await SorteoService.obtenerMiInscripcion(id, idConv);
      }
      if (existente) {
        const est = String(existente.estado ?? existente.Estado ?? "").toUpperCase();
        if (est === "APROBADO") {
          setError("Su inscripción para este apartamento en el sorteo seleccionado ya fue aprobada; no puede sustituirla.");
          setInscripcion(existente);
          return;
        }
        setInscripcion(existente);
        setShowModalReemplazo(true);
        return;
      }
    } catch {
      setError("No se pudo comprobar si ya existe una inscripción para este apartamento.");
      return;
    }

    setSaving(true);
    try {
      await enviarDocumentacion(idConv, id, false);
    } catch (e) {
      try {
        const historial = normalizeArray(await SorteoService.listarMisInscripciones());
        setHistorialInscripciones(historial);
        const conflicto = buscarInscripcionPorAptoSorteo(historial, id, idConv);
        if (conflicto) {
          setInscripcion(conflicto);
        }
      } catch {
        /* historial opcional */
      }
      setError(e.message || "No se pudo guardar la inscripción.");
    } finally {
      setSaving(false);
    }
  };

  const toggleModalReemplazo = useCallback(() => {
    if (saving) return;
    setShowModalReemplazo(false);
  }, [saving]);

  const confirmarReemplazoYEnviar = async () => {
    const id = parseInt(idApartamento, 10);
    const idConv = parseInt(idSorteoConvocatoria, 10);
    setShowModalReemplazo(false);
    setSaving(true);
    setError(null);
    try {
      await enviarDocumentacion(idConv, id, true);
    } catch (e) {
      setError(e.message || "No se pudo guardar la inscripción.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Container fluid>
      <ApiErrorModal message={error} onClose={() => setError(null)} />
      <ConfirmModal
        isOpen={showModalReemplazo}
        toggle={toggleModalReemplazo}
        title="Reemplazar inscripción"
        primaryLabel="Aceptar y reemplazar"
        onPrimaryClick={confirmarReemplazoYEnviar}
        primaryDisabled={saving}
        secondaryLabel="Cancelar"
        dialogMaxWidth="480px"
      >
        <p className="mb-2">
          Ya existe una inscripción de este apartamento en el sorteo seleccionado. Si continúa,{" "}
          <strong>se eliminará ese registro anterior</strong> (incluida la información previa) y se creará una
          inscripción nueva con los documentos que acaba de adjuntar.
        </p>
        <p className="text-muted small mb-0">
          Solo puede haber una inscripción por apartamento en cada sorteo. Puede inscribir el mismo apartamento
          en otros sorteos abiertos desde el selector de sorteo. Consulte el historial en la pestaña «Histórico».
        </p>
      </ConfirmModal>

      <MessageModal
        isOpen={!!detalleHistorial}
        onClose={() => setDetalleHistorial(null)}
        title="Detalle de inscripción"
        buttonLabel="Cerrar"
        dialogMaxWidth="720px"
      >
        <SorteoInscripcionDetalleView inscripcion={detalleHistorial} />
      </MessageModal>

      <style>{`
        .sorteo-tabs {
          display: flex;
          width: 100%;
          border-bottom: 2px solid ${tabStyles.borderColor};
          margin: 0;
        }
        .sorteo-tabs .nav-item { flex: 1 1 0; text-align: center; }
        .sorteo-tabs .nav-link {
          width: 100%;
          border: none;
          border-bottom: 3px solid transparent;
          border-radius: 0.25rem 0.25rem 0 0;
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .sorteo-tabs .nav-link:hover {
          background-color: ${tabStyles.hoverBg} !important;
          color: ${tabStyles.inactiveColor} !important;
          border-bottom-color: transparent !important;
        }
        .card-admin-tabs > .card-body.sorteo-card-body {
          padding: 1.25rem 1.5rem 1.75rem !important;
          overflow-x: hidden;
        }
        .sorteo-inscripcion-form .form-group {
          margin-bottom: 0;
        }
        .sorteo-discapacitado-check {
          margin-top: 0.25rem;
          margin-bottom: 0;
        }
        .sorteo-discapacitado-check .form-check-label {
          display: inline-flex;
          align-items: center;
          min-height: 22px;
          padding-left: 35px;
          line-height: 1.2;
          text-transform: none;
          font-weight: 500;
          position: relative;
        }
        .sorteo-discapacitado-check .form-check-sign::before,
        .sorteo-discapacitado-check .form-check-sign::after {
          top: 50%;
          transform: translateY(-50%);
          margin-left: -23px;
        }
        .sorteo-discapacitado-check .sorteo-discapacitado-text {
          position: relative;
          top: 2px;
        }
        .sorteo-docs-table td {
          vertical-align: middle;
          border: none;
          padding: 0.55rem 0.75rem 0.55rem 0;
        }
        .sorteo-docs-table .sorteo-doc-label {
          width: 11.5rem;
          min-width: 9rem;
          font-weight: 600;
          color: #888;
          text-transform: uppercase;
          font-size: 0.78rem;
          letter-spacing: 0.02em;
          white-space: nowrap;
        }
        .sorteo-docs-table .sorteo-doc-btn {
          width: 11.75rem;
          white-space: nowrap;
        }
        .sorteo-docs-table .sorteo-doc-upload-btn {
          min-width: 10.75rem;
        }
        .sorteo-docs-table .sorteo-doc-status {
          padding-left: 0.25rem;
        }
        @media (max-width: 767.98px) {
          .sorteo-docs-table .sorteo-doc-label,
          .sorteo-docs-table .sorteo-doc-btn {
            width: auto;
            white-space: normal;
          }
          .sorteo-docs-table .sorteo-doc-upload-btn {
            min-width: 0;
            width: 100%;
          }
        }
      `}</style>
      <Row>
        <Col md="12">
          <Card className="card-admin-tabs">
            <Card.Header className="border-0 bg-transparent">
              <Nav
                variant="tabs"
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k || "inscripcion")}
                className="sorteo-tabs"
              >
                <Nav.Item>
                  <Nav.Link eventKey="inscripcion" style={navLinkStyle("inscripcion")}>
                    Inscripción
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="estado" style={navLinkStyle("estado")}>
                    Estado
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="resultados" style={navLinkStyle("resultados")}>
                    Resultados
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="historico" style={navLinkStyle("historico")}>
                    Histórico
                  </Nav.Link>
                </Nav.Item>
              </Nav>
            </Card.Header>
            <Card.Body className="sorteo-card-body">
              {!puedeUsarSorteoResidente && enTabInscripcion && !loading && (
                <Alert variant="secondary" className="mb-3">
                  Esta pantalla está pensada para residentes. Inicie sesión con el perfil de residente del
                  conjunto para inscribirse y ver el estado de su solicitud.
                </Alert>
              )}

              {puedeUsarSorteoResidente && loading && enTabInscripcion && (
                <div className="text-center py-5 text-muted">
                  <Spinner animation="border" variant="primary" className="mb-2" />
                  <div>Cargando inscripción…</div>
                </div>
              )}

              {puedeUsarSorteoResidente && !loading && enTabInscripcion && !portalResidente && (
                <Alert variant="warning" className="mb-0">
                  Debe iniciar sesión como residente del conjunto para inscribirse al sorteo.
                </Alert>
              )}

              {portalResidente && !loading && enTabInscripcion && (
                <>
                  {aptosLista.length === 0 ? (
                    <p className="text-muted mb-0">
                      No tiene apartamentos asociados en este conjunto. Contacte a la administración.
                    </p>
                  ) : convsAbiertas.length === 0 ? (
                    <SorteoInscripcionNoDisponibleAlert contexto={contextoInscripcion} />
                  ) : !puedeEditarInscripcion ? (
                    <Alert variant="info" className="mb-0">
                      Su inscripción fue aprobada y no puede modificarse. Consulte el detalle en la pestaña
                      «Estado».
                    </Alert>
                  ) : (
                    <>
                      <div className="mb-4">
                        <Card.Title as="h4" className="mb-1">
                          Inscripción al sorteo
                        </Card.Title>
                        <p className="card-category mb-0">
                          Complete los datos del vehículo y adjunte la documentación requerida.
                        </p>
                      </div>
                      <Form onSubmit={onSubmit} className="sorteo-inscripcion-form">
                        <Row className="g-3 mb-2">
                          <Col xs={12} md={6}>
                            <Form.Group controlId="sorteo-convocatoria">
                              <label>Sorteo</label>
                              <Form.Control
                                as="select"
                                value={idSorteoConvocatoria}
                                onChange={(ev) => setIdSorteoConvocatoria(ev.target.value)}
                                required
                                disabled={saving || convsAbiertas.length <= 1}
                              >
                                <option value="">Seleccione…</option>
                                {convsAbiertas.map((c) => {
                                  const idConv = c.idSorteoConvocatoria ?? c.IdSorteoConvocatoria;
                                  const num = c.numeroSorteo ?? c.NumeroSorteo;
                                  const nombre = c.nombre ?? c.Nombre ?? "";
                                  return (
                                    <option key={idConv} value={idConv}>
                                      #{num} — {nombre}
                                    </option>
                                  );
                                })}
                              </Form.Control>
                            </Form.Group>
                          </Col>
                        </Row>
                        <Row className="g-3">
                          <Col xs={12} md={4}>
                            <Form.Group controlId="sorteo-apto">
                              <label>Apartamento</label>
                              <Form.Control
                                as="select"
                                value={idApartamento}
                                onChange={(ev) => setIdApartamento(ev.target.value)}
                                required
                                disabled={saving}
                              >
                                <option value="">Seleccione…</option>
                                {aptosLista.map((a) => {
                                  const idApto = a.idApartamento ?? a.IdApartamento;
                                  const etiqueta = a.etiqueta ?? a.Etiqueta ?? `#${idApto}`;
                                  return (
                                    <option key={idApto} value={idApto}>
                                      {etiqueta}
                                    </option>
                                  );
                                })}
                              </Form.Control>
                            </Form.Group>
                          </Col>
                          <Col xs={12} md={4}>
                            <Form.Group controlId="sorteo-tipo-veh">
                              <label>Tipo de vehículo</label>
                              <Form.Control
                                as="select"
                                value={idSorteoTipoVehiculo}
                                onChange={(ev) => setIdSorteoTipoVehiculo(ev.target.value)}
                                required
                                disabled={saving || tiposVehiculo.length === 0}
                              >
                                <option value="">
                                  {tiposVehiculo.length === 0 ? "Cargando tipos…" : "Seleccione…"}
                                </option>
                                {tiposVehiculo.map((t) => {
                                  const idTipo = t.idSorteoTipoVehiculo ?? t.IdSorteoTipoVehiculo;
                                  return (
                                    <option key={idTipo} value={idTipo}>
                                      {t.nombre || t.Nombre || t.codigo || t.Codigo || idTipo}
                                    </option>
                                  );
                                })}
                              </Form.Control>
                            </Form.Group>
                          </Col>
                          <Col xs={12} md={4}>
                            <Form.Group controlId="sorteo-placa">
                              <label>Placa del vehículo</label>
                              <Form.Control
                                type="text"
                                maxLength={20}
                                value={placaVehiculo}
                                onChange={(ev) => setPlacaVehiculo(ev.target.value)}
                                disabled={saving}
                                placeholder="Ej. ABC123"
                                required
                              />
                            </Form.Group>
                          </Col>
                        </Row>
                        {aptosLista.length > 1 && (
                          <Form.Text className="text-muted d-block mt-2 mb-1">
                            Si tiene más de un apartamento, elija a cuál corresponde esta inscripción.
                          </Form.Text>
                        )}
                        <div className="mt-3 mb-1">
                          <Form.Check className="sorteo-discapacitado-check">
                            <Form.Check.Label htmlFor="sorteo-es-discapacitado">
                              <Form.Check.Input
                                id="sorteo-es-discapacitado"
                                type="checkbox"
                                checked={esDiscapacitado}
                                onChange={(ev) => setEsDiscapacitado(ev.target.checked)}
                                disabled={saving}
                              />
                              <span className="form-check-sign" aria-hidden />
                              <span className="sorteo-discapacitado-text">Discapacitado</span>
                            </Form.Check.Label>
                          </Form.Check>
                        </div>

                        <hr className="my-4" />
                        <p className="mb-3 font-weight-bold" style={{ fontSize: "0.95rem" }}>
                          Documentación del vehículo
                        </p>
                        <DocumentacionSorteo
                          disabled={saving}
                          archivos={[
                            {
                              id: "sorteo-soat",
                              label: "SOAT",
                              file: soat,
                              onChange: setSoat,
                            },
                            {
                              id: "sorteo-tecno",
                              label: "Tecnomecánica",
                              file: tecnomecanica,
                              onChange: setTecnomecanica,
                            },
                            {
                              id: "sorteo-tarjeta",
                              label: "Tarjeta de propiedad",
                              file: tarjetaPropiedad,
                              onChange: setTarjetaPropiedad,
                            },
                            {
                              id: "sorteo-doc",
                              label: "Documento de identidad",
                              file: documento,
                              onChange: setDocumento,
                            },
                          ]}
                        />

                        <Form.Text className="text-muted d-block mt-3 mb-4">
                          Formatos permitidos: PDF o imagen (JPG, PNG). Tamaño máximo 10 MB por archivo.
                        </Form.Text>

                        <div className="d-flex justify-content-end pt-1">
                          <AdminGuardarButton disabled={saving}>
                            {saving ? "Enviando…" : "Enviar inscripción"}
                          </AdminGuardarButton>
                        </div>
                      </Form>
                    </>
                  )}
                </>
              )}

              {activeTab === "resultados" &&
                (loading ? (
                  <div className="text-center py-4 text-muted">
                    <Spinner animation="border" size="sm" className="me-2" />
                    Cargando publicaciones…
                  </div>
                ) : publicaciones.length === 0 ? (
                  <p className="text-muted mb-0">No hay publicaciones de resultados en este momento.</p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {publicaciones.map((p) => (
                      <Card key={p.idPublicacion} className="border-light shadow-sm">
                        <Card.Body>
                          <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                            <Card.Title as="h6" className="mb-0">
                              {p.titulo}
                            </Card.Title>
                            <small className="text-muted">
                              {p.fechaPublicacion ? formatApiDateTime(p.fechaPublicacion) : ""}
                            </small>
                          </div>
                          <div className="text-muted" style={{ whiteSpace: "pre-wrap" }}>
                            {p.detalle}
                          </div>
                        </Card.Body>
                      </Card>
                    ))}
                  </div>
                ))}

              {portalResidente && !loading && activeTab === "estado" && (
                <>
                  {convsAbiertas.length === 0 && historialInscripciones.length === 0 ? (
                    <SorteoInscripcionNoDisponibleAlert contexto={contextoInscripcion} />
                  ) : (
                    <>
                      <Row className="g-3 mb-3">
                        <Col xs={12} md={6}>
                          <Form.Group controlId="estado-apto">
                            <label>Apartamento</label>
                            <Form.Control
                              as="select"
                              value={idApartamento}
                              onChange={(ev) => setIdApartamento(ev.target.value)}
                            >
                              <option value="">Seleccione…</option>
                              {aptosLista.map((a) => {
                                const idApto = a.idApartamento ?? a.IdApartamento;
                                const etiqueta = a.etiqueta ?? a.Etiqueta ?? `#${idApto}`;
                                return (
                                  <option key={idApto} value={idApto}>
                                    {etiqueta}
                                  </option>
                                );
                              })}
                            </Form.Control>
                          </Form.Group>
                        </Col>
                        <Col xs={12} md={6}>
                          <Form.Group controlId="estado-sorteo">
                            <label>Sorteo</label>
                            <Form.Control
                              as="select"
                              value={idSorteoConvocatoria}
                              onChange={(ev) => setIdSorteoConvocatoria(ev.target.value)}
                            >
                              <option value="">Seleccione…</option>
                              {sorteosParaConsulta.map((c) => {
                                const idConv = c.idSorteoConvocatoria ?? c.IdSorteoConvocatoria;
                                const num = c.numeroSorteo ?? c.NumeroSorteo;
                                const nombre = c.nombre ?? c.Nombre ?? "";
                                return (
                                  <option key={idConv} value={idConv}>
                                    #{num} — {nombre}
                                  </option>
                                );
                              })}
                            </Form.Control>
                          </Form.Group>
                        </Col>
                      </Row>
                      {!idSorteoConvocatoria ? (
                        <p className="text-muted mb-0">Seleccione el sorteo que desea consultar.</p>
                      ) : !idApartamento ? (
                        <p className="text-muted mb-0">Seleccione el apartamento que desea consultar.</p>
                      ) : !inscripcionSorteoActual ? (
                        <>
                          <p className="text-muted mb-2">
                            No hay inscripción para este apartamento en el sorteo seleccionado. Use la pestaña
                            «Inscripción» para enviar la documentación.
                          </p>
                          {otrasInscripcionesMismoApto.length > 0 && (
                            <Alert variant="info" className="mb-0">
                              <strong className="d-block mb-1">Inscripciones en otros sorteos</strong>
                              <ul className="mb-0 ps-3">
                                {otrasInscripcionesMismoApto.map((row) => {
                                  const idRow = row.idInscripcion ?? row.IdInscripcion;
                                  const num = row.sorteoNumero ?? row.SorteoNumero;
                                  const nombre = row.sorteoNombre ?? row.SorteoNombre ?? "";
                                  const idConv = idConvocatoriaRow(row);
                                  return (
                                    <li key={idRow}>
                                      Sorteo #{num} — {nombre}{" "}
                                      <Button
                                        variant="link"
                                        className="p-0 align-baseline"
                                        onClick={() => setIdSorteoConvocatoria(String(idConv))}
                                      >
                                        Ver en este listado
                                      </Button>
                                    </li>
                                  );
                                })}
                              </ul>
                            </Alert>
                          )}
                        </>
                      ) : (
                        <SorteoInscripcionDetalleView inscripcion={inscripcionSorteoActual} />
                      )}
                    </>
                  )}
                </>
              )}

              {portalResidente && !loading && activeTab === "historico" && (
                <>
                  {historialInscripciones.length === 0 ? (
                    <p className="text-muted mb-0">Aún no tiene inscripciones registradas en sorteos.</p>
                  ) : (
                    <Table responsive className="usuarios-tabla mb-0">
                      <thead>
                        <tr>
                          <th>Sorteo</th>
                          <th>Apartamento</th>
                          <th>Estado</th>
                          <th>Registrado</th>
                          <th className="th-acciones text-end">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {historialInscripciones.map((row) => {
                          const idRow = row.idInscripcion ?? row.IdInscripcion;
                          const num = row.sorteoNumero ?? row.SorteoNumero;
                          const nombre = row.sorteoNombre ?? row.SorteoNombre ?? "";
                          const etiqueta = row.etiquetaApartamento ?? row.EtiquetaApartamento ?? "—";
                          const est = row.estado ?? row.Estado ?? "";
                          const estNombre = row.estadoNombre ?? row.EstadoNombre ?? est;
                          return (
                            <tr key={idRow}>
                              <td>
                                {num ? `#${num}` : ""}
                                {num && nombre ? " — " : ""}
                                {nombre}
                              </td>
                              <td>{etiqueta}</td>
                              <td>
                                <Badge bg={estadoBadgeSorteo(est)}>{estNombre || "—"}</Badge>
                              </td>
                              <td>{row.creadoEn ? formatApiDateTime(row.creadoEn) : "—"}</td>
                              <td className="td-acciones text-end">
                                <Button
                                  variant="link"
                                  className="p-0"
                                  onClick={() => setDetalleHistorial(row)}
                                >
                                  Ver detalles
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </Table>
                  )}
                </>
              )}

              {!puedeUsarSorteoResidente && activeTab !== "resultados" && activeTab !== "historico" && (
                <p className="text-muted small mb-0">
                  Cambie de pestaña para ver «Resultados» o inicie sesión como residente para las demás
                  opciones.
                </p>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default SorteoPage;
