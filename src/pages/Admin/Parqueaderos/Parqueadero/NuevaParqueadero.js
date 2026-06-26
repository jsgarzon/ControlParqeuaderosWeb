/**
 * Formulario nuevo/editar parqueadero. GET/POST/PUT /api/Parqueaderos.
 * Ubicaciones se cargan por conjunto (GET por-conjunto/{idConjunto}).
 */
import React, { useState, useEffect, useRef } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Card, Form, Container, Row, Col, Spinner } from "react-bootstrap";

import * as ParqueaderosService from "services/ParqueaderosService";
import * as ConjuntosService from "services/ConjuntosService";
import * as UbicacionesParqueaderoService from "services/UbicacionesParqueaderoService";
import * as CategoriasParqueaderoService from "services/CategoriasParqueaderoService";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import MessageModal from "components/MessageModal/MessageModal";

const ESTADOS = ["DISPONIBLE", "OCUPADO", "MANTENIMIENTO", "RESERVADO"];

function NuevaParqueadero() {
  const history = useHistory();
  const location = useLocation();
  const editParqueaderoId = location.state?.editParqueaderoId;
  const esEdicion = editParqueaderoId != null;

  const [loading, setLoading] = useState(esEdicion);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [numero, setNumero] = useState("");
  const [estado, setEstado] = useState("DISPONIBLE");
  const [idConjunto, setIdConjunto] = useState("");
  const [idUbicacion, setIdUbicacion] = useState("");
  const [idCategoria, setIdCategoria] = useState("");

  const [conjuntos, setConjuntos] = useState([]);
  const [ubicaciones, setUbicaciones] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const editInitialConjuntoLoaded = useRef(false);

  // Cargar conjuntos y categorías al montar
  useEffect(() => {
    let cancelled = false;
    Promise.all([ConjuntosService.getAll(), CategoriasParqueaderoService.getAll()])
      .then(([conjData, catData]) => {
        if (!cancelled) {
          setConjuntos(Array.isArray(conjData) ? conjData : []);
          setCategorias(Array.isArray(catData) ? catData : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setConjuntos([]);
          setCategorias([]);
        }
      });
    return () => { cancelled = true; };
  }, []);

  // Al cambiar conjunto: cargar solo ubicaciones del conjunto (GET UbicacionesParqueadero/por-conjunto/{idConjunto})
  useEffect(() => {
    if (!idConjunto) {
      setUbicaciones([]);
      setIdUbicacion("");
      return;
    }
    let cancelled = false;
    UbicacionesParqueaderoService.getByConjunto(idConjunto)
      .then((data) => {
        if (!cancelled) {
          const uList = Array.isArray(data) ? data : [];
          setUbicaciones(uList);
          if (!esEdicion || editInitialConjuntoLoaded.current) {
            setIdUbicacion("");
          }
          if (esEdicion) editInitialConjuntoLoaded.current = true;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUbicaciones([]);
          setIdUbicacion("");
        }
      });
    return () => { cancelled = true; };
  }, [idConjunto, esEdicion]);

  useEffect(() => {
    if (!esEdicion) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    ParqueaderosService.getById(editParqueaderoId)
      .then((data) => {
        if (!cancelled) {
          setNumero(data?.numero ?? data?.Numero ?? "");
          setEstado(data?.estado ?? data?.Estado ?? "DISPONIBLE");
          setIdConjunto(data?.idConjunto != null ? String(data.idConjunto) : "");
          setIdUbicacion(data?.idUbicacion != null ? String(data.idUbicacion) : "");
          setIdCategoria(
            data?.idCategoriaParqueadero != null
              ? String(data.idCategoriaParqueadero)
              : data?.IdCategoriaParqueadero != null
                ? String(data.IdCategoriaParqueadero)
                : ""
          );
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar el parqueadero.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [esEdicion, editParqueaderoId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = numero.trim();
    if (!num) {
      setError("Ingrese el número del parqueadero.");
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
    if (!numero.trim()) return;
    setShowConfirmModal(false);
    setSaving(true);

    const toNum = (v) => (v === "" || v == null ? null : parseInt(v, 10));
    const payload = {
      numero: numero.trim(),
      Numero: numero.trim(),
      estado: estado || "DISPONIBLE",
      Estado: estado || "DISPONIBLE",
      idConjunto: toNum(idConjunto),
      IdConjunto: toNum(idConjunto),
      idUbicacion: toNum(idUbicacion),
      IdUbicacion: toNum(idUbicacion),
      idCategoriaParqueadero: toNum(idCategoria),
      IdCategoriaParqueadero: toNum(idCategoria),
    };

    const promise = esEdicion
      ? ParqueaderosService.update(editParqueaderoId, payload)
      : ParqueaderosService.create(payload);

    promise
      .then(() => {
        setShowSuccessModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al guardar el parqueadero.");
      })
      .finally(() => setSaving(false));
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    history.push("/admin/parqueaderos", { openTab: "parqueaderos" });
  };

  if (loading) {
    return (
      <Container fluid className="d-flex justify-content-center align-items-center py-5">
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  const idConv = (c) => c?.idConjunto ?? c?.id ?? c?.IdConjunto ?? "";
  const idUb = (u) => u?.idUbicacion ?? u?.id ?? u?.IdUbicacion ?? "";
  const idCat = (c) => c?.idCategoriaParqueadero ?? c?.IdCategoriaParqueadero ?? "";
  const nomConv = (c) => c?.nombreConjunto ?? c?.NombreConjunto ?? c?.nombre ?? idConv(c) ?? "";
  const nomUb = (u) => u?.nombreUbicacion ?? u?.NombreUbicacion ?? u?.nombre ?? idUb(u) ?? "";
  const nomCat = (c) => c?.nombreCategoria ?? c?.NombreCategoria ?? idCat(c) ?? "";

  return (
    <>
      <Container fluid>
        <ApiErrorModal message={error} onClose={() => setError(null)} />
        <Row>
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">
                  {esEdicion ? "Editar parqueadero" : "Nuevo parqueadero"}
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <Form onSubmit={handleSubmit}>
                  <Row>
                    <Col md="6">
                      <Form.Group>
                        <label>Número</label>
                        <Form.Control
                          type="text"
                          value={numero}
                          onChange={(e) => setNumero(e.target.value)}
                          placeholder="Ej. V1, A-01"
                          required
                        />
                      </Form.Group>
                    </Col>
                    <Col md="6">
                      <Form.Group>
                        <label>Estado</label>
                        <Form.Control
                          as="select"
                          value={estado}
                          onChange={(e) => setEstado(e.target.value)}
                        >
                          {ESTADOS.map((e) => (
                            <option key={e} value={e}>
                              {e}
                            </option>
                          ))}
                        </Form.Control>
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="6">
                      <Form.Group>
                        <label>Conjunto</label>
                        <Form.Control
                          as="select"
                          value={idConjunto}
                          onChange={(e) => setIdConjunto(e.target.value)}
                        >
                          <option value="">— Sin conjunto —</option>
                          {conjuntos.map((c) => (
                            <option key={idConv(c)} value={idConv(c)}>
                              {nomConv(c)}
                            </option>
                          ))}
                        </Form.Control>
                      </Form.Group>
                    </Col>
                    <Col md="6">
                      <Form.Group>
                        <label>Ubicación</label>
                        <Form.Control
                          as="select"
                          value={idUbicacion}
                          onChange={(e) => setIdUbicacion(e.target.value)}
                          disabled={!idConjunto}
                        >
                          <option value="">
                            {idConjunto ? "— Sin ubicación —" : "— Seleccione conjunto —"}
                          </option>
                          {ubicaciones.map((u) => (
                            <option key={idUb(u)} value={idUb(u)}>
                              {nomUb(u)}
                            </option>
                          ))}
                        </Form.Control>
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="6">
                      <Form.Group>
                        <label>Categoría</label>
                        <Form.Control
                          as="select"
                          value={idCategoria}
                          onChange={(e) => setIdCategoria(e.target.value)}
                        >
                          <option value="">— Sin categoría —</option>
                          {categorias.map((c) => (
                            <option key={idCat(c)} value={idCat(c)}>
                              {nomCat(c)}
                            </option>
                          ))}
                        </Form.Control>
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="12" className="d-flex justify-content-end gap-2">
                      <AdminCancelButton
                        onClick={() =>
                          history.push("/admin/parqueaderos", { openTab: "parqueaderos" })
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
        title="Confirmar actualizar parqueadero"
        primaryLabel="Actualizar"
        onPrimaryClick={doSave}
        secondaryLabel="Cancelar"
        primaryDisabled={saving}
      >
        ¿Confirma actualizar el parqueadero <strong>{numero.trim() || "seleccionado"}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showSuccessModal}
        onClose={handleCloseSuccess}
        title={esEdicion ? "Parqueadero actualizado" : "Parqueadero creado"}
        buttonLabel="Aceptar"
        closeOnlyWithButton
      >
        {esEdicion
          ? "El parqueadero se actualizó correctamente."
          : "El parqueadero se creó correctamente."}
      </MessageModal>
    </>
  );
}

export default NuevaParqueadero;
