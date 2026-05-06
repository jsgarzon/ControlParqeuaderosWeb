/**
 * Pagos y recaudos — histórico fin_registro_pago y registro manual.
 */
import React, { useEffect, useState, useMemo } from "react";
import { Card, Container, Row, Col, Table, Spinner, Form } from "react-bootstrap";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import MessageModal from "components/MessageModal/MessageModal";
import {
  AdminGuardarButton,
  AdminCancelButton,
} from "components/AdminFormActions/AdminFormActions";
import * as FinancieroService from "services/FinancieroService";
import { getConjuntoAlcance, isAdministradorPerfil1 } from "config/auth";
import "pages/Admin/Usuarios/usuarios-tabla.css";
import { useAdminTablaEstilos } from "hooks/useAdminTablaEstilos";

export default function PagosRecaudosPage() {
  const { theadStyle, rowEven, rowOdd, tableStyles, dynStyleCss } = useAdminTablaEstilos();
  const [filas, setFilas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [okMsg, setOkMsg] = useState(false);
  const [form, setForm] = useState({
    idConjunto: "",
    idApartamento: "",
    monto: "",
    medioPago: "Efectivo",
    referenciaExterna: "",
    observaciones: "",
    fechaPago: new Date().toISOString().slice(0, 16),
  });

  const esGlobal = isAdministradorPerfil1();
  const alcance = getConjuntoAlcance();
  const idConjuntoSesion = alcance?.idConjunto ?? alcance?.IdConjunto;

  const cargar = () =>
    FinancieroService.listarRegistrosPago().then((d) => setFilas(Array.isArray(d) ? d : []));

  useEffect(() => {
    let c = false;
    cargar()
      .catch((e) => {
        if (!c) setError(e.message || "Error al cargar pagos.");
      })
      .finally(() => {
        if (!c) setLoading(false);
      });
    return () => {
      c = true;
    };
  }, []);

  useEffect(() => {
    if (!esGlobal && idConjuntoSesion != null && idConjuntoSesion !== "") {
      setForm((f) => ({ ...f, idConjunto: String(idConjuntoSesion) }));
    }
  }, [esGlobal, idConjuntoSesion]);

  const puedeEnviar = useMemo(() => {
    const m = Number(String(form.monto).replace(",", "."));
    return m > 0 && String(form.medioPago || "").trim() && String(form.idConjunto || "").trim();
  }, [form]);

  const enviar = (e) => {
    e.preventDefault();
    if (!puedeEnviar) return;
    setSaving(true);
    setError(null);
    const idC = parseInt(form.idConjunto, 10);
    const idA = form.idApartamento === "" ? null : parseInt(form.idApartamento, 10);
    const payload = {
      IdConjunto: idC,
      IdApartamento: Number.isNaN(idA) ? null : idA,
      Monto: Number(String(form.monto).replace(",", ".")),
      MedioPago: form.medioPago.trim(),
      ReferenciaExterna: form.referenciaExterna.trim() || null,
      Observaciones: form.observaciones.trim() || null,
      FechaPago: new Date(form.fechaPago).toISOString(),
      Origen: "manual",
      IdCarteraCargo: null,
    };
    FinancieroService.registrarPago(payload)
      .then(() => {
        setOkMsg(true);
        return cargar();
      })
      .catch((err) => setError(err.message || "No se pudo registrar el pago."))
      .finally(() => setSaving(false));
  };

  return (
    <>
      <style>{dynStyleCss}</style>
      <ApiErrorModal message={error} onClose={() => setError(null)} />
      <MessageModal
        isOpen={okMsg}
        onClose={() => setOkMsg(false)}
        title="Pago registrado"
        buttonLabel="Aceptar"
      >
        El pago quedó en el histórico (fin_registro_pago) y en auditoría.
      </MessageModal>
      <Container fluid>
        <Row className="mb-3">
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">Registrar pago</Card.Title>
              </Card.Header>
              <Card.Body>
                <Form onSubmit={enviar}>
                  <Row>
                    {esGlobal ? (
                      <Col md="3">
                        <Form.Group>
                          <Form.Label>Id conjunto</Form.Label>
                          <Form.Control
                            value={form.idConjunto}
                            onChange={(e) => setForm((f) => ({ ...f, idConjunto: e.target.value }))}
                            placeholder="Ej. 1"
                            required
                          />
                        </Form.Group>
                      </Col>
                    ) : null}
                    <Col md={esGlobal ? "3" : "4"}>
                      <Form.Group>
                        <Form.Label>Id apartamento (opcional)</Form.Label>
                        <Form.Control
                          value={form.idApartamento}
                          onChange={(e) => setForm((f) => ({ ...f, idApartamento: e.target.value }))}
                          placeholder="—"
                        />
                      </Form.Group>
                    </Col>
                    <Col md="3">
                      <Form.Group>
                        <Form.Label>Monto</Form.Label>
                        <Form.Control
                          type="text"
                          inputMode="decimal"
                          value={form.monto}
                          onChange={(e) => setForm((f) => ({ ...f, monto: e.target.value }))}
                          required
                        />
                      </Form.Group>
                    </Col>
                    <Col md="3">
                      <Form.Group>
                        <Form.Label>Medio de pago</Form.Label>
                        <Form.Control
                          value={form.medioPago}
                          onChange={(e) => setForm((f) => ({ ...f, medioPago: e.target.value }))}
                          placeholder="Transferencia, efectivo…"
                          required
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="4">
                      <Form.Group>
                        <Form.Label>Referencia externa</Form.Label>
                        <Form.Control
                          value={form.referenciaExterna}
                          onChange={(e) => setForm((f) => ({ ...f, referenciaExterna: e.target.value }))}
                        />
                      </Form.Group>
                    </Col>
                    <Col md="4">
                      <Form.Group>
                        <Form.Label>Fecha y hora del pago</Form.Label>
                        <Form.Control
                          type="datetime-local"
                          value={form.fechaPago}
                          onChange={(e) => setForm((f) => ({ ...f, fechaPago: e.target.value }))}
                          required
                        />
                      </Form.Group>
                    </Col>
                    <Col md="4">
                      <Form.Group>
                        <Form.Label>Observaciones</Form.Label>
                        <Form.Control
                          value={form.observaciones}
                          onChange={(e) => setForm((f) => ({ ...f, observaciones: e.target.value }))}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <div className="d-flex justify-content-end gap-2">
                    <AdminCancelButton
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          monto: "",
                          referenciaExterna: "",
                          observaciones: "",
                        }))
                      }
                    >
                      Limpiar montos
                    </AdminCancelButton>
                    <AdminGuardarButton type="submit" disabled={saving || !puedeEnviar}>
                      {saving ? "Guardando…" : "Registrar pago"}
                    </AdminGuardarButton>
                  </div>
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
        <Row>
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">Histórico de pagos y recaudos</Card.Title>
                <p className="card-category mb-0">Registros inmutables en base de datos.</p>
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
                        <th style={{ ...theadStyle, textAlign: "right" }}>Monto</th>
                        <th style={theadStyle}>Medio</th>
                        <th style={theadStyle}>Fecha pago</th>
                        <th style={theadStyle}>Origen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filas.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-muted text-center py-4">
                            Sin pagos registrados.
                          </td>
                        </tr>
                      ) : (
                        filas.map((r, index) => (
                          <tr
                            key={r.idRegistroPago ?? r.IdRegistroPago}
                            style={index % 2 === 0 ? rowEven : rowOdd}
                          >
                            <td>{r.idRegistroPago ?? r.IdRegistroPago}</td>
                            <td>{r.idConjunto ?? r.IdConjunto}</td>
                            <td>{r.idApartamento ?? r.IdApartamento ?? "—"}</td>
                            <td className="text-right">
                              {Number(r.monto ?? r.Monto ?? 0).toLocaleString("es-CO", {
                                style: "currency",
                                currency: "COP",
                                maximumFractionDigits: 0,
                              })}
                            </td>
                            <td>{r.medioPago ?? r.MedioPago}</td>
                            <td>
                              {(() => {
                                const fp = r.fechaPago ?? r.FechaPago;
                                return fp ? new Date(fp).toLocaleString("es-CO") : "—";
                              })()}
                            </td>
                            <td>{r.origen ?? r.Origen}</td>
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
