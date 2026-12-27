"use client";
import { useEffect, useState } from "react";
import { db, crc, foto } from "@/lib/db";
import Marketing from "../components/Marketing";
import Cumples from "../components/Cumples";
import Marca from "../components/Marca";
import QrTienda from "../components/QrTienda";

const mes = (f) => new Date(f).toLocaleDateString("en-CA", { timeZone: "America/Costa_Rica" }).slice(0, 7);
const datos = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };
const Tabla = ({ h, f }) => <div className="c"><table><thead><tr>{h.map((x) => <th key={x}>{x}</th>)}</tr></thead><tbody>{f.map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j}>{x}</td>)}</tr>)}</tbody></table></div>;

const VENTA = ["Pagado", "Enviado", "Entregado"];
const dia = (f) => new Date(f).toLocaleDateString("en-CA", { timeZone: "America/Costa_Rica" });
const PAGOS = ["SINPE", "Efectivo", "Tarjeta"];
const MENU = ["Dashboard", "POS", "Pedidos online", "Clientes", "Marketing WhatsApp", "Cierres de caja", "Joyas e inventario", "Compras y proveedores", "Reportes", "Contabilidad", "Flujo anual", "Usuarios", "Ajustes"];

function Ficha({ campos, inicial, onSave, boton = "Guardar" }) {
  return <form className="c" key={inicial?.id || "n"} onSubmit={async (e) => { const form = e.target, f = datos(e); for (const k in f) if (f[k] === "") f[k] = null; if (await onSave(f)) form.reset(); }}>
    {campos.map(([k, t, tipo = "text", req = true]) => <label key={k}>{t}
      {Array.isArray(tipo) ? <select name={k} required={req} defaultValue={inicial?.[k] ?? ""}>{!req && <option value="">—</option>}{tipo.map((o) => { const [v, n] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{n}</option>; })}</select>
        : <input name={k} type={tipo} required={req} min={tipo === "number" ? 0 : undefined} defaultValue={inicial?.[k] ?? ""} />}</label>)}
    <button>{boton}</button></form>;
}

