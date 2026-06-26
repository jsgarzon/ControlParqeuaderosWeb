/**
 * Layout principal del panel de administración.
 * Menú lateral desde GET /api/Menu/sidebar; rutas React en adminRouteRegistry.js (p. ej. /admin/propiedades, /admin/permisos).
 */
import React from "react";
import { useLocation, Route, Switch, Redirect } from "react-router-dom";

import AdminNavbar from "components/Navbars/AdminNavbar";
import Footer from "components/Footer/Footer";
import Sidebar from "components/Sidebar/Sidebar";
import { Card, Container, Spinner } from "react-bootstrap";
import FixedPlugin from "components/FixedPlugin/FixedPlugin.js";
import { TableColorProvider } from "context/TableColorContext";
import {
  isAdministrador,
  isAdministradorPerfil1,
  esResidente,
} from "config/auth";

import { adminRegisteredRoutes } from "adminRouteRegistry.js";
import * as MenuService from "services/MenuService";
import sidebarImage from "images/pexels-fotografiagmazg-9977413.jpg";

const RUTA_SIN_ACCESO = "/admin/sin-acceso";

/** Oculta del menú lateral las rutas de perfil (ahora en el dropdown de la barra superior). */
function filtrarMenuSinPerfilUsuario(items) {
  const omit = new Set(["/admin/user", "/admin/residentes/form"]);
  if (!Array.isArray(items)) return [];
  return items
    .map((node) => {
      if (node.esGrupo && node.hijos?.length) {
        const hijos = node.hijos.filter((h) => !omit.has(h.ruta));
        if (hijos.length === 0) return null;
        return { ...node, hijos };
      }
      if (omit.has(node.ruta)) return null;
      return node;
    })
    .filter(Boolean);
}

