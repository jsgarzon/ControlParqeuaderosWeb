/**
 * Carga masiva parqueaderos — conjunto desde sesión (API).
 */
import React, { useMemo, useState } from "react";
import {
  Row,
  Col,
  Button,
  Form,
  Alert,
  Table,
  Spinner,
  Card,
} from "react-bootstrap";
import * as ParqueaderosService from "services/ParqueaderosService";
import { getButtonStyle, useTableColor } from "context/TableColorContext";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import "pages/Admin/Usuarios/usuarios-tabla.css";

const INPUT_ID = "pq-masiva-xlsx";

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** @param {{ onImportSuccess?: () => void }} props */
export default function ParqueaderosCargaMasiva({ onImportSuccess }) {
  const { tableColor } = useTableColor();
  const buttonStyle = getButtonStyle(tableColor);
  const [archivo, setArchivo] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [resultado, setResultado] = useState(null);

  const theadStyle = useMemo(
    () => ({
      backgroundColor: `${tableColor}22`,
      color: "#333",
      fontSize: "12px",
      fontWeight: 600,
    }),
    [tableColor]
  );

  const handleDescargarPlantilla = () => {
    setError(null);
    setDownloading(true);
    ParqueaderosService.downloadPlantillaXlsxBlob()
      .then((blob) => triggerDownload(blob, "plantilla_parqueaderos.xlsx"))
      .catch((err) => setError(err.message || "Error al descargar plantilla"))
      .finally(() => setDownloading(false));
  };

  const handleProcesar = (e) => {
    e.preventDefault();
    if (!archivo?.name?.toLowerCase().endsWith(".xlsx")) {
      setError("Seleccione un archivo .xlsx");
      return;
    }
    setError(null);
    setResultado(null);
    setUploading(true);
    ParqueaderosService.uploadCargaMasiva(archivo)
      .then((data) => {
        setResultado(data);
        const ins = data?.insertados ?? data?.Insertados ?? 0;
        if (ins > 0 && typeof onImportSuccess === "function") onImportSuccess();
      })
      .catch((err) => setError(err.message || "Error al procesar el archivo"))
      .finally(() => setUploading(false));
  };

  const filasLog = Array.isArray(resultado?.detalle)
    ? resultado.detalle
    : Array.isArray(resultado?.Detalle)
      ? resultado.Detalle
      : [];

  return (
    <>
      <style>{`
        .btn-masiva-pq:hover, .btn-masiva-pq:focus { filter: brightness(0.92); }
      `}</style>
      <ApiErrorModal message={error} onClose={() => setError(null)} />
      <Card className="border-0 shadow-none bg-transparent">
        <Card.Body className="px-0 pb-0 pt-0">
          <p className="text-muted small mb-3">
            Validación conjunta (como residentes): errores o duplicados de número en el conjunto
            impiden guardar el lote. Conjunto = sesión actual.
          </p>
          <Alert variant="info" className="small mb-4 py-2">
            Sin columna IdConjunto. Opcional: Estado (vacío = DISPONIBLE), IdUbicacion del mismo conjunto.
          </Alert>
          <Row className="mb-3">
            <Col md="6">
              <Button
                type="button"
                variant="primary"
                className="btn-fill btn-masiva-pq"
                disabled={downloading}
                style={{
                  backgroundColor: buttonStyle.backgroundColor,
                  borderColor: buttonStyle.borderColor,
                  color: buttonStyle.color,
                }}
                onClick={handleDescargarPlantilla}
              >
                {downloading ? "Descargando…" : "Descargar plantilla Excel"}
              </Button>
            </Col>
          </Row>
          <Form onSubmit={handleProcesar}>
            <Row>
              <Col md="8">
                <Form.Control
                  id={INPUT_ID}
                  type="file"
                  className="d-none"
                  accept=".xlsx"
                  onChange={(ev) => setArchivo(ev.target.files?.[0] ?? null)}
                />
                <Button
                  as="label"
                  htmlFor={INPUT_ID}
                  variant="primary"
                  className="btn-fill btn-masiva-pq"
                  style={{
                    cursor: "pointer",
                    backgroundColor: buttonStyle.backgroundColor,
                    borderColor: buttonStyle.borderColor,
                    color: buttonStyle.color,
                  }}
                >
                  {archivo ? "Cambiar archivo .xlsx" : "Seleccionar archivo .xlsx"}
                </Button>
                {archivo ? (
                  <Form.Text className="text-muted d-block mt-2">
                    Seleccionado: <strong>{archivo.name}</strong>
                  </Form.Text>
                ) : null}
              </Col>
              <Col md="4" className="d-flex align-items-end pb-2">
                <Button
                  type="submit"
                  variant="primary"
                  className="btn-fill w-100 btn-masiva-pq"
                  disabled={uploading}
                  style={{
                    backgroundColor: buttonStyle.backgroundColor,
                    borderColor: buttonStyle.borderColor,
                    color: buttonStyle.color,
                  }}
                >
                  {uploading ? (
                    <>
                      <Spinner animation="border" size="sm" className="mr-2" /> Procesando…
                    </>
                  ) : (
                    "Validar e importar"
                  )}
                </Button>
              </Col>
            </Row>
          </Form>
          {resultado != null && (
            <div className="mt-4">
              <Alert
                variant={(resultado.insertados ?? resultado.Insertados ?? 0) > 0 ? "success" : "warning"}
                className="small"
              >
                Datos: <strong>{resultado.totalFilasDatos ?? resultado.TotalFilasDatos ?? 0}</strong>
                {" · "}Insertadas: <strong>{resultado.insertados ?? resultado.Insertados ?? 0}</strong>
              </Alert>
              <Table responsive bordered size="sm" className="usuarios-tabla mb-0">
                <thead>
                  <tr>
                    <th style={theadStyle}>Fila</th>
                    <th style={theadStyle}>Estado</th>
                    <th style={theadStyle}>Mensaje</th>
                    <th style={theadStyle}>Id parqueadero</th>
                  </tr>
                </thead>
                <tbody>
                  {filasLog.map((row, idx) => (
                    <tr key={`${idx}-${row.numeroFilaExcel ?? row.NumeroFilaExcel}`}>
                      <td>{row.numeroFilaExcel ?? row.NumeroFilaExcel ?? "—"}</td>
                      <td>{row.estado ?? row.Estado ?? "—"}</td>
                      <td>{row.mensaje ?? row.Mensaje ?? "—"}</td>
                      <td>{row.idParqueadero ?? row.IdParqueadero ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>
    </>
  );
}
