const BOGOTA_TZ = "America/Bogota";

/** Fechas de la API se guardan en UTC; sin sufijo Z el navegador las interpreta como hora local. */
export function parseApiDateTime(value) {
  if (value == null || value === "") return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const s = String(value).trim();
  if (!s) return null;

  const hasTimeZone = /[zZ]$|[+-]\d{2}:\d{2}$/.test(s);
  const normalized = hasTimeZone ? s : `${s}Z`;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatApiDateTime(value, locale = "es-CO") {
  const d = parseApiDateTime(value);
  if (!d) return "—";

  return d.toLocaleString(locale, { timeZone: BOGOTA_TZ });
}
