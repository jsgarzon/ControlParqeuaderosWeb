/**
 * Formulario nuevo/editar barrio. GET /api/Barrios/{id}, POST /api/Barrios, PUT /api/Barrios/{id}.
 * La ciudad se selecciona desde el API de ciudades.
 */
import React, { useState, useEffect } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Card, Form, Container, Row, Col, Spinner } from "react-bootstrap";

import * as BarriosService from "services/BarriosService";
import * as CiudadesService from "services/CiudadesService";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import MessageModal from "components/MessageModal/MessageModal";

function NuevaBarrio() {
  const history = useHistory();
  const location = useLocation();
  const editBarrioId = location.state?.editBarrioId;
  const esEdicion = editBarrioId != null;

  const [ciudades, setCiudades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [nombreBarrio, setNombreBarrio] = useState("");
  const [idCiudad, setIdCiudad] = useState("");

  // Cargar ciudades (API) para el selector
  useEffect(() => {
    let cancelled = false;
    CiudadesService.getAll()
      .then((data) => {
        if (!cancelled) {
          const lista = Array.isArray(data) ? data : [];
          setCiudades(lista);
          if (!esEdicion) setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCiudades([]);
          if (!esEdicion) setLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [esEdicion]);

  // En edición, cargar datos del barrio
  useEffect(() => {
    if (!esEdicion) return;
    let cancelled = false;
    BarriosService.getById(editBarrioId)
      .then((data) => {
        if (!cancelled) {
          const nombre =
            data?.nombreBarrio ?? data?.NombreBarrio ?? data?.nombre ?? data?.Nombre ?? "";
          const idC =
            data?.idCiudad ?? data?.IdCiudad ?? data?.idCiudadId ?? "";
          setNombreBarrio(nombre);
          setIdCiudad(idC !== "" && idC != null ? String(idC) : "");
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar el barrio.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [esEdicion, editBarrioId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nombre = nombreBarrio.trim();
    const ciudadId = idCiudad.trim();
    if (!nombre) {
      setError("Ingrese el nombre del barrio.");
      return;
    }
    if (!ciudadId) {
      setError("Seleccione una ciudad.");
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
    const nombre = nombreBarrio.trim();
    const ciudadId = idCiudad.trim();
    if (!nombre || !ciudadId) return;
    setShowConfirmModal(false);
    setSaving(true);

    const idCiudadNum = parseInt(ciudadId, 10);
    const payload = {
      NombreBarrio: nombre,
      nombreBarrio: nombre,
      IdCiudad: Number.isNaN(idCiudadNum) ? ciudadId : idCiudadNum,
      idCiudad: Number.isNaN(idCiudadNum) ? ciudadId : idCiudadNum,
    };

    const promise = esEdicion
      ? BarriosService.update(editBarrioId, payload)
      : BarriosService.create(payload);

    promise
      .then(() => {
        setShowSuccessModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al guardar el barrio.");
      })
      .finally(() => setSaving(false));
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    history.push("/admin/propiedades", { openTab: "barrios" });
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
                  {esEdicion ? "Editar barrio" : "Nuevo barrio"}
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <Form onSubmit={handleSubmit}>
                  <Row>
                    <Col md="6">
                      <Form.Group>
                        <label>Ciudad</label>
                        <Form.Control
                          as="select"
                          value={idCiudad}
                          onChange={(e) => setIdCiudad(e.target.value)}
                          required
                        >
                          <option value="">Seleccione ciudad</option>
                          {ciudades.map((c) => {
                            const cid = c.idCiudad ?? c.id ?? c.IdCiudad;
                            const cnombre =
                              c.nombreCiudad ?? c.NombreCiudad ?? c.nombre ?? c.Nombre ?? "";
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
                        <label>Nombre barrio</label>
                        <Form.Control
                          type="text"
                          value={nombreBarrio}
                          onChange={(e) => setNombreBarrio(e.target.value)}
                          placeholder="Nombre del barrio"
                          required
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="12" className="d-flex justify-content-end gap-2">
                      <AdminCancelButton
                        onClick={() =>
                          history.push("/admin/propiedades", { openTab: "barrios" })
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
        title="Confirmar actualizar barrio"
        primaryLabel="Actualizar"
        onPrimaryClick={doSave}
        secondaryLabel="Cancelar"
        primaryDisabled={saving}
      >
        ¿Confirma actualizar el barrio <strong>{nombreBarrio.trim() || "seleccionado"}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showSuccessModal}
        onClose={handleCloseSuccess}
        title={esEdicion ? "Barrio actualizado" : "Barrio creado"}
        buttonLabel="Aceptar"
        closeOnlyWithButton
      >
        {esEdicion
          ? "El barrio se actualizó correctamente."
          : "El barrio se creó correctamente."}
      </MessageModal>
    </>
  );
}

export default NuevaBarrio;
