import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Row,
  Spinner,
} from "react-bootstrap";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import { requestBlob } from "config/apiClient";
import * as SorteoAdminService from "services/SorteoAdminService";
import { formatApiDateTime } from "utils/formatApiDateTime";

/** Alineados con sorteo_estado_inscripcion.codigo en BD */
const OPCIONES_ESTADO = [
  { codigo: "PENDIENTE", etiqueta: "Pendiente de revisión" },
  { codigo: "REVISION", etiqueta: "En revisión" },
  { codigo: "APROBADO", etiqueta: "Aprobado" },
  { codigo: "RECHAZADO", etiqueta: "Rechazado" },
];

function etiquetaEstado(codigo) {
  return OPCIONES_ESTADO.find((o) => o.codigo === codigo)?.etiqueta || codigo;
}

/** Texto del modal según acción y apartamento */
function mensajeConfirmacionGuardado({
  apartamentoEtiqueta,
  estadoAnterior,
  estadoNuevo,
  soloObservaciones,
}) {
  const apt = apartamentoEtiqueta?.trim() || "este apartamento";
  const ant = (estadoAnterior || "").toUpperCase();
  const nue = (estadoNuevo || "").toUpperCase();

  if (soloObservaciones) {
    return (
      <>
        <p className="mb-2">
          Va a <strong>actualizar las observaciones</strong> para la inscripción del apartamento{" "}
          <strong>«{apt}»</strong>. El estado seguirá siendo <strong>{etiquetaEstado(ant)}</strong>.
        </p>
        <p className="text-muted small mb-0">¿Desea continuar?</p>
      </>
    );
  }

  if (nue === "RECHAZADO" && ant !== "RECHAZADO") {
    return (
      <>
        <p className="mb-2">
          Está por <strong>rechazar</strong> la inscripción al sorteo del apartamento{" "}
          <strong>«{apt}»</strong>.
        </p>
        <p className="text-muted small mb-0">¿Desea continuar?</p>
      </>
    );
  }
  if (nue === "APROBADO" && ant !== "APROBADO") {
    return (
      <>
        <p className="mb-2">
          Está por <strong>aprobar</strong> la inscripción al sorteo del apartamento{" "}
          <strong>«{apt}»</strong>.
        </p>
        <p className="text-muted small mb-0">¿Desea continuar?</p>
      </>
    );
  }
  if (nue === "PENDIENTE" && ant !== "PENDIENTE") {
    return (
      <>
        <p className="mb-2">
          Va a dejar la inscripción como <strong>{etiquetaEstado(nue)}</strong> para el apartamento{" "}
          <strong>«{apt}»</strong>
          {ant === "RECHAZADO" ? " (por ejemplo, tras un rechazo previo)." : "."}
        </p>
        <p className="text-muted small mb-0">¿Desea continuar?</p>
      </>
    );
  }
  if (nue === "REVISION" && ant !== "REVISION") {
    return (
      <>
        <p className="mb-2">
          Va a marcar la inscripción como <strong>en revisión</strong> para «{apt}».
        </p>
        <p className="text-muted small mb-0">¿Desea continuar?</p>
      </>
    );
  }

  return (
    <>
      <p className="mb-2">
        Se guardará el estado <strong>{etiquetaEstado(nue)}</strong> y las observaciones indicadas para el
        apartamento <strong>«{apt}»</strong>.
      </p>
      <p className="text-muted small mb-0">¿Desea continuar?</p>
    </>
  );
}

