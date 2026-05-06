/**
 * Pantalla amable cuando el usuario no está autorizado (solo administradores o sin permiso de menú).
 */
import React from "react";
import { useHistory, useLocation } from "react-router-dom";
import { Card, Container, Button } from "react-bootstrap";
import { FaLock, FaHome, FaArrowLeft } from "react-icons/fa";
import { useTableColor, getButtonStyle } from "context/TableColorContext";
const SIN_ACCESO_PATH = "/admin/sin-acceso";

function tituloYRazon(state) {
  const razon = state?.razon;
  if (razon === "soloAdministradores") {
    return {
      titulo: "Área solo para administradores",
      texto:
        "Esta sección del panel está reservada para usuarios con perfil de administrador. Si necesita acceso, contacte al administrador del conjunto o al soporte del sistema.",
    };
  }
  if (razon === "sinMenu") {
    return {
      titulo: "Sin opciones asignadas",
      texto:
        "Su perfil no tiene opciones de menú configuradas para este conjunto. Solicite al administrador que asigne permisos en la configuración de menú por perfil.",
    };
  }
  return {
    titulo: "No está autorizado",
    texto:
      "No tiene permiso para ver esta página con su perfil actual en este conjunto. Use el menú lateral para ir a una sección permitida o vuelva al inicio del panel.",
  };
}

function SinAccesoPage() {
  const history = useHistory();
  const location = useLocation();
  const { tableColor } = useTableColor();
  const btn = getButtonStyle(tableColor);
  const { titulo, texto } = tituloYRazon(location.state);
  const desde = location.state?.from;
  const homeAlternativo = location.state?.homeAlternativo;

  const irInicio = () => {
    history.push("/admin/dashboard");
  };

  const volverAtras = () => {
    if (history.length > 1) history.goBack();
    else history.push("/admin/dashboard");
  };

  return (
    <Container fluid className="py-5">
      <div
        className="mx-auto"
        style={{ maxWidth: "520px" }}
      >
        <Card className="border-0 shadow-sm overflow-hidden">
          <div
            className="text-center py-5 px-4"
            style={{
              background: `linear-gradient(145deg, rgba(0,0,0,0.04) 0%, rgba(0,0,0,0.02) 100%)`,
            }}
          >
            <div
              className="rounded-circle d-inline-flex align-items-center justify-content-center mb-4"
              style={{
                width: 88,
                height: 88,
                backgroundColor: `${tableColor || "#D4BB7D"}22`,
                color: tableColor || "#D4BB7D",
              }}
              aria-hidden
            >
              <FaLock size={36} />
            </div>
            <h2 className="h4 font-weight-light mb-3" style={{ letterSpacing: "0.02em" }}>
              {titulo}
            </h2>
            <p className="text-muted mb-0" style={{ lineHeight: 1.65, fontSize: "1rem" }}>
              {texto}
            </p>
            {desde && desde !== SIN_ACCESO_PATH && (
              <p className="small text-muted mt-3 mb-0 font-italic">
                Ruta solicitada: <code className="user-select-all">{desde}</code>
              </p>
            )}
          </div>
          <Card.Footer className="bg-white border-0 pt-0 pb-4 px-4">
            <div className="d-flex flex-wrap justify-content-center gap-2" style={{ gap: "0.5rem" }}>
              <Button
                variant="primary"
                className="btn-fill px-4"
                onClick={irInicio}
                style={{
                  backgroundColor: btn.backgroundColor,
                  borderColor: btn.borderColor,
                  color: btn.color,
                }}
              >
                <FaHome className="mr-2" aria-hidden />
                Ir al inicio
              </Button>
              <Button variant="outline-secondary" className="px-4" onClick={volverAtras}>
                <FaArrowLeft className="mr-2" aria-hidden />
                Volver
              </Button>
              {homeAlternativo &&
                homeAlternativo !== "/admin/dashboard" &&
                homeAlternativo !== SIN_ACCESO_PATH && (
                  <Button
                    variant="outline-primary"
                    className="px-4"
                    onClick={() => history.push(homeAlternativo)}
                  >
                    Ir a mi panel
                  </Button>
                )}
            </div>
          </Card.Footer>
        </Card>
      </div>
    </Container>
  );
}

export default SinAccesoPage;
export { SIN_ACCESO_PATH };
