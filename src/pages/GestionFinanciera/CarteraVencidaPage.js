/** Cartera vencida — cargos con saldo (fin_cartera_cargo). */
import React, { useEffect, useState } from "react";
import { Card, Container, Row, Col, Table, Spinner } from "react-bootstrap";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import * as FinancieroService from "services/FinancieroService";
import "pages/Admin/Usuarios/usuarios-tabla.css";
import { useAdminTablaEstilos } from "hooks/useAdminTablaEstilos";

export default function CarteraVencidaPage() {
  const { theadStyle, rowEven, rowOdd, tableStyles, dynStyleCss } = useAdminTablaEstilos();
  const [filas, setFilas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let c = false;
    FinancieroService.listarCartera()
      .then((d) => {
        if (!c) setFilas(Array.isArray(d) ? d : []);
      })
      .catch((e) => {
        if (!c) setError(e.message || "Error al cargar cartera.");
      })
      .finally(() => {
        if (!c) setLoading(false);
      });
    return () => {
      c = true;
    };
  }, []);

  const hoy = new Date();
  const vencidas = filas.filter((r) => {
    const fv = r.fechaVencimiento ?? r.FechaVencimiento;
    const saldo = Number(r.saldoPendiente ?? r.SaldoPendiente ?? 0);
    if (!fv || saldo <= 0) return false;
    const d = new Date(fv);
    return d < hoy;
  });

  return (
    <>
      <style>{dynStyleCss}</style>
      <ApiErrorModal message={error} onClose={() => setError(null)} />
      <Container fluid>
        <Row>
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">Cartera vencida</Card.Title>
                <p className="card-category mb-0">
                  Cargos con fecha de vencimiento anterior a hoy y saldo pendiente (derivado del listado de
                  cartera).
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
                        <th style={theadStyle}>Id cargo</th>
                        <th style={theadStyle}>Conjunto</th>
                        <th style={theadStyle}>Apto.</th>
                        <th style={theadStyle}>Tipo</th>
                        <th style={{ ...theadStyle, textAlign: "right" }}>Saldo</th>
                        <th style={theadStyle}>Vencimiento</th>
                        <th style={theadStyle}>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vencidas.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-muted text-center py-4">
                            No hay cargos vencidos con saldo o aún no hay datos en cartera.
                          </td>
                        </tr>
                      ) : (
                        vencidas.map((r, index) => (
                          <tr
                            key={r.idCargo ?? r.IdCargo}
                            style={index % 2 === 0 ? rowEven : rowOdd}
                          >
                            <td>{r.idCargo ?? r.IdCargo}</td>
                            <td>{r.idConjunto ?? r.IdConjunto}</td>
                            <td>{r.idApartamento ?? r.IdApartamento}</td>
                            <td>{r.tipoCargo ?? r.TipoCargo}</td>
                            <td className="text-right">
                              {Number(r.saldoPendiente ?? r.SaldoPendiente ?? 0).toLocaleString("es-CO", {
                                style: "currency",
                                currency: "COP",
                                maximumFractionDigits: 0,
                              })}
                            </td>
                            <td>
                              {(() => {
                                const fv = r.fechaVencimiento ?? r.FechaVencimiento;
                                return fv ? new Date(fv).toLocaleDateString("es-CO") : "—";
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
