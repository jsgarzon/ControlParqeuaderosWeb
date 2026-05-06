import React, { useEffect, useMemo, useState } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Card, Col, Container, Form, Row } from "react-bootstrap";
import { isAdministradorPerfil1 } from "config/auth";
import * as MenuService from "services/MenuService";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";
import MessageModal from "components/MessageModal/MessageModal";
import { ThemeFormCheck } from "components/ThemeFormCheck/ThemeFormCheck";

const ICONOS_MENU = [
  "nc-icon nc-bank",
  "nc-icon nc-key-25",
  "nc-icon nc-circle-09",
  "nc-icon nc-bullet-list-67",
  "nc-icon nc-settings-gear-64",
  "nc-icon nc-chart-bar-32",
  "nc-icon nc-pin-3",
  "nc-icon nc-notes",
  "nc-icon nc-bell-55",
  "nc-icon nc-single-copy-04",
];

function normalizeAdminRows(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    idMenu: r.idMenu ?? r.IdMenu,
    idMenuPadre: r.idMenuPadre ?? r.IdMenuPadre ?? null,
    orden: r.orden ?? r.Orden ?? 0,
    nombre: r.nombre ?? r.Nombre ?? "",
    icono: r.icono ?? r.Icono ?? "",
    ruta: r.ruta ?? r.Ruta ?? "",
    esGrupo: Boolean(r.esGrupo ?? r.EsGrupo),
    requiereAdmin: Boolean(r.requiereAdmin ?? r.RequiereAdmin),
    activo: Boolean(r.activo ?? r.Activo),
  }));
}

function emptyForm() {
  return {
    idMenuPadre: "",
    nombre: "",
    icono: ICONOS_MENU[0],
    ruta: "",
    orden: 0,
    esGrupo: false,
    requiereAdmin: false,
    activo: true,
  };
}

