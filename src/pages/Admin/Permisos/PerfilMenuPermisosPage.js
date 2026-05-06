/**
 * Asignación de ítems de menú por perfil y conjunto (tabla perfil_conjunto_menu).
 * Super administrador global: elige conjunto y perfil.
 * Administrador con conjunto en sesión: conjunto fijo; elige perfil.
 */
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Redirect } from "react-router-dom";
import {
  Card,
  Container,
  Row,
  Col,
  Form,
  Button,
  Spinner,
  Table,
} from "react-bootstrap";

import {
  isAdministrador,
  isAdministradorPerfil1,
  getConjuntoAlcance,
} from "config/auth";
import { useTableColor, getButtonStyle } from "context/TableColorContext";
import * as PerfilesService from "services/PerfilesService";
import * as ConjuntosService from "services/ConjuntosService";
import * as PerfilMenusService from "services/PerfilMenusService";
import * as MenuService from "services/MenuService";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import { AdminGuardarButton } from "components/AdminFormActions/AdminFormActions";
import MessageModal from "components/MessageModal/MessageModal";
import TableToolbar from "components/TableToolbar/TableToolbar";
import TablePagination from "components/TablePagination/TablePagination";
import { ThemeFormCheck, ThemeFormCheckCell } from "components/ThemeFormCheck/ThemeFormCheck";
import { FaChevronDown, FaChevronRight } from "react-icons/fa";
import "pages/Admin/Usuarios/usuarios-tabla.css";

/** Paginación por bloques (cada grupo o fila suelta cuenta como 1). */
const PERMISOS_PAGE_SIZE = 8;
const tableStylesPerm = { fontSize: "13px" };
const rowOddPerm = { backgroundColor: "#fff" };

function hexToRgbPerm(hex) {
  const m = String(hex || "#D4BB7D")
    .replace(/^#/, "")
    .match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function tablaPalettePerm(hex) {
  const [r, g, b] = hexToRgbPerm(hex);
  const rgba = (a) => `rgba(${r},${g},${b},${a})`;
  const dark = [Math.max(0, r * 0.55), Math.max(0, g * 0.55), Math.max(0, b * 0.55)];
  return {
    headerBg: rgba(0.14),
    headerText: `rgb(${dark[0]},${dark[1]},${dark[2]})`,
    border: rgba(0.4),
    borderLight: rgba(0.2),
    rowEven: rgba(0.08),
    hover: rgba(0.22),
  };
}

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

function normalizeCatalogo(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    idMenu: r.idMenu ?? r.IdMenu,
    idMenuPadre: r.idMenuPadre ?? r.IdMenuPadre ?? null,
    orden: r.orden ?? r.Orden ?? 0,
    nombre: r.nombre ?? r.Nombre ?? "",
    ruta: r.ruta ?? r.Ruta ?? "",
    esGrupo: Boolean(r.esGrupo ?? r.EsGrupo),
  }));
}

function normalizeFilasApi(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    idMenu: Number(r.idMenu ?? r.IdMenu),
    puedeVer: Boolean(r.puedeVer ?? r.PuedeVer),
    puedeCrear: Boolean(r.puedeCrear ?? r.PuedeCrear),
    puedeEditar: Boolean(r.puedeEditar ?? r.PuedeEditar),
    puedeEliminar: Boolean(r.puedeEliminar ?? r.PuedeEliminar),
  }));
}

function filasToMap(filas) {
  const m = new Map();
  filas.forEach((f) => {
    m.set(f.idMenu, {
      puedeVer: f.puedeVer,
      puedeCrear: f.puedeCrear,
      puedeEditar: f.puedeEditar,
      puedeEliminar: f.puedeEliminar,
    });
  });
  return m;
}

function defaultFlags() {
  return {
    puedeVer: false,
    puedeCrear: false,
    puedeEditar: false,
    puedeEliminar: false,
  };
}

