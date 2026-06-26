import React, { useEffect, useState } from "react";
import { Alert, Col, Form, Row, Spinner } from "react-bootstrap";
import { AdminCancelButton, AdminGuardarButton } from "components/AdminFormActions/AdminFormActions";
import { ThemeFormCheck } from "components/ThemeFormCheck/ThemeFormCheck";
import * as SorteoAdminService from "services/SorteoAdminService";
import { datetimeLocalToIso, nowDatetimeLocalInput, toDatetimeLocalInput } from "utils/datetimeLocal";

const ESTADOS = [
  { value: "EN_ESPERA", label: "En espera" },
  { value: "ABIERTO", label: "Abierto" },
  { value: "CERRADO", label: "Cerrado" },
];

function mapConvocatoriaToForm(data) {
  return {
    nombre: data.nombre ?? "",
    descripcion: data.descripcion ?? "",
    estado: data.estado ?? "EN_ESPERA",
    activo: data.activo !== false,
    cantidadGanadores: data.cantidadGanadores ?? 1,
    cantidadCupos: data.cantidadCupos ?? "",
    resultadoPublicado: data.resultadoPublicado === true,
    observaciones: data.observaciones ?? "",
    fechaCreacion: toDatetimeLocalInput(data.fechaCreacion) || nowDatetimeLocalInput(),
    fechaInicioInscripcion: toDatetimeLocalInput(data.fechaInicioInscripcion),
    fechaFinInscripcion: toDatetimeLocalInput(data.fechaFinInscripcion),
    fechaSorteo: toDatetimeLocalInput(data.fechaSorteo),
    fechaInicioUso: toDatetimeLocalInput(data.fechaInicioUso),
    fechaFinUso: toDatetimeLocalInput(data.fechaFinUso),
  };
}

