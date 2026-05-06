/**
 * Formulario nuevo/editar configuración de pago. GET/POST/PUT /api/ConfiguracionesCobroParqueadero.
 */
import React, { useState, useEffect } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Card, Form, Container, Row, Col, Spinner } from "react-bootstrap";

import * as ConfiguracionesCobroService from "services/ConfiguracionesCobroParqueaderoService";
import * as TiposCobroService from "services/TiposCobroService";
import * as ConjuntosService from "services/ConjuntosService";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import MessageModal from "components/MessageModal/MessageModal";

function NuevaTipoCobro() {
  const history = useHistory();
  const location = useLocation();
  const editConfiguracionId = location.state?.editConfiguracionId ?? location.state?.editTipoCobroId;
  const esEdicion = editConfiguracionId != null;

  const [loading, setLoading] = useState(esEdicion);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [valor, setValor] = useState("");
  const [idConjunto, setIdConjunto] = useState("");
  const [idTipoCobro, setIdTipoCobro] = useState("");
  const [conjuntos, setConjuntos] = useState([]);
  const [tiposCobro, setTiposCobro] = useState([]);

  // Cargar conjuntos y tipos de cobro al montar (GET /api/TiposCobroParqueadero)
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      ConjuntosService.getAll(),
      TiposCobroService.getAll(),
    ])
      .then(([conjuntosData, tiposData]) => {
        if (!cancelled) {
          setConjuntos(Array.isArray(conjuntosData) ? conjuntosData : []);
          setTiposCobro(Array.isArray(tiposData) ? tiposData : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setConjuntos([]);
          setTiposCobro([]);
        }
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!esEdicion) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    ConfiguracionesCobroService.getById(editConfiguracionId)
      .then((data) => {
        if (!cancelled) {
          setIdConjunto(data?.idConjunto != null ? String(data.idConjunto) : data?.IdConjunto != null ? String(data.IdConjunto) : "");
          setIdTipoCobro(data?.idTipoCobro != null ? String(data.idTipoCobro) : data?.IdTipoCobro != null ? String(data.IdTipoCobro) : "");
          setValor(data?.valor != null ? String(data.valor) : data?.Valor != null ? String(data.Valor) : "");
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar el pago.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [esEdicion, editConfiguracionId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!idConjunto || idConjunto === "") {
      setError("Seleccione un conjunto.");
      return;
    }
    if (!idTipoCobro || idTipoCobro === "") {
      setError("Seleccione el tipo de cobro.");
      return;
    }
    const valorNum = valor.trim() === "" ? null : parseFloat(valor.replace(",", "."));
    if (valor.trim() !== "" && (valorNum === null || Number.isNaN(valorNum))) {
      setError("El valor debe ser un número.");
      return;
    }
    if (valor.trim() === "" || valorNum == null) {
      setError("Ingrese el valor.");
      return;
    }
    setError(null);
    if (esEdicion) {
      setShowConfirmModal(true);
    } else {
      doSave();
    }
  };

  const doSave = () => {
    if (saving) return;
    if (!idConjunto || !idTipoCobro) return;
    const valorNum = valor.trim() === "" ? null : parseFloat(valor.replace(",", "."));
    if (valorNum == null || Number.isNaN(valorNum)) return;
    setShowConfirmModal(false);
    setSaving(true);

    const idConjuntoNum = parseInt(idConjunto, 10);
    const idTipoCobroNum = parseInt(idTipoCobro, 10);
    const payload = {
      idConjunto: Number.isNaN(idConjuntoNum) ? idConjunto : idConjuntoNum,
      IdConjunto: Number.isNaN(idConjuntoNum) ? idConjunto : idConjuntoNum,
      idTipoCobro: Number.isNaN(idTipoCobroNum) ? idTipoCobro : idTipoCobroNum,
      IdTipoCobro: Number.isNaN(idTipoCobroNum) ? idTipoCobro : idTipoCobroNum,
      valor: valorNum,
      Valor: valorNum,
    };

    const promise = esEdicion
      ? ConfiguracionesCobroService.update(editConfiguracionId, payload)
      : ConfiguracionesCobroService.create(payload);

    promise
      .then(() => {
        setShowSuccessModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al guardar el pago.");
      })
      .finally(() => setSaving(false));
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    history.push("/admin/parqueaderos", { openTab: "tipo-cobro" });
  };

  if (loading) {
    return (
      <Container fluid className="d-flex justify-content-center align-items-center py-5">
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  return (
    <>
      <Container fluid>
        <ApiErrorModal message={error} onClose={() => setError(null)} />
        <Row>
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">
                  {esEdicion ? "Editar pago" : "Nuevo pago"}
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <Form onSubmit={handleSubmit}>
                  <Row>
                    <Col md="4">
                      <Form.Group>
                        <label>Conjunto</label>
                        <Form.Control
                          as="select"
                          value={idConjunto}
                          onChange={(e) => setIdConjunto(e.target.value)}
                          required
                        >
                          <option value="">— Seleccione conjunto —</option>
                          {conjuntos.map((c) => {
                            const id = c?.idConjunto ?? c?.id ?? c?.IdConjunto ?? "";
                            const nom = c?.nombreConjunto ?? c?.NombreConjunto ?? c?.nombre ?? id;
                            return (
                              <option key={id} value={id}>
                                {nom}
                              </option>
                            );
                          })}
                        </Form.Control>
                      </Form.Group>
                    </Col>
                    <Col md="4">
                      <Form.Group>
                        <label>Tipo de cobro</label>
                        <Form.Control
                          as="select"
                          value={idTipoCobro}
                          onChange={(e) => setIdTipoCobro(e.target.value)}
                          required
                        >
                          <option value="">— Seleccione tipo de cobro —</option>
                          {tiposCobro.map((t) => {
                            const id = t?.idTipoCobro ?? t?.id ?? t?.IdTipoCobro ?? "";
                            const nom = t?.nombreTipo ?? t?.NombreTipo ?? t?.nombre ?? id;
                            return (
                              <option key={id} value={id}>
                                {nom}
                              </option>
                            );
                          })}
                        </Form.Control>
                      </Form.Group>
                    </Col>
                    <Col md="4">
                      <Form.Group>
                        <label>Valor</label>
                        <Form.Control
                          type="text"
                          value={valor}
                          onChange={(e) => setValor(e.target.value)}
                          placeholder="Ej. 60, 1500"
                          required
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="12" className="d-flex justify-content-end gap-2">
                      <AdminCancelButton
                        onClick={() =>
                          history.push("/admin/parqueaderos", { openTab: "tipo-cobro" })
                        }
                      />
                      <AdminGuardarButton type="submit" disabled={saving}>
                        {saving ? "Guardando..." : esEdicion ? "Actualizar" : "Guardar"}
                      </AdminGuardarButton>
                    </Col>
                  </Row>
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      <ConfirmModal
        isOpen={showConfirmModal}
        toggle={() => setShowConfirmModal(false)}
        title="Confirmar actualizar pago"
        primaryLabel="Actualizar"
        onPrimaryClick={doSave}
        secondaryLabel="Cancelar"
        primaryDisabled={saving}
      >
        ¿Confirma actualizar la configuración de pago?
      </ConfirmModal>

      <MessageModal
        isOpen={showSuccessModal}
        onClose={handleCloseSuccess}
        title={esEdicion ? "Pago actualizado" : "Pago creado"}
        buttonLabel="Aceptar"
        closeOnlyWithButton
      >
        {esEdicion
          ? "El pago se actualizó correctamente."
          : "El pago se creó correctamente."}
      </MessageModal>
    </>
  );
}

export default NuevaTipoCobro;
