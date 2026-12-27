"use client";
import { useState } from "react";
import { db, crc } from "@/lib/db";

const PAGOS = ["Tarjeta", "SINPE", "Efectivo"], CATS = ["Materiales", "Empaques", "Envíos", "Publicidad", "Servicios", "Alquiler", "Otros"];
const suma = (l, k) => l.reduce((t, r) => t + Number(r[k] || 0), 0);
const hoy = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Costa_Rica" });
const Sel = ({ name, op, ...p }) => <select name={name} required {...p}>{!p.value && <option value="">Elegí…</option>}{op.map((o) => <option key={o}>{o}</option>)}</select>;
const enviar = (fn) => async (e) => { e.preventDefault(); const form = e.target; if (await fn(Object.fromEntries(new FormData(form)))) form.reset(); };

export function Planilla({ x, hacer }) {
  const h = hoy(), ini = `${h.slice(5, 7) === "12" ? h.slice(0, 4) : h.slice(0, 4) - 1}-12-01`;
  const periodo = x.pagos_planilla.filter((p) => p.fecha >= ini);
  const nombre = (id) => x.admins.find((a) => a.id === id)?.nombre || "Sin nombre";
  return (<>
    <div className="c">Fondo de aguinaldos desde {ini} hasta el 30 de noviembre<h2>{crc(suma(periodo, "reserva_aguinaldo"))}</h2>
      {x.admins.map((a) => <p key={a.id}>{nombre(a.id)}: {crc(suma(periodo.filter((p) => p.usuario_id === a.id), "reserva_aguinaldo"))}</p>)}</div>
    <form className="c" onSubmit={enviar((f) => hacer(db.from("pagos_planilla").insert(f)))}>
      <select name="usuario_id" required><option value="">Empleado…</option>{x.admins.map((a) => <option key={a.id} value={a.id}>{nombre(a.id)} · {a.frecuencia_pago} · {crc(a.monto_tarifa)} por {a.modalidad_cobro}</option>)}</select>
      <input name="cantidad" type="number" step="0.25" min="0.25" defaultValue="1" required title="Horas o turnos" /><input name="fecha" type="date" defaultValue={h} required />
      <Sel name="metodo_pago" op={PAGOS} /><input name="numero_comprobante" placeholder="Número de comprobante" required /><button>Registrar pago</button></form>
    {x.pagos_planilla.map((p) => <p key={p.id}>{p.fecha} · {nombre(p.usuario_id)} · {crc(p.salario_bruto)} · aguinaldo {crc(p.reserva_aguinaldo)} · {p.metodo_pago} {p.numero_comprobante}</p>)}
  </>);
}

export function Presupuesto({ x, hacer }) {
  const [mes, setMes] = useState(hoy().slice(0, 7)), [f, setF] = useState({ categoria: "", metodo_pago: "", numero_factura: "", monto: "", descripcion: "", fecha: hoy() });
  const del = (l) => l.filter((r) => (r.fecha || "").startsWith(mes));
  const gastos = del(x.gastos_operativos), planilla = del(x.pagos_planilla), planes = x.presupuestos_mensuales.filter((p) => p.mes === mes);
  const ventas = x.pedidos.filter((p) => ["Pagado", "Enviado", "Entregado"].includes(p.estado) && new Date(p.fecha).toLocaleDateString("en-CA", { timeZone: "America/Costa_Rica" }).startsWith(mes));
  const ing = suma(ventas, "total"), egr = suma(gastos, "monto") + suma(planilla, "salario_bruto"), agui = suma(planilla, "reserva_aguinaldo");
  const campo = (k, p) => <input {...p} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} required />;
  const listo = f.categoria && f.metodo_pago && f.numero_factura.trim() && +f.monto > 0;
  return (<>
    <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
    <div className="g">{[["Ventas cobradas", ing], ["Gastos + planilla", egr], ["Reserva aguinaldo", agui], ["Resultado", ing - egr - agui]].map(([t, v]) => <div className="c" key={t}>{t}<h2>{crc(v)}</h2></div>)}</div>
    <div className="c"><table><thead><tr><th>Categoría</th><th>Planeado</th><th>Real</th><th>Disponible</th></tr></thead><tbody>{CATS.map((c) => { const p = suma(planes.filter((r) => r.categoria === c), "monto"), r = suma(gastos.filter((g) => g.categoria === c), "monto"); return <tr key={c}><td>{c}</td><td>{crc(p)}</td><td>{crc(r)}</td><td>{crc(p - r)}</td></tr>; })}</tbody></table></div>
    <form className="c" onSubmit={enviar((v) => hacer(db.from("presupuestos_mensuales").insert({ ...v, mes })))}><h3>Agregar al presupuesto</h3><Sel name="categoria" op={CATS} /><input name="monto" type="number" min="1" placeholder="Monto planeado ₡" required /><button>Agregar</button></form>
    <form className="c" onSubmit={async (e) => { e.preventDefault(); if (await hacer(db.from("gastos_operativos").insert(f))) setF({ ...f, numero_factura: "", monto: "", descripcion: "" }); }}><h3>Registrar gasto</h3>
      <Sel name="categoria" op={CATS} value={f.categoria || undefined} onChange={(e) => setF({ ...f, categoria: e.target.value })} />
      <Sel name="metodo_pago" op={PAGOS} value={f.metodo_pago || undefined} onChange={(e) => setF({ ...f, metodo_pago: e.target.value })} />
      {campo("numero_factura", { placeholder: "Número de factura" })}{campo("monto", { type: "number", min: 1, placeholder: "Monto ₡" })}{campo("fecha", { type: "date" })}
      <input placeholder="Detalle" value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} /><button disabled={!listo}>Guardar gasto</button></form>
    {gastos.map((g) => <p key={g.id}>{g.fecha} · {g.categoria} · {crc(g.monto)} · {g.metodo_pago} · factura {g.numero_factura}</p>)}
  </>);
}
