/** Estados de cuenta por apartamento — cabeceras generadas */
import React, { useEffect, useState } from "react";
import { Card, Container, Row, Col, Table, Spinner } from "react-bootstrap";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import * as FinancieroService from "services/FinancieroService";
import "pages/Admin/Usuarios/usuarios-tabla.css";
import { useAdminTablaEstilos } from "hooks/useAdminTablaEstilos";

export default function EstadosCuentaApartamentoPage() {
  const { theadStyle, rowEven, rowOdd, tableStyles, dynStyleCss } = useAdminTablaEstilos();
  const [filas, setFilas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let c = false;
    FinancieroService.listarEstadosCuenta()
      .then((d) => {
        if (!c) setFilas(Array.isArray(d) ? d : []);
      })
      .catch((e) => {
        if (!c) setError(e.message || "Error al cargar estados de cuenta.");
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
        <Row>
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">Estados de cuenta por apartamento</Card.Title>
                <p className="card-category mb-0">
                  Generaciones históricas; el detalle por líneas queda en fin_estado_cuenta_det.
                </p>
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
                        <th style={theadStyle}>Periodo desde</th>
                        <th style={theadStyle}>Periodo hasta</th>
                        <th style={{ ...theadStyle, textAlign: "right" }}>Saldo total</th>
                        <th style={theadStyle}>Generación</th>
                        <th style={theadStyle}>PDF</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filas.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-muted text-center py-4">
                            Sin estados de cuenta generados.
                          </td>
                        </tr>
                      ) : (
                        filas.map((r, index) => (
                          <tr
                            key={r.idEstadoCuenta ?? r.IdEstadoCuenta}
                            style={index % 2 === 0 ? rowEven : rowOdd}
                          >
                            <td>{r.idEstadoCuenta ?? r.IdEstadoCuenta}</td>
                            <td>{r.idConjunto ?? r.IdConjunto}</td>
                            <td>{r.idApartamento ?? r.IdApartamento}</td>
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
                            <td className="text-right">
                              {Number(r.saldoTotal ?? r.SaldoTotal ?? 0).toLocaleString("es-CO", {
                                style: "currency",
                                currency: "COP",
                                maximumFractionDigits: 0,
                              })}
                            </td>
                            <td>
                              {(() => {
                                const x = r.fechaGeneracion ?? r.FechaGeneracion;
                                return x ? new Date(x).toLocaleString("es-CO") : "—";
                              })()}
                            </td>
                            <td>{(r.rutaPdf ?? r.RutaPdf) ? "Sí" : "—"}</td>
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
