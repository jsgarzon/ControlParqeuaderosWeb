/**
 * Cuotas de administración — listado desde API (tabla fin_cuota_administracion).
 */
import React, { useEffect, useState } from "react";
import { Card, Container, Row, Col, Table, Spinner } from "react-bootstrap";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import * as FinancieroService from "services/FinancieroService";
import "pages/Admin/Usuarios/usuarios-tabla.css";
import { useAdminTablaEstilos } from "hooks/useAdminTablaEstilos";

export default function CuotasAdministracionPage() {
  const { theadStyle, rowEven, rowOdd, tableStyles, dynStyleCss } = useAdminTablaEstilos();
  const [filas, setFilas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancel = false;
    FinancieroService.listarCuotas()
      .then((d) => {
        if (!cancel) setFilas(Array.isArray(d) ? d : []);
      })
      .catch((e) => {
        if (!cancel) setError(e.message || "Error al cargar cuotas.");
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => {
      cancel = true;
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
                <Card.Title as="h4">Cuotas de administración</Card.Title>
                <p className="card-category mb-0">
                  Definición de valores por periodo y apartamento (histórico en base de datos).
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
                        <th style={theadStyle}>Año</th>
                        <th style={theadStyle}>Mes</th>
                        <th style={{ ...theadStyle, textAlign: "right" }}>Valor</th>
                        <th style={theadStyle}>Concepto</th>
                        <th style={theadStyle}>Activo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filas.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-muted text-center py-4">
                            Sin registros. Ejecute el script SQL de tablas financieras y cargue datos.
                          </td>
                        </tr>
                      ) : (
                        filas.map((r, index) => (
                          <tr
                            key={r.idCuota ?? r.IdCuota}
                            style={index % 2 === 0 ? rowEven : rowOdd}
                          >
                            <td>{r.idCuota ?? r.IdCuota}</td>
                            <td>{r.idConjunto ?? r.IdConjunto}</td>
                            <td>{r.idApartamento ?? r.IdApartamento ?? "—"}</td>
                            <td>{r.anio ?? r.Anio}</td>
                            <td>{r.mes ?? r.Mes}</td>
                            <td className="text-right">
                              {(r.valor ?? r.Valor)?.toLocaleString?.("es-CO", {
                                style: "currency",
                                currency: "COP",
                                maximumFractionDigits: 0,
                              }) ?? r.valor}
                            </td>
                            <td>{r.concepto ?? r.Concepto ?? "—"}</td>
                            <td>{(r.activo ?? r.Activo) ? "Sí" : "No"}</td>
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
