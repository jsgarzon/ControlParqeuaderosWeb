import React, { useState, useMemo, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Container, Row, Col, Card, Nav } from "react-bootstrap";

import { useTableColor } from "context/TableColorContext";
import { isAdministradorPerfil1 } from "config/auth";
import ConjuntoForm from "./Conjunto/ConjuntoForm";
import BarriosForm from "./Barrios/BarriosForm";
import CiudadForm from "./Ciudad/CiudadForm";
import ApartamentosForm from "./Apartamentos/ApartamentosForm";

function normalizeTab(tab, esSuperAdmin) {
  if (!esSuperAdmin && (tab === "barrios" || tab === "ciudad")) return "conjunto";
  if (tab === "ciudad" || tab === "conjunto" || tab === "barrios" || tab === "apartamentos")
    return tab;
  return "apartamentos";
}

function hexToRgb(hex) {
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function PropiedadesPage() {
  const location = useLocation();
  const esSuperAdmin = isAdministradorPerfil1();
  const [activeTab, setActiveTab] = useState(() =>
    normalizeTab(location.state?.openTab, esSuperAdmin)
  );
  const { tableColor } = useTableColor();

  useEffect(() => {
    const tab = location.state?.openTab;
    if (tab === "ciudad" || tab === "barrios" || tab === "conjunto" || tab === "apartamentos") {
      setActiveTab(normalizeTab(tab, isAdministradorPerfil1()));
    }
  }, [location.state?.openTab]);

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

  const renderContent = () => {
    if (activeTab === "apartamentos") return <ApartamentosForm />;
    if (activeTab === "conjunto") return <ConjuntoForm />;
    if (activeTab === "barrios") return <BarriosForm />;
    if (activeTab === "ciudad") return <CiudadForm />;
    return <ApartamentosForm />;
  };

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

  return (
    <Container fluid>
      <style>{`
        .propiedades-tabs {
          display: flex;
          width: 100%;
          border-bottom: 2px solid ${tabStyles.borderColor};
          padding-bottom: 0;
          margin: 0;
        }
        .propiedades-tabs .nav-item {
          flex: 1 1 0;
          text-align: center;
        }
        .propiedades-tabs .nav-link {
          width: 100%;
          border: none;
          border-bottom: 3px solid transparent;
          border-radius: 0.25rem 0.25rem 0 0;
          padding: 0.6rem 1.25rem;
          font-weight: 600;
          font-size: 0.95rem;
          margin-right: 0;
          cursor: pointer;
          transition: background-color 0.2s, color 0.2s, border-color 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .propiedades-tabs .nav-link:hover {
          background-color: ${tabStyles.hoverBg} !important;
          color: ${tabStyles.inactiveColor} !important;
          border-bottom-color: transparent !important;
        }
        .propiedades-tabs .nav-link.active {
          background-color: ${tabStyles.activeBg} !important;
          color: ${tabStyles.activeColor} !important;
          border-bottom-color: ${tabStyles.activeBg} !important;
        }
      `}</style>
      <Row>
        <Col md="12">
          <Card className="card-admin-tabs">
            <Card.Header className="border-0 bg-transparent">
              <Nav
                variant="tabs"
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k || "apartamentos")}
                className="propiedades-tabs"
              >
                <Nav.Item>
                  <Nav.Link
                    eventKey="apartamentos"
                    style={navLinkStyle("apartamentos")}
                  >
                    Apartamentos
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link
                    eventKey="conjunto"
                    style={navLinkStyle("conjunto")}
                  >
                    Conjunto
                  </Nav.Link>
                </Nav.Item>
                {esSuperAdmin && (
                  <Nav.Item>
                    <Nav.Link
                      eventKey="barrios"
                      style={navLinkStyle("barrios")}
                    >
                      Barrios
                    </Nav.Link>
                  </Nav.Item>
                )}
                {esSuperAdmin && (
                  <Nav.Item>
                    <Nav.Link
                      eventKey="ciudad"
                      style={navLinkStyle("ciudad")}
                    >
                      Ciudad
                    </Nav.Link>
                  </Nav.Item>
                )}
              </Nav>
            </Card.Header>
            <Card.Body>{renderContent()}</Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default PropiedadesPage;

