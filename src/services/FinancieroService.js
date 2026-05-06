/** API Gestión financiera. Requiere tablas fin_* y menú (scripts SQL). */
import { requestJson } from "config/apiClient";

const BASE = "/Financiero";

export function listarCuotas() {
  return requestJson(`${BASE}/cuotas`);
}

export function listarCartera() {
  return requestJson(`${BASE}/cartera`);
}

export function listarRegistrosPago() {
  return requestJson(`${BASE}/registros-pago`);
}

export function registrarPago(payload) {
  return requestJson(`${BASE}/registros-pago`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listarMultas() {
  return requestJson(`${BASE}/multas`);
}

export function obtenerInteresMoraConfig() {
  return requestJson(`${BASE}/intereses-mora/config`);
}

export function listarInteresesMoraAplicados() {
  return requestJson(`${BASE}/intereses-mora/aplicados`);
}

export function listarEstadosCuenta() {
  return requestJson(`${BASE}/estados-cuenta`);
}

export function listarComprobantes() {
  return requestJson(`${BASE}/comprobantes`);
}

export function listarPasarelaConfig() {
  return requestJson(`${BASE}/pasarela-config`);
}

export function listarAuditoria(modulo) {
  const q = modulo ? `?modulo=${encodeURIComponent(modulo)}` : "";
  return requestJson(`${BASE}/auditoria${q}`);
}