function Admin() {
  const [image, setImage] = React.useState(sidebarImage);
  const [color, setColor] = React.useState("black");
  const [hasImage, setHasImage] = React.useState(true);
  const [sidebarMenu, setSidebarMenu] = React.useState([]);
  const [menuLoading, setMenuLoading] = React.useState(true);
  const [menuLoadError, setMenuLoadError] = React.useState(null);
  const location = useLocation();
  const mainPanel = React.useRef(null);

  React.useEffect(() => {
    let cancelled = false;
    MenuService.getSidebar()
      .then((data) => {
        if (!cancelled) {
          setSidebarMenu(MenuService.normalizeSidebarTree(data));
          setMenuLoadError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setMenuLoadError(err.message || "No se pudo cargar el menú");
          setSidebarMenu([]);
        }
      })
      .finally(() => {
        if (!cancelled) setMenuLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const sidebarMenuFiltrado = React.useMemo(
    () => filtrarMenuSinPerfilUsuario(sidebarMenu),
    [sidebarMenu]
  );

  const getRoutes = () =>
    adminRegisteredRoutes.map((def, key) => (
      <Route
        key={`${def.path}-${key}`}
        path={def.path}
        render={
          def.render
            ? def.render
            : (props) => {
                const Cmp = def.component;
                return <Cmp {...props} />;
              }
        }
      />
    ));

  const isFormFullWidthPage = React.useMemo(() => {
    const path = location.pathname || "";
    return (
      path.includes("/admin/propiedades/ciudad/form") ||
      path.includes("/admin/propiedades/barrio/form") ||
      path.includes("/admin/propiedades/conjunto/form") ||
      path.includes("/admin/propiedades/apartamento/form") ||
      path.includes("/admin/propiedades/apartamentos/carga-masiva") ||
      path.includes("/admin/conjuntos/ciudad/form") ||
      path.includes("/admin/conjuntos/barrio/form") ||
      path.includes("/admin/conjuntos/conjunto/form") ||
      path.includes("/admin/conjuntos/apartamento/form") ||
      path.includes("/admin/parqueaderos/ubicacion/form") ||
      path.includes("/admin/parqueaderos/tipo-cobro/form") ||
      path.includes("/admin/parqueaderos/parqueadero/form") ||
      path.includes("/admin/parqueaderos/carga-masiva") ||
      path.includes("/usuarios/nuevo") ||
      path.includes("/admin/residentes/nuevo") ||
      path.includes("/admin/residentes/form") ||
      path.includes("/admin/permisos/perfil/") ||
      path.startsWith("/admin/gestion-financiera")
    );
  }, [location.pathname]);

  /** Altura mínima en tarjetas de pantallas tipo formulario (ver SCSS `.content-form-min-height`). */
  const isFormMinHeightPage = React.useMemo(() => {
    const path = location.pathname || "";
    const patterns = [
      "/form",
      "/usuarios/nuevo",
      "/permisos/nuevo-menu",
      "/permisos/perfil/",
      "/gestion-financiera",
      "/configurar-reporte",
      "/admin/user",
    ];
    return patterns.some((p) => path.includes(p));
  }, [location.pathname]);

  const isAdminOnlyPath = React.useMemo(() => {
    const path = location.pathname || "";
    return (
      path.startsWith("/admin/configurar-reporte") ||
      path.startsWith("/admin/usuarios") ||
      path.startsWith("/admin/residentes") ||
      path.startsWith("/admin/propiedades") ||
      path.startsWith("/admin/conjuntos") ||
      path.startsWith("/admin/parqueaderos") ||
      path.startsWith("/admin/permisos") ||
      path.startsWith("/admin/perfiles-menu")
      /* Rutas bajo /parqueaderos (ej. /parqueaderos/sorteo) las controla el menú por perfil; no bloquear a residentes aquí */
    );
  }, [location.pathname]);

  const esSuperGlobal = isAdministradorPerfil1();

  const pathNorm = React.useMemo(
    () =>
      (location.pathname || "").split("?")[0].replace(/\/$/, "") || "/admin",
    [location.pathname]
  );

  const residenteTieneBypassEnPath = React.useMemo(
    () =>
      esResidente() &&
      (pathNorm === "/admin/residentes/form" ||
        pathNorm.startsWith("/admin/residentes/form/")),
    [pathNorm]
  );

  const mustRedirectNoAdmin =
    !isAdministrador() && isAdminOnlyPath && !residenteTieneBypassEnPath;

  const rutasPermitidas = React.useMemo(() => {
    const base = MenuService.collectRutasPermitidasDesdeMenu(sidebarMenuFiltrado);
    const m = new Set(base);
    if (esResidente()) {
      m.add("/admin/residentes/form");
    } else {
      m.add("/admin/user");
    }
    return Array.from(m);
  }, [sidebarMenuFiltrado]);

  React.useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.scrollingElement.scrollTop = 0;
    mainPanel.current.scrollTop = 0;
    if (
      window.innerWidth < 993 &&
      document.documentElement.className.indexOf("nav-open") !== -1
    ) {
      document.documentElement.classList.toggle("nav-open");
      const element = document.getElementById("bodyClick");
      element?.parentNode?.removeChild(element);
    }
  }, [location]);

  const renderContenidoPrincipal = () => {
    if (mustRedirectNoAdmin) {
      return (
        <Redirect
          to={{
            pathname: RUTA_SIN_ACCESO,
            state: {
              from: location.pathname,
              razon: "soloAdministradores",
            },
          }}
        />
      );
    }

    if (!esSuperGlobal && menuLoading && !esResidente()) {
      return (
        <Container fluid className="d-flex justify-content-center align-items-center py-5">
          <div className="text-center text-muted">
            <Spinner animation="border" variant="primary" className="mb-2" />
            <div>Validando permisos de menú…</div>
          </div>
        </Container>
      );
    }

    if (!esSuperGlobal && !menuLoading && menuLoadError && !esResidente()) {
      return (
        <Container fluid className="py-4">
          <Card body className="text-warning">{menuLoadError}</Card>
        </Container>
      );
    }

    if (
      !esSuperGlobal &&
      !menuLoading &&
      !menuLoadError &&
      rutasPermitidas.length === 0 &&
      !esResidente()
    ) {
      if (pathNorm !== RUTA_SIN_ACCESO) {
        return (
          <Redirect
            to={{
              pathname: RUTA_SIN_ACCESO,
              state: { razon: "sinMenu" },
            }}
          />
        );
      }
    }

    if (
      !esSuperGlobal &&
      rutasPermitidas.length > 0 &&
      pathNorm !== "/admin" &&
      pathNorm !== RUTA_SIN_ACCESO
    ) {
      if (!MenuService.isRutaPermitida(pathNorm, rutasPermitidas)) {
        return (
          <Redirect
            to={{
              pathname: RUTA_SIN_ACCESO,
              state: {
                from: pathNorm,
                razon: "menu",
                homeAlternativo: MenuService.defaultAdminHomePath(
                  rutasPermitidas,
                  esSuperGlobal,
                  esResidente()
                ),
              },
            }}
          />
        );
      }
    }

    const homeAdmin = MenuService.defaultAdminHomePath(
      rutasPermitidas,
      esSuperGlobal,
      esResidente()
    );

    return (
      <Switch>
        <Route exact path="/admin" render={() => <Redirect to={homeAdmin} />} />
        <Route exact path="/parqueaderos" render={() => <Redirect to={homeAdmin} />} />
        {getRoutes()}
      </Switch>
    );
  };

  return (
    <TableColorProvider>
      <div className="wrapper">
        <Sidebar
          color={color}
          image={hasImage ? image : ""}
          menuItems={sidebarMenuFiltrado}
          menuLoading={menuLoading}
          menuError={menuLoadError}
        />
        <div className="main-panel" ref={mainPanel}>
          <AdminNavbar sidebarMenu={sidebarMenuFiltrado} />
          <div
            className={`content${isFormFullWidthPage ? " content-form-full-width" : ""}${
              isFormMinHeightPage ? " content-form-min-height" : ""
            }`}
          >
            {renderContenidoPrincipal()}
          </div>
          <Footer />
        </div>
      </div>
      <FixedPlugin
        hasImage={hasImage}
        setHasImage={() => setHasImage(!hasImage)}
        color={color}
        setColor={(c) => setColor(c)}
        image={image}
        setImage={(img) => setImage(img)}
      />
    </TableColorProvider>
  );
}

export default Admin;
