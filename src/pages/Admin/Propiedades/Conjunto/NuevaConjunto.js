/**
 * Formulario nuevo/editar conjunto. GET /api/Conjuntos/{id}, POST /api/Conjuntos, PUT /api/Conjuntos/{id}.
 * Barrio: autocomplete con barrios existentes (GET /api/Barrios).
 */
import React, { useState, useEffect, useRef, useMemo } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Card, Form, Container, Row, Col, Spinner } from "react-bootstrap";

import * as ConjuntosService from "services/ConjuntosService";
import * as BarriosService from "services/BarriosService";
import { isAdministradorPerfil1, getConjuntoAlcance } from "config/auth";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import MessageModal from "components/MessageModal/MessageModal";

function NuevaConjunto() {
  const history = useHistory();
  const location = useLocation();
  const editConjuntoId = location.state?.editConjuntoId;
  const esEdicion = editConjuntoId != null;
  const barrioInputRef = useRef(null);
  const barrioDropdownRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [nombre, setNombre] = useState("");
  const [codigo, setCodigo] = useState("");
  const [direccion, setDireccion] = useState("");
  const [telefono, setTelefono] = useState("");
  const [barrios, setBarrios] = useState([]);
  const [idBarrio, setIdBarrio] = useState("");
  const [barrioInput, setBarrioInput] = useState("");
  const [barrioDropdownOpen, setBarrioDropdownOpen] = useState(false);

  // Cargar barrios: super admin usa listado estándar; admin de conjunto usa selector completo (PUT barrio del conjunto).
  useEffect(() => {
    let cancelled = false;
    const promise = isAdministradorPerfil1()
      ? BarriosService.getAll()
      : BarriosService.getAllParaSelectorConjunto();
    promise
      .then((data) => {
        if (!cancelled) {
          setBarrios(Array.isArray(data) ? data : []);
        }
      })
      .catch(() => {
        if (!cancelled) setBarrios([]);
      });
    return () => { cancelled = true; };
  }, []);

  // Solo super admin puede crear conjunto nuevo; admin de conjunto edita el de su sesión.
  useEffect(() => {
    if (esEdicion) return;
    if (isAdministradorPerfil1()) return;
    const c = getConjuntoAlcance();
    const idC = c?.idConjunto ?? c?.IdConjunto;
    if (idC == null || idC === "") return;
    history.replace("/admin/propiedades/conjunto/form", { editConjuntoId: Number(idC) });
  }, [esEdicion, history]);

  // En edición, cargar datos del conjunto
  useEffect(() => {
    if (!esEdicion) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    ConjuntosService.getById(editConjuntoId)
      .then((data) => {
        if (!cancelled) {
          setNombre(
            data?.nombreConjunto ?? data?.NombreConjunto ?? data?.nombre ?? data?.Nombre ?? ""
          );
          setCodigo(data?.codigo ?? data?.Codigo ?? "");
          setDireccion(data?.direccion ?? data?.Direccion ?? "");
          setTelefono(data?.telefono ?? data?.Telefono ?? "");
          const idB = data?.idBarrio ?? data?.IdBarrio;
          const nomBarrio = data?.nombreBarrio ?? data?.NombreBarrio ?? "";
          if (idB != null && idB !== "") {
            setIdBarrio(String(idB));
            setBarrioInput(nomBarrio || "");
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar el conjunto.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [esEdicion, editConjuntoId]);

  // Si no es edición, dejar de cargar cuando barrios estén listos
  useEffect(() => {
    if (!esEdicion) setLoading(false);
  }, [esEdicion]);

  const barriosFiltrados = useMemo(() => {
    if (!barrioInput.trim()) return barrios.slice(0, 15);
    const q = barrioInput.trim().toLowerCase();
    return barrios
      .filter((b) => {
        const nom = (b.nombreBarrio ?? b.NombreBarrio ?? b.nombre ?? b.Nombre ?? "").toString().toLowerCase();
        const ciudad = (b.nombreCiudad ?? b.NombreCiudad ?? "").toString().toLowerCase();
        return nom.includes(q) || ciudad.includes(q);
      })
      .slice(0, 15);
  }, [barrios, barrioInput]);

  const handleBarrioSelect = (b) => {
    const id = b.idBarrio ?? b.id ?? b.IdBarrio;
    const nom = b.nombreBarrio ?? b.NombreBarrio ?? b.nombre ?? b.Nombre ?? "";
    setIdBarrio(String(id));
    setBarrioInput(nom);
    setBarrioDropdownOpen(false);
  };

  const handleBarrioInputFocus = () => {
    setBarrioDropdownOpen(true);
  };

  const handleBarrioInputBlur = () => {
    setTimeout(() => {
      if (barrioDropdownRef.current?.contains(document.activeElement)) return;
      setBarrioDropdownOpen(false);
      if (idBarrio && barrios.length) {
        const b = barrios.find((x) => (x.idBarrio ?? x.id ?? x.IdBarrio) === Number(idBarrio) || (x.idBarrio ?? x.id ?? x.IdBarrio) === idBarrio);
        if (b) setBarrioInput(b.nombreBarrio ?? b.NombreBarrio ?? b.nombre ?? b.Nombre ?? "");
      }
    }, 150);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nom = nombre.trim();
    if (!nom) {
      setError("Ingrese el nombre del conjunto.");
      return;
    }
    if (!idBarrio || idBarrio === "") {
      setError("Seleccione un barrio.");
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
    const nom = nombre.trim();
    if (!nom || !idBarrio) return;
    setShowConfirmModal(false);
    setSaving(true);

    const idBarrioNum = parseInt(idBarrio, 10);
    const payload = {
      NombreConjunto: nom,
      nombreConjunto: nom,
      Codigo: codigo.trim() || null,
      codigo: codigo.trim() || null,
      Direccion: direccion.trim() || null,
      direccion: direccion.trim() || null,
      Telefono: telefono.trim() || null,
      telefono: telefono.trim() || null,
      IdBarrio: Number.isNaN(idBarrioNum) ? idBarrio : idBarrioNum,
      idBarrio: Number.isNaN(idBarrioNum) ? idBarrio : idBarrioNum,
    };

    const promise = esEdicion
      ? ConjuntosService.update(editConjuntoId, payload)
      : ConjuntosService.create(payload);

    promise
      .then(() => {
        setShowSuccessModal(true);
      })
      .catch((err) => {
        setError(err.message || "Error al guardar el conjunto.");
      })
      .finally(() => setSaving(false));
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    history.push("/admin/propiedades", { openTab: "conjunto" });
  };

  if (loading) {
    return (
      <Container fluid className="d-flex justify-content-center align-items-center py-5">
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  const redirigiendoConjuntoSesion =
    !esEdicion &&
    !isAdministradorPerfil1() &&
    (getConjuntoAlcance()?.idConjunto ?? getConjuntoAlcance()?.IdConjunto) != null;

  if (redirigiendoConjuntoSesion) {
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
                  {esEdicion ? "Editar conjunto" : "Nuevo conjunto"}
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <Form onSubmit={handleSubmit}>
                  <Row>
                    <Col md="6">
                      <Form.Group>
                        <label>Nombre</label>
                        <Form.Control
                          type="text"
                          value={nombre}
                          onChange={(e) => setNombre(e.target.value)}
                          placeholder="Nombre del conjunto"
                          required
                        />
                      </Form.Group>
                    </Col>
                    <Col md="6">
                      <Form.Group>
                        <label>Código</label>
                        <Form.Control
                          type="text"
                          value={codigo}
                          onChange={(e) => setCodigo(e.target.value)}
                          placeholder="Código interno"
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="12">
                      <Form.Group>
                        <label>Barrio</label>
                        <div ref={barrioDropdownRef} className="position-relative">
                          <Form.Control
                            ref={barrioInputRef}
                            type="text"
                            autoComplete="off"
                            value={barrioInput}
                            onChange={(e) => {
                              setBarrioInput(e.target.value);
                              setIdBarrio("");
                              setBarrioDropdownOpen(true);
                            }}
                            onFocus={handleBarrioInputFocus}
                            onBlur={handleBarrioInputBlur}
                            placeholder="Escriba para buscar barrio…"
                          />
                          {barrioDropdownOpen && (
                            <ul
                              className="list-group position-absolute w-100 shadow-sm"
                              style={{ zIndex: 1050, maxHeight: "220px", overflowY: "auto" }}
                            >
                              {barriosFiltrados.length === 0 ? (
                                <li className="list-group-item text-muted small">Sin coincidencias</li>
                              ) : (
                                barriosFiltrados.map((b) => {
                                  const bid = b.idBarrio ?? b.id ?? b.IdBarrio;
                                  const bnom = b.nombreBarrio ?? b.NombreBarrio ?? b.nombre ?? b.Nombre ?? "";
                                  const bciudad = b.nombreCiudad ?? b.NombreCiudad ?? "";
                                  return (
                                    <li
                                      key={bid}
                                      role="option"
                                      tabIndex={-1}
                                      className="list-group-item list-group-item-action py-2"
                                      style={{ cursor: "pointer", fontSize: "0.9rem" }}
                                      onMouseDown={(e) => {
                                        e.preventDefault();
                                        handleBarrioSelect(b);
                                      }}
                                    >
                                      {bnom}
                                      {bciudad && (
                                        <span className="text-muted small ml-1"> · {bciudad}</span>
                                      )}
                                    </li>
                                  );
                                })
                              )}
                            </ul>
                          )}
                        </div>
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="8">
                      <Form.Group>
                        <label>Dirección</label>
                        <Form.Control
                          type="text"
                          value={direccion}
                          onChange={(e) => setDireccion(e.target.value)}
                          placeholder="Dirección"
                        />
                      </Form.Group>
                    </Col>
                    <Col md="4">
                      <Form.Group>
                        <label>Teléfono</label>
                        <Form.Control
                          type="text"
                          value={telefono}
                          onChange={(e) => setTelefono(e.target.value)}
                          placeholder="Teléfono"
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="12" className="d-flex justify-content-end gap-2">
                      <AdminCancelButton
                        onClick={() =>
                          history.push("/admin/propiedades", { openTab: "conjunto" })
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
        title="Confirmar actualizar conjunto"
        primaryLabel="Actualizar"
        onPrimaryClick={doSave}
        secondaryLabel="Cancelar"
        primaryDisabled={saving}
      >
        ¿Confirma actualizar el conjunto <strong>{nombre.trim() || "seleccionado"}</strong>?
      </ConfirmModal>

      <MessageModal
        isOpen={showSuccessModal}
        onClose={handleCloseSuccess}
        title={esEdicion ? "Conjunto actualizado" : "Conjunto creado"}
        buttonLabel="Aceptar"
        closeOnlyWithButton
      >
        {esEdicion
          ? "El conjunto se actualizó correctamente."
          : "El conjunto se creó correctamente."}
      </MessageModal>
    </>
  );
}

export default NuevaConjunto;
