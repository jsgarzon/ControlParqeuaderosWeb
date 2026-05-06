import React, { useCallback, useEffect, useMemo, useState } from "react";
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
} from "react-bootstrap";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import { useTableColor } from "context/TableColorContext";
import * as SorteoService from "services/SorteoService";
import { esResidente } from "config/auth";

function hexToRgb(hex) {
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function SorteoPage() {
  const { tableColor } = useTableColor();
  const portalResidente = esResidente();

  const [activeTab, setActiveTab] = useState("inscripcion");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [apartamentos, setApartamentos] = useState([]);
  const [inscripcion, setInscripcion] = useState(null);
  const [publicaciones, setPublicaciones] = useState([]);

  const [idApartamento, setIdApartamento] = useState("");
  const [soat, setSoat] = useState(null);
  const [tecnomecanica, setTecnomecanica] = useState(null);
  const [tarjetaPropiedad, setTarjetaPropiedad] = useState(null);
  const [documento, setDocumento] = useState(null);
  const [tiposVehiculo, setTiposVehiculo] = useState([]);
  const [idSorteoTipoVehiculo, setIdSorteoTipoVehiculo] = useState("");
  const [placaVehiculo, setPlacaVehiculo] = useState("");
  const [showModalReemplazo, setShowModalReemplazo] = useState(false);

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
      const pubs = await SorteoService.listarPublicaciones();
      setPublicaciones(pubs || []);
      if (portalResidente) {
        const aptos = await SorteoService.listarApartamentos();
        setApartamentos(aptos || []);
        try {
          const tipos = await SorteoService.listarTiposVehiculoSorteo();
          setTiposVehiculo(Array.isArray(tipos) ? tipos : []);
        } catch {
          setTiposVehiculo([]);
        }
        const hint = await SorteoService.obtenerMiInscripcion();
        let nextId = "";
        if (hint?.idApartamento) nextId = String(hint.idApartamento);
        else if (aptos?.length === 1) nextId = String(aptos[0].idApartamento);
        setIdApartamento(nextId);
      }
    } catch (e) {
      setError(e.message || "No se pudo cargar la información del sorteo.");
    } finally {
      setLoading(false);
    }
  }, [portalResidente]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  useEffect(() => {
    if (!portalResidente || loading) return;
    const idNum = parseInt(idApartamento, 10);
    if (!idNum) {
      setInscripcion(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const ins = await SorteoService.obtenerMiInscripcion(idNum);
        if (!cancelled) setInscripcion(ins);
      } catch {
        if (!cancelled) setInscripcion(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idApartamento, portalResidente, loading, activeTab]);

  const puedeEditarInscripcion = useMemo(() => {
    if (!inscripcion) return true;
    const est = (inscripcion.estado || "").toUpperCase();
    if (est === "APROBADO") return false;
    return est === "PENDIENTE" || est === "RECHAZADO" || est === "REVISION" || est === "";
  }, [inscripcion]);

  const enviarDocumentacion = async (idApartamentoNum, confirmarReemplazo) => {
    const idTipo = parseInt(idSorteoTipoVehiculo, 10);
    const data = await SorteoService.enviarInscripcion(
      idApartamentoNum,
      idTipo,
      placaVehiculo,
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
    const pubs = await SorteoService.listarPublicaciones();
    setPublicaciones(pubs || []);
    setActiveTab("estado");
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    if (!portalResidente) return;
    const id = parseInt(idApartamento, 10);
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
      const existente = await SorteoService.obtenerMiInscripcion(id);
      if (existente) {
        const est = String(existente.estado || "").toUpperCase();
        if (est === "APROBADO") {
          setError("Su inscripción para este apartamento ya fue aprobada; no puede sustituirla.");
          return;
        }
        setShowModalReemplazo(true);
        return;
      }
    } catch {
      setError("No se pudo comprobar si ya existe una inscripción para este apartamento.");
      return;
    }

    setSaving(true);
    try {
      await enviarDocumentacion(id, false);
    } catch (e) {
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
    setShowModalReemplazo(false);
    setSaving(true);
    setError(null);
    try {
      await enviarDocumentacion(id, true);
    } catch (e) {
      setError(e.message || "No se pudo guardar la inscripción.");
    } finally {
      setSaving(false);
    }
  };

  const estadoBadge = (estado) => {
    const u = (estado || "").toUpperCase();
    if (u === "APROBADO") return "success";
    if (u === "RECHAZADO") return "danger";
    if (u === "REVISION") return "info";
    return "warning";
  };

  const textoObservaciones = (ins) =>
    String(
      ins?.observacionesEstado ??
        ins?.ObservacionesEstado ??
        ins?.observaciones_estado ??
        ""
    ).trim();

  return (
    <Container fluid>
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
          Ya existe una inscripción al sorteo para el apartamento seleccionado. Si continúa,{" "}
          <strong>se eliminará ese registro anterior</strong> (incluida la información previa) y se creará una
          inscripción nueva con los documentos que acaba de adjuntar.
        </p>
        <p className="text-muted small mb-0">
          Solo puede haber una inscripción vigente por apartamento; si desea corregir documentos o volver a
          intentar tras un rechazo, confirme el reemplazo.
        </p>
      </ConfirmModal>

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
                  <Nav.Link eventKey="resultados" style={navLinkStyle("resultados")}>
                    Resultados
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="estado" style={navLinkStyle("estado")}>
                    Estado
                  </Nav.Link>
                </Nav.Item>
              </Nav>
            </Card.Header>
            <Card.Body>
              {error && (
                <Alert variant="danger" dismissible onClose={() => setError(null)} className="mb-3">
                  {error}
                </Alert>
              )}

              {!portalResidente && (
                <Alert variant="secondary" className="mb-3">
                  Esta pantalla está pensada para residentes. Inicie sesión con el perfil de residente del
                  conjunto para inscribirse y ver el estado de su solicitud. Si es administrador, puede
                  revisar las publicaciones en la pestaña «Resultados» cuando existan avisos configurados
                  para el conjunto.
                </Alert>
              )}

              {portalResidente && loading && (
                <div className="text-center py-5 text-muted">
                  <Spinner animation="border" variant="primary" className="mb-2" />
                  <div>Cargando…</div>
                </div>
              )}

              {portalResidente && !loading && activeTab === "inscripcion" && (
                <>
                  {apartamentos.length === 0 ? (
                    <p className="text-muted mb-0">
                      No tiene apartamentos asociados en este conjunto. Contacte a la administración.
                    </p>
                  ) : !puedeEditarInscripcion ? (
                    <Alert variant="info" className="mb-0">
                      Su inscripción fue aprobada y no puede modificarse. Consulte el detalle en la pestaña
                      «Estado».
                    </Alert>
                  ) : (
                    <Form onSubmit={onSubmit}>
                      <Form.Group className="mb-3" controlId="sorteo-apto">
                        <Form.Label>Apartamento</Form.Label>
                        <Form.Select
                          value={idApartamento}
                          onChange={(ev) => setIdApartamento(ev.target.value)}
                          required
                          disabled={saving}
                        >
                          <option value="">Seleccione…</option>
                          {apartamentos.map((a) => (
                            <option key={a.idApartamento} value={a.idApartamento}>
                              {a.etiqueta}
                            </option>
                          ))}
                        </Form.Select>
                        <Form.Text muted>
                          Si tiene más de un apartamento, elija a cuál corresponde esta inscripción.
                        </Form.Text>
                      </Form.Group>

                      <Row className="g-3 mb-3">
                        <Col md={6}>
                          <Form.Group controlId="sorteo-tipo-veh">
                            <Form.Label>Tipo de vehículo</Form.Label>
                            <Form.Select
                              value={idSorteoTipoVehiculo}
                              onChange={(ev) => setIdSorteoTipoVehiculo(ev.target.value)}
                              required
                              disabled={saving || tiposVehiculo.length === 0}
                            >
                              <option value="">
                                {tiposVehiculo.length === 0 ? "Cargando tipos…" : "Seleccione…"}
                              </option>
                              {tiposVehiculo.map((t) => (
                                <option key={t.idSorteoTipoVehiculo} value={t.idSorteoTipoVehiculo}>
                                  {t.nombre || t.codigo || t.idSorteoTipoVehiculo}
                                </option>
                              ))}
                            </Form.Select>
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group controlId="sorteo-placa">
                            <Form.Label>Placa del vehículo</Form.Label>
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

                      <Row className="g-3 mb-3">
                        <Col md={6}>
                          <Form.Group controlId="sorteo-soat">
                            <Form.Label>SOAT</Form.Label>
                            <Form.Control
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={(ev) => setSoat(ev.target.files?.[0] || null)}
                              disabled={saving}
                              required
                            />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group controlId="sorteo-tecno">
                            <Form.Label>Tecnomecánica</Form.Label>
                            <Form.Control
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={(ev) => setTecnomecanica(ev.target.files?.[0] || null)}
                              disabled={saving}
                              required
                            />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group controlId="sorteo-tarjeta">
                            <Form.Label>Tarjeta de propiedad</Form.Label>
                            <Form.Control
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={(ev) => setTarjetaPropiedad(ev.target.files?.[0] || null)}
                              disabled={saving}
                              required
                            />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group controlId="sorteo-doc">
                            <Form.Label>Documento de identidad</Form.Label>
                            <Form.Control
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={(ev) => setDocumento(ev.target.files?.[0] || null)}
                              disabled={saving}
                              required
                            />
                          </Form.Group>
                        </Col>
                      </Row>

                      <p className="text-muted small mb-3">
                        Formatos permitidos: PDF o imagen (JPG, PNG). Tamaño máximo 10 MB por archivo.
                      </p>

                      <Button type="submit" variant="primary" disabled={saving}>
                        {saving ? (
                          <>
                            <Spinner animation="border" size="sm" className="me-2" />
                            Enviando…
                          </>
                        ) : (
                          "Enviar inscripción"
                        )}
                      </Button>
                    </Form>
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
                              {p.fechaPublicacion ? new Date(p.fechaPublicacion).toLocaleString() : ""}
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
                  {!idApartamento ? (
                    <p className="text-muted mb-0">
                      Seleccione un apartamento en la pestaña «Inscripción» para ver si tiene inscripción.
                    </p>
                  ) : !inscripcion ? (
                    <p className="text-muted mb-0">
                      No hay inscripción registrada para el apartamento seleccionado. Use la pestaña
                      «Inscripción» para enviar la documentación.
                    </p>
                  ) : (
                    <div>
                      <p>
                        <strong>Apartamento:</strong> {inscripcion.etiquetaApartamento}
                      </p>
                      <p>
                        <strong>Vehículo:</strong>{" "}
                        {inscripcion.tipoVehiculoNombre || inscripcion.placaVehiculo ? (
                          <>
                            {inscripcion.tipoVehiculoNombre ? (
                              <span>{inscripcion.tipoVehiculoNombre}</span>
                            ) : null}
                            {inscripcion.tipoVehiculoNombre && inscripcion.placaVehiculo ? " · " : null}
                            {inscripcion.placaVehiculo ? (
                              <span className="font-monospace">{inscripcion.placaVehiculo}</span>
                            ) : null}
                          </>
                        ) : (
                          "—"
                        )}
                      </p>
                      <p className="d-flex align-items-center gap-2 flex-wrap">
                        <strong>Estado:</strong>{" "}
                        <Badge bg={estadoBadge(inscripcion.estado)}>
                          {inscripcion.estadoNombre || inscripcion.estado || "—"}
                        </Badge>
                        {inscripcion.estado && inscripcion.estadoNombre && (
                          <span className="text-muted small">
                            código: {inscripcion.estado}
                          </span>
                        )}
                      </p>
                      <p>
                        <strong>Registrado:</strong>{" "}
                        {inscripcion.creadoEn
                          ? new Date(inscripcion.creadoEn).toLocaleString()
                          : "—"}
                      </p>
                      <div className="mb-3">
                        <div className="text-muted small">Observaciones guardadas (vista previa)</div>
                        <div className="mt-1" style={{ whiteSpace: "pre-wrap" }}>
                          {textoObservaciones(inscripcion) || "—"}
                        </div>
                      </div>
                      <p className="small text-muted mb-0">
                        Documentos cargados: SOAT {inscripcion.tieneSoat ? "sí" : "no"}, tecnomecánica{" "}
                        {inscripcion.tieneTecnomecanica ? "sí" : "no"}, tarjeta de propiedad{" "}
                        {inscripcion.tieneTarjetaPropiedad ? "sí" : "no"}, documento{" "}
                        {inscripcion.tieneDocumento ? "sí" : "no"}.
                      </p>
                    </div>
                  )}
                </>
              )}

              {!portalResidente && activeTab !== "resultados" && (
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