export default function Admin() {
  const [s, setS] = useState(null), [rol, setRol] = useState(null), [tab, setTab] = useState("Dashboard"), [msg, setMsg] = useState("");
  const [x, setX] = useState({ productos: [], pedidos: [], gastos: [], config: [], clientes: [], proveedores: [], compras: [], cierres_caja: [], movimientos: [], proyecciones_flujo: [], mensajes: [], admins: [] });
  const [ed, setEd] = useState(null), [crec, setCrec] = useState(0), [car, setCar] = useState({}), [cli, setCli] = useState(""), [pago, setPago] = useState("Efectivo"), [q, setQ] = useState(""), [busy, setBusy] = useState(false), [desc, setDesc] = useState(0), [quien, setQuien] = useState("");
  const codigo = x.clientes.find((c) => c.id === +cli)?.codigo_cumple;
  const [ofrece, setOfrece] = useState(0);
  useEffect(() => { setDesc(0); setOfrece(0); if (codigo) db.rpc("cupon_valido", { p_codigo: codigo }).then((r) => setOfrece(r.data || 0)); }, [codigo]);
  const felicitar = (id) => { setQuien(id); setTab("Marketing WhatsApp"); };
  useEffect(() => { const { data } = db.auth.onAuthStateChange((_, v) => setS(v)); return () => data.subscription.unsubscribe(); }, []);
  const cargar = async () => {
    const t = Object.keys(x), r = await Promise.all(t.map((n) => db.from(n).select("*").order("id", { ascending: false })));
    const err = r.find((v) => v.error); if (err) setMsg(err.error.message);
    setX(Object.fromEntries(t.map((n, i) => [n, r[i].data || []])));
    setRol(r[t.indexOf("admins")].data?.find((a) => a.id === s.user.id)?.rol || "");
  };
  useEffect(() => { if (s) cargar(); }, [s?.user.id]);
  const hacer = async (p) => { const { error } = await p; setMsg(error ? error.message : "✓ Listo"); await cargar(); return !error; };
  const guardarEn = (t) => async (f) => { const ok = await hacer(ed?.t === t ? db.from(t).update(f).eq("id", ed.id) : db.from(t).insert(f)); if (ok) setEd(null); return ok; };

  if (!s) return <form className="c" onSubmit={async (e) => { const { error } = await db.auth.signInWithPassword(datos(e)); setMsg(error?.message || ""); }}>
    <input name="email" type="email" placeholder="Correo" required /><input name="password" type="password" placeholder="Clave" required /><button>Entrar</button><p>{msg}</p></form>;
  if (!rol) return <div className="c"><p>{rol === null ? "Cargando…" : "Sin permiso. " + msg}</p><button onClick={() => db.auth.signOut()}>Salir</button></div>;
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
  const menu = rol === "admin" ? MENU : MENU.slice(0, 6);
  const ventas = x.pedidos.filter((p) => VENTA.includes(p.estado));
  const suma = (l, k) => l.reduce((t, r) => t + (r[k] || 0), 0);
  const hoy = dia(new Date()), deHoy = ventas.filter((p) => dia(p.fecha) === hoy);
  const meses = [...new Set([...ventas.map((p) => mes(p.fecha)), ...x.gastos.map((g) => g.fecha.slice(0, 7)), ...x.compras.map((g) => g.fecha.slice(0, 7))])].sort().reverse();
  const conta = meses.map((m) => {
    const v = ventas.filter((p) => mes(p.fecha) === m), en = (l) => suma(l.filter((r) => r.fecha.startsWith(m)), "monto");
    return { m, joyas: suma(v, "subtotal"), envio: suma(v, "envio"), costo: suma(v, "costo"), g: en(x.gastos), c: en(x.compras) };
  });
  const actual = hoy.slice(0, 7), base = conta.filter((c) => c.m < actual).slice(0, 3);
  const usar = base.length ? base : conta, prom = (k) => suma(usar, k) / (usar.length || 1);
  let acum = 0;
  const flujo = Array.from({ length: 12 }, (_, i) => {
    const f = new Date(Date.UTC(+actual.slice(0, 4), +actual.slice(5) + i, 15)).toISOString().slice(0, 7);
    const k = (1 + crec / 100) ** i, extra = x.proyecciones_flujo.filter((p) => p.mes === f);
    const ing = Math.round((prom("joyas") + prom("envio")) * k) + suma(extra, "ingreso"), egr = Math.round((prom("c") + prom("envio")) * k + prom("g")) + suma(extra, "egreso");
    acum += ing - egr;
    return [f, crc(ing), crc(egr), crc(ing - egr), crc(acum)];
  });
  const cfg = x.config[0] || {}, abierta = x.cierres_caja.find((c) => !c.cierre);
  const items = x.productos.filter((p) => car[p.id]), totalPos = items.reduce((t, p) => t + p.precio * car[p.id], 0);
  const resumen = (etq, grupos, campo) => <Tabla h={[etq, "Ventas", "Joyas", "Envíos", "Total"]} f={grupos.map((t) => { const v = ventas.filter((p) => p[campo] === t); return [t, v.length, crc(suma(v, "subtotal")), crc(suma(v, "envio")), crc(suma(v, "total"))]; })} />;
  async function vender() {
    setBusy(true);
    if (await hacer(db.rpc("comprar", { p_pos: true, p_cupon: desc ? codigo : "", p: { pago, cliente_id: cli || null, items: items.map((p) => ({ id: p.id, cantidad: car[p.id] })) } }))) { setCar({}); setCli(""); }
    setBusy(false);
  }
  const editar = (t, r) => <button onClick={() => { setEd({ ...r, t }); scrollTo(0, 0); }}>Editar</button>;

  return (<div className="erp">
    <nav>{menu.map((t) => <button key={t} className={t === tab ? "" : "off"} onClick={() => { setTab(t); setEd(null); setMsg(""); cargar(); }}>{t}</button>)}<button className="off" onClick={() => db.auth.signOut()}>Salir</button></nav>
    <section><h2>{tab}</h2><p role="status">{msg}</p>
    {tab === "Dashboard" && <>
      <div className="g">{[["Ventas de hoy", crc(suma(deHoy, "total"))], ["Ventas hechas hoy", deHoy.length], ["Pedidos por verificar", x.pedidos.filter((p) => p.estado === "Por verificar").length], ["Caja", abierta ? "Abierta" : "Cerrada"]].map(([t, v]) => <div className="c" key={t}>{t}<h2>{v}</h2></div>)}</div>
      <Cumples clientes={x.clientes} elegir={felicitar} />
      <h3>Stock bajo (1 o menos)</h3><Tabla h={["Joya", "Stock"]} f={x.productos.filter((p) => p.activo && p.stock <= 1).map((p) => [p.nombre, p.stock || "Agotada"])} />
    </>}
    {tab === "POS" && <>
      {!abierta && <p className="c">Abrí la caja en “Cierres de caja” para vender.</p>}
      <input placeholder="Buscar joya" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="g">{x.productos.filter((p) => p.activo && p.nombre.toLowerCase().includes(q.toLowerCase())).map((p) => <button className="off" key={p.id} disabled={(car[p.id] || 0) >= p.stock} onClick={() => setCar({ ...car, [p.id]: (car[p.id] || 0) + 1 })}>{p.nombre}<br />{crc(p.precio)} · stock {p.stock}</button>)}</div>
      <div className="c">{items.map((p) => <p key={p.id}>{car[p.id]} × {p.nombre} <button onClick={() => setCar({ ...car, [p.id]: car[p.id] - 1 })}>−</button></p>)}
        <select value={cli} onChange={(e) => setCli(e.target.value)}><option value="">Cliente de mostrador</option>{x.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre} {c.telefono}</option>)}</select>
        <select value={pago} onChange={(e) => setPago(e.target.value)}>{PAGOS.map((p) => <option key={p}>{p}</option>)}</select>
        {ofrece > 0 && <button onClick={() => setDesc(desc ? 0 : ofrece)}>{desc ? "Quitar descuento" : `🎂 Aplicar ${ofrece}% de cumpleaños`}</button>}
        <h2>{crc(totalPos - Math.round(totalPos * desc / 100))}</h2><button disabled={busy || !abierta || !items.length} onClick={vender}>Cobrar</button></div>
    </>}
    {tab === "Pedidos online" && x.pedidos.filter((p) => p.canal === "Online").map((p) => <div className="c" key={p.id}>
      <b>#{p.id} {p.nombre}</b> · {p.telefono} · {p.estado} · {dia(p.fecha)}
      <p>{p.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(", ")} · {crc(p.total)} (envío {crc(p.envio)})</p>
      <p>{p.entrega}: {["provincia", "canton", "distrito", "direccion", "senas"].map((k) => p.datos[k]).filter(Boolean).join(", ")} {p.datos.gps && <a target="_blank" rel="noreferrer" href={"https://maps.google.com/?q=" + p.datos.gps}>Mapa</a>}</p>
      <button onClick={() => ver(p.comprobante)}>Comprobante</button>
      {p.estado !== "Anulado" && ["Pagado", "Enviado", "Entregado", "Anulado"].map((e) => <button key={e} onClick={() => (e !== "Anulado" || confirm("¿Anular y devolver al inventario?")) && hacer(db.rpc("cambiar_estado", { p_id: p.id, p_estado: e }))}>{e}</button>)}
    </div>)}
    {tab === "Marketing WhatsApp" && <Marketing key={quien} x={x} cfg={cfg} inicial={quien} hacer={hacer} />}
    {tab === "Clientes" && <>
      <Cumples clientes={x.clientes} elegir={felicitar} />
      <Ficha inicial={ed} onSave={(f) => guardarEn("clientes")({ ...f, telefono: f.telefono ? f.telefono.replace(/\D/g, "").slice(-8) : null })} campos={[["nombre", "Nombre"], ["telefono", "Teléfono (8 dígitos)", "text", false], ["correo", "Correo", "email", false], ["direccion", "Dirección de envío", "text", false], ["fecha_nacimiento", "Cumpleaños", "date", false], ["notas_crm", "Preferencias (metal, medidas, estilo)", "text", false]]} />
      {x.clientes.map((c) => { const h = x.pedidos.filter((p) => p.cliente_id === c.id); return <details className="c" key={c.id}><summary>{c.nombre} · {c.telefono} · {h.length} compras</summary>
        <p>{c.fecha_nacimiento} {c.correo} {c.notas_crm}</p><p>{c.direccion} {["provincia", "canton", "distrito", "direccion", "senas"].map((k) => c.datos[k]).filter(Boolean).join(", ")}</p>
        {h.map((p) => <p key={p.id}>{dia(p.fecha)} #{p.id} {crc(p.total)} ({p.estado})</p>)}{editar("clientes", c)}</details>; })}
    </>}
    {tab === "Cierres de caja" && <>
      <Ficha key={abierta ? "c" : "a"} boton={abierta ? "Cerrar caja" : "Abrir caja"} campos={[["monto", abierta ? "Efectivo contado ₡" : "Fondo inicial ₡", "number"]]} onSave={(f) => hacer(db.rpc("caja", { p_monto: +f.monto }))} />
      <Tabla h={["Apertura", "Fondo", "Efectivo", "Tarjeta", "SINPE", "Esperado", "Contado", "Diferencia"]} f={x.cierres_caja.map((c) => [new Date(c.apertura).toLocaleString("es-CR"), crc(c.inicial), ...(c.cierre ? [crc(c.efectivo), crc(c.tarjeta), crc(c.sinpe), crc(c.esperado), crc(c.contado), crc(c.contado - c.esperado)] : ["Abierta", "", "", "", "", ""])])} />
    </>}
    {tab === "Joyas e inventario" && <>
      <form className="c" key={ed?.id || "n"} onSubmit={guardar}>
        {[["nombre", "Nombre"], ["categoria", "Categoría"], ["materiales", "Materiales"], ["medidas", "Medidas"], ["precio", "Precio ₡"], ["costo", "Costo ₡"], ["stock", "Stock"]].map(([k, t], i) => <label key={k}>{t}<input name={k} required={k !== "materiales" && k !== "medidas"} type={i > 3 ? "number" : "text"} min="0" defaultValue={ed?.[k]} /></label>)}
        <label>Foto<input name="archivo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
        <label><input style={{ width: "auto" }} type="checkbox" name="activo" defaultChecked={ed?.activo ?? true} /> Visible en tienda</label><br />
        <button>{ed ? "Guardar cambios" : "Agregar joya"}</button></form>
      <div className="g">{x.productos.map((p) => <div className="c" key={p.id}><img src={foto(p)} alt="" /><p>{p.nombre}<br />{p.stock ? `Stock: ${p.stock}` : "Agotada"}</p>{editar("productos", p)}</div>)}</div>
      <h3>Movimientos</h3><Tabla h={["Fecha", "Joya", "Cambio", "Queda"]} f={x.movimientos.slice(0, 50).map((m) => [dia(m.fecha), x.productos.find((p) => p.id === m.producto_id)?.nombre, m.cambio, m.stock])} />
    </>}
    {tab === "Compras y proveedores" && <>
      <h3>Proveedor</h3><Ficha inicial={ed?.t === "proveedores" ? ed : null} onSave={guardarEn("proveedores")} campos={[["nombre", "Nombre"], ["telefono", "Teléfono", "text", false], ["notas", "Notas", "text", false]]} />
      {x.proveedores.map((p) => <p key={p.id}>{p.nombre} {p.telefono} {editar("proveedores", p)}</p>)}
      <h3>Compra</h3><Ficha onSave={(f) => hacer(db.from("compras").insert(f))} boton="Registrar compra" campos={[["proveedor_id", "Proveedor", x.proveedores.map((p) => [p.id, p.nombre]), false], ["tipo", "Tipo", ["Plata", "Piedras", "Empaques", "Materiales", "Joya terminada"]], ["concepto", "Detalle"], ["monto", "Monto total ₡", "number"], ["pago", "Pago", PAGOS], ["producto_id", "Sumar stock a (opcional)", x.productos.map((p) => [p.id, p.nombre]), false], ["cantidad", "Unidades", "number", false]]} />
      <Tabla h={["Fecha", "Tipo", "Detalle", "Monto"]} f={x.compras.map((c) => [c.fecha, c.tipo, c.concepto, crc(c.monto)])} />
    </>}
    {tab === "Reportes" && <>{resumen("Entrega", ["Retiro", "Expres", "Correos"], "entrega")}{resumen("Canal", ["Online", "POS"], "canal")}{resumen("Pago", PAGOS, "pago")}</>}
    {tab === "Contabilidad" && <>
      <Ficha boton="Registrar gasto" onSave={(f) => hacer(db.from("gastos").insert(f))} campos={[["concepto", "Gasto (incluí pagos a mensajero y Correos)"], ["monto", "Monto ₡", "number"], ["pago", "Pago", PAGOS]]} />
      <Tabla h={["Mes", "Ventas joyas", "Envíos cobrados", "Costo vendido", "Gastos", "Utilidad joyas", "Compras"]} f={conta.map((c) => [c.m, crc(c.joyas), crc(c.envio), crc(c.costo), crc(c.g), crc(c.joyas - c.costo - c.g), crc(c.c)])} />
      <Tabla h={["Fecha", "Gasto", "Monto"]} f={x.gastos.map((g) => [g.fecha, g.concepto, crc(g.monto)])} />
    </>}
    {tab === "Flujo anual" && <>
      <label>Crecimiento mensual %<input type="number" value={crec} onChange={(e) => setCrec(+e.target.value)} /></label>
      <p>Base: promedio de hasta 3 meses anteriores (o el actual si no hay). Los envíos entran y salen.</p>
      <Tabla h={["Mes", "Ingresos", "Egresos", "Flujo", "Acumulado"]} f={flujo} />
      <h3>Ingresos o egresos extraordinarios</h3><Ficha onSave={guardarEn("proyecciones_flujo")} campos={[["mes", "Mes", "month"], ["concepto", "Concepto"], ["ingreso", "Ingreso ₡", "number"], ["egreso", "Egreso ₡", "number"]]} />
    </>}
    {tab === "Usuarios" && <>
      <p>Creá el usuario en Supabase → Authentication → Add user (con “Auto Confirm”) y asignale acá su rol.</p>
      <Ficha boton="Asignar rol" onSave={(f) => hacer(db.rpc("asignar_rol", { p_correo: f.correo, p_rol: f.rol }))} campos={[["correo", "Correo", "email"], ["rol", "Rol", ["vendedor", "admin", "quitar"]]]} />
    </>}
    {tab === "Ajustes" && cfg.id && <QrTienda logo={cfg.logo_url} />}
    {tab === "Ajustes" && cfg.id && <Marca key={cfg.logo_url + cfg.eslogan} cfg={cfg} hacer={hacer} />}
    {tab === "Ajustes" && <Ficha key={JSON.stringify(cfg)} inicial={cfg} onSave={(f) => hacer(db.from("config").update(f).eq("id", 1))} campos={[["sinpe_numero", "Número SINPE"], ["sinpe_nombre", "Nombre del titular SINPE"], ["envio_expres", "Tarifa exprés ₡", "number"], ["envio_correos", "Tarifa Correos ₡", "number"], ["descuento_cumpleanos", "Descuento de cumpleaños %", "number"], ["vigencia_cumple", "Días de vigencia desde el cumpleaños", "number"]]} />}
    </section>
  </div>);
}
