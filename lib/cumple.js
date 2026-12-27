export function cumple(c) {
  if (!c.fecha_nacimiento) return null;
  const hoy = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "America/Costa_Rica" }));
  const [, m, d] = c.fecha_nacimiento.split("-").map(Number);
  let f = new Date(Date.UTC(hoy.getUTCFullYear(), m - 1, d));
  const esMes = f.getUTCMonth() === hoy.getUTCMonth();
  if (f < hoy) f = new Date(Date.UTC(hoy.getUTCFullYear() + 1, m - 1, d));
  return { dias: Math.round((f - hoy) / 864e5), dia: d, esMes, fecha: f };
}
export const delMes = (l) => l.filter((c) => { const k = cumple(c); return k && (k.esMes || k.dias <= 7); }).sort((a, b) => cumple(a).dias - cumple(b).dias);
