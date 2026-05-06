/**
 * Formulario de configuración de reporte por base de datos.
 * Campos: nombre, módulo, delimitador, base de datos, modo ejecución, conexión y script.
 */
import React, { useState } from "react";
import { Row, Col, Form } from "react-bootstrap";
import {
  AdminCancelButton,
  AdminGuardarButton,
} from "components/AdminFormActions/AdminFormActions";

function BaseDatosConfig() {
  const [nombre, setNombre] = useState("");
  const [modulo, setModulo] = useState("");
  const [delimitador, setDelimitador] = useState("");
  const [baseDeDatos, setBaseDeDatos] = useState("");
  const [modoEjecucion, setModoEjecucion] = useState("");
  const [conexionBaseDatos, setConexionBaseDatos] = useState("");
  const [script, setScript] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: enviar al API (ej. ReportesService.create) y mostrar mensaje
  };

  const handleCancelar = (e) => {
    e.preventDefault();
    setNombre("");
    setModulo("");
    setDelimitador("");
    setBaseDeDatos("");
    setModoEjecucion("");
    setConexionBaseDatos("");
    setScript("");
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Row>
        <Col className="pr-1" md="4">
          <Form.Group>
            <label>Nombre</label>
            <Form.Control
              placeholder="Nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
            <Form.Text className="text-muted">
              Ingrese el nombre del reporte.
            </Form.Text>
          </Form.Group>
        </Col>
        <Col className="px-1" md="4">
          <Form.Group>
            <label>Módulo</label>
            <Form.Control
              as="select"
              value={modulo}
              onChange={(e) => setModulo(e.target.value)}
            >
              <option value="">- Seleccione -</option>
              <option value="1">Módulo 1</option>
              <option value="2">Módulo 2</option>
              <option value="3">Módulo 3</option>
            </Form.Control>
            <Form.Text className="text-muted">
              Seleccione el módulo al que pertenece.
            </Form.Text>
          </Form.Group>
        </Col>
        <Col className="pl-1" md="4">
          <Form.Group>
            <label>Delimitador</label>
            <Form.Control
              as="select"
              value={delimitador}
              onChange={(e) => setDelimitador(e.target.value)}
            >
              <option value="">- Seleccione -</option>
              <option value="coma">Coma (,)</option>
              <option value="punto_coma">Punto y coma (;)</option>
              <option value="tab">Tabulador</option>
              <option value="pipe">Pipe (|)</option>
            </Form.Control>
            <Form.Text className="text-muted">
              Seleccione el delimitador para archivo csv.
            </Form.Text>
          </Form.Group>
        </Col>
      </Row>
      <Row>
        <Col className="pr-1" md="6">
          <Form.Group>
            <label>Base de datos</label>
            <Form.Control
              as="select"
              value={baseDeDatos}
              onChange={(e) => setBaseDeDatos(e.target.value)}
            >
              <option value="">- Seleccione -</option>
              <option value="1">Opción 1</option>
              <option value="2">Opción 2</option>
              <option value="3">Opción 3</option>
            </Form.Control>
          </Form.Group>
        </Col>
        <Col className="pl-1" md="6">
          <Form.Group>
            <label>Modo de ejecución</label>
            <Form.Control
              as="select"
              value={modoEjecucion}
              onChange={(e) => setModoEjecucion(e.target.value)}
            >
              <option value="">- Seleccione -</option>
              <option value="sincrono">Síncrono</option>
              <option value="asincrono">Asíncrono</option>
              <option value="programado">Programado</option>
            </Form.Control>
          </Form.Group>
        </Col>
      </Row>
      <Row>
        <Col md="12">
          <Form.Group>
            <label>Conexión Base de datos</label>
            <Form.Control
              type="text"
              placeholder="Conexión Base de datos"
              value={conexionBaseDatos}
              onChange={(e) => setConexionBaseDatos(e.target.value)}
            />
            <Form.Text className="text-muted">
              Ingrese la cadena o nombre de la conexión a base de datos.
            </Form.Text>
          </Form.Group>
        </Col>
      </Row>
      <Row>
        <Col md="12">
          <Form.Group>
            <label>Script</label>
            <Form.Control
              as="textarea"
              rows={6}
              placeholder="Script"
              value={script}
              onChange={(e) => setScript(e.target.value)}
            />
            <Form.Text className="text-muted">
              Ingrese el script o query del reporte.
            </Form.Text>
          </Form.Group>
        </Col>
      </Row>
      <Row>
        <Col md="12" className="d-flex justify-content-end gap-2">
          <AdminCancelButton onClick={handleCancelar} />
          <AdminGuardarButton type="submit">Guardar</AdminGuardarButton>
        </Col>
      </Row>
    </Form>
  );
}

export default BaseDatosConfig;
