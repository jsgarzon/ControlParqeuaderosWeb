/**
 * Contenido pestaña «Carga masiva» dentro de ResidentesPage.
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
import * as ResidentesService from "services/ResidentesService";
import { getButtonStyle, useTableColor } from "context/TableColorContext";
import { isAdministradorPerfil1 } from "config/auth";
import ApiErrorModal from "components/ApiErrorModal/ApiErrorModal";
import "pages/Admin/Usuarios/usuarios-tabla.css";

const INPUT_XLSX_ID = "residentes-masiva-xlsx";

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

export default function ResidentesCargaMasivaTab() {
  const { tableColor } = useTableColor();
  const buttonStyle = getButtonStyle(tableColor);
  const esSuperAdmin = isAdministradorPerfil1();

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
    ResidentesService.downloadPlantillaXlsxBlob()
      .then((blob) => {
        triggerDownload(blob, "plantilla_residentes.xlsx");
      })
      .catch((err) => setError(err.message || "Error al descargar plantilla"))
      .finally(() => setDownloading(false));
  };

  const handleProcesar = (e) => {
    e.preventDefault();
    if (!archivo) {
      setError("Seleccione un archivo .xlsx");
      return;
    }
    if (!archivo.name.toLowerCase().endsWith(".xlsx")) {
      setError("Solo archivos Excel .xlsx");
      return;
    }
    setError(null);
    setResultado(null);
    setUploading(true);
    ResidentesService.uploadCargaMasiva(archivo)
      .then((data) => {
        setResultado(data);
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
        .btn-accion-res-masiva:hover,
        .btn-accion-res-masiva:focus {
          filter: brightness(0.92);
        }
      `}</style>
      <ApiErrorModal message={error} onClose={() => setError(null)} />

      <Card>
        <Card.Header>
          <Card.Title as="h4">Carga masiva</Card.Title>
          <p className="card-category mb-0">Plantilla Excel: validación completa del archivo y carga única</p>
        </Card.Header>
        <Card.Body>
          <p className="text-muted small mb-3 mb-md-4">
            Descargue la plantilla, complete los datos y súbala. Se revisa todo el archivo: si alguna fila tiene
            error, documento repetido dentro del mismo conjunto en el archivo, o número de documento ya existente en
            el conjunto en base de datos, no se guarda ninguna fila en esta carga y el resultado detalla cada caso.
            Si todo es correcto, se insertan todas las filas válidas en un solo paso.
          </p>

          <Alert variant="info" className="small mb-4">
            {esSuperAdmin ? (
              <>
                Como <strong>super administrador</strong>, la plantilla incluye la columna{" "}
                <strong>IdConjunto</strong> por fila. Use el ID numérico de cada conjunto.
              </>
            ) : (
              <>
                Como <strong>administrador de conjunto</strong>, todos los registros se guardan en{" "}
                <strong>su conjunto actual</strong> de sesión; la plantilla no incluye IdConjunto.
              </>
            )}
          </Alert>

          <Row className="mb-3">
            <Col md="6">
              <Button
                type="button"
                variant="primary"
                className="btn-fill btn-accion-res-masiva"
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
                <Form.Group>
                  <Form.Control
                    id={INPUT_XLSX_ID}
                    type="file"
                    className="d-none"
                    accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    onChange={(ev) =>
                      setArchivo(ev.target.files && ev.target.files[0] ? ev.target.files[0] : null)
                    }
                  />
                  <Button
                    as="label"
                    htmlFor={INPUT_XLSX_ID}
                    variant="primary"
                    className="btn-fill btn-accion-res-masiva"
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
                  <Form.Text className="text-muted d-block mt-2">
                    Hoja &quot;Datos&quot;: primera fila encabezados. Elimine o sustituya la fila de
                    ejemplo antes de cargar masivamente.
                  </Form.Text>
                </Form.Group>
              </Col>
              <Col md="4" className="d-flex align-items-end pb-3">
                <Button
                  type="submit"
                  variant="primary"
                  className="btn-fill w-100 btn-accion-res-masiva"
                  disabled={uploading}
                  style={{
                    backgroundColor: buttonStyle.backgroundColor,
                    borderColor: buttonStyle.borderColor,
                    color: buttonStyle.color,
                  }}
                >
                  {uploading ? (
                    <>
                      <Spinner animation="border" size="sm" className="mr-2" aria-hidden /> Procesando…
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
              <h5 className="mb-3">Resultado</h5>
              <Alert variant={resultado.insertados > 0 ? "success" : "warning"} className="small">
                Filas con datos:{" "}
                <strong>{resultado.totalFilasDatos ?? resultado.TotalFilasDatos ?? 0}</strong>
                {" · "}
                Insertadas: <strong>{resultado.insertados ?? resultado.Insertados ?? 0}</strong>
                {" · "}
                No insertadas en esta carga:{" "}
                <strong>{resultado.omitidosPorError ?? resultado.OmitidosPorError ?? 0}</strong>
                {" "}
                (errores, duplicados o filas válidas omitidas porque el archivo no pasó validación conjunta).
              </Alert>

              <Table responsive bordered size="sm" className="usuarios-tabla mb-0">
                <thead>
                  <tr>
                    <th style={theadStyle}>Fila Excel</th>
                    <th style={theadStyle}>Estado</th>
                    <th style={theadStyle}>Mensaje</th>
                    <th style={theadStyle}>Id residente</th>
                  </tr>
                </thead>
                <tbody>
                  {filasLog.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="text-center text-muted py-3">
                        Sin detalle (ninguna fila de datos procesada).
                      </td>
                    </tr>
                  ) : (
                    filasLog.map((row, idx) => {
                      const est = String(row.estado ?? row.Estado ?? "").trim();
                      const estU = est.toUpperCase();
                      let estadoClass = "text-danger";
                      if (estU === "OK") estadoClass = "text-success";
                      else if (estU === "DUPLICADO") estadoClass = "text-warning";
                      else if (estU === "SIN INSERTAR") estadoClass = "text-muted";

                      return (
                        <tr key={`${idx}-${row.numeroFilaExcel ?? row.NumeroFilaExcel}`}>
                          <td>{row.numeroFilaExcel ?? row.NumeroFilaExcel ?? "—"}</td>
                          <td>
                            <span className={estadoClass}>{est || "—"}</span>
                          </td>
                          <td>{row.mensaje ?? row.Mensaje ?? "—"}</td>
                          <td>{row.idResidente ?? row.IdResidente ?? "—"}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>
    </>
  );
}
