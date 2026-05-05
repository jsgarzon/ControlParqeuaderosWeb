/**
 * Pantalla de login — UrbanControl
 * · Usuarios de administración vía tabla usuarios.
 * · Residentes con correo + contraseña (misma caja texto que el usuario admin; segundo intento por correo).
 */
import React, { useState } from "react";
import { useHistory, Redirect } from "react-router-dom";
import { Form, Button, Card, Container, Spinner } from "react-bootstrap";

import {
  setSession,
  isLoggedIn,
  setConjuntoSesion,
  esResidente,
} from "config/auth";
import * as UsuariosService from "services/UsuariosService";
import * as ResidentesService from "services/ResidentesService";
import * as UsuarioConjuntosService from "services/UsuarioConjuntosService";
import loginBg from "images/pexels-lebele-34800963.jpg";

async function obtenerPreviewPortal(usuarioTrim) {
  try {
    const preview = await UsuarioConjuntosService.getConjuntosAlLogin(
      usuarioTrim
    );
    return { tipoAcceso: "usuario", preview };
  } catch {
    const listaRes = await ResidentesService.getConjuntosPorCorreo(usuarioTrim);
    if (!listaRes.length) {
      throw new Error(
        "Usuario administrador no encontrado o no existe residente portal con ese correo (requiere correo registrado y contraseña asignada por administración)."
      );
    }
    const conjuntos = listaRes.map((c) => ({
      idConjunto: c.idConjunto,
      nombreConjunto: c.nombreConjunto || `Conjunto ${c.idConjunto}`,
    }));
    return {
      tipoAcceso: "residente",
      preview: { esSuperadmin: false, idPerfil: null, conjuntos },
    };
  }
}

function usuarioConPerfilDelConjunto(usuarioData, filaConjunto) {
  if (usuarioData == null) return {};
  if (filaConjunto == null) return { ...usuarioData };
  const idP =
    filaConjunto.idPerfil != null && !Number.isNaN(Number(filaConjunto.idPerfil))
      ? Number(filaConjunto.idPerfil)
      : Number(usuarioData.idPerfil ?? usuarioData.IdPerfil ?? 0);
  const nom =
    filaConjunto.nombrePerfil ||
    usuarioData.nombrePerfil ||
    usuarioData.NombrePerfil ||
    "";
  return {
    ...usuarioData,
    idPerfil: idP,
    IdPerfil: idP,
    nombrePerfil: nom,
    NombrePerfil: nom,
    perfil: {
      ...(typeof usuarioData.perfil === "object" && usuarioData.perfil
        ? usuarioData.perfil
        : {}),
      idPerfil: idP,
      nombre: nom,
    },
    Perfil: {
      ...(typeof usuarioData.Perfil === "object" && usuarioData.Perfil
        ? usuarioData.Perfil
        : {}),
      IdPerfil: idP,
      Nombre: nom,
    },
  };
}

