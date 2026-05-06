/**
 * Vista para configurar reportes: base de datos, Excel, Storage, etc.
 * Muestra botones de opción y el formulario del componente activo (pages/reportes/...).
 */
import React, { useState } from "react";
import { Container, Row, Col, Card, Button } from "react-bootstrap";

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

function ConfigurarReporte() {
  const [opcionActiva, setOpcionActiva] = useState("base_datos");
  const ComponenteActivo = OPCIONES.find((o) => o.id === opcionActiva)?.Component;

  return (
    <>
      <Container fluid>
        <Row>
          <Col md="12">
            <Card>
              <Card.Header>
                <Card.Title as="h4">Configurar reporte</Card.Title>
                <p className="card-category">
                  Ingrese el nombre y el script del reporte que desea crear o
                  modificar en REPORTEADOR M.P.
                </p>
              </Card.Header>
              <Card.Body>
                <Row className="mb-4">
                  {OPCIONES.map((opcion) => (
                    <Col key={opcion.id} className="mb-2" xs="12" sm="6" md>
                      <Button
                        type="button"
                        variant={
                          opcionActiva === opcion.id
                            ? "primary"
                            : "outline-primary"
                        }
                        className="btn-fill w-100"
                        onClick={() => setOpcionActiva(opcion.id)}
                      >
                        {opcion.label}
                      </Button>
                    </Col>
                  ))}
                </Row>
                {ComponenteActivo && <ComponenteActivo />}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  );
}

export default ConfigurarReporte;
