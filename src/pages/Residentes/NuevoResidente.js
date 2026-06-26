/**
 * Crear / editar residente. Conjunto: super administrador global elige; administrador de conjunto usa sesión (solo lectura).
 */
import React, { useState, useEffect } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Card, Form, Container, Row, Col, Spinner } from "react-bootstrap";

import * as ResidentesService from "services/ResidentesService";
import * as ConjuntosService from "services/ConjuntosService";
import { isAdministradorPerfil1, getConjuntoAlcance, esResidente, isAdministrador } from "config/auth";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";
import { ThemeFormCheck } from "components/ThemeFormCheck/ThemeFormCheck";
import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import MessageModal from "components/MessageModal/MessageModal";

const TIPOS_DOC = ["CC", "CE", "TI", "PA", "NIT", "OTRO"];

function NuevoResidente() {
  const history = useHistory();
  const location = useLocation();
  const editResidenteId = location.state?.editResidenteId;
  /** Edición desde listado administración (usa PUT /residentes/id). */
  const esCatalogoListaEdicionAdmin = editResidenteId != null && !esResidente();
  const esAltaAdmin =
    !esResidente() && isAdministrador() && editResidenteId == null;
  /** Autogestión con sesión de portal residente (PUT mi-perfil). */
  const esAutogestionResidente = esResidente();

  const [conjuntos, setConjuntos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const [idConjunto, setIdConjunto] = useState("");
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [tipoDocumento, setTipoDocumento] = useState("CC");
  const [numeroDocumento, setNumeroDocumento] = useState("");
  const [email, setEmail] = useState("");
  const [telefono, setTelefono] = useState("");
  const [esPropietario, setEsPropietario] = useState(false);
  const [fechaCreacionDisplay, setFechaCreacionDisplay] = useState("");
  /** Acceso portal: administrador alta/edición sobre registro ajeno; residente sólo muestra sólo lectura. */
  const [passwordPortalCampo, setPasswordPortalCampo] = useState("");

  const esModoGlobalSuper = isAdministradorPerfil1();
  const conjuntoAlcance = getConjuntoAlcance();
  const idConjuntoSesion =
    conjuntoAlcance?.idConjunto ?? conjuntoAlcance?.IdConjunto ?? null;
  const conjuntoFijoSesion =
    !esModoGlobalSuper && idConjuntoSesion != null && idConjuntoSesion !== ""
      ? Number(idConjuntoSesion)
      : null;

  useEffect(() => {
    if (
      conjuntoFijoSesion != null &&
      !esCatalogoListaEdicionAdmin &&
      !esAutogestionResidente
    ) {
      setIdConjunto(String(conjuntoFijoSesion));
    }
  }, [conjuntoFijoSesion, esCatalogoListaEdicionAdmin, esAutogestionResidente]);

  useEffect(() => {
    if (esAutogestionResidente) return () => {};
    let cancelled = false;
    ConjuntosService.getAll()
      .then((data) => {
        if (!cancelled) setConjuntos(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setConjuntos([]);
      });
    return () => {
      cancelled = true;
    };
  }, [esAutogestionResidente]);

  useEffect(() => {
    if (!esAutogestionResidente) return () => {};
    let cancelled = false;
    ConjuntosService.getAll()
      .then((data) => {
        if (!cancelled) setConjuntos(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setConjuntos([]);
      });
    return () => {
      cancelled = true;
    };
  }, [esAutogestionResidente]);

  useEffect(() => {
    if (esAutogestionResidente) {
      let cancelled = false;
      setLoading(true);
      ResidentesService.getMiPerfil()
        .then((data) => {
          if (!cancelled) {
            setIdConjunto(String(data?.idConjunto ?? data?.IdConjunto ?? ""));
            setNombres(data?.nombres ?? data?.Nombres ?? "");
            setApellidos(data?.apellidos ?? data?.Apellidos ?? "");
            setTipoDocumento(data?.tipoDocumento ?? data?.TipoDocumento ?? "CC");
            setNumeroDocumento(data?.numeroDocumento ?? data?.NumeroDocumento ?? "");
            setEmail(data?.email ?? data?.Email ?? "");
            setTelefono(data?.telefono ?? data?.Telefono ?? "");
            setEsPropietario(Boolean(data?.esPropietario ?? data?.EsPropietario));
            const fc = data?.fechaCreacion ?? data?.FechaCreacion;
            if (fc) {
              try {
                const d = new Date(fc);
                setFechaCreacionDisplay(
                  Number.isNaN(d.getTime())
                    ? String(fc)
                    : d.toLocaleString("es-ES")
                );
              } catch {
                setFechaCreacionDisplay(String(fc));
              }
            } else setFechaCreacionDisplay("");
          }
        })
        .catch((err) => {
          if (!cancelled) setError(err.message || "Error al cargar su perfil.");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }

    if (!esCatalogoListaEdicionAdmin) {
      setLoading(false);
      return () => {};
    }
    let cancelled = false;
    ResidentesService.getById(editResidenteId)
      .then((data) => {
        if (!cancelled) {
          setIdConjunto(String(data?.idConjunto ?? data?.IdConjunto ?? ""));
          setNombres(data?.nombres ?? data?.Nombres ?? "");
          setApellidos(data?.apellidos ?? data?.Apellidos ?? "");
          setTipoDocumento(data?.tipoDocumento ?? data?.TipoDocumento ?? "CC");
          setNumeroDocumento(data?.numeroDocumento ?? data?.NumeroDocumento ?? "");
          setEmail(data?.email ?? data?.Email ?? "");
          setTelefono(data?.telefono ?? data?.Telefono ?? "");
          setEsPropietario(Boolean(data?.esPropietario ?? data?.EsPropietario));
          const fc = data?.fechaCreacion ?? data?.FechaCreacion;
          if (fc) {
            try {
              const d = new Date(fc);
              setFechaCreacionDisplay(
                Number.isNaN(d.getTime()) ? String(fc) : d.toLocaleString("es-ES")
              );
            } catch {
              setFechaCreacionDisplay(String(fc));
            }
          } else setFechaCreacionDisplay("");
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar el residente.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [esCatalogoListaEdicionAdmin, esAutogestionResidente, editResidenteId]);

  const buildPayload = () => {
    const base = {
      Nombres: nombres.trim(),
      nombres: nombres.trim(),
      Apellidos: apellidos.trim(),
      apellidos: apellidos.trim(),
      TipoDocumento: tipoDocumento || null,
      tipoDocumento: tipoDocumento || null,
      NumeroDocumento: numeroDocumento.trim() || null,
      numeroDocumento: numeroDocumento.trim() || null,
      Email: email.trim() || null,
      email: email.trim() || null,
      Telefono: telefono.trim() || null,
      telefono: telefono.trim() || null,
      EsPropietario: esPropietario,
      esPropietario: esPropietario,
    };
    if (esModoGlobalSuper) {
      const n = parseInt(idConjunto, 10);
      base.IdConjunto = Number.isNaN(n) ? null : n;
      base.idConjunto = Number.isNaN(n) ? null : n;
    } else if (conjuntoFijoSesion != null) {
      base.IdConjunto = conjuntoFijoSesion;
      base.idConjunto = conjuntoFijoSesion;
    }
    if (passwordPortalCampo.trim() !== "") {
      base.Password = passwordPortalCampo;
      base.password = passwordPortalCampo;
    }
    return base;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!nombres.trim() || !apellidos.trim()) {
      setError("Indique nombres y apellidos.");
      return;
    }
    if (esModoGlobalSuper && (!idConjunto || idConjunto === "")) {
      setError("Seleccione un conjunto.");
      return;
    }
    setError(null);
    if (esCatalogoListaEdicionAdmin || esAltaAdmin) setShowConfirmModal(true);
    else doSave();
  };

  const doSave = () => {
    if (saving) return;
    setShowConfirmModal(false);
    setSaving(true);

    if (esAutogestionResidente) {
      const payload = {
        Nombres: nombres.trim(),
        Apellidos: apellidos.trim(),
        TipoDocumento: tipoDocumento || null,
        NumeroDocumento: numeroDocumento.trim() || null,
        Email: email.trim() || null,
        Telefono: telefono.trim() || null,
        Password:
          passwordPortalCampo.trim() === "" ? null : passwordPortalCampo,
      };
      ResidentesService.updateMiPerfil(payload)
        .then(() => {
          setPasswordPortalCampo("");
          setShowSuccessModal(true);
        })
        .catch((err) => setError(err.message || "Error al guardar."))
        .finally(() => setSaving(false));
      return;
    }

    const payload = buildPayload();
    const promise = esCatalogoListaEdicionAdmin
      ? ResidentesService.update(editResidenteId, payload)
      : ResidentesService.create(payload);

    promise
      .then(() => {
        setPasswordPortalCampo("");
        setShowSuccessModal(true);
      })
      .catch((err) => setError(err.message || "Error al guardar."))
      .finally(() => setSaving(false));
  };

  const handleCloseSuccess = () => {
    setShowSuccessModal(false);
    history.push(esAutogestionResidente ? "/admin/residentes/form" : "/admin/residentes");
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
                  {esAutogestionResidente
                    ? "Mis datos"
                    : esCatalogoListaEdicionAdmin
                      ? "Editar residente"
                      : "Nuevo residente"}
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <Form onSubmit={handleSubmit}>
                  <Row>
                    <Col md="6">
                      <Form.Group>
                        <label>Conjunto</label>
                        {esAutogestionResidente ? (
                          <>
                            <Form.Control
                              type="text"
                              value={
                                conjuntos.find(
                                  (c) =>
                                    String(c.idConjunto ?? c.IdConjunto) ===
                                    String(idConjunto)
                                )
                                  ?.nombreConjunto ??
                                `#${idConjunto}`
                              }
                              readOnly
                              disabled
                            />
                            <Form.Text className="text-muted">
                              Asignado por el administrador; no puede cambiarse desde aquí.
                            </Form.Text>
                          </>
                        ) : (
                          <>
                            <Form.Control
                              as="select"
                              value={idConjunto}
                              onChange={(e) => setIdConjunto(e.target.value)}
                              required={esModoGlobalSuper}
                              disabled={
                                !esModoGlobalSuper || conjuntoFijoSesion != null
                              }
                            >
                              <option value="">
                                {esModoGlobalSuper ? "Seleccione conjunto" : "—"}
                              </option>
                              {conjuntos.map((c) => {
                                const cid = c.idConjunto ?? c.id ?? c.IdConjunto;
                                const cnombre =
                                  c.nombreConjunto ??
                                  c.NombreConjunto ??
                                  c.nombre ??
                                  c.Nombre ??
                                  "";
                                return (
                                  <option key={cid} value={cid}>
                                    {cnombre}
                                  </option>
                                );
                              })}
                            </Form.Control>
                            {!esModoGlobalSuper && conjuntoFijoSesion != null && (
                              <Form.Text className="text-muted">
                                Conjunto fijado según su sesión de administrador.
                              </Form.Text>
                            )}
                          </>
                        )}
                      </Form.Group>
                    </Col>
                    {(esCatalogoListaEdicionAdmin ||
                      esAutogestionResidente) &&
                      fechaCreacionDisplay && (
                      <Col md="6">
                        <Form.Group>
                          <label>Fecha de creación</label>
                          <Form.Control type="text" value={fechaCreacionDisplay} readOnly disabled />
                        </Form.Group>
                      </Col>
                    )}
                  </Row>
                  <Row>
                    <Col md="6">
                      <Form.Group>
                        <label>
                          Nombres <span className="text-danger">*</span>
                        </label>
                        <Form.Control
                          type="text"
                          value={nombres}
                          onChange={(e) => setNombres(e.target.value)}
                          required
                        />
                      </Form.Group>
                    </Col>
                    <Col md="6">
                      <Form.Group>
                        <label>
                          Apellidos <span className="text-danger">*</span>
                        </label>
                        <Form.Control
                          type="text"
                          value={apellidos}
                          onChange={(e) => setApellidos(e.target.value)}
                          required
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md={esAutogestionResidente ? 6 : 4}>
                      <Form.Group>
                        <label>Tipo de documento</label>
                        <Form.Control
                          as="select"
                          value={tipoDocumento}
                          onChange={(e) => setTipoDocumento(e.target.value)}
                        >
                          {TIPOS_DOC.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </Form.Control>
                      </Form.Group>
                    </Col>
                    <Col md={esAutogestionResidente ? 6 : 4}>
                      <Form.Group>
                        <label>Número de documento</label>
                        <Form.Control
                          type="text"
                          value={numeroDocumento}
                          onChange={(e) => setNumeroDocumento(e.target.value)}
                          placeholder="Opcional si aplica"
                        />
                      </Form.Group>
                    </Col>
                    {!esAutogestionResidente && (
                      <Col md="4">
                        <Form.Group className="pt-2">
                          <ThemeFormCheck
                            id="es-propietario"
                            label=" Es propietario"
                            checked={esPropietario}
                            onChange={setEsPropietario}
                          />
                        </Form.Group>
                      </Col>
                    )}
                  </Row>
                  <Row>
                    {esAutogestionResidente && (
                      <Col md={4}>
                        <Form.Group>
                          <label>Nueva contraseña</label>
                          <Form.Control
                            type="password"
                            value={passwordPortalCampo}
                            onChange={(e) =>
                              setPasswordPortalCampo(e.target.value)
                            }
                            placeholder="Dejar vacío para no cambiar el acceso portal"
                            autoComplete="new-password"
                          />
                        </Form.Group>
                      </Col>
                    )}
                    {!esAutogestionResidente && (
                      <Col md={4}>
                        <Form.Group>
                          <label>Contraseña portal (residente)</label>
                          <Form.Control
                            type="password"
                            value={passwordPortalCampo}
                            onChange={(e) =>
                              setPasswordPortalCampo(e.target.value)
                            }
                            placeholder={
                              esCatalogoListaEdicionAdmin
                                ? "Vacío = no cambiar"
                                : "Opcional hasta que el residente entre con correo + contraseña"
                            }
                            autoComplete="new-password"
                          />
                          <Form.Text className="text-muted small">
                            Portal: correo de este formulario + esta contraseña.
                          </Form.Text>
                        </Form.Group>
                      </Col>
                    )}
                    <Col md={4}>
                      <Form.Group>
                        <label>Email</label>
                        <Form.Control
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="correo@ejemplo.com"
                        />
                      </Form.Group>
                    </Col>
                    <Col md={4}>
                      <Form.Group>
                        <label>Teléfono</label>
                        <Form.Control
                          type="text"
                          value={telefono}
                          onChange={(e) => setTelefono(e.target.value)}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="12" className="d-flex justify-content-end gap-2">
                      <AdminCancelButton
                        onClick={() =>
                          history.push(
                            esAutogestionResidente
                              ? "/admin/residentes/form"
                              : "/admin/residentes"
                          )
                        }
                      />
                      <AdminGuardarButton type="submit" disabled={saving}>
                        {saving
                          ? "Guardando..."
                          : esCatalogoListaEdicionAdmin || esAutogestionResidente
                            ? "Actualizar"
                            : "Guardar"}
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
        title={
          esCatalogoListaEdicionAdmin
            ? "Confirmar actualizar residente"
            : "Confirmar crear residente"
        }
        primaryLabel={esCatalogoListaEdicionAdmin ? "Actualizar" : "Guardar"}
        onPrimaryClick={doSave}
        secondaryLabel="Cancelar"
        primaryDisabled={saving}
      >
        {esCatalogoListaEdicionAdmin ? (
          <>
            ¿Confirma actualizar a{" "}
            <strong>{[nombres, apellidos].filter(Boolean).join(" ") || "seleccionado"}</strong>?
          </>
        ) : (
          <>
            ¿Confirma crear al residente{" "}
            <strong>{[nombres, apellidos].filter(Boolean).join(" ") || "nuevo"}</strong>?
          </>
        )}
      </ConfirmModal>

      <MessageModal
        isOpen={showSuccessModal}
        onClose={handleCloseSuccess}
        title={
          esCatalogoListaEdicionAdmin || esAutogestionResidente
            ? "Residente actualizado"
            : "Residente creado"
        }
        buttonLabel="Aceptar"
        closeOnlyWithButton
      >
        {esCatalogoListaEdicionAdmin || esAutogestionResidente
          ? "El residente se actualizó correctamente."
          : "El residente se creó correctamente."}
      </MessageModal>
    </>
  );
}

export default NuevoResidente;
