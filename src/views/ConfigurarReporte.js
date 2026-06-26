/**
 * Vista para configurar reportes: base de datos, Excel, Storage, etc.
 * Muestra pestañas de opción y el formulario del componente activo (pages/reportes/...).
 */
import React, { useMemo, useState } from "react";
import { Container, Row, Col, Card, Nav } from "react-bootstrap";

import { useTableColor } from "context/TableColorContext";
import BaseDatosConfig from "pages/reportes/bdConfig/BaseDatosConfig";
import ExcelConfig from "pages/reportes/excelConfig/ExcelConfig";
import StorageConfig from "pages/reportes/storageConfig/StorageConfig";
import Boton4Config from "pages/reportes/boton4Config/Boton4Config";
import Boton5Config from "pages/reportes/boton5Config/Boton5Config";

const OPCIONES = [
  { id: "base_datos", label: "Base de datos", Component: BaseDatosConfig },
  { id: "excel", label: "Excel", Component: ExcelConfig },
  { id: "storage", label: "Storage", Component: StorageConfig },
  { id: "boton4", label: "Botón 4", Component: Boton4Config },
  { id: "boton5", label: "Botón 5", Component: Boton5Config },
];

function hexToRgb(hex) {
  const m = hex.replace(/^#/, "").match(/^([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})([0-9A-Fa-f]{2})$/);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [212, 187, 125];
}

function ConfigurarReporte() {
  const [opcionActiva, setOpcionActiva] = useState("base_datos");
  const { tableColor } = useTableColor();
  const opcionSeleccionada = OPCIONES.find((o) => o.id === opcionActiva);
  const ComponenteActivo = opcionSeleccionada?.Component;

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
    backgroundColor: opcionActiva === eventKey ? tabStyles.activeBg : tabStyles.inactiveBg,
    color: opcionActiva === eventKey ? tabStyles.activeColor : tabStyles.inactiveColor,
    marginRight: "0.25rem",
    cursor: "pointer",
    transition: "background-color 0.2s, color 0.2s, border-color 0.2s",
  });

  return (
    <Container fluid>
      <style>{`
        .configurar-reporte-tabs {
          display: flex;
          width: 100%;
          border-bottom: 2px solid ${tabStyles.borderColor};
          padding-bottom: 0;
          margin: 0;
        }
        .configurar-reporte-tabs .nav-item {
          flex: 1 1 0;
          text-align: center;
        }
        .configurar-reporte-tabs .nav-link {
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
        .configurar-reporte-tabs .nav-link:hover {
          background-color: ${tabStyles.hoverBg} !important;
          color: ${tabStyles.inactiveColor} !important;
          border-bottom-color: transparent !important;
        }
        .configurar-reporte-tabs .nav-link.active {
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
                activeKey={opcionActiva}
                onSelect={(k) => setOpcionActiva(k || "base_datos")}
                className="configurar-reporte-tabs"
              >
                {OPCIONES.map((opcion) => (
                  <Nav.Item key={opcion.id}>
                    <Nav.Link eventKey={opcion.id} style={navLinkStyle(opcion.id)}>
                      {opcion.label}
                    </Nav.Link>
                  </Nav.Item>
                ))}
              </Nav>
            </Card.Header>
            <Card.Body>
              <Card>
                <Card.Header>
                  <Card.Title as="h4">Configurar reporte</Card.Title>
                  <p className="card-category mb-0">
                    Ingrese el nombre y el script del reporte que desea crear o modificar en
                    REPORTEADOR M.P.
                  </p>
                </Card.Header>
                <Card.Body>
                  {ComponenteActivo && <ComponenteActivo />}
                </Card.Body>
              </Card>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default ConfigurarReporte;