function indentPx(idMenuPadre) {
  return idMenuPadre ? 28 : 0;
}

/**
 * Agrupa ítems raíz con sus hijos (por id_menu_padre). Búsqueda: muestra ramas que coinciden;
 * si el nombre del padre coincide, se listan todos los hijos bajo ese grupo.
 */
function buildPermisosSections(allRows, searchQuery) {
  const q = (searchQuery || "").trim().toLowerCase();
  const byId = new Map(allRows.map((r) => [r.idMenu, r]));

  const matches = (row) => {
    if (!q) return true;
    const blob = `${row.idMenu} ${row.nombre} ${row.ruta ?? ""}`.toLowerCase();
    return blob.includes(q);
  };

  const matchingIds = new Set();
  allRows.forEach((r) => {
    if (matches(r)) matchingIds.add(r.idMenu);
  });

  const relevantIds = new Set(matchingIds);
  matchingIds.forEach((id) => {
    let cur = byId.get(id);
    while (cur?.idMenuPadre != null) {
      relevantIds.add(cur.idMenuPadre);
      cur = byId.get(cur.idMenuPadre);
    }
  });

  const childrenByParent = new Map();
  allRows.forEach((r) => {
    if (r.idMenuPadre == null) return;
    if (!childrenByParent.has(r.idMenuPadre)) childrenByParent.set(r.idMenuPadre, []);
    childrenByParent.get(r.idMenuPadre).push(r);
  });
  childrenByParent.forEach((list) =>
    list.sort((a, b) => {
      const oa = a.orden ?? 0;
      const ob = b.orden ?? 0;
      if (oa !== ob) return oa - ob;
      return (a.idMenu ?? 0) - (b.idMenu ?? 0);
    })
  );

  const roots = allRows
    .filter((r) => r.idMenuPadre == null)
    .sort((a, b) => {
      const oa = a.orden ?? 0;
      const ob = b.orden ?? 0;
      if (oa !== ob) return oa - ob;
      return (a.idMenu ?? 0) - (b.idMenu ?? 0);
    });

  const sections = [];
  roots.forEach((root) => {
    const kids = childrenByParent.get(root.idMenu) || [];
    const parentMatched = q && matchingIds.has(root.idMenu);
    const kidsToShow = !q
      ? kids
      : parentMatched
        ? kids
        : kids.filter((k) => relevantIds.has(k.idMenu));

    if (kids.length === 0) {
      if (!q || relevantIds.has(root.idMenu)) sections.push({ kind: "solo", row: root });
      return;
    }
    if (kidsToShow.length === 0) return;
    sections.push({ kind: "group", parent: root, children: kidsToShow });
  });

  return sections;
}

