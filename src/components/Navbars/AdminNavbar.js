/**
 * Barra superior del panel de administración.
 * Incluye título de la vista actual, menús y botón de cerrar sesión (limpia token y redirige a login).
 */
import React, { useEffect, useState } from "react";
import { useLocation, useHistory } from "react-router-dom";
import { Navbar, Container, Nav, Dropdown, Button, Form } from "react-bootstrap";

import {
  clearSession,
  esSuperadminMarcadoEnCuenta,
  getConjuntoAlcance,
  getSuperadminAlcanceConjunto,
  setSuperadminAlcanceConjunto,
  getUsuario,
  esResidente,
} from "config/auth";
import * as ConjuntosService from "services/ConjuntosService";
import * as UsuarioConjuntosService from "services/UsuarioConjuntosService";
import { useTableColor } from "context/TableColorContext";

const COLORES_TABLA = [
  { hex: "#D4BB7D", nombre: "Amarillo" },
  { hex: "#004085", nombre: "Azul" },
  { hex: "#28a745", nombre: "Verde" },
  { hex: "#6f42c1", nombre: "Morado" },
  { hex: "#dc3545", nombre: "Rojo" },
  { hex: "#fd7e14", nombre: "Naranja" },
];

function findBrandTitle(pathname, menuNodes) {
  if (!Array.isArray(menuNodes) || !menuNodes.length) return null;
  let best = null;
  let bestLen = -1;
  const consider = (ruta, nombre) => {
    if (!ruta || !nombre) return;
    if (pathname === ruta || pathname.startsWith(`${ruta}/`)) {
      if (ruta.length > bestLen) {
        bestLen = ruta.length;
        best = nombre;
      }
    }
  };
  for (const n of menuNodes) {
    if (n.hijos?.length) {
      for (const h of n.hijos) consider(h.ruta, h.nombre);
    } else {
      consider(n.ruta, n.nombre);
    }
  }
  return best;
}

function getDatosUsuarioNavbar() {
  const u = getUsuario();
  const conj = getConjuntoAlcance();
  const esRes = esResidente();
  const nombreCompleto = [u?.nombres ?? u?.Nombres, u?.apellidos ?? u?.Apellidos]
    .filter(Boolean)
    .join(" ")
    .trim();
  const displayName =
    nombreCompleto ||
    u?.nombre ||
    u?.Nombre ||
    u?.nombreUsuario ||
    u?.NombreUsuario ||
    "Usuario";
  const login =
    u?.email ??
    u?.Email ??
    u?.nombreUsuario ??
    u?.NombreUsuario ??
    "";
  const perfil =
    conj?.nombrePerfil ??
    conj?.NombrePerfil ??
    u?.nombrePerfil ??
    u?.NombrePerfil ??
    "";
  const conjunto =
    conj?.nombreConjunto ?? conj?.NombreConjunto ?? "";
  const contexto = [conjunto, perfil].filter(Boolean).join(" · ");
  return {
    displayName,
    login,
    contexto,
    esRes,
    rutaPerfil: esRes ? "/admin/residentes/form" : "/admin/user",
    etiquetaPerfil: esRes ? "Mis datos" : "Mi perfil",
  };
}

