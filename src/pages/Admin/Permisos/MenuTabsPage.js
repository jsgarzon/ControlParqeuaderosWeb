import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { Card, Col, Container, Nav, Row } from "react-bootstrap";
import { useTableColor } from "context/TableColorContext";
import { isAdministradorPerfil1 } from "config/auth";
import MenuOpcionesForm from "./MenuOpcionesForm";
import PerfilMenuPermisosPage from "./PerfilMenuPermisosPage";
import PerfilesCrudPage from "./PerfilesCrudPage";

function hexToRgb(hex) {
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function MenuTabsPage() {
  const location = useLocation();
  const { tableColor } = useTableColor();
  const esGlobalSuper = isAdministradorPerfil1();

  const [activeTab, setActiveTab] = useState(() => {
    if (!esGlobalSuper) return "permisos";
    const t = location.state?.openTab;
    if (t === "menu" || t === "permisos" || t === "perfiles") return t;
    return "menu";
  });

  useEffect(() => {
    const tab = location.state?.openTab;
    if (!esGlobalSuper) {
      setActiveTab("permisos");
      return;
    }
    if (tab === "menu" || tab === "permisos" || tab === "perfiles") setActiveTab(tab);
  }, [location.state?.openTab, esGlobalSuper]);

  const tabStyles = useMemo(() => {
    const [r, g, b] = hexToRgb(tableColor || "#D4BB7D");
    const rgba = (a) => `rgba(${r},${g},${b},${a})`;
    const dark = [Math.max(0, r * 0.55), Math.max(0, g * 0.55), Math.max(0, b * 0.55)];
    const darker = [Math.max(0, r * 0.78), Math.max(0, g * 0.78), Math.max(0, b * 0.78)];
    return {
      borderColor: rgba(0.4),
      inactiveBg: rgba(0.08),
      inactiveColor: `rgb(${dark[0]},${dark[1]},${dark[2]})`,
      activeBg: `rgb(${darker[0]},${darker[1]},${darker[2]})`,
      activeColor: "#fff",
      hoverBg: rgba(0.18),
    };
  }, [tableColor]);

  const navLinkStyle = (eventKey) => ({
    border: "none",
    borderBottom: "3px solid transparent",
    borderRadius: "0.25rem 0.25rem 0 0",
    padding: "0.6rem 1.25rem",
    fontWeight: 600,
    fontSize: "0.95rem",
    backgroundColor: activeTab === eventKey ? tabStyles.activeBg : tabStyles.inactiveBg,
    color: activeTab === eventKey ? tabStyles.activeColor : tabStyles.inactiveColor,
    marginRight: "0.25rem",
    cursor: "pointer",
    transition: "background-color 0.2s, color 0.2s, border-color 0.2s",
  });

  const defaultTabKey = esGlobalSuper ? "menu" : "permisos";

  return (
    <Container fluid>
      <style>{`
        .menu-tabs {
          display: flex;
          width: 100%;
          border-bottom: 2px solid ${tabStyles.borderColor};
          margin: 0;
        }
        .menu-tabs .nav-item { flex: 1 1 0; text-align: center; }
        .menu-tabs .nav-link {
          width: 100%;
          border: none;
          border-bottom: 3px solid transparent;
          border-radius: 0.25rem 0.25rem 0 0;
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .menu-tabs .nav-link:hover {
          background-color: ${tabStyles.hoverBg} !important;
          color: ${tabStyles.inactiveColor} !important;
          border-bottom-color: transparent !important;
        }
      `}</style>
      <Row>
        <Col md="12">
          <Card className="card-admin-tabs">
            <Card.Header className="border-0 bg-transparent">
              <Nav
                variant="tabs"
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k || defaultTabKey)}
                className="menu-tabs"
              >
                {esGlobalSuper && (
                  <Nav.Item>
                    <Nav.Link eventKey="menu" style={navLinkStyle("menu")}>
                      Menú
                    </Nav.Link>
                  </Nav.Item>
                )}
                {esGlobalSuper && (
                  <Nav.Item>
                    <Nav.Link eventKey="perfiles" style={navLinkStyle("perfiles")}>
                      Perfiles
                    </Nav.Link>
                  </Nav.Item>
                )}
                <Nav.Item>
                  <Nav.Link eventKey="permisos" style={navLinkStyle("permisos")}>
                    Permisos
                  </Nav.Link>
                </Nav.Item>
              </Nav>
            </Card.Header>
            <Card.Body>
              {activeTab === "menu" && esGlobalSuper ? (
                <MenuOpcionesForm />
              ) : activeTab === "perfiles" && esGlobalSuper ? (
                <PerfilesCrudPage />
              ) : (
                <PerfilMenuPermisosPage showCreateMenu={false} embedded />
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default MenuTabsPage;
