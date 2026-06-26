/**
 * Perfil del usuario logueado. Carga GET /api/Usuarios/{id} y GET /api/Perfiles.
 * Si el perfil es administrador, los campos son editables y se puede actualizar con PUT /api/Usuarios/{id}.
 */
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useLocation, useHistory } from "react-router-dom";
import {
  Button,
  Card,
  Form,
  Container,
  Row,
  Col,
  Spinner,
  Alert,
} from "react-bootstrap";

import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import MessageModal from "components/MessageModal/MessageModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import AgregarConjuntoPerfilModal from "components/AgregarConjuntoPerfilModal/AgregarConjuntoPerfilModal";
import UsuarioConjuntosTabla from "pages/Admin/Usuarios/UsuarioConjuntosTabla";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";

import {
  getUsuario,
  esSuperAdminCuenta,
  esSuperadminMarcadoEnCuenta,
  esResidente,
  getConjuntoAlcance,
  isAdministrador,
} from "config/auth";
import { ThemeFormCheck } from "components/ThemeFormCheck/ThemeFormCheck";
import { filtrarPerfilesParaUsuarios } from "utils/perfilesUsuario";
import {
  MAX_NOMBRE_USUARIO,
  sanitizeNombreUsuario,
  validateNombreUsuario,
} from "utils/nombreUsuario";
import { validateEmail } from "utils/email";
import { useUsuarioDuplicadoCheck } from "hooks/useUsuarioDuplicadoCheck";
import * as UsuariosService from "services/UsuariosService";
import * as ResidentesService from "services/ResidentesService";
import * as PerfilesService from "services/PerfilesService";
import * as UsuarioConjuntosService from "services/UsuarioConjuntosService";

const get = (obj, ...keys) => {
  if (!obj) return "";
  for (const k of keys) {
    const v = obj[k] ?? obj[k.charAt(0).toUpperCase() + k.slice(1)];
    if (v != null && v !== "") return String(v);
  }
  return "";
};

