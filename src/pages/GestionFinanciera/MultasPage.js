/** Multas — fin_multa */
import React, { useEffect, useState } from "react";
import { Card, Container, Row, Col, Table, Spinner } from "react-bootstrap";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import * as FinancieroService from "services/FinancieroService";
import "pages/Admin/Usuarios/usuarios-tabla.css";
import { useAdminTablaEstilos } from "hooks/useAdminTablaEstilos";

export default function MultasPage() {
  const { theadStyle, rowEven, rowOdd, tableStyles, dynStyleCss } = useAdminTablaEstilos();
  const [filas, setFilas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let c = false;
    FinancieroService.listarMultas()
      .then((d) => {
        if (!c) setFilas(Array.isArray(d) ? d : []);
      })
      .catch((e) => {
        if (!c) setError(e.message || "Error al cargar multas.");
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
                <Card.Title as="h4">Multas</Card.Title>
                <p className="card-category mb-0">Histórico de sanciones económicas por apartamento.</p>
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
                        <th style={theadStyle}>Motivo</th>
                        <th style={{ ...theadStyle, textAlign: "right" }}>Monto</th>
                        <th style={theadStyle}>Fecha</th>
                        <th style={theadStyle}>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filas.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-muted text-center py-4">
                            Sin multas registradas.
                          </td>
                        </tr>
                      ) : (
                        filas.map((r, index) => (
                          <tr
                            key={r.idMulta ?? r.IdMulta}
                            style={index % 2 === 0 ? rowEven : rowOdd}
                          >
                            <td>{r.idMulta ?? r.IdMulta}</td>
                            <td>{r.idConjunto ?? r.IdConjunto}</td>
                            <td>{r.idApartamento ?? r.IdApartamento}</td>
                            <td>{r.motivo ?? r.Motivo}</td>
                            <td className="text-right">
                              {Number(r.monto ?? r.Monto ?? 0).toLocaleString("es-CO", {
                                style: "currency",
                                currency: "COP",
                                maximumFractionDigits: 0,
                              })}
                            </td>
                            <td>
                              {(() => {
                                const f = r.fechaAplicacion ?? r.FechaAplicacion;
                                return f ? new Date(f).toLocaleDateString("es-CO") : "—";
                              })()}
                            </td>
                            <td>{r.estado ?? r.Estado}</td>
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
