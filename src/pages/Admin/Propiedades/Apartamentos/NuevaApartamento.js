/**
 * Formulario nuevo/editar apartamento. GET /api/Apartamentos/{id}, POST /api/Apartamentos, PUT /api/Apartamentos/{id}.
 * Conjunto: selección desde GET /api/Conjuntos.
 */
import React, { useState, useEffect } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Card, Form, Container, Row, Col, Spinner } from "react-bootstrap";

import * as ApartamentosService from "services/ApartamentosService";
import * as ConjuntosService from "services/ConjuntosService";
import * as ResidentesService from "services/ResidentesService";
import { isAdministradorPerfil1, getConjuntoAlcance } from "config/auth";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import MessageModal from "components/MessageModal/MessageModal";

function NuevaApartamento() {
  const history = useHistory();
  const location = useLocation();
  const editApartamentoId = location.state?.editApartamentoId;
  const esEdicion = editApartamentoId != null;

  const [conjuntos, setConjuntos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [idConjunto, setIdConjunto] = useState("");
  const [torre, setTorre] = useState("");
  const [numeroApartamento, setNumeroApartamento] = useState("");
  const [piso, setPiso] = useState("");
  const [idResidente, setIdResidente] = useState("");
  const [residentesOpciones, setResidentesOpciones] = useState([]);

  const esSuperAdmin = isAdministradorPerfil1();
  const conjuntoSesion = getConjuntoAlcance();
  const idConjuntoSesion =
    conjuntoSesion?.idConjunto ?? conjuntoSesion?.IdConjunto ?? null;
  const conjuntoFijoSesion =
    !esSuperAdmin && idConjuntoSesion != null && idConjuntoSesion !== ""
      ? Number(idConjuntoSesion)
      : null;

  useEffect(() => {
    if (conjuntoFijoSesion != null && !esEdicion) {
      setIdConjunto(String(conjuntoFijoSesion));
    }
  }, [conjuntoFijoSesion, esEdicion]);

  useEffect(() => {
    const cid = idConjunto ? parseInt(idConjunto, 10) : null;
    if (!cid || Number.isNaN(cid)) {
      setResidentesOpciones([]);
      return;
    }
    let cancelled = false;
    ResidentesService.getAll()
      .then((data) => {
        if (!cancelled) {
          const list = Array.isArray(data) ? data : [];
          setResidentesOpciones(
            list.filter((r) => Number(r.idConjunto ?? r.IdConjunto) === cid)
          );
        }
      })
      .catch(() => {
        if (!cancelled) setResidentesOpciones([]);
      });
    return () => {
      cancelled = true;
    };
  }, [idConjunto]);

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
    ApartamentosService.getById(editApartamentoId)
      .then((data) => {
        if (!cancelled) {
          setIdConjunto(String(data?.idConjunto ?? data?.IdConjunto ?? ""));
          setTorre(data?.torre ?? data?.Torre ?? "");
          setNumeroApartamento(data?.numeroApartamento ?? data?.NumeroApartamento ?? "");
          setPiso(data?.piso ?? data?.Piso ?? "");
          const idR = data?.idResidente ?? data?.IdResidente;
          setIdResidente(idR != null && idR !== "" ? String(idR) : "");
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar el apartamento.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [esEdicion, editApartamentoId]);

  useEffect(() => {
    if (!esEdicion) setLoading(false);
  }, [esEdicion]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = numeroApartamento.trim();
    if (!idConjunto || idConjunto === "") {
      setError("Seleccione un conjunto.");
      return;
    }
    if (!num) {
      setError("Ingrese el número de apartamento.");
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
    if (!idConjunto || !numeroApartamento.trim()) return;
    setShowConfirmModal(false);
    setSaving(true);

    const idConjuntoNum = parseInt(idConjunto, 10);
    const pisoNum = piso === "" || piso == null ? null : parseInt(piso, 10);
    const idResNum =
      idResidente === "" || idResidente == null ? null : parseInt(idResidente, 10);
    const payload = {
      IdConjunto: Number.isNaN(idConjuntoNum) ? idConjunto : idConjuntoNum,
      idConjunto: Number.isNaN(idConjuntoNum) ? idConjunto : idConjuntoNum,
      Torre: torre.trim() || null,
      torre: torre.trim() || null,
      NumeroApartamento: numeroApartamento.trim(),
      numeroApartamento: numeroApartamento.trim(),
      Piso: Number.isNaN(pisoNum) ? null : pisoNum,
      piso: Number.isNaN(pisoNum) ? null : pisoNum,
      IdResidente: Number.isNaN(idResNum) ? null : idResNum,
      idResidente: Number.isNaN(idResNum) ? null : idResNum,
    };

    const promise = esEdicion
      ? ApartamentosService.update(editApartamentoId, payload)
      : ApartamentosService.create(payload);

    promise
      .then(() => {
        setShowSuccessModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al guardar el apartamento.");
      })
      .finally(() => setSaving(false));
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    history.push("/admin/propiedades", { openTab: "apartamentos" });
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
                  {esEdicion ? "Editar apartamento" : "Nuevo apartamento"}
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
                          disabled={conjuntoFijoSesion != null}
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
                    <Col md="3">
                      <Form.Group>
                        <label>Torre</label>
                        <Form.Control
                          type="text"
                          value={torre}
                          onChange={(e) => setTorre(e.target.value)}
                          placeholder="Ej. A"
                        />
                      </Form.Group>
                    </Col>
                    <Col md="3">
                      <Form.Group>
                        <label>Número apartamento</label>
                        <Form.Control
                          type="text"
                          value={numeroApartamento}
                          onChange={(e) => setNumeroApartamento(e.target.value)}
                          placeholder="Ej. 101"
                          required
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="4">
                      <Form.Group>
                        <label>Piso</label>
                        <Form.Control
                          type="number"
                          min="0"
                          value={piso === "" ? "" : piso}
                          onChange={(e) => setPiso(e.target.value === "" ? "" : e.target.value)}
                          placeholder="0"
                        />
                      </Form.Group>
                    </Col>
                    <Col md="8">
                      <Form.Group>
                        <label>Residente (opcional)</label>
                        <Form.Control
                          as="select"
                          value={idResidente}
                          onChange={(e) => setIdResidente(e.target.value)}
                        >
                          <option value="">— Sin asignar —</option>
                          {residentesOpciones.map((r) => {
                            const rid = r.idResidente ?? r.IdResidente;
                            const nom = [r.nombres ?? r.Nombres, r.apellidos ?? r.Apellidos]
                              .filter(Boolean)
                              .join(" ");
                            return (
                              <option key={rid} value={rid}>
                                {nom || `#${rid}`}
                              </option>
                            );
                          })}
                        </Form.Control>
                        <Form.Text className="text-muted">
                          Solo residentes del mismo conjunto. Créelos en Administración → Residentes.
                        </Form.Text>
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="12" className="d-flex justify-content-end gap-2">
                      <AdminCancelButton
                        onClick={() =>
                          history.push("/admin/propiedades", { openTab: "apartamentos" })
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
        title="Confirmar actualizar apartamento"
        primaryLabel="Actualizar"
        onPrimaryClick={doSave}
        secondaryLabel="Cancelar"
        primaryDisabled={saving}
      >
        ¿Confirma actualizar el apartamento{" "}
        <strong>{[torre, numeroApartamento].filter(Boolean).join(" ") || "seleccionado"}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showSuccessModal}
        onClose={handleCloseSuccess}
        title={esEdicion ? "Apartamento actualizado" : "Apartamento creado"}
        buttonLabel="Aceptar"
        closeOnlyWithButton
      >
        {esEdicion
          ? "El apartamento se actualizó correctamente."
          : "El apartamento se creó correctamente."}
      </MessageModal>
    </>
  );
}

export default NuevaApartamento;
