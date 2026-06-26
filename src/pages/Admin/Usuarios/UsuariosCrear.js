/**
 * Crear nuevo usuario. Similar a UserProfile pero sin carga previa; usa POST /api/Usuarios.
 * Campos obligatorios: nombreUsuario, nombres, password.
 */
import React, { useState, useEffect, useMemo, useRef } from "react";
import { useHistory } from "react-router-dom";
import {
  Button,
  Card,
  Form,
  Container,
  Row,
  Col,
  Spinner,
} from "react-bootstrap";

import ConfirmModal from "components/ConfirmModal/ConfirmModal";
import MessageModal from "components/MessageModal/MessageModal";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import AgregarConjuntoPerfilModal from "components/AgregarConjuntoPerfilModal/AgregarConjuntoPerfilModal";
import UsuarioConjuntosPendientesTabla from "pages/Admin/Usuarios/UsuarioConjuntosPendientesTabla";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";

import {
  esSuperAdminCuenta,
  esSuperadminMarcadoEnCuenta,
  getConjuntoAlcance,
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
import * as PerfilesService from "services/PerfilesService";
import * as ConjuntosService from "services/ConjuntosService";

function pickUsuarioId(created) {
  if (created == null || created === "") return null;
  if (typeof created === "number" || typeof created === "string") return created;
  const v =
    created.idUsuario ?? created.IdUsuario ?? created.id ?? created.Id ?? null;
  return v != null && v !== "" ? v : null;
}

const get = (obj, ...keys) => {
  if (!obj) return "";
  for (const k of keys) {
    const v = obj[k] ?? obj[k.charAt(0).toUpperCase() + k.slice(1)];
    if (v != null && v !== "") return String(v);
  }
  return "";
};

function UsuariosCrear() {
  const history = useHistory();
  const [perfiles, setPerfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showAgregarConjuntoModal, setShowAgregarConjuntoModal] = useState(false);
  const [asignacionesConjunto, setAsignacionesConjunto] = useState([]);
  const [conjuntos, setConjuntos] = useState([]);
  const [validationError, setValidationError] = useState(null);
  /** Evita POST duplicados si ConfirmModal o Guardar disparan el handler dos veces en el mismo tick. */
  const crearUsuarioEnCursoRef = useRef(false);

  const {
    fieldErrors,
    validarNombreUsuarioBlur,
    validarEmailBlur,
    limpiarErrorCampo,
  } = useUsuarioDuplicadoCheck();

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
    superadmin: false,
  });

  const perfilesOpciones = useMemo(
    () => filtrarPerfilesParaUsuarios(perfiles),
    [perfiles]
  );

  const filasConjuntoParaTabla = useMemo(() => {
    if (esSuperAdminCuenta()) return asignacionesConjunto;
    const c = getConjuntoAlcance();
    const idC = c?.idConjunto ?? c?.IdConjunto;
    if (idC == null || idC === "") return asignacionesConjunto;
    const idP = form.idPerfil === "" ? "" : form.idPerfil;
    return [{ idConjunto: Number(idC), idPerfil: idP, activo: true }];
  }, [asignacionesConjunto, form.idPerfil]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([PerfilesService.getAll(), ConjuntosService.getAll()])
      .then(([perfilesList, conjuntosList]) => {
        if (!cancelled) {
          setPerfiles(Array.isArray(perfilesList) ? perfilesList : []);
          setConjuntos(Array.isArray(conjuntosList) ? conjuntosList : []);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Error al cargar datos.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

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
    limpiarErrorCampo("nombreUsuario");
    setForm((prev) => ({
      ...prev,
      nombreUsuario: sanitizeNombreUsuario(e.target.value),
    }));
  };

  const handleEmailChange = (e) => {
    limpiarErrorCampo("email");
    handleChange("email")(e);
  };

  const bloquearEspacioEnUsuario = (e) => {
    if (e.key === " " || e.key === "Spacebar") e.preventDefault();
  };

  const validarObligatorios = async () => {
    const faltantes = [];
    const usuarioVal = validateNombreUsuario(form.nombreUsuario);
    if (!usuarioVal.valid) faltantes.push("Usuario");
    if (!form.nombres.trim()) faltantes.push("Nombres");
    if (!form.password.trim()) faltantes.push("Contraseña");
    if (!esSuperAdminCuenta()) {
      const c = getConjuntoAlcance();
      const idC = c?.idConjunto ?? c?.IdConjunto;
      if (idC != null && idC !== "" && !String(form.idPerfil).trim()) {
        faltantes.push("Perfil");
      }
    }
    if (esSuperadminMarcadoEnCuenta()) {
      if (!form.superadmin && asignacionesConjunto.length === 0) {
        faltantes.push(
          "al menos un conjunto con perfil, o marcar súper administrador"
        );
      }
    } else if (esSuperAdminCuenta() && asignacionesConjunto.length === 0) {
      faltantes.push("al menos un conjunto con perfil");
    }
    if (faltantes.length > 0) {
      setValidationError(
        usuarioVal.message && faltantes.length === 1 && faltantes[0] === "Usuario"
          ? usuarioVal.message
          : `Complete los campos obligatorios: ${faltantes.join(", ")}.`
      );
      return false;
    }
    const emailVal = validateEmail(form.email);
    if (!emailVal.valid) {
      setValidationError(emailVal.message);
      return false;
    }

    const usuarioCheck = await validarNombreUsuarioBlur(form.nombreUsuario);
    const emailCheck = await validarEmailBlur(form.email);
    if (!usuarioCheck.valid || !emailCheck.valid) {
      setValidationError(
        usuarioCheck.message ||
          emailCheck.message ||
          "Corrija los errores en usuario o correo antes de continuar."
      );
      return false;
    }

    setValidationError(null);
    return true;
  };

  const doCreate = async () => {
    if (saving) return;
    if (!(await validarObligatorios())) return;

    const idPerfilNum = form.idPerfil === "" ? 0 : Number(form.idPerfil);
    let listaAsignaciones = asignacionesConjunto;
    if (!esSuperAdminCuenta()) {
      const c = getConjuntoAlcance();
      const idC = c?.idConjunto ?? c?.IdConjunto;
      if (idC == null || idC === "" || idPerfilNum <= 0) {
        setError(
          "Seleccione un perfil para asignar el usuario al conjunto con el que ingresó."
        );
        return;
      }
      listaAsignaciones = [
        { idConjunto: Number(idC), idPerfil: idPerfilNum, activo: true },
      ];
    }

    if (crearUsuarioEnCursoRef.current) return;
    crearUsuarioEnCursoRef.current = true;
    setShowConfirmModal(false);
    setSaving(true);
    setError(null);

    const payloadApi = {
      Nombres: form.nombres,
      Apellidos: form.apellidos,
      NombreUsuario: sanitizeNombreUsuario(form.nombreUsuario),
      Password: form.password,
      Rol: form.rol,
      Email: validateEmail(form.email).value,
      Telefono: form.telefono,
      AcercaDeMi: form.acercaDeMi,
    };

    if (esSuperAdminCuenta()) {
      if (esSuperadminMarcadoEnCuenta()) {
        payloadApi.Superadmin = !!form.superadmin;
      }
      if (listaAsignaciones.length > 0) {
        payloadApi.ConjuntosPerfiles = listaAsignaciones.map((a) => ({
          IdConjunto: Number(a.idConjunto),
          IdPerfil: Number(a.idPerfil),
          Activo: a.activo !== false,
        }));
      }
    } else {
      payloadApi.IdPerfil = idPerfilNum;
    }

    UsuariosService.create(payloadApi)
      .then(() => {
        setAsignacionesConjunto([]);
        requestAnimationFrame(() => {
          setShowSuccessModal(true);
        });
      })
      .catch((err) => {
        setError(err.message || "Error al crear el usuario.");
      })
      .finally(() => {
        crearUsuarioEnCursoRef.current = false;
        setSaving(false);
      });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!(await validarObligatorios())) return;
    setShowConfirmModal(true);
  };

  const handleGuardarConjuntoPerfil = ({ idConjunto, idPerfil, activo }) => {
    const dup = asignacionesConjunto.some(
      (a) => String(a.idConjunto) === String(idConjunto)
    );
    if (dup) {
      return Promise.reject(
        new Error(
          "Ese conjunto ya está en la lista. Cada conjunto solo puede asignarse una vez."
        )
      );
    }
    setValidationError(null);
    setAsignacionesConjunto((prev) => [
      ...prev,
      {
        idConjunto,
        idPerfil,
        activo: activo !== false,
      },
    ]);
    return Promise.resolve();
  };

  const handleCloseSuccessModal = () => {
    setShowSuccessModal(false);
    history.push("/admin/usuarios");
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
        <ApiErrorModal
          message={error}
          onClose={() => setError(null)}
        />
        <Row>
          <Col md="12">
            <Card>
              <Card.Header>
                <div className="d-flex justify-content-between align-items-center w-100 flex-wrap">
                  <Card.Title as="h4" className="mb-0">
                    Perfil de usuario
                  </Card.Title>
                  {esSuperAdminCuenta() && (
                    <Button
                      type="button"
                      variant="link"
                      className="p-0 align-baseline"
                      style={{ fontSize: "1rem" }}
                      onClick={() => setShowAgregarConjuntoModal(true)}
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
                  {!esSuperAdminCuenta() && (
                    <Row>
                      <Col md="12" className="pr-1 pl-1">
                        <Form.Group>
                          <label>Perfil en el conjunto</label>
                          <Form.Control
                            as="select"
                            value={form.idPerfil}
                            onChange={handleChange("idPerfil")}
                          >
                            <option value="">Seleccione perfil</option>
                            {perfilesOpciones.map((p) => {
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
                        <label>
                          Usuario <span className="text-danger">*</span>
                        </label>
                        <Form.Control
                          value={form.nombreUsuario}
                          onChange={handleNombreUsuarioChange}
                          onBlur={() => validarNombreUsuarioBlur(form.nombreUsuario)}
                          onKeyDown={bloquearEspacioEnUsuario}
                          placeholder="Usuario"
                          type="text"
                          maxLength={MAX_NOMBRE_USUARIO}
                          autoComplete="username"
                          isInvalid={Boolean(fieldErrors.nombreUsuario)}
                          required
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
                          onChange={handleEmailChange}
                          onBlur={() => validarEmailBlur(form.email)}
                          placeholder="Correo"
                          type="email"
                          isInvalid={Boolean(fieldErrors.email)}
                        />
                        <Form.Control.Feedback type="invalid">
                          {fieldErrors.email}
                        </Form.Control.Feedback>
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col className="pr-1" md="6">
                      <Form.Group>
                        <label>
                          Nombres <span className="text-danger">*</span>
                        </label>
                        <Form.Control
                          value={form.nombres}
                          onChange={handleChange("nombres")}
                          placeholder="Nombres"
                          type="text"
                          required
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
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col className="pr-1" md="6">
                      <Form.Group>
                        <label>
                          Contraseña <span className="text-danger">*</span>
                        </label>
                        <Form.Control
                          value={form.password}
                          onChange={handleChange("password")}
                          placeholder="Contraseña"
                          type="password"
                          autoComplete="new-password"
                          required
                        />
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
                        />
                      </Form.Group>
                    </Col>
                  </Row>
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
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row className="align-items-center">
                    <Col
                      md="12"
                      className="d-flex align-items-center justify-content-between w-100"
                    >
                      <div>
                        {esSuperadminMarcadoEnCuenta() && (
                          <ThemeFormCheck
                            id="crear-usuario-superadmin"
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
                        <AdminCancelButton onClick={() => history.push("/admin/usuarios")} />
                        <AdminGuardarButton type="submit" disabled={saving}>
                          {saving ? "Guardando..." : "Guardar"}
                        </AdminGuardarButton>
                      </div>
                    </Col>
                  </Row>
                </Form>
              </Card.Body>
            </Card>
            <UsuarioConjuntosPendientesTabla
              filas={filasConjuntoParaTabla}
              conjuntos={conjuntos}
              perfiles={perfilesOpciones}
              puedeEliminarFilas={esSuperAdminCuenta()}
              onEliminar={(index) =>
                setAsignacionesConjunto((prev) => prev.filter((_, i) => i !== index))
              }
            />
          </Col>
        </Row>
      </Container>

      <ConfirmModal
        isOpen={showConfirmModal}
        toggle={() => setShowConfirmModal(false)}
        title="Confirmar creación de usuario"
        primaryLabel="Guardar"
        onPrimaryClick={doCreate}
        secondaryLabel="Cancelar"
        primaryDisabled={saving}
      >
        ¿Confirma crear el usuario{" "}
        <strong>
          {[form.nombres, form.apellidos].filter(Boolean).join(" ") ||
            form.nombreUsuario ||
            "nuevo"}
        </strong>
        ?
      </ConfirmModal>

      <MessageModal
        isOpen={showSuccessModal}
        onClose={handleCloseSuccessModal}
        title="Usuario creado"
        buttonLabel="Aceptar"
        closeOnlyWithButton
        titleColor="#155724"
      >
        El usuario ha sido creado correctamente.
      </MessageModal>

      <AgregarConjuntoPerfilModal
        isOpen={showAgregarConjuntoModal}
        onClose={() => setShowAgregarConjuntoModal(false)}
        perfiles={perfilesOpciones}
        idConjuntosExcluir={asignacionesConjunto.map((a) => a.idConjunto)}
        onGuardar={handleGuardarConjuntoPerfil}
      />
    </>
  );
}

export default UsuariosCrear;

