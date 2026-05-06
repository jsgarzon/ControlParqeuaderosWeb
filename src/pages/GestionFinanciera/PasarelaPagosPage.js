/**
 * Integración con pasarela de pagos (Stripe, PayU, Mercado Pago, etc.).
 * Los secretos no se exponen en listados; solo configuración operativa.
 */
import React, { useEffect, useState } from "react";
import { Card, Container, Row, Col, Table, Spinner, Alert } from "react-bootstrap";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import * as FinancieroService from "services/FinancieroService";
import "pages/Admin/Usuarios/usuarios-tabla.css";
import { useAdminTablaEstilos } from "hooks/useAdminTablaEstilos";

export default function PasarelaPagosPage() {
  const { theadStyle, rowEven, rowOdd, tableStyles, dynStyleCss } = useAdminTablaEstilos();
  const [filas, setFilas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let c = false;
    FinancieroService.listarPasarelaConfig()
      .then((d) => {
        if (!c) setFilas(Array.isArray(d) ? d : []);
      })
      .catch((e) => {
        if (!c) setError(e.message || "Error al cargar configuración.");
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
            <Alert variant="info" className="mb-0">
              Configure proveedor y credenciales en base de datos (fin_pasarela_config). Las claves secretas
              deben almacenarse cifradas o por referencia según su política de seguridad.
            </Alert>
          </Col>
        </Row>
        <Row>
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">Pasarelas configuradas</Card.Title>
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
                        <th style={theadStyle}>Proveedor</th>
                        <th style={theadStyle}>Modo</th>
                        <th style={theadStyle}>Cuenta / id público</th>
                        <th style={theadStyle}>Activo</th>
                        <th style={theadStyle}>Actualización</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filas.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-muted text-center py-4">
                            Sin integraciones. Añada filas desde SQL o próximo ABM.
                          </td>
                        </tr>
                      ) : (
                        filas.map((r, index) => (
                          <tr
                            key={r.idPasarelaConfig ?? r.IdPasarelaConfig}
                            style={index % 2 === 0 ? rowEven : rowOdd}
                          >
                            <td>{r.idPasarelaConfig ?? r.IdPasarelaConfig}</td>
                            <td>{r.idConjunto ?? r.IdConjunto}</td>
                            <td>{r.proveedor ?? r.Proveedor}</td>
                            <td>{r.modo ?? r.Modo}</td>
                            <td>{r.cuentaIdentificador ?? r.CuentaIdentificador ?? "—"}</td>
                            <td>{(r.activo ?? r.Activo) ? "Sí" : "No"}</td>
                            <td>
                              {(() => {
                                const x = r.fechaActualizacion ?? r.FechaActualizacion;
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