function Header({ sidebarMenu }) {
  const location = useLocation();
  const history = useHistory();
  const { tableColor, setTableColor } = useTableColor();
  const [conjuntosNavbar, setConjuntosNavbar] = useState([]);
  /** Solo cuenta con superadmin=true (o JWT); no legado perfil 1. */
  const muestraSelectorAlcanceSuperadmin = esSuperadminMarcadoEnCuenta();
  const alcanceSuper = getSuperadminAlcanceConjunto();
  const valorSelectAlcance =
    alcanceSuper?.idConjunto != null
      ? String(alcanceSuper.idConjunto ?? alcanceSuper.IdConjunto)
      : "";

  useEffect(() => {
    if (!muestraSelectorAlcanceSuperadmin) return;
    let cancelled = false;
    ConjuntosService.getAll()
      .then((data) => {
        if (!cancelled) setConjuntosNavbar(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setConjuntosNavbar([]);
      });
    return () => {
      cancelled = true;
    };
  }, [muestraSelectorAlcanceSuperadmin]);

  const onCambiarAlcanceSuper = async (e) => {
    const v = e.target.value;
    if (!v) {
      setSuperadminAlcanceConjunto(null);
    } else {
      const c = conjuntosNavbar.find(
        (x) => String(x.idConjunto ?? x.IdConjunto ?? x.id) === v
      );
      const nombre =
        c?.nombreConjunto ?? c?.NombreConjunto ?? c?.nombre ?? c?.Nombre ?? `Conjunto ${v}`;
      const u = getUsuario();
      const idU = u?.idUsuario ?? u?.id;
      let idPerfil;
      let nombrePerfil = "Administrador";
      if (idU) {
        try {
          const filas = await UsuarioConjuntosService.getByUsuario(idU);
          const row = (Array.isArray(filas) ? filas : []).find(
            (r) => String(r.idConjunto ?? r.IdConjunto) === String(v)
          );
          if (row) {
            idPerfil = row.idPerfil ?? row.IdPerfil;
            nombrePerfil =
              row.nombrePerfil ??
              row.NombrePerfil ??
              nombrePerfil;
          }
        } catch (_) {
          /* el API puede resolver perfil en servidor si falta */
        }
      }
      setSuperadminAlcanceConjunto({
        idConjunto: Number(v),
        nombreConjunto: nombre,
        ...(idPerfil != null && idPerfil !== ""
          ? { idPerfil: Number(idPerfil), nombrePerfil }
          : {}),
      });
    }
    window.location.reload();
  };

  const handleCerrarSesion = (e) => {
    e.preventDefault();
    clearSession(true);
  };

  const mobileSidebarToggle = (e) => {
    e.preventDefault();
    document.documentElement.classList.toggle("nav-open");
    var node = document.createElement("div");
    node.id = "bodyClick";
    node.onclick = function () {
      this.parentElement.removeChild(this);
      document.documentElement.classList.toggle("nav-open");
    };
    document.body.appendChild(node);
  };

  const conjuntoContexto = !muestraSelectorAlcanceSuperadmin ? getConjuntoAlcance() : null;
  const nombreConjuntoSesion = conjuntoContexto?.nombreConjunto || conjuntoContexto?.NombreConjunto || "";
  const nombrePerfilConjuntoSesion =
    conjuntoContexto?.nombrePerfil || conjuntoContexto?.NombrePerfil || "";
  const etiquetaSesionContexto = [nombreConjuntoSesion, nombrePerfilConjuntoSesion]
    .filter(Boolean)
    .join(" · ");

  const getBrandText = () => {
    const pathname = location.pathname || "";
    const fromMenu = findBrandTitle(pathname, sidebarMenu);
    if (fromMenu) return fromMenu;
    return "Brand";
  };

  const datosUsuario = getDatosUsuarioNavbar();

  const irPerfil = (e) => {
    e.preventDefault();
    history.push(datosUsuario.rutaPerfil);
  };

  return (
    <>
      <style>{`
        .navbar-usuario-dropdown .dropdown-menu {
          right: 0 !important;
          left: auto !important;
        }
        .navbar-usuario-dropdown .dropdown-item .nc-icon.nc-circle-09 {
          position: relative;
          top: -3px;
        }
      `}</style>
    <Navbar bg="light" expand="lg">
      <Container fluid>
        <div className="d-flex justify-content-center align-items-center ml-2 ml-lg-0">
          <Button
            variant="dark"
            className="d-lg-none btn-fill d-flex justify-content-center align-items-center rounded-circle p-2"
            onClick={mobileSidebarToggle}
          >
            <i className="fas fa-ellipsis-v"></i>
          </Button>
          <Navbar.Brand
            href="#home"
            onClick={(e) => e.preventDefault()}
            className="mr-2 d-flex align-items-center flex-wrap"
          >
            <span>{getBrandText()}</span>
            {muestraSelectorAlcanceSuperadmin ? (
              <Form.Group className="mb-0 ml-2 d-inline-flex align-items-center flex-wrap">
                <Form.Label className="mb-0 small text-muted mr-2">Conjunto</Form.Label>
                <Form.Control
                  as="select"
                  size="sm"
                  className="d-inline-block w-auto"
                  style={{ minWidth: "12rem" }}
                  value={valorSelectAlcance}
                  onChange={onCambiarAlcanceSuper}
                  aria-label="Alcance de conjunto"
                >
                  <option value="">Global (sin filtro de conjunto)</option>
                  {conjuntosNavbar.map((c) => {
                    const cid = c.idConjunto ?? c.IdConjunto ?? c.id;
                    const cn = c.nombreConjunto ?? c.NombreConjunto ?? c.nombre ?? "";
                    return (
                      <option key={String(cid)} value={String(cid)}>
                        {cn}
                      </option>
                    );
                  })}
                </Form.Control>
              </Form.Group>
            ) : etiquetaSesionContexto ? (
              <span className="text-muted font-weight-normal small ml-2">
                · {etiquetaSesionContexto}
              </span>
            ) : null}
          </Navbar.Brand>
        </div>
        <Navbar.Toggle aria-controls="basic-navbar-nav" className="mr-2">
          <span className="navbar-toggler-bar burger-lines"></span>
          <span className="navbar-toggler-bar burger-lines"></span>
          <span className="navbar-toggler-bar burger-lines"></span>
        </Navbar.Toggle>
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="nav mr-auto" navbar>
            <Dropdown as={Nav.Item}>
              <Dropdown.Toggle
                as={Nav.Link}
                id="dropdown-color-tabla"
                className="m-0"
                style={{ cursor: "pointer" }}
              >
                <i className="nc-icon nc-palette"></i>
                <span className="d-lg-none ml-1">Color tabla</span>
              </Dropdown.Toggle>
              <Dropdown.Menu alignRight className="p-3">
                <div className="mb-2 small text-muted">Color de la tabla Usuarios</div>
                <div className="d-flex flex-wrap mb-2" style={{ gap: "0.5rem" }}>
                  {COLORES_TABLA.map(({ hex, nombre }) => (
                    <button
                      key={hex}
                      type="button"
                      className="btn rounded-circle p-0 border shadow-sm"
                      style={{
                        width: 28,
                        height: 28,
                        backgroundColor: hex,
                        borderColor: tableColor === hex ? "#333" : "#dee2e6",
                        borderWidth: tableColor === hex ? 2 : 1,
                      }}
                      onClick={() => setTableColor(hex)}
                      title={nombre}
                      aria-label={nombre}
                    />
                  ))}
                </div>
                <div className="d-flex align-items-center" style={{ gap: "0.5rem" }}>
                  <label className="small text-muted mb-0">Personalizado:</label>
                  <input
                    type="color"
                    value={tableColor}
                    onChange={(e) => setTableColor(e.target.value)}
                    style={{ width: 32, height: 28, cursor: "pointer", border: "none", padding: 0 }}
                    aria-label="Elegir color"
                  />
                  <span className="small text-muted">{tableColor}</span>
                </div>
              </Dropdown.Menu>
            </Dropdown>
            <Dropdown as={Nav.Item}>
              <Dropdown.Toggle
                as={Nav.Link}
                data-toggle="dropdown"
                id="dropdown-67443507"
                variant="default"
                className="m-0"
              >
                <i className="nc-icon nc-planet"></i>
                <span className="notification">5</span>
                <span className="d-lg-none ml-1">Notification</span>
              </Dropdown.Toggle>
              <Dropdown.Menu>
                <Dropdown.Item
                  href="#pablo"
                  onClick={(e) => e.preventDefault()}
                >
                  Notification 1
                </Dropdown.Item>
                <Dropdown.Item
                  href="#pablo"
                  onClick={(e) => e.preventDefault()}
                >
                  Notification 2
                </Dropdown.Item>
                <Dropdown.Item
                  href="#pablo"
                  onClick={(e) => e.preventDefault()}
                >
                  Notification 3
                </Dropdown.Item>
                <Dropdown.Item
                  href="#pablo"
                  onClick={(e) => e.preventDefault()}
                >
                  Notification 4
                </Dropdown.Item>
                <Dropdown.Item
                  href="#pablo"
                  onClick={(e) => e.preventDefault()}
                >
                  Another notification
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
            <Nav.Item>
              <Nav.Link
                className="m-0"
                href="#pablo"
                onClick={(e) => e.preventDefault()}
              >
                <i className="nc-icon nc-zoom-split"></i>
                <span className="d-lg-block"> Search</span>
              </Nav.Link>
            </Nav.Item>
          </Nav>
          <Nav className="ml-auto" navbar>
            <Dropdown as={Nav.Item} align="end" className="navbar-usuario-dropdown">
              <Dropdown.Toggle
                as={Nav.Link}
                id="navbar-usuario-menu"
                className="m-0 d-flex align-items-center"
                title="Menú de cuenta"
                aria-label="Menú de cuenta y acciones"
              >
                <i className="fas fa-ellipsis-v" aria-hidden />
                <span className="d-lg-none ml-1">Cuenta</span>
              </Dropdown.Toggle>
              <Dropdown.Menu align="end" className="py-0" style={{ minWidth: "17rem" }}>
                <div className="px-3 py-3 d-flex align-items-start border-bottom">
                  <i
                    className="nc-icon nc-circle-09 text-muted mr-2 mt-1"
                    style={{ fontSize: "1.35rem" }}
                    aria-hidden
                  />
                  <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    <div className="font-weight-bold">{datosUsuario.displayName}</div>
                    {datosUsuario.login ? (
                      <div className="small text-muted">{datosUsuario.login}</div>
                    ) : null}
                    {datosUsuario.contexto ? (
                      <div className="small text-muted">{datosUsuario.contexto}</div>
                    ) : null}
                  </div>
                </div>
                <Dropdown.Item href="#" onClick={irPerfil} className="d-flex align-items-center">
                  <i className="nc-icon nc-circle-09 mr-2" aria-hidden />
                  {datosUsuario.etiquetaPerfil}
                </Dropdown.Item>
                <Dropdown.Divider className="my-0" />
                <Dropdown.Item href="#" onClick={handleCerrarSesion}>
                  <i className="fas fa-sign-out-alt mr-2" aria-hidden />
                  Cerrar sesión
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
    </>
  );
}

export default Header;
