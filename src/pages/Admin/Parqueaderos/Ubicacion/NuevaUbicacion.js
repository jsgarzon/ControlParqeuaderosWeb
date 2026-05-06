/**
 * Formulario nueva/editar ubicación parqueadero. GET/POST/PUT /api/UbicacionesParqueadero.
 */
import React, { useState, useEffect } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Card, Form, Container, Row, Col, Spinner } from "react-bootstrap";

import * as UbicacionesParqueaderoService from "services/UbicacionesParqueaderoService";
import * as ConjuntosService from "services/ConjuntosService";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import MessageModal from "components/MessageModal/MessageModal";

function NuevaUbicacion() {
  const history = useHistory();
  const location = useLocation();
  const editUbicacionId = location.state?.editUbicacionId;
  const esEdicion = editUbicacionId != null;

  const [conjuntos, setConjuntos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [idConjunto, setIdConjunto] = useState("");
  const [nombreUbicacion, setNombreUbicacion] = useState("");

  useEffect(() => {
    let cancelled = false;
    ConjuntosService.getAll()
      .then((data) => {
        if (!cancelled) {
          setConjuntos(Array.isArray(data) ? data : []);
        }
      })
      .catch(() => {
        if (!cancelled) setConjuntos([]);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!esEdicion) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    UbicacionesParqueaderoService.getById(editUbicacionId)
      .then((data) => {
        if (!cancelled) {
          setIdConjunto(String(data?.idConjunto ?? data?.IdConjunto ?? ""));
          setNombreUbicacion(data?.nombreUbicacion ?? data?.NombreUbicacion ?? "");
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar la ubicación.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [esEdicion, editUbicacionId]);

  useEffect(() => {
    if (!esEdicion) setLoading(false);
  }, [esEdicion]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nombre = nombreUbicacion.trim();
    if (!idConjunto || idConjunto === "") {
      setError("Seleccione un conjunto.");
      return;
    }
    if (!nombre) {
      setError("Ingrese el nombre de la ubicación.");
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
    if (!idConjunto || !nombreUbicacion.trim()) return;
    setShowConfirmModal(false);
    setSaving(true);

    const idConjuntoNum = parseInt(idConjunto, 10);
    const payload = {
      IdConjunto: Number.isNaN(idConjuntoNum) ? idConjunto : idConjuntoNum,
      idConjunto: Number.isNaN(idConjuntoNum) ? idConjunto : idConjuntoNum,
      NombreUbicacion: nombreUbicacion.trim(),
      nombreUbicacion: nombreUbicacion.trim(),
    };

    const promise = esEdicion
      ? UbicacionesParqueaderoService.update(editUbicacionId, payload)
      : UbicacionesParqueaderoService.create(payload);

    promise
      .then(() => {
        setShowSuccessModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al guardar la ubicación.");
      })
      .finally(() => setSaving(false));
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    history.push("/admin/parqueaderos", { openTab: "ubicacion" });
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
                  {esEdicion ? "Editar ubicación" : "Nueva ubicación"}
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <Form onSubmit={handleSubmit}>
                  <Row>
                    <Col md="6">
                      <Form.Group>
                        <label>Conjunto</label>
                        <Form.Control
                          as="select"
                          value={idConjunto}
                          onChange={(e) => setIdConjunto(e.target.value)}
                          required
                        >
                          <option value="">Seleccione conjunto</option>
                          {conjuntos.map((c) => {
                            const cid = c.idConjunto ?? c.id ?? c.IdConjunto;
                            const cnombre = c.nombreConjunto ?? c.NombreConjunto ?? c.nombre ?? c.Nombre ?? "";
                            return (
                              <option key={cid} value={cid}>
                                {cnombre}
                              </option>
                            );
                          })}
                        </Form.Control>
                      </Form.Group>
                    </Col>
                    <Col md="6">
                      <Form.Group>
                        <label>Nombre ubicación</label>
                        <Form.Control
                          type="text"
                          value={nombreUbicacion}
                          onChange={(e) => setNombreUbicacion(e.target.value)}
                          placeholder="Ej. Sótano 1"
                          required
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="12" className="d-flex justify-content-end gap-2">
                      <AdminCancelButton
                        onClick={() =>
                          history.push("/admin/parqueaderos", { openTab: "ubicacion" })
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
        title="Confirmar actualizar ubicación"
        primaryLabel="Actualizar"
        onPrimaryClick={doSave}
        secondaryLabel="Cancelar"
        primaryDisabled={saving}
      >
        ¿Confirma actualizar la ubicación <strong>{nombreUbicacion.trim() || "seleccionada"}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showSuccessModal}
        onClose={handleCloseSuccess}
        title={esEdicion ? "Ubicación actualizada" : "Ubicación creada"}
        buttonLabel="Aceptar"
        closeOnlyWithButton
      >
        {esEdicion
          ? "La ubicación se actualizó correctamente."
          : "La ubicación se creó correctamente."}
      </MessageModal>
    </>
  );
}

export default NuevaUbicacion;
