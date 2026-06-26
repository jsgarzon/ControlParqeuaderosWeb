import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useHistory } from "react-router-dom";
import { Alert, Badge, Button, Card, Col, Container, Form, Nav, Row, Spinner, Table } from "react-bootstrap";
import { FaEye } from "react-icons/fa";

import TableToolbar from "components/TableToolbar/TableToolbar";
import TablePagination from "components/TablePagination/TablePagination";
import { useTableColor, getButtonStyle } from "context/TableColorContext";
import * as SorteoAdminService from "services/SorteoAdminService";
import { formatApiDateTime } from "utils/formatApiDateTime";
import SorteoSelector from "pages/Admin/Parqueaderos/SorteoSelector";
import "pages/Admin/Usuarios/usuarios-tabla.css";

const tableStyles = { fontSize: "13px" };
const rowOdd = { backgroundColor: "#fff" };
const PAGE_SIZE = 10;
const PAGE_SIZE_HISTORIAL = 10;

function hexToRgb(hex) {
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function tablaPalette(hex) {
  const [r, g, b] = hexToRgb(hex);
  const rgba = (a) => `rgba(${r},${g},${b},${a})`;
  const dark = [Math.max(0, r * 0.55), Math.max(0, g * 0.55), Math.max(0, b * 0.55)];
  const darker = [Math.max(0, r * 0.78), Math.max(0, g * 0.78), Math.max(0, b * 0.78)];
  return {
    headerBg: rgba(0.14),
    headerText: `rgb(${dark[0]},${dark[1]},${dark[2]})`,
    border: rgba(0.4),
    borderLight: rgba(0.2),
    rowEven: rgba(0.08),
    hover: rgba(0.22),
    editButton: `rgb(${darker[0]},${darker[1]},${darker[2]})`,
    editButtonHover: rgba(0.12),
  };
}

/** Misma paleta de pestañas card-admin-tabs que ParqueaderosPage. */
function tabNavPalette(hex) {
  const [r, g, b] = hexToRgb(hex);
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
}

function SorteoAdminPage() {
  const history = useHistory();
  const { tableColor } = useTableColor();
  const palette = useMemo(() => tablaPalette(tableColor), [tableColor]);
  const theadStyle = useMemo(
    () => ({
      backgroundColor: palette.headerBg,
      color: palette.headerText,
      fontSize: "12px",
      fontWeight: 600,
      textAlign: "left",
      borderBottom: `1px solid ${palette.border}`,
    }),
    [palette]
  );
  const rowEven = useMemo(() => ({ backgroundColor: palette.rowEven }), [palette]);
  const actionButtonStyle = getButtonStyle(tableColor);
  const tabStyles = useMemo(() => tabNavPalette(tableColor), [tableColor]);

  const [activeTab, setActiveTab] = useState("inscritos");
  const [loading, setLoading] = useState(true);
  const [loadingConvocatorias, setLoadingConvocatorias] = useState(true);
  const [error, setError] = useState(null);
  const [convocatorias, setConvocatorias] = useState([]);
  const [idSorteoConvocatoria, setIdSorteoConvocatoria] = useState("");
  const [inscripciones, setInscripciones] = useState([]);
  const [searchInscritos, setSearchInscritos] = useState("");
  const [pageInscritos, setPageInscritos] = useState(1);

  const [historial, setHistorial] = useState([]);
  const [searchHistorial, setSearchHistorial] = useState("");
  const [pageHistorial, setPageHistorial] = useState(1);

  const [observaciones, setObservaciones] = useState("");
  const [ejecutando, setEjecutando] = useState(false);
  const [ultimoResultado, setUltimoResultado] = useState(null);

  const cargarConvocatorias = useCallback(async () => {
    setLoadingConvocatorias(true);
    try {
      const data = await SorteoAdminService.listarConvocatorias();
      const lista = Array.isArray(data) ? data : [];
      setConvocatorias(lista);
      setIdSorteoConvocatoria((prev) => {
        if (prev && lista.some((c) => String(c.idSorteoConvocatoria) === String(prev))) return prev;
        if (lista.length === 1) return String(lista[0].idSorteoConvocatoria);
        return "";
      });
      return lista;
    } catch {
      setConvocatorias([]);
      return [];
    } finally {
      setLoadingConvocatorias(false);
    }
  }, []);

  const cargarTabla = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const idConv = idSorteoConvocatoria ? parseInt(idSorteoConvocatoria, 10) : null;
      const data = await SorteoAdminService.listarInscripciones(idConv || undefined);
      setInscripciones(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message || "No se pudieron cargar las inscripciones.");
      setInscripciones([]);
    } finally {
      setLoading(false);
    }
  }, [idSorteoConvocatoria]);

  const cargarHistorial = useCallback(async () => {
    try {
      const h = await SorteoAdminService.listarHistorial(500);
      setHistorial(Array.isArray(h) ? h : []);
    } catch {
      setHistorial([]);
    }
  }, []);

  useEffect(() => {
    cargarConvocatorias();
  }, [cargarConvocatorias]);

  useEffect(() => {
    if (activeTab === "inscritos") cargarTabla();
  }, [activeTab, idSorteoConvocatoria, cargarTabla]);

  useEffect(() => {
    if (activeTab === "sorteo") cargarHistorial();
  }, [activeTab, cargarHistorial]);

  useEffect(() => {
    setPageInscritos(1);
  }, [searchInscritos]);

  useEffect(() => {
    setPageHistorial(1);
  }, [searchHistorial]);

  const filteredInscripciones = useMemo(() => {
    if (!searchInscritos.trim()) return inscripciones;
    const q = searchInscritos.trim().toLowerCase();
    return inscripciones.filter((row) => {
      const idStr = String(row.idInscripcion ?? "").toLowerCase();
      const nom = String(row.residenteNombreCompleto ?? "").toLowerCase();
      const apt = String(row.apartamentoEtiqueta ?? "").toLowerCase();
      const est = String(row.estado ?? "").toLowerCase();
      const nomEst = String(row.estadoNombre ?? "").toLowerCase();
      const tipoV = String(row.tipoVehiculoNombre ?? "").toLowerCase();
      const placa = String(row.placaVehiculo ?? "").toLowerCase();
      return (
        idStr.includes(q) ||
        nom.includes(q) ||
        apt.includes(q) ||
        est.includes(q) ||
        nomEst.includes(q) ||
        tipoV.includes(q) ||
        placa.includes(q)
      );
    });
  }, [inscripciones, searchInscritos]);

  const filteredHistorial = useMemo(() => {
    if (!searchHistorial.trim()) return historial;
    const q = searchHistorial.trim().toLowerCase();
    return historial.filter((h) => {
      const n = String(h.numeroSorteo ?? "").toLowerCase();
      const g = String(h.ganadorNombreCompleto ?? "").toLowerCase();
      const a = String(h.ganadorApartamentoEtiqueta ?? "").toLowerCase();
      const p = String(h.parqueaderoNumero ?? "").toLowerCase();
      return n.includes(q) || g.includes(q) || a.includes(q) || p.includes(q);
    });
  }, [historial, searchHistorial]);

  const totalPagesInscritos = Math.max(1, Math.ceil(filteredInscripciones.length / PAGE_SIZE));
  const paginatedInscripciones = useMemo(() => {
    const start = (pageInscritos - 1) * PAGE_SIZE;
    return filteredInscripciones.slice(start, start + PAGE_SIZE);
  }, [filteredInscripciones, pageInscritos]);

  const totalPagesHistorial = Math.max(1, Math.ceil(filteredHistorial.length / PAGE_SIZE_HISTORIAL));
  const paginatedHistorial = useMemo(() => {
    const start = (pageHistorial - 1) * PAGE_SIZE_HISTORIAL;
    return filteredHistorial.slice(start, start + PAGE_SIZE_HISTORIAL);
  }, [filteredHistorial, pageHistorial]);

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

  const onEjecutar = async () => {
    const idConv = parseInt(idSorteoConvocatoria, 10);
    if (!idConv) {
      setError("Seleccione el sorteo que desea ejecutar.");
      return;
    }
    setError(null);
    setEjecutando(true);
    try {
      const res = await SorteoAdminService.ejecutarSorteo(idConv, observaciones.trim() || undefined);
      setUltimoResultado(res);
      setObservaciones("");
      await cargarHistorial();
      await cargarConvocatorias();
    } catch (e) {
      setError(e.message || "No se pudo ejecutar el sorteo.");
    } finally {
      setEjecutando(false);
    }
  };

  return (
    <Container fluid>
      <style>{`
        .sorteo-admin-tabs {
          display: flex;
          width: 100%;
          border-bottom: 2px solid ${tabStyles.borderColor};
          margin: 0;
        }
        .sorteo-admin-tabs .nav-item { flex: 1 1 0; text-align: center; }
        .sorteo-admin-tabs .nav-link {
          width: 100%;
          border: none;
          border-bottom: 3px solid transparent;
          border-radius: 0.25rem 0.25rem 0 0;
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .sorteo-admin-tabs .nav-link:hover {
          background-color: ${tabStyles.hoverBg} !important;
          color: ${tabStyles.inactiveColor} !important;
          border-bottom-color: transparent !important;
        }
        .usuarios-tabla.usuarios-tabla-dinamica thead th { border-bottom-color: ${palette.border} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody td { border-bottom-color: ${palette.borderLight} !important; }
        .usuarios-tabla.usuarios-tabla-dinamica tbody tr:hover { background-color: ${palette.hover} !important; }
        .sorteo-admin-btn-accion:hover { background-color: ${palette.editButtonHover} !important; border-color: ${palette.editButton} !important; color: ${palette.editButton} !important; }
      `}</style>
      <Row>
        <Col md="12">
          <Card className="card-admin-tabs">
            <Card.Header className="border-0 bg-transparent pb-0">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                <Card.Title as="h4" className="mb-0">
                  Sorteo admin
                </Card.Title>
              </div>
              <Nav
                variant="tabs"
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k || "inscritos")}
                className="sorteo-admin-tabs"
              >
                <Nav.Item>
                  <Nav.Link eventKey="inscritos" style={navLinkStyle("inscritos")}>
                    Inscritos
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="sorteo" style={navLinkStyle("sorteo")}>
                    Realizar sorteo
                  </Nav.Link>
                </Nav.Item>
              </Nav>
            </Card.Header>
            <Card.Body>
              {error && (
                <Alert variant="danger" dismissible onClose={() => setError(null)}>
                  {error}
                </Alert>
              )}

              {activeTab === "inscritos" && (
                <>
                  <SorteoSelector
                    convocatorias={convocatorias}
                    value={idSorteoConvocatoria}
                    onChange={setIdSorteoConvocatoria}
                    disabled={loading || loadingConvocatorias}
                  />
                  <div className="d-flex justify-content-end mb-3 px-3">
                    <button
                      type="button"
                      className="btn btn-primary btn-fill btn-sm"
                      style={{
                        backgroundColor: actionButtonStyle.backgroundColor,
                        borderColor: actionButtonStyle.borderColor,
                        color: actionButtonStyle.color,
                      }}
                      onClick={cargarTabla}
                      disabled={loading}
                    >
                      Actualizar listado
                    </button>
                  </div>

                  {loading ? (
                    <div className="text-center py-5 text-muted">
                      <Spinner animation="border" size="sm" className="me-2" aria-hidden />
                      Cargando inscripciones…
                    </div>
                  ) : (
                    <div className="table-full-width table-responsive px-0">
                      <TableToolbar
                        value={searchInscritos}
                        onChange={setSearchInscritos}
                        placeholder="Buscar por id, residente, apartamento, estado, tipo o placa..."
                        totalFiltered={filteredInscripciones.length}
                        currentPage={pageInscritos}
                        pageSize={PAGE_SIZE}
                      />
                      <Table
                        responsive
                        style={tableStyles}
                        className="usuarios-tabla usuarios-tabla-dinamica mb-0"
                      >
                        <thead>
                          <tr>
                            <th style={theadStyle}>#</th>
                            <th style={theadStyle}>Residente</th>
                            <th style={theadStyle}>Apartamento</th>
                            <th style={theadStyle}>Vehículo</th>
                            <th style={theadStyle}>Estado</th>
                            <th style={theadStyle}>Fecha registro</th>
                            <th className="th-acciones" style={{ ...theadStyle, width: "100px" }}>
                              Acciones
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {paginatedInscripciones.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="text-center text-muted py-4">
                                {searchInscritos.trim()
                                  ? "No hay resultados para la búsqueda"
                                  : "No hay inscripciones en este conjunto."}
                              </td>
                            </tr>
                          ) : (
                            paginatedInscripciones.map((row, index) => (
                              <tr
                                key={row.idInscripcion}
                                style={index % 2 === 0 ? rowEven : rowOdd}
                              >
                                <td>{row.idInscripcion}</td>
                                <td>{row.residenteNombreCompleto}</td>
                                <td>{row.apartamentoEtiqueta}</td>
                                <td>
                                  {[row.tipoVehiculoNombre, row.placaVehiculo].filter(Boolean).join(" · ") ||
                                    "—"}
                                  {(row.esDiscapacitado === true || row.EsDiscapacitado === true) && (
                                    <>
                                      <br />
                                      <Badge bg="info" className="mt-1">
                                        Discapacidad
                                      </Badge>
                                    </>
                                  )}
                                </td>
                                <td title={row.estadoNombre || row.estado || ""}>
                                  {row.estadoNombre || row.estado || "—"}
                                </td>
                                <td className="text-nowrap">
                                  {row.creadoEn ? formatApiDateTime(row.creadoEn) : "—"}
                                </td>
                                <td className="td-acciones">
                                  <div className="usuarios-tabla-acciones justify-content-end">
                                    <button
                                      type="button"
                                      className="btn btn-sm sorteo-admin-btn-accion usuarios-btn-editar"
                                      title="Ver detalle"
                                      aria-label="Ver detalle"
                                      style={{
                                        color: palette.editButton,
                                        borderColor: palette.editButton,
                                      }}
                                      onClick={() =>
                                        history.push(
                                          `/admin/parqueaderos/sorteo-admin/inscripcion/${row.idInscripcion}`
                                        )
                                      }
                                    >
                                      <FaEye size={14} aria-hidden />
                                      <span className="visually-hidden">Ver</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </Table>
                      <TablePagination
                        currentPage={pageInscritos}
                        totalPages={totalPagesInscritos}
                        onPageChange={setPageInscritos}
                        totalItems={filteredInscripciones.length}
                        pageSize={PAGE_SIZE}
                      />
                    </div>
                  )}
                </>
              )}

              {activeTab === "sorteo" && (
                <>
                  <SorteoSelector
                    convocatorias={convocatorias}
                    value={idSorteoConvocatoria}
                    onChange={setIdSorteoConvocatoria}
                    disabled={ejecutando || loadingConvocatorias}
                    label="Sorteo a ejecutar"
                  />
                  <div className="px-3">
                  <p className="text-muted small">
                    Se elige al azar una inscripción en estado <strong>APROBADO</strong> y un
                    parqueadero registrado en el conjunto. El resultado queda guardado en la base de
                    datos.
                  </p>
                  <Form.Group className="mb-3">
                    <Form.Label>Observaciones (opcional)</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      value={observaciones}
                      onChange={(e) => setObservaciones(e.target.value)}
                      disabled={ejecutando}
                      placeholder="Nota interna de esta ejecución"
                    />
                  </Form.Group>
                  <Button
                    variant="primary"
                    className="btn-fill"
                    style={{
                      backgroundColor: actionButtonStyle.backgroundColor,
                      borderColor: actionButtonStyle.borderColor,
                      color: actionButtonStyle.color,
                    }}
                    onClick={onEjecutar}
                    disabled={ejecutando}
                  >
                    {ejecutando ? (
                      <>
                        <Spinner animation="border" size="sm" className="me-2" />
                        Ejecutando…
                      </>
                    ) : (
                      "Ejecutar sorteo"
                    )}
                  </Button>

                  {ultimoResultado && (
                    <Alert variant="success" className="mt-4 mb-0">
                      <strong>Sorteo #{ultimoResultado.numeroSorteo}</strong> —{" "}
                      {ultimoResultado.fechaEjecucion
                        ? formatApiDateTime(ultimoResultado.fechaEjecucion)
                        : ""}
                      <hr className="my-2" />
                      <div>
                        <strong>Ganador:</strong> {ultimoResultado.ganadorNombreCompleto} (
                        {ultimoResultado.ganadorApartamentoEtiqueta}) — inscripción #
                        {ultimoResultado.idInscripcionGanadora}
                      </div>
                      <div>
                        <strong>Parqueadero asignado:</strong> #
                        {ultimoResultado.parqueaderoNumero} (id {ultimoResultado.idParqueadero})
                      </div>
                      <div className="small text-muted mt-1">
                        Participantes aprobados: {ultimoResultado.cantidadInscritosAprobados} ·
                        Parqueaderos en conjunto: {ultimoResultado.cantidadParqueaderos}
                      </div>
                    </Alert>
                  )}

                  </div>

                  <h6 className="mt-4 mb-2 px-3">Historial de sorteos</h6>
                  <div className="table-full-width table-responsive px-0">
                    <TableToolbar
                      value={searchHistorial}
                      onChange={setSearchHistorial}
                      placeholder="Buscar en historial..."
                      totalFiltered={filteredHistorial.length}
                      currentPage={pageHistorial}
                      pageSize={PAGE_SIZE_HISTORIAL}
                    />
                    <Table
                      responsive
                      style={tableStyles}
                      className="usuarios-tabla usuarios-tabla-dinamica mb-0"
                    >
                      <thead>
                        <tr>
                          <th style={theadStyle}># Sorteo</th>
                          <th style={theadStyle}>Fecha</th>
                          <th style={theadStyle}>Ganador</th>
                          <th style={theadStyle}>Apartamento</th>
                          <th style={theadStyle}>Parqueadero</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedHistorial.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center text-muted py-4">
                              {searchHistorial.trim()
                                ? "No hay resultados para la búsqueda"
                                : "Aún no hay ejecuciones registradas."}
                            </td>
                          </tr>
                        ) : (
                          paginatedHistorial.map((h, index) => (
                            <tr key={h.idSorteo} style={index % 2 === 0 ? rowEven : rowOdd}>
                              <td>{h.numeroSorteo}</td>
                              <td className="text-nowrap">
                                {h.fechaEjecucion ? formatApiDateTime(h.fechaEjecucion) : "—"}
                              </td>
                              <td>{h.ganadorNombreCompleto}</td>
                              <td>{h.ganadorApartamentoEtiqueta}</td>
                              <td>#{h.parqueaderoNumero}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </Table>
                    <TablePagination
                      currentPage={pageHistorial}
                      totalPages={totalPagesHistorial}
                      onPageChange={setPageHistorial}
                      totalItems={filteredHistorial.length}
                      pageSize={PAGE_SIZE_HISTORIAL}
                    />
                  </div>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default SorteoAdminPage;
