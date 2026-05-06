/**
 * Carga masiva de parqueaderos (pantalla completa, no modal).
 */
import React from "react";
import { useHistory } from "react-router-dom";
import { Card, Container, Button } from "react-bootstrap";

import ParqueaderosCargaMasiva from "./ParqueaderosCargaMasiva";

function ParqueaderosCargaMasivaPage() {
  const history = useHistory();
  const volver = () =>
    history.push("/admin/parqueaderos", { openTab: "parqueaderos" });
  const onExito = () =>
    history.push("/admin/parqueaderos", { openTab: "parqueaderos" });

  return (
    <Container fluid>
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <Card.Title as="h4">Carga masiva de parqueaderos</Card.Title>
            <p className="card-category mb-0">Importar desde plantilla Excel</p>
          </div>
          <Button type="button" variant="outline-secondary" onClick={volver}>
            Volver al listado
          </Button>
        </Card.Header>
        <Card.Body>
          <ParqueaderosCargaMasiva onImportSuccess={onExito} />
        </Card.Body>
      </Card>
    </Container>
  );
}

export default ParqueaderosCargaMasivaPage;
