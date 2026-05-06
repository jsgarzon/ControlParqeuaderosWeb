/**
 * Menú lateral del panel admin. Datos desde GET /api/Menu/sidebar (tabla menu_items).
 * La visibilidad por rol la define el API (perfil_menu + super admin = todo).
 */
import React, { useState, useEffect, useMemo } from "react";
import { useLocation, NavLink } from "react-router-dom";

import { Nav, Collapse } from "react-bootstrap";

function pathMatchesRoute(pathname, ruta) {
  if (!ruta) return false;
  return pathname === ruta || pathname.startsWith(`${ruta}/`);
}

/** Rutas de todos los ítems del menú (planas). */
function flattenMenuRoutes(items) {
  const routes = [];
  for (const node of items) {
    if (node.esGrupo && node.hijos?.length) {
      for (const h of node.hijos) {
        if (h.ruta) routes.push(h.ruta);
      }
    } else if (node.ruta) {
      routes.push(node.ruta);
    }
  }
  return routes;
}

/**
 * Si varias rutas del menú coinciden (p. ej. /admin/residentes y /admin/residentes/form),
 * solo debe activarse la más larga. Evita marcar «Residentes» (admin) y «Residente» (portal) a la vez.
 */
function bestMatchingRouteSet(pathname, allRoutes) {
  const normalized = pathname.replace(/\/$/, "") || "/";
  const matching = allRoutes.filter((r) => pathMatchesRoute(normalized, r));
  if (matching.length === 0) return new Set();
  const maxLen = Math.max(...matching.map((r) => r.length));
  return new Set(matching.filter((r) => r.length === maxLen));
}

function Sidebar({ color, image, menuItems, menuLoading, menuError }) {
  const location = useLocation();
  const [openCollapseId, setOpenCollapseId] = useState(null);
  const items = Array.isArray(menuItems) ? menuItems : [];

  const pathnameNorm = (location.pathname || "").replace(/\/$/, "") || "/";
  const allMenuRoutes = useMemo(() => flattenMenuRoutes(items), [items]);
  const activeRouteSet = useMemo(
    () => bestMatchingRouteSet(pathnameNorm, allMenuRoutes),
    [pathnameNorm, allMenuRoutes]
  );

  useEffect(() => {
    let found = null;
    for (const node of items) {
      if (!node.esGrupo || !node.hijos?.length) continue;
      const match = node.hijos.some((v) => v.ruta && activeRouteSet.has(v.ruta));
      if (match) {
        found = node.idMenu;
        break;
      }
    }
    setOpenCollapseId(found);
  }, [pathnameNorm, items, activeRouteSet]);

  const toggleCollapse = (idMenu) => {
    setOpenCollapseId((prev) => (prev === idMenu ? null : idMenu));
  };

  const activeRoute = (ruta) => (ruta && activeRouteSet.has(ruta) ? "active" : "");

  return (
    <div className="sidebar" data-image={image} data-color={color}>
      <div
        className="sidebar-background"
        style={{
          backgroundImage: "url(" + image + ")",
        }}
      />
      <div className="sidebar-wrapper">
        <div className="logo d-flex align-items-center justify-content-start">
          <a
            href="https://www.creative-tim.com?ref=lbd-sidebar"
            className="simple-text logo-mini mx-1"
          >
            <div className="logo-img">
              <img src={require("assets/img/reactlogo.png")} alt="..." />
            </div>
          </a>
          <a className="simple-text" href="#">
            UrbanControl
          </a>
        </div>
        {menuLoading && items.length === 0 && !menuError && (
          <div className="px-3 py-2 small text-muted">Cargando menú…</div>
        )}
        {menuError && (
          <div className="px-3 py-2 small text-warning">{menuError}</div>
        )}
        <Nav>
          {items.map((node) => {
            if (node.esGrupo && node.hijos?.length) {
              const isOpen = openCollapseId === node.idMenu;
              return (
                <li key={node.idMenu} className={isOpen ? "collapse-parent open" : "collapse-parent"}>
                  <a
                    className={"nav-link " + (isOpen ? "active" : "") + " cursor-pointer"}
                    onClick={(e) => {
                      e.preventDefault();
                      toggleCollapse(node.idMenu);
                    }}
                    aria-expanded={isOpen}
                    style={{ cursor: "pointer" }}
                    href="#"
                  >
                    {node.icono ? <i className={node.icono} /> : null}
                    <p>
                      {node.nombre}
                      <b
                        className="caret"
                        style={{
                          marginLeft: "auto",
                          transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                          transition: "transform 0.2s ease",
                          display: "inline-block",
                        }}
                      />
                    </p>
                  </a>
                  <Collapse in={isOpen}>
                    <div>
                      <ul className="nav pl-4">
                        {node.hijos.map((view) => (
                          <li
                            className={activeRoute(view.ruta)}
                            key={view.idMenu}
                          >
                            <NavLink
                              to={view.ruta || "#"}
                              className="nav-link"
                              activeClassName="active"
                              isActive={() => !!view.ruta && activeRouteSet.has(view.ruta)}
                            >
                              {view.icono ? (
                                <i className={view.icono + " mr-2"} />
                              ) : null}
                              <span className="sidebar-normal">{view.nombre}</span>
                            </NavLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Collapse>
                </li>
              );
            }

            if (!node.ruta) return null;

            return (
              <li className={activeRoute(node.ruta)} key={node.idMenu}>
                <NavLink
                  to={node.ruta}
                  className="nav-link"
                  activeClassName="active"
                  isActive={() => !!node.ruta && activeRouteSet.has(node.ruta)}
                >
                  {node.icono ? <i className={node.icono} /> : null}
                  <p>{node.nombre}</p>
                </NavLink>
              </li>
            );
          })}
        </Nav>
      </div>
    </div>
  );
}

export default Sidebar;
