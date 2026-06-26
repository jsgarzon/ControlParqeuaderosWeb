import React from "react";
import { Col, Form, Row } from "react-bootstrap";

export default function SorteoSelector({
  convocatorias,
  value,
  onChange,
  disabled,
  label = "Sorteo",
  colMd = 4,
}) {
  return (
    <div className="sorteo-selector-wrap px-3">
      <Row className="mx-0">
        <Col md={colMd} xs={12} className="px-0">
          <Form.Group className="mb-3">
            <Form.Label>{label}</Form.Label>
            <Form.Control
              as="select"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              disabled={disabled || (convocatorias.length <= 1 && Boolean(value))}
            >
              <option value="">Seleccione…</option>
              {convocatorias.map((c) => (
                <option key={c.idSorteoConvocatoria} value={c.idSorteoConvocatoria}>
                  #{c.numeroSorteo} — {c.nombre} ({c.estadoNombre || c.estado})
                </option>
              ))}
            </Form.Control>
          </Form.Group>
        </Col>
      </Row>
    </div>
  );
}
