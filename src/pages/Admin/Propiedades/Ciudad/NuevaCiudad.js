/**
 * Formulario nueva/editar ciudad. GET /api/Ciudades/{id}, POST /api/Ciudades, PUT /api/Ciudades/{id}.
 * País fijo "Colombia" (deshabilitado). Nombre ciudad editable.
 */
import React, { useState, useEffect } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Card, Form, Container, Row, Col, Spinner } from "react-bootstrap";

import * as CiudadesService from "services/CiudadesService";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import MessageModal from "components/MessageModal/MessageModal";

const PAIS_FIJO = "Colombia";

function NuevaCiudad() {
  const history = useHistory();
  const location = useLocation();
  const editCiudadId = location.state?.editCiudadId;
  const esEdicion = editCiudadId != null;

  const [loading, setLoading] = useState(esEdicion);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [nombreCiudad, setNombreCiudad] = useState("");

  useEffect(() => {
    if (!esEdicion) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    CiudadesService.getById(editCiudadId)
      .then((data) => {
        if (!cancelled) {
          const nombre =
            data?.nombreCiudad ?? data?.NombreCiudad ?? data?.nombre ?? data?.Nombre ?? "";
          setNombreCiudad(nombre);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar la ciudad.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [esEdicion, editCiudadId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nombre = nombreCiudad.trim();
    if (!nombre) {
      setError("Ingrese el nombre de la ciudad.");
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
    const nombre = nombreCiudad.trim();
    if (!nombre) return;
    setShowConfirmModal(false);
    setSaving(true);

    const payload = { NombreCiudad: nombre, nombreCiudad: nombre };

    const promise = esEdicion
      ? CiudadesService.update(editCiudadId, payload)
      : CiudadesService.create(payload);

    promise
      .then(() => {
        setShowSuccessModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al guardar la ciudad.");
      })
      .finally(() => setSaving(false));
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    history.push("/admin/propiedades", { openTab: "ciudad" });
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
                  {esEdicion ? "Editar ciudad" : "Nueva ciudad"}
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <Form onSubmit={handleSubmit}>
                  <Row>
                    <Col md="6">
                      <Form.Group>
                        <label>País</label>
                        <Form.Control
                          type="text"
                          value={PAIS_FIJO}
                          disabled
                          readOnly
                        />
                      </Form.Group>
                    </Col>
                    <Col md="6">
                      <Form.Group>
                        <label>Nombre ciudad</label>
                        <Form.Control
                          type="text"
                          value={nombreCiudad}
                          onChange={(e) => setNombreCiudad(e.target.value)}
                          placeholder="Nombre de la ciudad"
                          required
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="12" className="d-flex justify-content-end gap-2">
                      <AdminCancelButton
                        onClick={() =>
                          history.push("/admin/propiedades", { openTab: "ciudad" })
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
        title="Confirmar actualizar ciudad"
        primaryLabel="Actualizar"
        onPrimaryClick={doSave}
        secondaryLabel="Cancelar"
        primaryDisabled={saving}
      >
        ¿Confirma actualizar la ciudad <strong>{nombreCiudad.trim() || "seleccionada"}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showSuccessModal}
        onClose={handleCloseSuccess}
        title={esEdicion ? "Ciudad actualizada" : "Ciudad creada"}
        buttonLabel="Aceptar"
        closeOnlyWithButton
      >
        {esEdicion
          ? "La ciudad se actualizó correctamente."
          : "La ciudad se creó correctamente."}
      </MessageModal>
    </>
  );
}

export default NuevaCiudad;