function Login() {
  const history = useHistory();
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [idConjuntoSel, setIdConjuntoSel] = useState("");
  const [conjuntosList, setConjuntosList] = useState([]);
  const [esSuperadminUsuario, setEsSuperadminUsuario] = useState(false);
  const [conjuntosPreviewLoaded, setConjuntosPreviewLoaded] = useState(false);
  const [loadingConjuntos, setLoadingConjuntos] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isLoggedIn()) {
    const destino = esResidente() ? "/admin/residentes/form" : "/admin/dashboard";
    return <Redirect to={destino} />;
  }

  const resetConjuntoPreview = () => {
    setConjuntosList([]);
    setIdConjuntoSel("");
    setEsSuperadminUsuario(false);
    setConjuntosPreviewLoaded(false);
  };

  const handleUsuarioChange = (e) => {
    setUsuario(e.target.value);
    resetConjuntoPreview();
    setError("");
  };

  const handleUsuarioBlur = async () => {
    const u = usuario.trim();
    if (!u) {
      resetConjuntoPreview();
      return;
    }
    setLoadingConjuntos(true);
    setError("");
    try {
      const { preview } = await obtenerPreviewPortal(u);
      setEsSuperadminUsuario(!!preview.esSuperadmin);
      setConjuntosList(preview.conjuntos || []);
      setConjuntosPreviewLoaded(true);
      setIdConjuntoSel("");
      if (preview.esSuperadmin) {
        setIdConjuntoSel("");
      } else if ((preview.conjuntos || []).length === 1) {
        setIdConjuntoSel(String(preview.conjuntos[0].idConjunto));
      }
    } catch (err) {
      resetConjuntoPreview();
      setError(err.message || "No se pudieron cargar las opciones para ingreso.");
    } finally {
      setLoadingConjuntos(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!usuario.trim() || !password) {
      setError("Ingrese usuario y contraseña.");
      return;
    }

    setLoading(true);
    try {
      const usuarioTrim = usuario.trim();
      const { tipoAcceso, preview } =
        await obtenerPreviewPortal(usuarioTrim);
      setEsSuperadminUsuario(!!preview.esSuperadmin);
      setConjuntosList(preview.conjuntos || []);
      setConjuntosPreviewLoaded(true);

      const conjuntos = preview.conjuntos || [];
      if (conjuntos.length === 1) {
        setIdConjuntoSel(String(conjuntos[0].idConjunto));
      }

      if (preview.esSuperadmin) {
        const { token, usuario: usuarioData } = await UsuariosService.validar(
          usuario,
          password
        );
        setConjuntoSesion(null);
        setSession(token, usuarioData);
        history.push("/admin/dashboard");
        window.location.reload();
        return;
      }

      if (!conjuntos.length) {
        setError(
          "No tiene conjuntos para ingresar. Comuníquese con el administrador."
        );
        setLoading(false);
        return;
      }

      let sel = String(idConjuntoSel || "").trim();
      if (conjuntos.length === 1) {
        sel = String(conjuntos[0].idConjunto);
      }
      if (!sel) {
        setError("Seleccione un conjunto.");
        setLoading(false);
        return;
      }

      const selNum = Number(sel);
      const c = conjuntos.find((x) => String(x.idConjunto) === String(sel));

      if (tipoAcceso === "residente") {
        const { token, usuario: usuarioPortal } =
          await ResidentesService.validarPortal(
            usuarioTrim,
            password,
            selNum
          );

        const idP =
          usuarioPortal?.idPerfil != null ? Number(usuarioPortal.idPerfil) : null;
        const nombreP = usuarioPortal?.nombrePerfil || "Residente";

        setConjuntoSesion({
          idConjunto: selNum,
          nombreConjunto: c?.nombreConjunto || "",
          idUsuarioConjunto: null,
          idPerfil: idP,
          nombrePerfil: nombreP,
        });

        setSession(token, {
          ...usuarioPortal,
          esResidente: true,
          idPerfil: idP ?? usuarioPortal?.IdPerfil,
          nombrePerfil: nombreP,
        });
        history.push("/admin/residentes/form");
        window.location.reload();
        return;
      }

      const { token, usuario: usuarioData } = await UsuariosService.validar(
        usuario,
        password,
        selNum
      );

      if (!c) {
        setError("Conjunto seleccionado no válido.");
        setLoading(false);
        return;
      }

      setConjuntoSesion({
        idConjunto: selNum,
        nombreConjunto: c.nombreConjunto || "",
        idUsuarioConjunto: c.idUsuarioConjunto,
        idPerfil: c.idPerfil != null ? Number(c.idPerfil) : null,
        nombrePerfil: c.nombrePerfil || "",
      });

      const usuarioParaSesion = usuarioConPerfilDelConjunto(usuarioData, c);
      setSession(token, usuarioParaSesion);
      history.push("/admin/dashboard");
      window.location.reload();
    } catch (err) {
      setError(err.message || "Usuario o contraseña inválidos.");
    } finally {
      setLoading(false);
    }
  };

  const usuarioTieneTexto = usuario.trim().length > 0;
  const conjuntoRequerido =
    conjuntosPreviewLoaded &&
    !esSuperadminUsuario &&
    conjuntosList.length > 0;

  return (
    <div
      className="d-flex align-items-center justify-content-center min-vh-100"
      style={{
        backgroundImage: `url(${loginBg})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0,0,0,0.4)",
        }}
      />
      <Container className="position-relative" style={{ zIndex: 1 }}>
        <Card
          className="shadow-lg border-0"
          style={{ maxWidth: "420px", margin: "0 auto" }}
        >
          <Card.Body className="p-4 p-sm-5">
            <h4 className="text-center mb-4 font-weight-bold">
              UrbanControl
            </h4>
            <p className="text-center text-muted small mb-4">
              Usuario o correo, contraseña y conjunto (el conjunto se carga al salir del campo usuario).
            </p>
            <Form onSubmit={handleSubmit}>
              <Form.Group className="mb-3">
                <Form.Label>Usuario o correo</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Usuario admin o correo residente"
                  value={usuario}
                  onChange={handleUsuarioChange}
                  onBlur={handleUsuarioBlur}
                  required
                  autoComplete="username"
                />
                {loadingConjuntos && (
                  <div className="small text-muted mt-1 d-flex align-items-center">
                    <Spinner animation="border" size="sm" className="mr-2" />
                    Cargando conjuntos…
                  </div>
                )}
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Contraseña</Form.Label>
                <Form.Control
                  type="password"
                  placeholder="Contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </Form.Group>

              {esSuperadminUsuario && conjuntosPreviewLoaded && (
                <p className="small text-info mb-3 py-1">
                  <strong>Súper administrador:</strong> acceso global. Elija contraseña y pulse{" "}
                  <strong>Ingresar</strong> (no requiere conjunto).
                </p>
              )}

              <Form.Group className="mb-4">
                <Form.Label>
                  Conjunto
                  {conjuntoRequerido ? (
                    <span className="text-danger"> *</span>
                  ) : null}
                </Form.Label>
                <Form.Control
                  as="select"
                  value={idConjuntoSel}
                  onChange={(e) => setIdConjuntoSel(e.target.value)}
                  required={conjuntoRequerido}
                  disabled={
                    loadingConjuntos ||
                    (conjuntosPreviewLoaded &&
                      (esSuperadminUsuario ||
                        (!esSuperadminUsuario && conjuntosList.length === 0)))
                  }
                >
                  {!usuarioTieneTexto ? (
                    <option value="">
                      — Escriba usuario y salga del campo para cargar conjuntos —
                    </option>
                  ) : !conjuntosPreviewLoaded && !loadingConjuntos ? (
                    <option value="">
                      — Espere la carga al salir del campo usuario —
                    </option>
                  ) : loadingConjuntos ? (
                    <option value="">Cargando…</option>
                  ) : esSuperadminUsuario ? (
                    <option value="">— Acceso global (súper administrador) —</option>
                  ) : conjuntosList.length === 0 ? (
                    <option value="">— Sin conjuntos asignados —</option>
                  ) : (
                    <>
                      <option value="">— Seleccione conjunto —</option>
                      {conjuntosList.map((c) => {
                        const id = c.idConjunto;
                        const nom = c.nombreConjunto || `Conjunto ${id}`;
                        return (
                          <option key={id} value={id}>
                            {nom}
                          </option>
                        );
                      })}
                    </>
                  )}
                </Form.Control>
                {usuarioTieneTexto &&
                  !conjuntosPreviewLoaded &&
                  !loadingConjuntos && (
                    <Form.Text className="text-muted">
                      Campo conjunto visible siempre; los datos se cargan al salir del campo usuario.
                    </Form.Text>
                  )}
              </Form.Group>
              {error && (
                <div className="alert alert-danger py-2 small mb-3">
                  {error}
                </div>
              )}
              <Button
                variant="primary"
                type="submit"
                className="w-100"
                disabled={loading}
              >
                {loading ? "Ingresando..." : "Ingresar"}
              </Button>
            </Form>
          </Card.Body>
        </Card>
      </Container>
    </div>
  );
}

export default Login;
