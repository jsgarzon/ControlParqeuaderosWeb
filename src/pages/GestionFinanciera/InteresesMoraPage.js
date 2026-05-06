/** Intereses por mora — configuración y aplicaciones históricas */
import React, { useEffect, useState } from "react";
import { Card, Container, Row, Col, Table, Spinner, Alert } from "react-bootstrap";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import * as FinancieroService from "services/FinancieroService";
import "pages/Admin/Usuarios/usuarios-tabla.css";
import { useAdminTablaEstilos } from "hooks/useAdminTablaEstilos";

export default function InteresesMoraPage() {
  const { theadStyle, rowEven, rowOdd, tableStyles, dynStyleCss } = useAdminTablaEstilos();
  const [cfg, setCfg] = useState(null);
  const [filas, setFilas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let c = false;
    Promise.all([
      FinancieroService.obtenerInteresMoraConfig().catch(() => null),
      FinancieroService.listarInteresesMoraAplicados(),
    ])
      .then(([conf, apl]) => {
        if (!c) {
          setCfg(conf);
          setFilas(Array.isArray(apl) ? apl : []);
        }
      })
      .catch((e) => {
        if (!c) setError(e.message || "Error al cargar intereses.");
      })
      .finally(() => {
        if (!c) setLoading(false);
      });
    return () => {
      c = true;
    };
  }, []);

  return (
    <>
      <style>{dynStyleCss}</style>
      <ApiErrorModal message={error} onClose={() => setError(null)} />
      <Container fluid>
        <Row className="mb-3">
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">Configuración de intereses</Card.Title>
              </Card.Header>
              <Card.Body>
                {loading ? (
                  <Spinner animation="border" size="sm" />
                ) : cfg ? (
                  <Alert variant="light" className="border mb-0">
                    <strong>Conjunto:</strong> {cfg.idConjunto ?? cfg.IdConjunto} ·{" "}
                    <strong>Tasa E.A.:</strong> {cfg.porcentajeEfectivoAnual ?? cfg.PorcentajeEfectivoAnual}% ·{" "}
                    <strong>Días de gracia:</strong> {cfg.diasGracia ?? cfg.DiasGracia} ·{" "}
                    <strong>Activo:</strong> {(cfg.activo ?? cfg.Activo) ? "Sí" : "No"}
                  </Alert>
                ) : (
                  <p className="text-muted mb-0">No hay configuración para el alcance actual.</p>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
        <Row>
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">Intereses aplicados (histórico)</Card.Title>
              </Card.Header>
              <Card.Body className="table-full-width table-responsive px-0">
                {loading ? (
                  <div className="text-center py-4">
                    <Spinner animation="border" variant="primary" size="sm" className="mr-2" />
                    Cargando…
                  </div>
                ) : (
                  <Table
                    responsive
                    style={tableStyles}
                    className="usuarios-tabla usuarios-tabla-dinamica mb-0"
                  >
                    <thead>
                      <tr>
                        <th style={theadStyle}>Id</th>
                        <th style={theadStyle}>Conjunto</th>
                        <th style={theadStyle}>Apto.</th>
                        <th style={{ ...theadStyle, textAlign: "right" }}>Monto interés</th>
                        <th style={theadStyle}>Desde</th>
                        <th style={theadStyle}>Hasta</th>
                        <th style={theadStyle}>Cálculo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filas.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-muted text-center py-4">
                            Sin aplicaciones de interés.
                          </td>
                        </tr>
                      ) : (
                        filas.map((r, index) => (
                          <tr
                            key={r.idAplicado ?? r.IdAplicado}
                            style={index % 2 === 0 ? rowEven : rowOdd}
                          >
                            <td>{r.idAplicado ?? r.IdAplicado}</td>
                            <td>{r.idConjunto ?? r.IdConjunto}</td>
                            <td>{r.idApartamento ?? r.IdApartamento}</td>
                            <td className="text-right">
                              {Number(r.montoInteres ?? r.MontoInteres ?? 0).toLocaleString("es-CO", {
                                style: "currency",
                                currency: "COP",
                                maximumFractionDigits: 0,
                              })}
                            </td>
                            <td>
                              {(() => {
                                const x = r.periodoDesde ?? r.PeriodoDesde;
                                return x ? new Date(x).toLocaleDateString("es-CO") : "—";
                              })()}
                            </td>
                            <td>
                              {(() => {
                                const x = r.periodoHasta ?? r.PeriodoHasta;
                                return x ? new Date(x).toLocaleDateString("es-CO") : "—";
                              })()}
                            </td>
                            <td>
                              {(() => {
                                const x = r.fechaCalculo ?? r.FechaCalculo;
                                return x ? new Date(x).toLocaleString("es-CO") : "—";
                              })()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </Table>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  );
}
