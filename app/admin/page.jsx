"use client";
import { useEffect, useState } from "react";
import { db, crc, foto } from "@/lib/db";

const mes = (f) => new Date(f).toLocaleDateString("en-CA", { timeZone: "America/Costa_Rica" }).slice(0, 7);
const datos = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };
const Tabla = ({ h, f }) => <div className="c"><table><thead><tr>{h.map((x) => <th key={x}>{x}</th>)}</tr></thead><tbody>{f.map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j}>{x}</td>)}</tr>)}</tbody></table></div>;

export default function Admin() {
  const [s, setS] = useState(null), [tab, setTab] = useState("Pedidos"), [msg, setMsg] = useState("");
  const [x, setX] = useState({ productos: [], pedidos: [], gastos: [], config: [] });
  const [ed, setEd] = useState(null), [crec, setCrec] = useState(0);
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_, v) => setS(v));
    return () => data.subscription.unsubscribe();
  }, []);
  const cargar = async () => {
    const t = Object.keys(x), r = await Promise.all(t.map((n) => db.from(n).select("*").order("id", { ascending: false })));
    setX(Object.fromEntries(t.map((n, i) => [n, r[i].data || []])));
  };
  useEffect(() => { if (s) cargar(); }, [s?.user.id]);
  const hacer = async (q) => { const { error } = await q; setMsg(error ? error.message : "✓ Listo"); await cargar(); return !error; };

  if (!s) return <form className="c" onSubmit={async (e) => { const f = datos(e); const { error } = await db.auth.signInWithPassword(f); setMsg(error?.message || ""); }}>
    <input name="email" type="email" placeholder="Correo" required /><input name="password" type="password" placeholder="Clave" required /><button>Entrar</button><p>{msg}</p></form>;

  async function guardar(e) {
    const form = e.target, f = datos(e), file = f.archivo; delete f.archivo;
    if (file.size) {
      f.foto = crypto.randomUUID();
      const { error } = await db.storage.from("joyas").upload(f.foto, file);
      if (error) return setMsg(error.message);
    }
    f.activo = !!f.activo;
    if (await hacer(ed ? db.from("productos").update(f).eq("id", ed.id) : db.from("productos").insert(f))) { setEd(null); form.reset(); }
  }
  async function ver(ruta) {
    const w = window.open();
    const { data, error } = await db.storage.from("comprobantes").createSignedUrl(ruta, 120);
    if (error) { w.close(); setMsg(error.message); } else w.location = data.signedUrl;
  }
  const ventas = x.pedidos.filter((p) => ["Pagado", "Entregado"].includes(p.estado));
  const suma = (a, k) => a.reduce((t, r) => t + r[k], 0);
  const meses = [...new Set([...ventas.map((p) => mes(p.fecha)), ...x.gastos.map((g) => g.fecha.slice(0, 7))])].sort().reverse();
  const conta = meses.map((m) => {
    const v = ventas.filter((p) => mes(p.fecha) === m), g = suma(x.gastos.filter((r) => r.fecha.startsWith(m)), "monto");
    return { m, joyas: suma(v, "subtotal"), envio: suma(v, "envio"), costo: suma(v, "costo"), g };
  });
  const base = conta.slice(0, 3), prom = (k) => suma(base, k) / (base.length || 1);
  let acum = 0;
  const flujo = Array.from({ length: 12 }, (_, i) => {
    const k = (1 + crec / 100) ** i, ing = Math.round((prom("joyas") + prom("envio")) * k), egr = Math.round((prom("costo") + prom("envio")) * k + prom("g"));
    acum += ing - egr;
    const f = new Date(); f.setDate(1); f.setMonth(f.getMonth() + i + 1);
    return [f.toLocaleDateString("es-CR", { month: "short", year: "numeric" }), crc(ing), crc(egr), crc(ing - egr), crc(acum)];
  });
  const cfg = x.config[0] || {};

  return (<>
    {["Pedidos", "Joyas", "Reportes", "Contabilidad", "Flujo anual", "Ajustes"].map((t) => <button key={t} onClick={() => { setTab(t); cargar(); }}>{t}</button>)}
    <button onClick={() => db.auth.signOut()}>Salir</button>
    <h2>{tab}</h2><p>{msg}</p>
    {tab === "Pedidos" && x.pedidos.map((p) => <div className="c" key={p.id}>
      <b>#{p.id} {p.nombre}</b> · {p.telefono} · {p.estado}
      <p>{p.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(", ")} · {crc(p.total)} (envío {crc(p.envio)})</p>
      <p>{p.entrega}: {["provincia", "canton", "distrito", "direccion", "senas"].map((k) => p.datos[k]).filter(Boolean).join(", ")} {p.datos.gps && <a target="_blank" rel="noreferrer" href={"https://maps.google.com/?q=" + p.datos.gps}>Mapa</a>}</p>
      <button onClick={() => ver(p.comprobante)}>Comprobante</button>
      {p.estado !== "Anulado" && ["Pagado", "Entregado", "Anulado"].map((e) => <button key={e} onClick={() => (e !== "Anulado" || confirm("¿Anular y devolver al inventario?")) && hacer(db.rpc("cambiar_estado", { p_id: p.id, p_estado: e }))}>{e}</button>)}
    </div>)}
    {tab === "Joyas" && <>
      <form className="c" key={ed?.id || "n"} onSubmit={guardar}>
        {[["nombre", "Nombre"], ["categoria", "Categoría"], ["materiales", "Materiales"], ["medidas", "Medidas"], ["precio", "Precio ₡"], ["costo", "Costo ₡"], ["stock", "Stock"]].map(([k, t], i) => <label key={k}>{t}<input name={k} required={k !== "materiales" && k !== "medidas"} type={i > 3 ? "number" : "text"} min="0" defaultValue={ed?.[k]} /></label>)}
        <label>Foto<input name="archivo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
        <label><input style={{ width: "auto" }} type="checkbox" name="activo" defaultChecked={ed?.activo ?? true} /> Visible en tienda</label><br />
        <button>{ed ? "Guardar cambios" : "Agregar joya"}</button>
      </form>
      <div className="g">{x.productos.map((p) => <div className="c" key={p.id}><img src={foto(p)} alt="" /><p>{p.nombre}<br />{p.stock ? `Stock: ${p.stock}` : "Agotada"}</p><button onClick={() => { setEd(p); scrollTo(0, 0); }}>Editar</button></div>)}</div>
    </>}
    {tab === "Reportes" && <Tabla h={["Entrega", "Pedidos", "Joyas", "Envíos", "Total"]} f={["Retiro", "Expres", "Correos"].map((t) => { const v = ventas.filter((p) => p.entrega === t); return [t, v.length, crc(suma(v, "subtotal")), crc(suma(v, "envio")), crc(suma(v, "total"))]; })} />}
    {tab === "Contabilidad" && <>
      <form className="c" onSubmit={async (e) => { const form = e.target; if (await hacer(db.from("gastos").insert(datos(e)))) form.reset(); }}>
        <input name="concepto" placeholder="Gasto (incluí el pago al mensajero o Correos aparte)" required /><input name="monto" type="number" min="1" placeholder="Monto ₡" required /><button>Registrar gasto</button></form>
      <Tabla h={["Mes", "Ventas joyas", "Envíos cobrados", "Costo joyas", "Gastos", "Utilidad joyas"]} f={conta.map((c) => [c.m, crc(c.joyas), crc(c.envio), crc(c.costo), crc(c.g), crc(c.joyas - c.costo - c.g)])} />
      <Tabla h={["Fecha", "Gasto", "Monto"]} f={x.gastos.map((g) => [g.fecha, g.concepto, crc(g.monto)])} />
    </>}
    {tab === "Flujo anual" && <>
      <label>Crecimiento mensual %<input type="number" value={crec} onChange={(e) => setCrec(Number(e.target.value))} /></label>
      <p>Base: promedio de los últimos 3 meses con movimiento. Los envíos entran y salen.</p>
      <Tabla h={["Mes", "Ingresos", "Egresos", "Flujo", "Acumulado"]} f={flujo} />
    </>}
    {tab === "Ajustes" && <form className="c" key={JSON.stringify(cfg)} onSubmit={(e) => hacer(db.from("config").update(datos(e)).eq("id", 1))}>
      {[["sinpe_numero", "Número SINPE"], ["sinpe_titular", "Titular"], ["envio_expres", "Tarifa exprés ₡"], ["envio_correos", "Tarifa Correos ₡"]].map(([k, t]) => <label key={k}>{t}<input name={k} required defaultValue={cfg[k]} /></label>)}
      <button>Guardar</button></form>}
  </>);
}
