/**
 * Carga masiva de apartamentos (pantalla completa, no modal).
 */
import React from "react";
import { useHistory } from "react-router-dom";
import { Card, Container, Button } from "react-bootstrap";

import ApartamentosCargaMasiva from "./ApartamentosCargaMasiva";

function ApartamentosCargaMasivaPage() {
  const history = useHistory();
  const volver = () =>
    history.push("/admin/propiedades", { openTab: "apartamentos" });
  const onExito = () =>
    history.push("/admin/propiedades", { openTab: "apartamentos" });

  return (
    <Container fluid>
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <Card.Title as="h4">Carga masiva de apartamentos</Card.Title>
            <p className="card-category mb-0">Importar desde plantilla Excel</p>
          </div>
          <Button type="button" variant="outline-secondary" onClick={volver}>
            Volver al listado
          </Button>
        </Card.Header>
        <Card.Body>
          <ApartamentosCargaMasiva onImportSuccess={onExito} />
        </Card.Body>
      </Card>
    </Container>
  );
}

export default ApartamentosCargaMasivaPage;
