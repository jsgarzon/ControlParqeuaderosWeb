/**
 * Nuevo / editar perfil (pantalla completa). Solo super administrador global (misma regla que la pestaña Perfiles).
 */
import React, { useEffect, useState, useCallback } from "react";
import { useHistory, useRouteMatch } from "react-router-dom";
import { Card, Form, Container, Row, Col, Spinner } from "react-bootstrap";

import { isAdministradorPerfil1 } from "config/auth";
import { esPerfilResidente } from "utils/perfilesUsuario";
import * as PerfilesService from "services/PerfilesService";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import MessageModal from "components/MessageModal/MessageModal";

function volverPermisosPerfiles(history) {
  history.push("/admin/permisos", { openTab: "perfiles" });
}

export default function PerfilFormPage() {
  const history = useHistory();
  const nuevoMatch = useRouteMatch({ path: "/admin/permisos/perfil/nuevo", exact: true });
  const editMatch = useRouteMatch({ path: "/admin/permisos/perfil/editar/:id", exact: true });
  const isNuevo = Boolean(nuevoMatch);
  const editIdRaw = editMatch?.params?.id;
  const isEdit = Boolean(editIdRaw);
  const editIdNum = isEdit ? parseInt(String(editIdRaw), 10) : NaN;

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [successOpen, setSuccessOpen] = useState(false);
  const [form, setForm] = useState({ nombrePerfil: "", descripcion: "" });
  const [bloqueadoResidente, setBloqueadoResidente] = useState(false);

  const puede = isAdministradorPerfil1();

  useEffect(() => {
    if (!puede) {
      volverPermisosPerfiles(history);
    }
  }, [puede, history]);

  const cargarEdicion = useCallback(() => {
    if (!isEdit || Number.isNaN(editIdNum)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    PerfilesService.getById(editIdNum)
      .then((data) => {
        if (cancelled || !data) return;
        const nombre = String(data.nombrePerfil ?? data.NombrePerfil ?? "").trim();
        setBloqueadoResidente(esPerfilResidente(data));
        setForm({
          nombrePerfil: nombre,
          descripcion: String(data.descripcion ?? data.Descripcion ?? "").trim(),
        });
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "No se pudo cargar el perfil.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEdit, editIdNum]);

  useEffect(() => {
    if (!puede) return undefined;
    if (isNuevo) {
      setLoading(false);
      setBloqueadoResidente(false);
      setForm({ nombrePerfil: "", descripcion: "" });
      return undefined;
    }
    if (isEdit) {
      if (Number.isNaN(editIdNum)) {
        setError("Identificador de perfil no válido.");
        setLoading(false);
        return undefined;
      }
      return cargarEdicion();
    }
    volverPermisosPerfiles(history);
    return undefined;
  }, [puede, isNuevo, isEdit, editIdNum, cargarEdicion, history]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nom = String(form.nombrePerfil || "").trim();
    if (!nom) {
      setError("El nombre del perfil es obligatorio.");
      return;
    }
    if (bloqueadoResidente) {
      setError("El perfil «Residente» no se puede modificar aquí.");
      return;
    }
    setError(null);
    setSaving(true);
    const body = {
      NombrePerfil: nom,
      Descripcion: String(form.descripcion || "").trim() || null,
    };
    const req = isEdit
      ? PerfilesService.update(editIdNum, body)
      : PerfilesService.create(body);
    req
      .then(() => setSuccessOpen(true))
      .catch((err) => setError(err.message || "No se pudo guardar el perfil."))
      .finally(() => setSaving(false));
  };

  if (!puede) {
    return null;
  }

  if (loading) {
    return (
      <Container fluid className="d-flex justify-content-center align-items-center py-5">
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  const titulo = isEdit ? "Editar perfil" : "Nuevo perfil";

  return (
    <>
      <Container fluid>
        <ApiErrorModal message={error} onClose={() => setError(null)} />
        <Row>
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">{titulo}</Card.Title>
              </Card.Header>
              <Card.Body>
                <Form onSubmit={handleSubmit}>
                  <Row>
                    <Col md="6">
                      <Form.Group>
                        <Form.Label>
                          Nombre <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          value={form.nombrePerfil}
                          onChange={(e) => setForm((f) => ({ ...f, nombrePerfil: e.target.value }))}
                          maxLength={50}
                          disabled={saving || bloqueadoResidente}
                          autoFocus={isNuevo}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  <Row>
                    <Col md="12">
                      <Form.Group>
                        <Form.Label>Descripción</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={3}
                          value={form.descripcion}
                          onChange={(e) => setForm((f) => ({ ...f, descripcion: e.target.value }))}
                          maxLength={200}
                          disabled={saving || bloqueadoResidente}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                  {bloqueadoResidente ? (
                    <p className="text-muted small mb-3">
                      Este perfil está reservado para el portal de residentes y no puede editarse desde aquí.
                    </p>
                  ) : null}
                  <Row>
                    <Col md="12" className="d-flex justify-content-end gap-2">
                      <AdminCancelButton type="button" onClick={() => volverPermisosPerfiles(history)} />
                      <AdminGuardarButton type="submit" disabled={saving || bloqueadoResidente}>
                        {saving ? "Guardando…" : isEdit ? "Actualizar" : "Guardar"}
                      </AdminGuardarButton>
                    </Col>
                  </Row>
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      <MessageModal
        isOpen={successOpen}
        onClose={() => {
          setSuccessOpen(false);
          volverPermisosPerfiles(history);
        }}
        title="Listo"
        buttonLabel="Aceptar"
        closeOnlyWithButton
      >
        El perfil se guardó correctamente.
      </MessageModal>
    </>
  );
}
