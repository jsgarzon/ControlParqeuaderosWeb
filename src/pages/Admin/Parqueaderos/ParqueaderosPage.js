import React, { useState, useMemo, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Container, Row, Col, Card, Nav } from "react-bootstrap";

import { useTableColor } from "context/TableColorContext";
import ParqueaderosForm from "./Parqueadero/ParqueaderosForm";
import TipoCobroForm from "./Pago/TipoCobroForm";
import UbicacionForm from "./Ubicacion/UbicacionForm";
import SorteoAdminPage from "./SorteoAdminPage";

function hexToRgb(hex) {
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function ParqueaderosPage() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(
    location.state?.openTab === "tipo-cobro"
      ? "tipo-cobro"
      : location.state?.openTab === "ubicacion"
      ? "ubicacion"
      : location.state?.openTab === "sorteo-admin"
      ? "sorteo-admin"
      : "parqueaderos"
  );
  const { tableColor } = useTableColor();

  useEffect(() => {
    const tab = location.state?.openTab;
    if (
      tab === "parqueaderos" ||
      tab === "tipo-cobro" ||
      tab === "ubicacion" ||
      tab === "sorteo-admin"
    ) {
      setActiveTab(tab);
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
    if (activeTab === "parqueaderos") return <ParqueaderosForm />;
    if (activeTab === "tipo-cobro") return <TipoCobroForm />;
    if (activeTab === "ubicacion") return <UbicacionForm />;
    if (activeTab === "sorteo-admin") return <SorteoAdminPage />;
    return <ParqueaderosForm />;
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
        .parqueaderos-tabs {
          display: flex;
          width: 100%;
          border-bottom: 2px solid ${tabStyles.borderColor};
          padding-bottom: 0;
          margin: 0;
        }
        .parqueaderos-tabs .nav-item {
          flex: 1 1 0;
          text-align: center;
        }
        .parqueaderos-tabs .nav-link {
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
        .parqueaderos-tabs .nav-link:hover {
          background-color: ${tabStyles.hoverBg} !important;
          color: ${tabStyles.inactiveColor} !important;
          border-bottom-color: transparent !important;
        }
        .parqueaderos-tabs .nav-link.active {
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
                onSelect={(k) => setActiveTab(k || "parqueaderos")}
                className="parqueaderos-tabs"
              >
                <Nav.Item>
                  <Nav.Link
                    eventKey="parqueaderos"
                    style={navLinkStyle("parqueaderos")}
                  >
                    Parqueaderos
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link
                    eventKey="tipo-cobro"
                    style={navLinkStyle("tipo-cobro")}
                  >
                    Pago
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link
                    eventKey="ubicacion"
                    style={navLinkStyle("ubicacion")}
                  >
                    Ubicación
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link
                    eventKey="sorteo-admin"
                    style={navLinkStyle("sorteo-admin")}
                  >
                    Sorteo admin
                  </Nav.Link>
                </Nav.Item>
              </Nav>
            </Card.Header>
            <Card.Body>{renderContent()}</Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default ParqueaderosPage;