async function abrirArchivoSiOk(relPath, label) {
  const path = relPath.startsWith("/") ? relPath : `/${relPath}`;
  try {
    const res = await requestBlob(path, { method: "GET" });
    if (!res.ok) {
      throw new Error(`No se pudo abrir «${label}» (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 120000);
  } catch (e) {
    throw new Error(e.message || `Error al abrir «${label}».`);
  }
}

function SorteoAdminInscripcionDetallePage() {
  const { idInscripcion } = useParams();
  const id = parseInt(idInscripcion, 10);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dto, setDto] = useState(null);
  const [codigoEstadoEdicion, setCodigoEstadoEdicion] = useState("");
  const [observacionesEdicion, setObservacionesEdicion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const cargar = useCallback(async () => {
    if (!id) {
      setError("Identificador inválido.");
      setLoading(false);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await SorteoAdminService.obtenerInscripcion(id);
      setDto(data);
    } catch (e) {
      setError(e.message || "No se encontró la inscripción.");
      setDto(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    if (!dto) return;
    const c = (dto.estado || "").trim().toUpperCase();
    setCodigoEstadoEdicion(OPCIONES_ESTADO.some((o) => o.codigo === c) ? c : "PENDIENTE");
    setObservacionesEdicion(dto.observacionesEstado ?? "");
  }, [dto]);

  const etiquetaBadgeEstado = (codigo) => {
    const u = (codigo || "").toUpperCase();
    if (u === "APROBADO") return "success";
    if (u === "RECHAZADO") return "danger";
    if (u === "REVISION") return "info";
    return "warning";
  };

  const solicitarGuardar = () => {
    if (!dto) return;
    const cod = codigoEstadoEdicion.trim();
    if (!cod) {
      setError("Seleccione el estado de la inscripción.");
      return;
    }
    const estadoAnt = (dto.estado || "").trim().toUpperCase();
    const estadoNuevo = cod.toUpperCase();
    const obsAnt = (dto.observacionesEstado ?? "").trim();
    const obsNueva = observacionesEdicion.trim();
    if (estadoAnt === estadoNuevo && obsAnt === obsNueva) {
      setError("No hay cambios para guardar.");
      return;
    }
    setError(null);
    setShowConfirmModal(true);
  };

  const toggleConfirmModal = useCallback(() => {
    if (guardando) return;
    setShowConfirmModal(false);
  }, [guardando]);

  const ejecutarGuardar = async () => {
    const cod = codigoEstadoEdicion.trim();
    setShowConfirmModal(false);
    setGuardando(true);
    setError(null);
    try {
      const actualizado = await SorteoAdminService.cambiarEstadoInscripcion(id, {
        codigoEstado: cod,
        observaciones: observacionesEdicion,
      });
      setDto(actualizado);
    } catch (e) {
      setError(e.message || "No se pudo guardar.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Container fluid className="py-3">
      <div className="mb-3">
        <Link to="/admin/parqueaderos/sorteo-admin">
          ← Volver a Sorteo admin
        </Link>
      </div>

      {loading && (
        <div className="text-center py-5 text-muted">
          <Spinner animation="border" size="sm" className="me-2" />
          Cargando…
        </div>
      )}

      {!loading && error && <Alert variant="danger">{error}</Alert>}

      <ConfirmModal
        isOpen={showConfirmModal}
        toggle={toggleConfirmModal}
        title="Confirmar cambios"
        primaryLabel="Sí, guardar"
        onPrimaryClick={ejecutarGuardar}
        primaryDisabled={guardando}
        secondaryLabel="Cancelar"
        dialogMaxWidth="480px"
      >
        {dto &&
          mensajeConfirmacionGuardado({
            apartamentoEtiqueta: dto.apartamentoEtiqueta,
            estadoAnterior: dto.estado,
            estadoNuevo: codigoEstadoEdicion.trim(),
            soloObservaciones:
              (dto.estado || "").trim().toUpperCase() === codigoEstadoEdicion.trim().toUpperCase(),
          })}
      </ConfirmModal>

      {!loading && dto && (
        <Card>
          <Card.Header as="h5">Inscripción #{dto.idInscripcion}</Card.Header>
          <Card.Body>
            <Row className="g-3 mb-3">
              <Col md={6}>
                <div className="text-muted small">Estado actual</div>
                <div className="d-flex align-items-center gap-2 flex-wrap mt-1">
                  <Badge bg={etiquetaBadgeEstado(dto.estado)}>
                    {dto.estadoNombre || dto.estado || "—"}
                  </Badge>
                  {dto.estado && dto.estadoNombre && (
                    <span className="text-muted small">({dto.estado})</span>
                  )}
                </div>
              </Col>
              <Col md={6}>
                <div className="text-muted small">Registrada</div>
                <div>{dto.creadoEn ? formatApiDateTime(dto.creadoEn) : "—"}</div>
              </Col>
              <Col md={12}>
                <div className="text-muted small">Observaciones guardadas (vista previa)</div>
                <div style={{ whiteSpace: "pre-wrap" }}>{dto.observacionesEstado || "—"}</div>
              </Col>
            </Row>

            <>
                <h6 className="border-bottom pb-2 mt-2">Gestionar estado y comentario</h6>
                <Alert variant="light" className="small border mb-3">
                  Elija el estado y las observaciones; al pulsar «Guardar cambios» se pedirá confirmación antes
                  de aplicar. El comentario es opcional; el residente lo verá en el portal del sorteo.
                </Alert>
                <Row className="g-3 mb-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Estado</Form.Label>
                      <Form.Select
                        value={codigoEstadoEdicion}
                        disabled={guardando}
                        onChange={(e) => setCodigoEstadoEdicion(e.target.value)}
                      >
                        {OPCIONES_ESTADO.map((o) => (
                          <option key={o.codigo} value={o.codigo}>
                            {o.etiqueta}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label>Observaciones para el residente</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={4}
                        value={observacionesEdicion}
                        disabled={guardando}
                        onChange={(e) => setObservacionesEdicion(e.target.value)}
                        placeholder="Comentario opcional (motivo de rechazo, aclaración, etc.). Dejar vacío si no aplica."
                      />
                      <Form.Text muted>Máximo 500 caracteres en servidor.</Form.Text>
                    </Form.Group>
                  </Col>
                </Row>
                <Button variant="primary" disabled={guardando} onClick={solicitarGuardar}>
                  Guardar cambios
                </Button>
            </>

            <h6 className="border-bottom pb-2 mt-4">Residente</h6>
            <Row className="g-2 mb-3 small">
              <Col md={6}>
                <strong>Nombre:</strong> {dto.residenteNombres} {dto.residenteApellidos}
              </Col>
              <Col md={6}>
                <strong>Documento:</strong> {dto.residenteDocumento || "—"}
              </Col>
              <Col md={6}>
                <strong>Correo:</strong> {dto.residenteEmail || "—"}
              </Col>
              <Col md={6}>
                <strong>Teléfono:</strong> {dto.residenteTelefono || "—"}
              </Col>
            </Row>

            <h6 className="border-bottom pb-2">Apartamento</h6>
            <p className="mb-3">{dto.apartamentoEtiqueta}</p>

            <h6 className="border-bottom pb-2">Vehículo declarado en la inscripción</h6>
            <p className="mb-4">
              <strong>Tipo:</strong> {dto.tipoVehiculoNombre || "—"}
              <br />
              <strong>Placa:</strong>{" "}
              {dto.placaVehiculo ? (
                <span className="font-monospace">{dto.placaVehiculo}</span>
              ) : (
                "—"
              )}
              <br />
              <strong>Discapacidad:</strong>{" "}
              {dto.esDiscapacitado === true || dto.EsDiscapacitado === true ? "Sí" : "No"}
            </p>

            <h6 className="border-bottom pb-2">Documentos adjuntos</h6>
            <div className="d-flex flex-wrap gap-2">
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() =>
                  abrirArchivoSiOk(dto.urlArchivoSoat, "SOAT").catch((e) => setError(e.message))
                }
              >
                Ver SOAT
              </Button>
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() =>
                  abrirArchivoSiOk(dto.urlArchivoTecnomecanica, "Tecnomecánica").catch((e) =>
                    setError(e.message)
                  )
                }
              >
                Ver tecnomecánica
              </Button>
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() =>
                  abrirArchivoSiOk(dto.urlArchivoTarjetaPropiedad, "Tarjeta de propiedad").catch((e) =>
                    setError(e.message)
                  )
                }
              >
                Ver tarjeta de propiedad
              </Button>
              <Button
                variant="outline-primary"
                size="sm"
                onClick={() =>
                  abrirArchivoSiOk(dto.urlArchivoDocumento, "Documento").catch((e) =>
                    setError(e.message)
                  )
                }
              >
                Ver documento de identidad
              </Button>
            </div>
          </Card.Body>
        </Card>
      )}
    </Container>
  );
}

export default SorteoAdminInscripcionDetallePage;