function PerfilMenuPermisosPage({ showCreateMenu = true, embedded = false }) {
  const { tableColor } = useTableColor();
  const btnStyle = getButtonStyle(tableColor);

  const esSuperGlobal = isAdministradorPerfil1();
  const conjuntoSesion = getConjuntoAlcance();
  const idConjuntoSesion =
    conjuntoSesion?.idConjunto != null
      ? Number(conjuntoSesion.idConjunto ?? conjuntoSesion.IdConjunto)
      : null;

  const puedeAcceder =
    isAdministrador() && (esSuperGlobal || (conjuntoSesion != null && idConjuntoSesion != null));

  const [conjuntos, setConjuntos] = useState([]);
  const [idConjuntoSel, setIdConjuntoSel] = useState("");
  const [perfiles, setPerfiles] = useState([]);
  const [catalogo, setCatalogo] = useState([]);
  const [idPerfilSel, setIdPerfilSel] = useState("");
  /** Map<number, { puedeVer, puedeCrear, puedeEditar, puedeEliminar }> */
  const [flagsPorMenu, setFlagsPorMenu] = useState(() => new Map());
  const [loading, setLoading] = useState(true);
  const [loadingAsign, setLoadingAsign] = useState(false);
  const [savingMenu, setSavingMenu] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [okModal, setOkModal] = useState(false);
  const [okMenuModal, setOkMenuModal] = useState(false);
  const [searchPermisos, setSearchPermisos] = useState("");
  const [pagePermisos, setPagePermisos] = useState(1);
  /** id_menu de grupos expandidos (Set vacío = todos colapsados; por defecto se rellena al cargar secciones). */
  const [expandedGroupIds, setExpandedGroupIds] = useState(() => new Set());
  const [menuForm, setMenuForm] = useState({
    idMenuPadre: "",
    nombre: "",
    icono: ICONOS_MENU[0],
    ruta: "",
    orden: 0,
    esGrupo: false,
    requiereAdmin: false,
    activo: true,
  });

  const idConjuntoEfectivo = esSuperGlobal
    ? idConjuntoSel
      ? Number(idConjuntoSel)
      : null
    : idConjuntoSesion;

  const catalogoOrdenado = useMemo(() => {
    const list = [...catalogo];
    list.sort((a, b) => {
      const oa = a.orden ?? 0;
      const ob = b.orden ?? 0;
      if (oa !== ob) return oa - ob;
      return (a.idMenu ?? 0) - (b.idMenu ?? 0);
    });
    return list;
  }, [catalogo]);

  const palettePerm = useMemo(() => tablaPalettePerm(tableColor), [tableColor]);
  const theadStylePerm = useMemo(
    () => ({
      backgroundColor: palettePerm.headerBg,
      color: palettePerm.headerText,
      fontSize: "12px",
      fontWeight: 600,
      textAlign: "center",
      borderBottom: `1px solid ${palettePerm.border}`,
    }),
    [palettePerm]
  );
  const rowEvenPerm = useMemo(() => ({ backgroundColor: palettePerm.rowEven }), [palettePerm]);

  const permisosSections = useMemo(
    () => buildPermisosSections(catalogoOrdenado, searchPermisos),
    [catalogoOrdenado, searchPermisos]
  );

  const totalFilasResumen = useMemo(() => {
    let n = 0;
    permisosSections.forEach((s) => {
      if (s.kind === "solo") n += 1;
      else n += s.children.length;
    });
    return n;
  }, [permisosSections]);

  useEffect(() => {
    setExpandedGroupIds((prev) => {
      const next = new Set(prev);
      permisosSections.forEach((s) => {
        if (s.kind === "group" && !next.has(s.parent.idMenu)) next.add(s.parent.idMenu);
      });
      return next;
    });
  }, [permisosSections]);

  const totalPagesPerm = Math.max(1, Math.ceil(permisosSections.length / PERMISOS_PAGE_SIZE));
  const permisosSectionsPagina = useMemo(() => {
    const start = (pagePermisos - 1) * PERMISOS_PAGE_SIZE;
    return permisosSections.slice(start, start + PERMISOS_PAGE_SIZE);
  }, [permisosSections, pagePermisos]);

  useEffect(() => {
    setPagePermisos(1);
  }, [searchPermisos, idPerfilSel, idConjuntoEfectivo]);

  const toggleGrupoPermisos = (idMenu) => {
    setExpandedGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(idMenu)) next.delete(idMenu);
      else next.add(idMenu);
      return next;
    });
  };

  const expandirTodosGrupos = () => {
    const next = new Set();
    permisosSections.forEach((s) => {
      if (s.kind === "group") next.add(s.parent.idMenu);
    });
    setExpandedGroupIds(next);
  };

  const colapsarTodosGrupos = () => {
    setExpandedGroupIds(new Set());
  };

  useEffect(() => {
    if (!puedeAcceder) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    const tasks = [PerfilesService.getAll(), PerfilMenusService.getCatalogo()];
    if (esSuperGlobal) {
      tasks.push(ConjuntosService.getAll());
    }
    Promise.all(tasks)
      .then((results) => {
        if (cancelled) return;
        const pf = results[0];
        const cat = results[1];
        setPerfiles(Array.isArray(pf) ? pf : []);
        setCatalogo(normalizeCatalogo(cat));
        if (esSuperGlobal) {
          const conj = results[2];
          const list = Array.isArray(conj) ? conj : [];
          setConjuntos(list);
          if (list.length && !idConjuntoSel) {
            const first =
              list[0].idConjunto ?? list[0].IdConjunto ?? list[0].id ?? "";
            setIdConjuntoSel(String(first));
          }
        }
        setError(null);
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
  }, [puedeAcceder, esSuperGlobal]);

  const cargarAsignacion = useCallback(
    (idConjunto, idPerfil) => {
      if (!idConjunto || !idPerfil) {
        setFlagsPorMenu(new Map());
        return;
      }
      setLoadingAsign(true);
      PerfilMenusService.getAsignaciones(Number(idConjunto), Number(idPerfil))
        .then((data) => {
          const filas = normalizeFilasApi(data);
          setFlagsPorMenu(filasToMap(filas));
          setError(null);
        })
        .catch((err) => {
          setError(err.message || "No se pudieron cargar los permisos.");
          setFlagsPorMenu(new Map());
        })
        .finally(() => setLoadingAsign(false));
    },
    []
  );

  useEffect(() => {
    if (!idPerfilSel || !idConjuntoEfectivo) {
      setFlagsPorMenu(new Map());
      return;
    }
    cargarAsignacion(idConjuntoEfectivo, idPerfilSel);
  }, [idPerfilSel, idConjuntoEfectivo, cargarAsignacion]);

  const getFlags = (idMenu) => flagsPorMenu.get(idMenu) ?? defaultFlags();

  const setFlag = (idMenu, campo, valor) => {
    setFlagsPorMenu((prev) => {
      const next = new Map(prev);
      const cur = { ...defaultFlags(), ...(prev.get(idMenu) || {}) };
      cur[campo] = valor;
      next.set(idMenu, cur);
      return next;
    });
  };

  const marcarTodosPermisos = () => {
    const next = new Map();
    catalogoOrdenado.forEach((row) => {
      next.set(row.idMenu, {
        puedeVer: true,
        puedeCrear: true,
        puedeEditar: true,
        puedeEliminar: true,
      });
    });
    setFlagsPorMenu(next);
  };

  const quitarTodos = () => {
    setFlagsPorMenu(new Map());
  };

  const guardar = () => {
    if (!idPerfilSel || !idConjuntoEfectivo || saving) return;
    setSaving(true);
    setError(null);
    const filas = [];
    catalogoOrdenado.forEach((row) => {
      const f = getFlags(row.idMenu);
      if (f.puedeVer || f.puedeCrear || f.puedeEditar || f.puedeEliminar) {
        filas.push({
          idMenu: row.idMenu,
          puedeVer: f.puedeVer,
          puedeCrear: f.puedeCrear,
          puedeEditar: f.puedeEditar,
          puedeEliminar: f.puedeEliminar,
        });
      }
    });
    PerfilMenusService.guardarAsignaciones(
      Number(idConjuntoEfectivo),
      Number(idPerfilSel),
      filas
    )
      .then(() => setOkModal(true))
      .catch((err) => setError(err.message || "Error al guardar."))
      .finally(() => setSaving(false));
  };

  const onChangeMenuForm = (field) => (e) => {
    const value =
      e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setMenuForm((prev) => ({ ...prev, [field]: value }));
  };

  const recargarCatalogo = () =>
    PerfilMenusService.getCatalogo().then((cat) => {
      setCatalogo(normalizeCatalogo(cat));
    });

  const crearOpcionMenu = () => {
    if (!esSuperGlobal || savingMenu) return;
    if (!String(menuForm.nombre || "").trim()) {
      setError("El nombre del menú es obligatorio.");
      return;
    }
    if (!menuForm.esGrupo && !String(menuForm.ruta || "").trim()) {
      setError("La ruta es obligatoria cuando la opción no es grupo.");
      return;
    }

    const payload = {
      idMenuPadre:
        menuForm.idMenuPadre === "" ? null : Number(menuForm.idMenuPadre),
      orden: Number(menuForm.orden || 0),
      nombre: String(menuForm.nombre).trim(),
      icono: String(menuForm.icono || "").trim(),
      ruta: menuForm.esGrupo ? null : String(menuForm.ruta || "").trim(),
      esGrupo: Boolean(menuForm.esGrupo),
      requiereAdmin: Boolean(menuForm.requiereAdmin),
      activo: Boolean(menuForm.activo),
    };

    setSavingMenu(true);
    setError(null);
    MenuService.crearMenuItem(payload)
      .then(() => recargarCatalogo())
      .then(() => {
        setOkMenuModal(true);
        setMenuForm((prev) => ({
          ...prev,
          nombre: "",
          ruta: "",
          orden: Number(prev.orden || 0),
          esGrupo: false,
          requiereAdmin: false,
        }));
      })
      .catch((err) =>
        setError(err.message || "No se pudo crear la opción de menú.")
      )
      .finally(() => setSavingMenu(false));
  };

  if (!puedeAcceder) {
    return <Redirect to="/admin/dashboard" />;
  }

  if (loading) {
    return (
      <Container fluid className="d-flex justify-content-center py-5">
        <Spinner animation="border" variant="primary" />
      </Container>
    );
  }

  const conjuntoListo = Boolean(idConjuntoEfectivo);

  return (
    <Container fluid className={embedded ? "px-0" : undefined}>
      <style>{`
        .usuarios-tabla-permisos thead th { border-bottom-color: ${palettePerm.border} !important; }
        .usuarios-tabla-permisos tbody td { border-bottom-color: ${palettePerm.borderLight} !important; }
        .usuarios-tabla-permisos tbody tr:hover { background-color: ${palettePerm.hover} !important; }
      `}</style>
      <ApiErrorModal message={error} onClose={() => setError(null)} />
      {showCreateMenu && esSuperGlobal && (
        <Row className="mb-3">
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">Crear opción de menú</Card.Title>
                <p className="card-category mb-0 text-muted small">
                  Disponible solo para superadministrador global (sin conjunto en
                  sesión).
                </p>
              </Card.Header>
              <Card.Body>
                <Row>
                  <Col md="3">
                    <Form.Group>
                      <Form.Label>Padre (grupo)</Form.Label>
                      <Form.Control
                        as="select"
                        value={menuForm.idMenuPadre}
                        onChange={onChangeMenuForm("idMenuPadre")}
                      >
                        <option value="">Sin padre</option>
                        {catalogoOrdenado
                          .filter((x) => x.esGrupo)
                          .map((m) => (
                            <option key={m.idMenu} value={m.idMenu}>
                              {m.nombre}
                            </option>
                          ))}
                      </Form.Control>
                    </Form.Group>
                  </Col>
                  <Col md="3">
                    <Form.Group>
                      <Form.Label>Nombre</Form.Label>
                      <Form.Control
                        value={menuForm.nombre}
                        onChange={onChangeMenuForm("nombre")}
                        placeholder="Ej: Reportes avanzados"
                      />
                    </Form.Group>
                  </Col>
                  <Col md="3">
                    <Form.Group>
                      <Form.Label>Ícono</Form.Label>
                      <Form.Control
                        as="select"
                        value={menuForm.icono}
                        onChange={onChangeMenuForm("icono")}
                      >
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
                      <Form.Control
                        type="number"
                        value={menuForm.orden}
                        onChange={onChangeMenuForm("orden")}
                        min={0}
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col md="6">
                    <Form.Group>
                      <Form.Label>Ruta</Form.Label>
                      <Form.Control
                        value={menuForm.ruta}
                        onChange={onChangeMenuForm("ruta")}
                        placeholder="/admin/propiedades"
                        disabled={menuForm.esGrupo}
                      />
                    </Form.Group>
                  </Col>
                  <Col md="6">
                    <Form.Label className="d-block small text-muted mb-1">Opciones</Form.Label>
                    <div className="d-flex flex-wrap align-items-center">
                      <ThemeFormCheck
                        id="menu-es-grupo"
                        label="Es grupo"
                        className="mr-3 mb-2"
                        checked={menuForm.esGrupo}
                        onChange={(v) => setMenuForm((p) => ({ ...p, esGrupo: v }))}
                      />
                      <ThemeFormCheck
                        id="menu-requiere-admin"
                        label="Requiere admin"
                        className="mr-3 mb-2"
                        checked={menuForm.requiereAdmin}
                        onChange={(v) => setMenuForm((p) => ({ ...p, requiereAdmin: v }))}
                      />
                      <ThemeFormCheck
                        id="menu-activo"
                        label="Activo"
                        className="mb-2"
                        checked={menuForm.activo}
                        onChange={(v) => setMenuForm((p) => ({ ...p, activo: v }))}
                      />
                    </div>
                  </Col>
                </Row>
                <div className="d-flex justify-content-end">
                  <Button
                    type="button"
                    variant="primary"
                    className="btn-fill"
                    onClick={crearOpcionMenu}
                    disabled={savingMenu}
                    style={{
                      backgroundColor: btnStyle.backgroundColor,
                      borderColor: btnStyle.borderColor,
                      color: btnStyle.color,
                    }}
                  >
                    {savingMenu ? "Creando..." : "Crear opción"}
                  </Button>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
      <Row className={embedded ? "mt-0" : undefined}>
        <Col md="12">
          <Card>
            <Card.Header>
              <Card.Title as="h4">Permisos de menú por perfil y conjunto</Card.Title>
              <p className="card-category mb-0 text-muted small">
                Defina qué opciones del menú lateral podrá usar cada perfil cuando inicie sesión en
                este conjunto. El administrador global sin conjunto en sesión sigue viendo todo el
                menú lateral.
              </p>
            </Card.Header>
            <Card.Body className={embedded ? "px-0 px-sm-3" : undefined}>
              <Row className="mb-3">
                {esSuperGlobal && (
                  <Col md="4">
                    <Form.Group>
                      <Form.Label>Conjunto</Form.Label>
                      <Form.Control
                        as="select"
                        value={idConjuntoSel}
                        onChange={(e) => setIdConjuntoSel(e.target.value)}
                      >
                        <option value="">Seleccione conjunto</option>
                        {conjuntos.map((c) => {
                          const id = c.idConjunto ?? c.IdConjunto ?? c.id;
                          const nom =
                            c.nombreConjunto ?? c.NombreConjunto ?? c.nombre ?? id;
                          return (
                            <option key={id} value={id}>
                              {nom}
                            </option>
                          );
                        })}
                      </Form.Control>
                    </Form.Group>
                  </Col>
                )}
                <Col md={esSuperGlobal ? 4 : 6}>
                  <Form.Group>
                    <Form.Label>Perfil</Form.Label>
                    <Form.Control
                      as="select"
                      value={idPerfilSel}
                      onChange={(e) => setIdPerfilSel(e.target.value)}
                      disabled={!conjuntoListo}
                    >
                      <option value="">Seleccione perfil</option>
                      {perfiles.map((p) => {
                        const id = p.idPerfil ?? p.IdPerfil ?? p.id;
                        const nom = p.nombrePerfil ?? p.NombrePerfil ?? p.nombre ?? id;
                        return (
                          <option key={id} value={id}>
                            {nom}
                          </option>
                        );
                      })}
                    </Form.Control>
                  </Form.Group>
                </Col>
                <Col md={esSuperGlobal ? 4 : 6} className="d-flex align-items-end flex-wrap">
                  <Button
                    type="button"
                    variant="outline-secondary"
                    size="sm"
                    className="mr-2 mb-2"
                    onClick={() => marcarTodosPermisos()}
                    disabled={!catalogoOrdenado.length || !conjuntoListo}
                  >
                    Marcar todos
                  </Button>
                  <Button
                    type="button"
                    variant="outline-secondary"
                    size="sm"
                    className="mr-2 mb-2"
                    onClick={() => quitarTodos()}
                    disabled={!catalogoOrdenado.length || !conjuntoListo}
                  >
                    Quitar todos
                  </Button>
                  <Button
                    type="button"
                    variant="outline-secondary"
                    size="sm"
                    className="mr-2 mb-2"
                    onClick={expandirTodosGrupos}
                    disabled={!permisosSections.some((s) => s.kind === "group")}
                  >
                    Expandir grupos
                  </Button>
                  <Button
                    type="button"
                    variant="outline-secondary"
                    size="sm"
                    className="mb-2"
                    onClick={colapsarTodosGrupos}
                    disabled={!permisosSections.some((s) => s.kind === "group")}
                  >
                    Colapsar grupos
                  </Button>
                </Col>
              </Row>

              {loadingAsign && idPerfilSel && conjuntoListo ? (
                <div className="text-center py-3 text-muted small">
                  Cargando permisos…
                </div>
              ) : (
                <div className="table-full-width table-responsive px-0">
                  <TableToolbar
                    value={searchPermisos}
                    onChange={setSearchPermisos}
                    totalFiltered={permisosSections.length}
                    currentPage={pagePermisos}
                    pageSize={PERMISOS_PAGE_SIZE}
                  />
                  <p className="px-3 mb-2 small text-muted">
                    {totalFilasResumen}{" "}
                    {totalFilasResumen === 1 ? "opción visible" : "opciones visibles"} en el catálogo
                    (agrupadas por menú padre).
                  </p>
                  <Table
                    responsive
                    style={tableStylesPerm}
                    className="usuarios-tabla usuarios-tabla-permisos mb-0"
                  >
                    <thead>
                      <tr>
                        <th style={{ ...theadStylePerm, textAlign: "left" }}>Ítem</th>
                        <th style={{ ...theadStylePerm, textAlign: "left" }}>Ruta</th>
                        <th style={theadStylePerm}>Ver</th>
                        <th style={theadStylePerm}>Crear</th>
                        <th style={theadStylePerm}>Editar</th>
                        <th style={theadStylePerm}>Eliminar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {permisosSectionsPagina.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="text-center text-muted py-4">
                            {searchPermisos.trim()
                              ? "No hay resultados para la búsqueda"
                              : "No hay ítems en el catálogo"}
                          </td>
                        </tr>
                      ) : (
                        (() => {
                          let stripe = 0;
                          const renderDataRow = (row, keyPrefix) => {
                            const f = getFlags(row.idMenu);
                            const idx = stripe++;
                            return (
                              <tr
                                key={`${keyPrefix}-${row.idMenu}`}
                                style={idx % 2 === 0 ? rowEvenPerm : rowOddPerm}
                              >
                                <td>
                                  <span
                                    style={{
                                      paddingLeft: indentPx(row.idMenuPadre),
                                      display: "inline-block",
                                    }}
                                  >
                                    {row.esGrupo ? (
                                      <strong>{row.nombre}</strong>
                                    ) : (
                                      row.nombre
                                    )}
                                  </span>
                                </td>
                                <td className="text-muted small">{row.ruta || "—"}</td>
                                <td>
                                  <ThemeFormCheckCell
                                    id={`perm-v-${row.idMenu}`}
                                    checked={f.puedeVer}
                                    onChange={(v) => setFlag(row.idMenu, "puedeVer", v)}
                                    disabled={!conjuntoListo}
                                    aria-label={`Ver ${row.nombre}`}
                                  />
                                </td>
                                <td>
                                  <ThemeFormCheckCell
                                    id={`perm-c-${row.idMenu}`}
                                    checked={f.puedeCrear}
                                    onChange={(v) => setFlag(row.idMenu, "puedeCrear", v)}
                                    disabled={!conjuntoListo}
                                    aria-label={`Crear ${row.nombre}`}
                                  />
                                </td>
                                <td>
                                  <ThemeFormCheckCell
                                    id={`perm-e-${row.idMenu}`}
                                    checked={f.puedeEditar}
                                    onChange={(v) => setFlag(row.idMenu, "puedeEditar", v)}
                                    disabled={!conjuntoListo}
                                    aria-label={`Editar ${row.nombre}`}
                                  />
                                </td>
                                <td>
                                  <ThemeFormCheckCell
                                    id={`perm-d-${row.idMenu}`}
                                    checked={f.puedeEliminar}
                                    onChange={(v) => setFlag(row.idMenu, "puedeEliminar", v)}
                                    disabled={!conjuntoListo}
                                    aria-label={`Eliminar ${row.nombre}`}
                                  />
                                </td>
                              </tr>
                            );
                          };

                          const rows = [];
                          permisosSectionsPagina.forEach((section) => {
                            if (section.kind === "solo") {
                              rows.push(renderDataRow(section.row, "solo"));
                              return;
                            }
                            const { parent, children } = section;
                            const expanded = expandedGroupIds.has(parent.idMenu);
                            const headerBg = palettePerm.headerBg;
                            rows.push(
                              <tr key={`grp-h-${parent.idMenu}`} className="permisos-menu-grupo-fila">
                                <td colSpan="6" className="py-2 border-bottom" style={{ backgroundColor: headerBg }}>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-link p-0 mr-2 align-middle text-dark"
                                    onClick={() => toggleGrupoPermisos(parent.idMenu)}
                                    aria-expanded={expanded}
                                    aria-label={expanded ? "Ocultar opciones del grupo" : "Mostrar opciones del grupo"}
                                  >
                                    {expanded ? (
                                      <FaChevronDown size={14} aria-hidden />
                                    ) : (
                                      <FaChevronRight size={14} aria-hidden />
                                    )}
                                  </button>
                                  <strong className="align-middle">{parent.nombre}</strong>
                                  <span className="text-muted small ml-2">
                                    ({children.length}{" "}
                                    {children.length === 1 ? "opción" : "opciones"})
                                  </span>
                                </td>
                              </tr>
                            );
                            if (expanded) {
                              children.forEach((child) => {
                                rows.push(renderDataRow(child, `ch-${parent.idMenu}`));
                              });
                            }
                          });
                          return rows;
                        })()
                      )}
                    </tbody>
                  </Table>
                  <TablePagination
                    currentPage={pagePermisos}
                    totalPages={totalPagesPerm}
                    totalItems={permisosSections.length}
                    pageSize={PERMISOS_PAGE_SIZE}
                    onPageChange={setPagePermisos}
                  />
                </div>
              )}

              <div className="mt-3 d-flex justify-content-end gap-2">
                <AdminGuardarButton
                  type="button"
                  disabled={
                    !idPerfilSel || !conjuntoListo || saving || loadingAsign
                  }
                  onClick={guardar}
                >
                  {saving ? "Guardando…" : "Guardar permisos"}
                </AdminGuardarButton>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <MessageModal
        isOpen={okModal}
        onClose={() => setOkModal(false)}
        title="Permisos guardados"
        buttonLabel="Aceptar"
      >
        Los permisos de menú para el perfil y conjunto seleccionados se actualizaron correctamente.
      </MessageModal>
      <MessageModal
        isOpen={okMenuModal}
        onClose={() => setOkMenuModal(false)}
        title="Opción creada"
        buttonLabel="Aceptar"
      >
        La nueva opción de menú fue creada correctamente.
      </MessageModal>
    </Container>
  );
}

export default PerfilMenuPermisosPage;