function NuevoMenuPage() {
  const history = useHistory();
  const location = useLocation();
  const editMenuIdRaw = location.state?.editMenuId;
  const editMenuId =
    editMenuIdRaw != null && editMenuIdRaw !== "" ? Number(editMenuIdRaw) : null;
  const esEdicion = Number.isFinite(editMenuId) && editMenuId > 0;

  const [catalogo, setCatalogo] = useState([]);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [okModal, setOkModal] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (!isAdministradorPerfil1()) return;
    MenuService.getAdminCatalogo()
      .then((data) => {
        const rows = normalizeAdminRows(data);
        setCatalogo(rows);
        if (esEdicion) {
          const row = rows.find((x) => Number(x.idMenu) === editMenuId);
          if (row) {
            setForm({
              idMenuPadre: row.idMenuPadre != null ? String(row.idMenuPadre) : "",
              nombre: row.nombre ?? "",
              icono:
                row.icono && String(row.icono).trim()
                  ? String(row.icono).trim()
                  : ICONOS_MENU[0],
              orden: row.orden ?? 0,
              ruta: row.ruta ?? "",
              esGrupo: row.esGrupo,
              requiereAdmin: row.requiereAdmin,
              activo: row.activo,
            });
          }
        } else {
          setForm(emptyForm());
        }
      })
      .catch((err) => setError(err.message || "No se pudo cargar catálogo de menú."));
  }, [esEdicion, editMenuId]);

  const grupos = useMemo(
    () =>
      catalogo.filter((x) => x.esGrupo && (!esEdicion || Number(x.idMenu) !== editMenuId)),
    [catalogo, esEdicion, editMenuId]
  );

  const onChange = (field) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const guardar = () => {
    if (!String(form.nombre || "").trim()) {
      setError("El nombre es obligatorio.");
      return;
    }
    if (!form.esGrupo && !String(form.ruta || "").trim()) {
      setError("La ruta es obligatoria cuando no es grupo.");
      return;
    }

    const payload = {
      idMenuPadre: form.idMenuPadre === "" ? null : Number(form.idMenuPadre),
      orden: Number(form.orden || 0),
      nombre: String(form.nombre || "").trim(),
      icono: String(form.icono || "").trim(),
      ruta: form.esGrupo ? null : String(form.ruta || "").trim(),
      esGrupo: Boolean(form.esGrupo),
      requiereAdmin: Boolean(form.requiereAdmin),
      activo: Boolean(form.activo),
    };

    setSaving(true);
    setError(null);
    const req = esEdicion
      ? MenuService.actualizarMenuItem(editMenuId, payload)
      : MenuService.crearMenuItem(payload);
    req
      .then(() => setOkModal(true))
      .catch((err) => setError(err.message || "No se pudo guardar el menú."))
      .finally(() => setSaving(false));
  };

  if (!isAdministradorPerfil1()) {
    return (
      <Container fluid>
        <Card>
          <Card.Body className="py-4 text-center text-muted">
            Solo el super administrador global puede administrar opciones de menú.
          </Card.Body>
        </Card>
      </Container>
    );
  }

  return (
    <Container fluid>
      <ApiErrorModal message={error} onClose={() => setError(null)} />
      <Card>
        <Card.Header>
          <Card.Title as="h4">{esEdicion ? "Editar menú" : "Nuevo menú"}</Card.Title>
          <p className="card-category mb-0">
            {esEdicion
              ? "Modificar opción de menú del sistema"
              : "Crear opción de menú del sistema"}
          </p>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md="3">
              <Form.Group>
                <Form.Label>Padre (grupo)</Form.Label>
                <Form.Control as="select" value={form.idMenuPadre} onChange={onChange("idMenuPadre")}>
                  <option value="">Sin padre</option>
                  {grupos.map((g) => (
                    <option key={g.idMenu} value={g.idMenu}>
                      {g.nombre}
                    </option>
                  ))}
                </Form.Control>
              </Form.Group>
            </Col>
            <Col md="3">
              <Form.Group>
                <Form.Label>Nombre</Form.Label>
                <Form.Control value={form.nombre} onChange={onChange("nombre")} />
              </Form.Group>
            </Col>
            <Col md="3">
              <Form.Group>
                <Form.Label>Icono</Form.Label>
                <Form.Control as="select" value={form.icono} onChange={onChange("icono")}>
                  {form.icono && !ICONOS_MENU.includes(form.icono) ? (
                    <option key={form.icono} value={form.icono}>
                      {form.icono} (actual)
                    </option>
                  ) : null}
                  {ICONOS_MENU.map((icono) => (
                    <option key={icono} value={icono}>
                      {icono}
                    </option>
                  ))}
                </Form.Control>
              </Form.Group>
            </Col>
            <Col md="3">
              <Form.Group>
                <Form.Label>Orden</Form.Label>
                <Form.Control type="number" min={0} value={form.orden} onChange={onChange("orden")} />
              </Form.Group>
            </Col>
          </Row>
          <Row>
            <Col md="6">
              <Form.Group>
                <Form.Label>Ruta</Form.Label>
                <Form.Control
                  placeholder="/admin/propiedades"
                  value={form.ruta}
                  onChange={onChange("ruta")}
                  disabled={form.esGrupo}
                />
              </Form.Group>
            </Col>
            <Col md="6">
              <div className="d-flex flex-wrap align-items-center pt-md-4 menu-nuevo-checks-gap">
                <ThemeFormCheck
                  id="nuevo-menu-es-grupo"
                  label="Es grupo"
                  className="mr-3 mb-2"
                  checked={form.esGrupo}
                  onChange={(v) => setForm((p) => ({ ...p, esGrupo: v }))}
                />
                <ThemeFormCheck
                  id="nuevo-menu-requiere-admin"
                  label="Requiere admin"
                  className="mr-3 mb-2"
                  checked={form.requiereAdmin}
                  onChange={(v) => setForm((p) => ({ ...p, requiereAdmin: v }))}
                />
                <ThemeFormCheck
                  id="nuevo-menu-activo"
                  label="Activo"
                  className="mb-2"
                  checked={form.activo}
                  onChange={(v) => setForm((p) => ({ ...p, activo: v }))}
                />
              </div>
            </Col>
          </Row>
          <Row>
            <Col md="12" className="d-flex justify-content-end">
              <AdminCancelButton onClick={() => history.push("/admin/permisos", { openTab: "menu" })} />
              <AdminGuardarButton type="button" disabled={saving} onClick={guardar}>
                {saving ? "Guardando..." : esEdicion ? "Actualizar" : "Guardar"}
              </AdminGuardarButton>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      <MessageModal
        isOpen={okModal}
        onClose={() => {
          setOkModal(false);
          history.push("/admin/permisos", { openTab: "menu" });
        }}
        title={esEdicion ? "Menú actualizado" : "Menú creado"}
        buttonLabel="Aceptar"
      >
        {esEdicion
          ? "La opción de menú se actualizó correctamente."
          : "La opción de menú se creó correctamente."}
      </MessageModal>
      <style>{`
        .menu-nuevo-checks-gap { gap: 0.25rem; }
      `}</style>
    </Container>
  );
}

export default NuevoMenuPage;