export default function SorteoConvocatoriaForm({
  convocatoriaId = null,
  onSuccess,
  onCancel,
  savingExternal = false,
}) {
  const esEdicion = convocatoriaId != null;
  const [loading, setLoading] = useState(esEdicion);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [estado, setEstado] = useState("EN_ESPERA");
  const [activo, setActivo] = useState(true);
  const [cantidadGanadores, setCantidadGanadores] = useState(1);
  const [cantidadCupos, setCantidadCupos] = useState("");
  const [resultadoPublicado, setResultadoPublicado] = useState(false);
  const [observaciones, setObservaciones] = useState("");
  const [fechaCreacion, setFechaCreacion] = useState(nowDatetimeLocalInput);
  const [fechaInicioInscripcion, setFechaInicioInscripcion] = useState("");
  const [fechaFinInscripcion, setFechaFinInscripcion] = useState("");
  const [fechaSorteo, setFechaSorteo] = useState("");
  const [fechaInicioUso, setFechaInicioUso] = useState("");
  const [fechaFinUso, setFechaFinUso] = useState("");

  useEffect(() => {
    if (!esEdicion) return;
    let cancelled = false;
    setLoading(true);
    setFormError(null);
    SorteoAdminService.obtenerConvocatoria(convocatoriaId)
      .then((data) => {
        if (cancelled || !data) return;
        const f = mapConvocatoriaToForm(data);
        setNombre(f.nombre);
        setDescripcion(f.descripcion);
        setEstado(f.estado);
        setActivo(f.activo);
        setCantidadGanadores(f.cantidadGanadores);
        setCantidadCupos(f.cantidadCupos === "" || f.cantidadCupos == null ? "" : String(f.cantidadCupos));
        setResultadoPublicado(f.resultadoPublicado);
        setObservaciones(f.observaciones);
        setFechaCreacion(f.fechaCreacion);
        setFechaInicioInscripcion(f.fechaInicioInscripcion);
        setFechaFinInscripcion(f.fechaFinInscripcion);
        setFechaSorteo(f.fechaSorteo);
        setFechaInicioUso(f.fechaInicioUso);
        setFechaFinUso(f.fechaFinUso);
      })
      .catch((e) => {
        if (!cancelled) setFormError(e.message || "No se pudo cargar el sorteo.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [esEdicion, convocatoriaId]);

  const disabled = saving || savingExternal || loading;

  const buildPayload = () => ({
    nombre: nombre.trim(),
    descripcion: descripcion.trim() || null,
    estado,
    activo,
    cantidadGanadores: Number(cantidadGanadores) || 1,
    cantidadCupos: cantidadCupos === "" ? null : Number(cantidadCupos),
    resultadoPublicado,
    observaciones: observaciones.trim() || null,
    fechaCreacion: datetimeLocalToIso(fechaCreacion),
    fechaInicioInscripcion: datetimeLocalToIso(fechaInicioInscripcion),
    fechaFinInscripcion: datetimeLocalToIso(fechaFinInscripcion),
    fechaSorteo: datetimeLocalToIso(fechaSorteo),
    fechaInicioUso: fechaInicioUso ? datetimeLocalToIso(fechaInicioUso) : null,
    fechaFinUso: fechaFinUso ? datetimeLocalToIso(fechaFinUso) : null,
  });

  const onSubmit = async (ev) => {
    ev.preventDefault();
    setFormError(null);
    if (!nombre.trim()) {
      setFormError("Indique el nombre del sorteo.");
      return;
    }
    if (!fechaInicioInscripcion || !fechaFinInscripcion || !fechaSorteo || !fechaCreacion) {
      setFormError("Complete las fechas de inscripción, sorteo y creación.");
      return;
    }
    setSaving(true);
    try {
      const payload = buildPayload();
      if (esEdicion) {
        await SorteoAdminService.actualizarConvocatoria(convocatoriaId, payload);
      } else {
        await SorteoAdminService.crearConvocatoria(payload);
      }
      onSuccess?.();
    } catch (e) {
      setFormError(e.message || `No se pudo ${esEdicion ? "actualizar" : "crear"} el sorteo.`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="px-4 py-5 text-center text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Cargando sorteo…
      </div>
    );
  }

  return (
    <div className="px-3 pb-2">
      {formError && (
        <Alert variant="danger" className="py-2">
          {formError}
        </Alert>
      )}
      <Form onSubmit={onSubmit}>
        <Row className="g-3">
          <Col md={6}>
            <Form.Group>
              <Form.Label>Nombre</Form.Label>
              <Form.Control value={nombre} onChange={(e) => setNombre(e.target.value)} required disabled={disabled} />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Estado</Form.Label>
              <Form.Control as="select" value={estado} onChange={(e) => setEstado(e.target.value)} disabled={disabled}>
                {ESTADOS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Form.Control>
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Fecha creación registro</Form.Label>
              <Form.Control
                type="datetime-local"
                value={fechaCreacion}
                onChange={(e) => setFechaCreacion(e.target.value)}
                required
                disabled={disabled}
              />
            </Form.Group>
          </Col>
          <Col md={12}>
            <Form.Group>
              <Form.Label>Descripción / reglas</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                disabled={disabled}
              />
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group>
              <Form.Label>Inicio inscripción</Form.Label>
              <Form.Control
                type="datetime-local"
                value={fechaInicioInscripcion}
                onChange={(e) => setFechaInicioInscripcion(e.target.value)}
                required
                disabled={disabled}
              />
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group>
              <Form.Label>Fin inscripción</Form.Label>
              <Form.Control
                type="datetime-local"
                value={fechaFinInscripcion}
                onChange={(e) => setFechaFinInscripcion(e.target.value)}
                required
                disabled={disabled}
              />
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group>
              <Form.Label>Fecha sorteo</Form.Label>
              <Form.Control
                type="datetime-local"
                value={fechaSorteo}
                onChange={(e) => setFechaSorteo(e.target.value)}
                required
                disabled={disabled}
              />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Cant. ganadores</Form.Label>
              <Form.Control
                type="number"
                min={1}
                value={cantidadGanadores}
                onChange={(e) => setCantidadGanadores(e.target.value)}
                disabled={disabled}
              />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Cant. cupos</Form.Label>
              <Form.Control
                type="number"
                min={0}
                value={cantidadCupos}
                onChange={(e) => setCantidadCupos(e.target.value)}
                disabled={disabled}
                placeholder="Opcional"
              />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Inicio uso</Form.Label>
              <Form.Control
                type="datetime-local"
                value={fechaInicioUso}
                onChange={(e) => setFechaInicioUso(e.target.value)}
                disabled={disabled}
              />
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group>
              <Form.Label>Fin uso</Form.Label>
              <Form.Control
                type="datetime-local"
                value={fechaFinUso}
                onChange={(e) => setFechaFinUso(e.target.value)}
                disabled={disabled}
              />
            </Form.Group>
          </Col>
          <Col md={12}>
            <Form.Group>
              <Form.Label>Observaciones</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                disabled={disabled}
              />
            </Form.Group>
          </Col>
          <Col md={12} className="d-flex flex-wrap gap-4 align-items-center">
            <ThemeFormCheck
              id={esEdicion ? "sorteo-conv-activo-edit" : "sorteo-conv-activo"}
              label="Activo"
              checked={activo}
              onChange={setActivo}
              disabled={disabled}
              inline
            />
            <ThemeFormCheck
              id={esEdicion ? "sorteo-conv-res-pub-edit" : "sorteo-conv-res-pub"}
              label="Resultado publicado"
              checked={resultadoPublicado}
              onChange={setResultadoPublicado}
              disabled={disabled}
              inline
            />
          </Col>
        </Row>
        <Row>
          <Col md={12} className="d-flex justify-content-end mt-3">
            {onCancel && <AdminCancelButton type="button" onClick={onCancel} disabled={disabled} />}
            <AdminGuardarButton disabled={disabled}>
              {saving ? "Guardando…" : esEdicion ? "Actualizar sorteo" : "Crear sorteo"}
            </AdminGuardarButton>
          </Col>
        </Row>
      </Form>
    </div>
  );
}
