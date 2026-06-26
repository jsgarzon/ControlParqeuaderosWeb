/** Convierte ISO UTC a valor para input datetime-local (hora local del navegador). */
export function toDatetimeLocalInput(isoUtc) {
  if (!isoUtc) return "";
  const d = new Date(isoUtc.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(isoUtc) ? isoUtc : `${isoUtc}Z`);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** datetime-local → ISO UTC para la API. */
export function datetimeLocalToIso(localValue) {
  if (!localValue) return null;
  const d = new Date(localValue);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function nowDatetimeLocalInput() {
  return toDatetimeLocalInput(new Date().toISOString());
}