function UserProfile() {
  const location = useLocation();
  const history = useHistory();
  const usuarioEnSesion = getUsuario();
  const idUsuarioSesion = usuarioEnSesion?.idUsuario ?? usuarioEnSesion?.id;
  const editUserId = location.state?.editUserId;
  const idUsuario = editUserId != null ? editUserId : idUsuarioSesion;
  const vieneDeTabla = editUserId != null;
  const vieneDeTablaRef = useRef(vieneDeTabla);
  vieneDeTablaRef.current = vieneDeTabla;
  /** Portal residente: solo cuenta propia, sin flujo administrador usuarios. */
  const esSesionResidente = esResidente() && !vieneDeTabla;

  const [userData, setUserData] = useState(null);
  const [perfiles, setPerfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showAgregarConjuntoModal, setShowAgregarConjuntoModal] = useState(false);
  const [editUsuarioConjuntoRow, setEditUsuarioConjuntoRow] = useState(null);
  const [conjuntosRefreshKey, setConjuntosRefreshKey] = useState(0);
  const [asignacionesFilas, setAsignacionesFilas] = useState([]);
  const [validationError, setValidationError] = useState(null);

  const {
    fieldErrors,
    validarNombreUsuarioBlur,
    validarEmailBlur,
    limpiarErrorCampo,
  } = useUsuarioDuplicadoCheck(esSesionResidente ? null : idUsuario);

  const onFilasConjuntosCargadas = useCallback((filas) => {
    setAsignacionesFilas(Array.isArray(filas) ? filas : []);
  }, []);

  const idConjuntosYaAsignados = useMemo(
    () =>
      asignacionesFilas
        .map((r) => r.idConjunto ?? r.IdConjunto)
        .filter((x) => x != null && x !== ""),
    [asignacionesFilas]
  );

  // Estado del formulario para edición y envío al PUT
  const [form, setForm] = useState({
    nombres: "",
    apellidos: "",
    nombreUsuario: "",
    password: "",
    rol: "",
    idPerfil: "",
    email: "",
    telefono: "",
    acercaDeMi: "",
    tipoDocumento: "CC",
    numeroDocumento: "",
    superadmin: false,
  });

  const perfilesOpciones = useMemo(
    () => filtrarPerfilesParaUsuarios(perfiles),
    [perfiles]
  );

  /** Incluye el perfil actual del usuario aunque sea «Residente» (no aparece para nuevas selecciones). */
  const opcionesPerfilSelect = useMemo(() => {
    const base = filtrarPerfilesParaUsuarios(perfiles);
    const idSel = form.idPerfil !== "" && form.idPerfil != null ? String(form.idPerfil) : "";
    if (!idSel) return base;
    const tiene = base.some((p) => String(p.idPerfil ?? p.IdPerfil) === idSel);
    if (tiene) return base;
    const extra = perfiles.find((p) => String(p.idPerfil ?? p.IdPerfil) === idSel);
    return extra ? [...base, extra] : base;
  }, [perfiles, form.idPerfil]);

  useEffect(() => {
    if (esSesionResidente) {
      let cancelled = false;
      ResidentesService.getMiPerfil()
        .then((r) => {
          if (!cancelled) {
            setUserData(r);
            setPerfiles([]);
            setForm({
              nombres: get(r, "nombres", "Nombres"),
              apellidos: get(r, "apellidos", "Apellidos"),
              nombreUsuario: get(r, "email", "Email", "nombreUsuario", "NombreUsuario"),
              password: "",
              rol: get(r, "nombrePerfil") || "Residente",
              idPerfil: "",
              email: get(r, "email", "Email"),
              telefono: get(r, "telefono", "Telefono"),
              acercaDeMi: "",
              tipoDocumento: get(r, "tipoDocumento", "TipoDocumento") || "CC",
              numeroDocumento: get(r, "numeroDocumento", "NumeroDocumento"),
            });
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

    if (idUsuario == null && idUsuarioSesion == null) {
      setError("No se encontró el usuario en sesión.");
      setLoading(false);
      return;
    }
    const idToLoad = idUsuario != null ? idUsuario : idUsuarioSesion;
    if (!idToLoad) return;
    let cancelled = false;
    Promise.all([
      UsuariosService.getById(idToLoad),
      PerfilesService.getAll(),
    ])
      .then(([user, perfilesList]) => {
        if (!cancelled) {
          setUserData(user);
          const listP = Array.isArray(perfilesList) ? perfilesList : [];
          setPerfiles(listP);
          const idP = user?.idPerfil ?? user?.IdPerfil ?? "";
          const perfil = listP.find(
            (p) => String(p.idPerfil ?? p.id ?? p.IdPerfil) === String(idP)
          );
          const rolStr = get(perfil, "nombre", "nombrePerfil", "Nombre");
          const esSuper = user?.superadmin === true || user?.Superadmin === true;
          setForm({
            nombres: get(user, "nombres", "Nombres"),
            apellidos: get(user, "apellidos", "Apellidos"),
            nombreUsuario: sanitizeNombreUsuario(
              get(user, "nombreUsuario", "usuario", "NombreUsuario")
            ),
            password: "",
            rol: rolStr,
            idPerfil: idP,
            email: get(user, "email", "correo", "Email"),
            telefono: get(user, "telefono", "Telefono"),
            acercaDeMi: get(user, "acercaDeMi", "AcercaDeMi"),
            tipoDocumento: "CC",
            numeroDocumento: "",
            superadmin: esSuper,
          });

          if (!esSuper && (!idP || idP === "")) {
            UsuarioConjuntosService.getByUsuario(idToLoad)
              .then((filas) => {
                if (cancelled) return;
                const c = getConjuntoAlcance();
                const idC = c?.idConjunto ?? c?.IdConjunto;
                const arr = Array.isArray(filas) ? filas : [];
                const row =
                  idC != null && idC !== ""
                    ? arr.find(
                        (r) =>
                          String(r.idConjunto ?? r.IdConjunto) === String(idC)
                      )
                    : arr[0];
                const idFromRow = row?.idPerfil ?? row?.IdPerfil;
                if (idFromRow == null || idFromRow === "") return;
                const pf = listP.find(
                  (p) =>
                    String(p.idPerfil ?? p.id ?? p.IdPerfil) === String(idFromRow)
                );
                const rolR = get(pf, "nombre", "nombrePerfil", "Nombre");
                setForm((prev) => ({
                  ...prev,
                  idPerfil: String(idFromRow),
                  rol: rolR || prev.rol,
                }));
              })
              .catch(() => {});
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar el perfil.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [idUsuario, idUsuarioSesion, esSesionResidente]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "idPerfil") {
        const perfil = perfiles.find(
          (p) => String(p.idPerfil ?? p.id ?? p.IdPerfil) === String(value)
        );
        next.rol = perfil ? get(perfil, "nombre", "nombrePerfil", "Nombre") : "";
      }
      return next;
    });
  };

  const handleNombreUsuarioChange = (e) => {
    setValidationError(null);
    limpiarErrorCampo("nombreUsuario");
    setForm((prev) => ({
      ...prev,
      nombreUsuario: sanitizeNombreUsuario(e.target.value),
    }));
  };

  const handleEmailAdminChange = (e) => {
    setValidationError(null);
    limpiarErrorCampo("email");
    handleChange("email")(e);
  };

  const bloquearEspacioEnUsuario = (e) => {
    if (e.key === " " || e.key === "Spacebar") e.preventDefault();
  };

  const doUpdate = () => {
    if (saving) return;
    if (!esSesionResidente && !idUsuario) return;
    setShowConfirmModal(false);
    setSaving(true);
    setError(null);

    if (esSesionResidente) {
      const miPayload = {
        Nombres: form.nombres,
        Apellidos: form.apellidos,
        TipoDocumento: form.tipoDocumento?.trim() || null,
        NumeroDocumento: form.numeroDocumento?.trim() || null,
        Email: validateEmail(form.email, { required: true }).value,
        Telefono: form.telefono,
        Password: form.password || null,
      };
      ResidentesService.updateMiPerfil(miPayload)
        .then(() => {
          setUserData((prev) => ({ ...prev, ...form }));
          requestAnimationFrame(() => {
            setShowSuccessModal(true);
          });
        })
        .catch((err) => {
          setError(err.message || "Error al actualizar.");
        })
        .finally(() => setSaving(false));
      return;
    }

    const payload = {
      nombres: form.nombres,
      apellidos: form.apellidos,
      nombreUsuario: sanitizeNombreUsuario(form.nombreUsuario),
      password: form.password,
      rol: form.rol,
      email: validateEmail(form.email).value,
      telefono: form.telefono,
      acercaDeMi: form.acercaDeMi,
      superadmin: esSuperadminMarcadoEnCuenta() ? !!form.superadmin : undefined,
    };
    UsuariosService.update(idUsuario, payload)
      .then(() => {
        setUserData((prev) => (prev ? { ...prev, ...payload } : null));
        requestAnimationFrame(() => {
          setShowSuccessModal(true);
        });
      })
      .catch((err) => {
        setError(err.message || "Error al actualizar.");
      })
      .finally(() => setSaving(false));
  };

  const handleCloseSuccessModal = () => {
    setShowSuccessModal(false);
    if (vieneDeTablaRef.current) history.replace("/admin/usuarios");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (esSesionResidente) {
      const emailVal = validateEmail(form.email, { required: true });
      if (!emailVal.valid) {
        setValidationError(emailVal.message);
        return;
      }
    } else if (isAdministrador()) {
      const usuarioVal = validateNombreUsuario(form.nombreUsuario);
      if (!usuarioVal.valid) {
        setValidationError(usuarioVal.message);
        return;
      }
      const emailVal = validateEmail(form.email);
      if (!emailVal.valid) {
        setValidationError(emailVal.message);
        return;
      }
      const usuarioCheck = await validarNombreUsuarioBlur(form.nombreUsuario);
      const emailCheck = await validarEmailBlur(form.email);
      if (!usuarioCheck.valid || !emailCheck.valid) {
        setValidationError(
          usuarioCheck.message ||
            emailCheck.message ||
            "Corrija los errores en usuario o correo antes de continuar."
        );
        return;
      }
    }
    setValidationError(null);
    setShowConfirmModal(true);
  };

  const bumpConjuntosTabla = useCallback(() => {
    setConjuntosRefreshKey((k) => k + 1);
  }, []);

  const handleGuardarConjuntoPerfil = ({ idConjunto, idPerfil, activo }) => {
    if (idUsuario == null) return Promise.resolve();
    const payload = UsuarioConjuntosService.buildPayload(
      idUsuario,
      idConjunto,
      idPerfil,
      activo
    );
    return UsuarioConjuntosService.create(payload)
      .then(() => bumpConjuntosTabla())
      .catch((err) => {
        setError(err.message || "Error al asignar conjunto y perfil.");
        throw err;
      });
  };

  const handleActualizarConjuntoPerfil = ({ idConjunto, idPerfil, activo }) => {
    if (!editUsuarioConjuntoRow || idUsuario == null) return Promise.resolve();
    const idU =
      editUsuarioConjuntoRow.idUsuario ??
      editUsuarioConjuntoRow.IdUsuario ??
      idUsuario;
    const idC =
      editUsuarioConjuntoRow.idConjunto ?? editUsuarioConjuntoRow.IdConjunto;
    if (idC == null || idC === "") return Promise.resolve();
    const payload = UsuarioConjuntosService.buildPayload(
      idU,
      idC,
      idPerfil,
      activo
    );
    return UsuarioConjuntosService.update(idU, idC, payload)
      .then(() => {
        setEditUsuarioConjuntoRow(null);
        bumpConjuntosTabla();
      })
      .catch((err) => {
        setError(err.message || "Error al actualizar la asignación.");
        throw err;
      });
  };

  const onModalGuardarConjunto = (payload) => {
    if (editUsuarioConjuntoRow) {
      return handleActualizarConjuntoPerfil(payload);
    }
    return handleGuardarConjuntoPerfil(payload);
  };

  if (loading) {
    return (
      <Container fluid className="d-flex justify-content-center align-items-center py-5">
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  if (error && !userData) {
    return (
      <Container fluid>
        <Alert variant="danger">{error}</Alert>
      </Container>
    );
  }

  const puedeEditarPerfilAdmin =
    !esSesionResidente && isAdministrador();
  const soloLectura = esSesionResidente ? false : !puedeEditarPerfilAdmin;

  return (
    <>
      <Container fluid>
        <ApiErrorModal
          message={userData && error ? error : null}
          onClose={() => setError(null)}
        />
        <Row>
          <Col md={12}>
            <Card>
              <Card.Header>
                <div className="d-flex justify-content-between align-items-center w-100 flex-wrap">
                  <Card.Title as="h4" className="mb-0">
                    {esSesionResidente ? "Mis datos" : "Perfil de usuario"}
                  </Card.Title>
                  {!esSesionResidente &&
                    puedeEditarPerfilAdmin &&
                    esSuperAdminCuenta() && (
                    <Button
                      type="button"
                      variant="link"
                      className="p-0 align-baseline"
                      style={{ fontSize: "1rem" }}
                      onClick={() => {
                        setEditUsuarioConjuntoRow(null);
                        setShowAgregarConjuntoModal(true);
                      }}
                    >
                      Agregar conjunto
                    </Button>
                  )}
                </div>
              </Card.Header>
              <Card.Body>
                <Form onSubmit={handleSubmit}>
                  {validationError && (
                    <div className="alert alert-warning py-2 small">
                      {validationError}
                    </div>
                  )}
                  {!esSesionResidente && (
                    <>
                      {!esSuperAdminCuenta() && (
                        <Row>
                          <Col md="12" className="pr-1 pl-1">
                            <Form.Group>
                              <label>Perfil</label>
                              <Form.Control
                                as="select"
                                value={form.idPerfil}
                                onChange={handleChange("idPerfil")}
                                readOnly={soloLectura}
                                disabled={soloLectura}
                              >
                                <option value="">Seleccione perfil</option>
                                {opcionesPerfilSelect.map((p) => {
                                  const id = p.idPerfil ?? p.id ?? p.IdPerfil;
                                  const nombre = get(p, "nombre", "nombrePerfil", "Nombre");
                                  return (
                                    <option key={id} value={id}>
                                      {nombre || id}
                                    </option>
                                  );
                                })}
                              </Form.Control>
                            </Form.Group>
                          </Col>
                        </Row>
                      )}
                      <Row>
                        <Col className="pr-1" md="6">
                          <Form.Group>
                            <label>Usuario</label>
                            <Form.Control
                              value={form.nombreUsuario}
                              onChange={handleNombreUsuarioChange}
                              onBlur={() => {
                                if (!soloLectura) validarNombreUsuarioBlur(form.nombreUsuario);
                              }}
                              onKeyDown={bloquearEspacioEnUsuario}
                              placeholder="Usuario"
                              type="text"
                              maxLength={MAX_NOMBRE_USUARIO}
                              autoComplete="username"
                              readOnly={soloLectura}
                              isInvalid={Boolean(fieldErrors.nombreUsuario)}
                            />
                            <Form.Control.Feedback type="invalid">
                              {fieldErrors.nombreUsuario}
                            </Form.Control.Feedback>
                          </Form.Group>
                        </Col>
                        <Col className="pl-1" md="6">
                          <Form.Group>
                            <label>Correo</label>
                            <Form.Control
                              value={form.email}
                              onChange={handleEmailAdminChange}
                              onBlur={() => {
                                if (!soloLectura) validarEmailBlur(form.email);
                              }}
                              placeholder="Correo"
                              type="email"
                              readOnly={soloLectura}
                              isInvalid={Boolean(fieldErrors.email)}
                            />
                            <Form.Control.Feedback type="invalid">
                              {fieldErrors.email}
                            </Form.Control.Feedback>
                          </Form.Group>
                        </Col>
                      </Row>
                    </>
                  )}
                  {esSesionResidente && (
                    <Row className="mb-1">
                      <Col md="12">
                        <Form.Group>
                          <label>Correo (acceso al portal)</label>
                          <Form.Control
                            value={form.email}
                            onChange={handleChange("email")}
                            placeholder="correo@ejemplo.com"
                            type="email"
                            autoComplete="email"
                            required
                          />
                          <Form.Text className="text-muted">
                            Ingresa en el login con este correo, la contraseña y el conjunto.
                          </Form.Text>
                        </Form.Group>
                      </Col>
                    </Row>
                  )}
                  {esSesionResidente && (
                    <Row>
                      <Col md="4">
                        <Form.Group>
                          <label>Tipo de documento</label>
                          <Form.Control
                            value={form.tipoDocumento}
                            onChange={handleChange("tipoDocumento")}
                            type="text"
                            placeholder="CC, CE, …"
                          />
                        </Form.Group>
                      </Col>
                      <Col md="8">
                        <Form.Group>
                          <label>Número de documento</label>
                          <Form.Control
                            value={form.numeroDocumento}
                            onChange={handleChange("numeroDocumento")}
                            type="text"
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                  )}
                  <Row>
                    <Col className="pr-1" md="6">
                      <Form.Group>
                        <label>Nombres</label>
                        <Form.Control
                          value={form.nombres}
                          onChange={handleChange("nombres")}
                          placeholder="Nombres"
                          type="text"
                          readOnly={soloLectura}
                        />
                      </Form.Group>
                    </Col>
                    <Col className="pl-1" md="6">
                      <Form.Group>
                        <label>Apellidos</label>
                        <Form.Control
                          value={form.apellidos}
                          onChange={handleChange("apellidos")}
                          placeholder="Apellidos"
                          type="text"
                          readOnly={soloLectura}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col className="pr-1" md="6">
                      <Form.Group>
                        <label>Contraseña</label>
                        <Form.Control
                          value={form.password}
                          onChange={handleChange("password")}
                          placeholder="Dejar en blanco para no cambiar"
                          type="password"
                          autoComplete="new-password"
                          readOnly={soloLectura}
                        />
                        <Form.Text className="text-muted">
                          Dejar vacío si no desea cambiar la contraseña.
                        </Form.Text>
                      </Form.Group>
                    </Col>
                    <Col className="pl-1" md="6">
                      <Form.Group>
                        <label>Teléfono</label>
                        <Form.Control
                          value={form.telefono}
                          onChange={handleChange("telefono")}
                          placeholder="Teléfono"
                          type="text"
                          readOnly={soloLectura}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  {!esSesionResidente && (
                    <Row>
                      <Col md="12">
                        <Form.Group>
                          <label>Descripción (acerca de mí)</label>
                          <Form.Control
                            value={form.acercaDeMi}
                            onChange={handleChange("acercaDeMi")}
                            placeholder="Acerca de mí"
                            rows="4"
                            as="textarea"
                            readOnly={soloLectura}
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                  )}
                  <Row className="align-items-center">
                    <Col
                      md="12"
                      className="d-flex align-items-center justify-content-between w-100"
                    >
                      <div>
                        {!esSesionResidente &&
                          esSuperadminMarcadoEnCuenta() &&
                          !soloLectura && (
                            <ThemeFormCheck
                              id="perfil-superadmin"
                              className="mb-0 pl-0"
                              label="Súper administrador (acceso global)"
                              checked={!!form.superadmin}
                              onChange={(v) =>
                                setForm((prev) => ({ ...prev, superadmin: v }))
                              }
                            />
                          )}
                      </div>
                      <div className="d-flex justify-content-end gap-2 flex-shrink-0">
                        {vieneDeTabla && (
                          <AdminCancelButton onClick={() => history.push("/admin/usuarios")} />
                        )}
                        <AdminGuardarButton
                          type="submit"
                          disabled={soloLectura || saving}
                        >
                          {saving ? "Actualizando..." : "Actualizar"}
                        </AdminGuardarButton>
                      </div>
                    </Col>
                  </Row>
                </Form>
              </Card.Body>
            </Card>
            {!esSesionResidente && (
              <UsuarioConjuntosTabla
                idUsuario={idUsuario}
                perfiles={perfiles}
                refreshKey={conjuntosRefreshKey}
                showAcciones={puedeEditarPerfilAdmin}
                onEditar={(row) => setEditUsuarioConjuntoRow(row)}
                onFilasCargadas={onFilasConjuntosCargadas}
              />
            )}
          </Col>
        </Row>
      </Container>

      <ConfirmModal
        isOpen={showConfirmModal}
        toggle={() => setShowConfirmModal(false)}
        title={vieneDeTabla ? "Confirmar actualizar usuario" : "Confirmar cambios"}
        primaryLabel="Actualizar"
        onPrimaryClick={doUpdate}
        secondaryLabel="Cancelar"
        primaryDisabled={saving}
      >
        {vieneDeTabla ? (
          <>
            ¿Confirma actualizar el usuario <strong>{[form.nombres, form.apellidos].filter(Boolean).join(" ") || form.nombreUsuario || "seleccionado"}</strong>?
          </>
        ) : (
          "¿Desea realizar los cambios en el perfil?"
        )}
      </ConfirmModal>

      <MessageModal
        isOpen={showSuccessModal}
        onClose={handleCloseSuccessModal}
        title="Actualización correcta"
        buttonLabel="Aceptar"
        closeOnlyWithButton
        titleColor="#155724"
      >
        Se realizó la actualización correctamente.
      </MessageModal>

      {!esSesionResidente && (
      <AgregarConjuntoPerfilModal
        isOpen={showAgregarConjuntoModal || editUsuarioConjuntoRow != null}
        onClose={() => {
          setShowAgregarConjuntoModal(false);
          setEditUsuarioConjuntoRow(null);
        }}
        perfiles={perfilesOpciones}
        title={editUsuarioConjuntoRow ? "Editar asignación" : "Agregar conjunto"}
        modoEdicion={!!editUsuarioConjuntoRow}
        initialIdConjunto={
          editUsuarioConjuntoRow
            ? String(
                editUsuarioConjuntoRow.idConjunto ??
                  editUsuarioConjuntoRow.IdConjunto ??
                  ""
              )
            : ""
        }
        initialIdPerfil={
          editUsuarioConjuntoRow
            ? String(
                editUsuarioConjuntoRow.idPerfil ?? editUsuarioConjuntoRow.IdPerfil ?? ""
              )
            : ""
        }
        initialActivo={
          editUsuarioConjuntoRow
            ? (editUsuarioConjuntoRow.activo ?? editUsuarioConjuntoRow.Activo) !== false
            : true
        }
        idConjuntosExcluir={idConjuntosYaAsignados}
        onGuardar={onModalGuardarConjunto}
      />
      )}
    </>
  );
}

export default UserProfile;
