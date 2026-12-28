"use client";
import { useEffect, useState } from "react";
import { db, crc, foto } from "@/lib/db";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Planilla, Presupuesto } from "../components/Operacion";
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
const MENU = ["Dashboard", "POS", "Pedidos online", "Clientes", "Marketing WhatsApp", "Cierres de caja", "Joyas e inventario", "Compras y proveedores", "Reportes", "Contabilidad", "Flujo anual", "Planilla", "Presupuesto y gastos", "Reseñas", "Bitácora", "Usuarios", "Ajustes", "Menú"];

function Ficha({ campos, inicial, onSave, boton = "Guardar" }) {
  return <form className="c" key={inicial?.id || "n"} onSubmit={async (e) => { const form = e.target, f = datos(e); for (const k in f) if (f[k] === "") f[k] = null; if (await onSave(f)) form.reset(); }}>
    {campos.map(([k, t, tipo = "text", req = true]) => <label key={k}>{t}
      {Array.isArray(tipo) ? <select name={k} required={req} defaultValue={inicial?.[k] ?? ""}>{!req && <option value="">—</option>}{tipo.map((o) => { const [v, n] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{n}</option>; })}</select>
        : <input name={k} type={tipo} required={req} min={tipo === "number" ? 0 : undefined} defaultValue={inicial?.[k] ?? ""} />}</label>)}
    <button>{boton}</button></form>;
}

const RUTAS = { Dashboard: "dashboard", POS: "pos", "Pedidos online": "pedidos", Clientes: "clientes", "Marketing WhatsApp": "marketing", "Cierres de caja": "caja", "Joyas e inventario": "joyas", "Compras y proveedores": "compras", Reportes: "reportes", Contabilidad: "contabilidad", "Flujo anual": "flujo", Planilla: "planilla", "Presupuesto y gastos": "presupuesto", "Reseñas": "resenas", "Bitácora": "bitacora", Usuarios: "usuarios", Ajustes: "ajustes", "Menú": "menu" };

export default function Admin() {
  const { modulo } = useParams(), router = useRouter();
  const tab = MENU.find((t) => RUTAS[t] === modulo) || "Dashboard";
  const setTab = (t) => router.push("/admin/" + RUTAS[t]);
  const [aviso, setAviso] = useState("");
  const [s, setS] = useState(null), [rol, setRol] = useState(null), [msg, setMsg] = useState("");
  const [x, setX] = useState({ productos: [], pedidos: [], gastos: [], config: [], clientes: [], proveedores: [], compras: [], cierres_caja: [], movimientos: [], proyecciones_flujo: [], mensajes: [], admins: [], configuracion_negocio: [], sesiones_usuarios: [], pagos_planilla: [], presupuestos_mensuales: [], gastos_operativos: [], resenas_clientes: [] });
  const [ed, setEd] = useState(null), [crec, setCrec] = useState(0), [car, setCar] = useState({}), [cli, setCli] = useState(""), [pago, setPago] = useState("Efectivo"), [q, setQ] = useState(""), [busy, setBusy] = useState(false), [desc, setDesc] = useState(0), [quien] = useState(() => (typeof window !== "undefined" && sessionStorage.getItem("quien")) || "");
  const codigo = x.clientes.find((c) => c.id === +cli)?.codigo_cumple;
  const [ofrece, setOfrece] = useState(0);
  useEffect(() => { setDesc(0); setOfrece(0); if (codigo) db.rpc("cupon_valido", { p_codigo: codigo }).then((r) => setOfrece(r.data || 0)); }, [codigo]);
  const felicitar = (id) => { sessionStorage.setItem("quien", id); setTab("Marketing WhatsApp"); };
  useEffect(() => { if (tab !== "Marketing WhatsApp") sessionStorage.removeItem("quien"); }, [tab]);
  useEffect(() => { const { data } = db.auth.onAuthStateChange((_, v) => setS(v)); return () => data.subscription.unsubscribe(); }, []);
  const cargar = async () => {
    await db.rpc("turno");
    const columnas = { admins: "id,nombre,nivel_acceso,frecuencia_pago,modalidad_cobro,monto_tarifa,activo", productos: "id,nombre,categoria,materiales,medidas,precio,stock,foto,activo,disponible", pedidos: "id,fecha,nombre,telefono,entrega,datos,items,subtotal,envio,total,comprobante,estado,canal,pago,cliente_id,descuento" };
    const t = Object.keys(x), r = await Promise.all(t.map((n) => db.from(n).select(columnas[n] || "*").order("id", { ascending: false })));
    // Un fallo en el historial de mensajes no afecta al resto del panel
    const fallos = t.map((n, i) => ({ n, e: r[i].error })).filter((v) => v.e);
    setAviso(fallos.some((v) => v.n === "mensajes") ? "No se pudo cargar el historial de mensajes." : "");
    const otro = fallos.find((v) => v.n !== "mensajes"); if (otro) setMsg(otro.e.message);
    const d = Object.fromEntries(t.map((n, i) => [n, r[i].data || []]));
    const [{ data: yo }, { data: k }] = await Promise.all([db.rpc("mi_perfil"), db.rpc("costos")]);
    d.productos = d.productos.map((p) => ({ ...p, costo_fabricacion: k?.productos?.[p.id] }));
    d.pedidos = d.pedidos.map((p) => ({ ...p, costo: k?.pedidos?.[p.id] || 0 }));
    setX(d);
    setRol(yo?.nivel || 0);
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
        if (await hacer(ed ? db.from("productos").update(f).eq("id", ed.id) : db.from("productos").insert(f))) { setEd(null); form.reset(); }
  }
  async function ver(ruta) {
    const w = window.open();
    const { data, error } = await db.storage.from("comprobantes").createSignedUrl(ruta, 120);
    if (error) { w.close(); setMsg(error.message); } else w.location = data.signedUrl;
  }
  const oculto = x.configuracion_negocio[0]?.modulos_visibles || {};
  const permitido = rol === 3 ? MENU : rol === 2 ? ["Dashboard", "POS", "Pedidos online", "Clientes", "Marketing WhatsApp", "Cierres de caja", "Joyas e inventario"] : ["Pedidos online"];
  const menu = permitido.filter((t) => t === "Menú" || oculto[t] !== false);
  const vista = permitido.includes(tab) && (rol === 3 || menu.includes(tab)) ? tab : menu[0];
  const visible = async (t) => {
    const antes = x.configuracion_negocio;
    const nuevo = { ...oculto, [t]: oculto[t] === false };
    setX((v) => ({ ...v, configuracion_negocio: [{ ...v.configuracion_negocio[0], id: 1, modulos_visibles: nuevo }] }));
    const { data, error } = await db.from("configuracion_negocio").update({ modulos_visibles: nuevo }).eq("id", 1).select("id");
    if (error || !data?.length) { setX((v) => ({ ...v, configuracion_negocio: antes })); setMsg(error?.message || "No se guardó: falta la fila id = 1 o no tenés permiso."); }
    else setMsg("✓ Listo");
  };
  const toggle = (on, fn) => <input type="checkbox" role="switch" className="sw" checked={on} onChange={fn} />;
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
    <nav>{menu.map((t) => <Link key={t} href={"/admin/" + RUTAS[t]} className={t === vista ? "nav on" : "nav"}>{t}</Link>)}<form onSubmit={async (e) => { e.preventDefault(); const { data } = await db.rpc("turno", { p_pin: e.target.pin.value }); if (data) window.location.reload(); else setMsg("PIN incorrecto o bloqueado por 15 minutos"); }}><input name="pin" type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} placeholder="PIN de turno" required /><button>Cambiar turno</button></form><button className="off" onClick={async () => { await db.rpc("cerrar_turno"); await db.auth.signOut(); }}>Cerrar sesión</button></nav>
    <section><h2>{vista}</h2><p role="status">{msg}</p>
    {vista === "Dashboard" && <>
      <div className="g">{[["Ventas de hoy", crc(suma(deHoy, "total"))], ["Ventas hechas hoy", deHoy.length], ["Pedidos por verificar", x.pedidos.filter((p) => p.estado === "Por verificar").length], ["Caja", abierta ? "Abierta" : "Cerrada"]].map(([t, v]) => <div className="c" key={t}>{t}<h2>{v}</h2></div>)}</div>
      <Cumples clientes={x.clientes} elegir={felicitar} />
      <h3>Stock bajo (1 o menos)</h3><Tabla h={["Joya", "Stock"]} f={x.productos.filter((p) => p.activo && p.stock <= 1).map((p) => [p.nombre, p.stock || "Agotada"])} />
    </>}
    {vista === "POS" && <>
      {!abierta && <p className="c">Abrí la caja en “Cierres de caja” para vender.</p>}
      <input placeholder="Buscar joya" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="g">{x.productos.filter((p) => p.disponible && p.nombre.toLowerCase().includes(q.toLowerCase())).map((p) => <button className="off" key={p.id} disabled={(car[p.id] || 0) >= p.stock} onClick={() => setCar({ ...car, [p.id]: (car[p.id] || 0) + 1 })}>{p.nombre}<br />{crc(p.precio)} · stock {p.stock}</button>)}</div>
      <div className="c">{items.map((p) => <p key={p.id}>{car[p.id]} × {p.nombre} <button onClick={() => setCar({ ...car, [p.id]: car[p.id] - 1 })}>−</button></p>)}
        <select value={cli} onChange={(e) => setCli(e.target.value)}><option value="">Cliente de mostrador</option>{x.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre} {c.telefono}</option>)}</select>
        <select value={pago} onChange={(e) => setPago(e.target.value)}>{PAGOS.map((p) => <option key={p}>{p}</option>)}</select>
        {ofrece > 0 && <button onClick={() => setDesc(desc ? 0 : ofrece)}>{desc ? "Quitar descuento" : `🎂 Aplicar ${ofrece}% de cumpleaños`}</button>}
        <h2>{crc(totalPos - Math.round(totalPos * desc / 100))}</h2><button disabled={busy || !abierta || !items.length} onClick={vender}>Cobrar</button></div>
    </>}
    {vista === "Pedidos online" && x.pedidos.filter((p) => rol === 1 ? ["Pagado", "Enviado"].includes(p.estado) : p.canal === "Online").map((p) => <div className="c" key={p.id}>
      <b>#{p.id} {p.nombre}</b> · {p.telefono} · {p.estado} · {dia(p.fecha)}
      <p>{p.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(", ")} · {crc(p.total)} (envío {crc(p.envio)})</p>
      <p>{p.entrega}: {["provincia", "canton", "distrito", "direccion", "senas"].map((k) => p.datos[k]).filter(Boolean).join(", ")} {p.datos.gps && <a target="_blank" rel="noreferrer" href={"https://maps.google.com/?q=" + p.datos.gps}>Mapa</a>}</p>
      {rol === 1 ? ["Enviado", "Entregado"].map((e) => <button key={e} onClick={() => hacer(db.rpc("preparar", { p_id: p.id, p_estado: e }))}>{e}</button>) : <button onClick={() => ver(p.comprobante)}>Comprobante</button>}
      {rol > 1 && p.estado !== "Anulado" && ["Pagado", "Enviado", "Entregado", "Anulado"].map((e) => <button key={e} onClick={() => (e !== "Anulado" || confirm("¿Anular y devolver al inventario?")) && hacer(db.rpc("cambiar_estado", { p_id: p.id, p_estado: e }))}>{e}</button>)}
    </div>)}
    {vista === "Marketing WhatsApp" && aviso && <p role="alert">{aviso}</p>}
    {vista === "Marketing WhatsApp" && <Marketing key={quien} x={x} cfg={cfg} inicial={quien} hacer={hacer} />}
    {vista === "Clientes" && <>
      <Cumples clientes={x.clientes} elegir={felicitar} />
      <Ficha inicial={ed} onSave={(f) => guardarEn("clientes")({ ...f, telefono: f.telefono ? f.telefono.replace(/\D/g, "").slice(-8) : null })} campos={[["nombre", "Nombre"], ["telefono", "Teléfono (8 dígitos)", "text", false], ["correo", "Correo", "email", false], ["direccion", "Dirección de envío", "text", false], ["fecha_nacimiento", "Cumpleaños", "date", false], ["notas_crm", "Preferencias (metal, medidas, estilo)", "text", false]]} />
      {x.clientes.map((c) => { const h = x.pedidos.filter((p) => p.cliente_id === c.id); return <details className="c" key={c.id}><summary>{c.nombre} · {c.telefono} · {h.length} compras</summary>
        <p>{c.fecha_nacimiento} {c.correo} {c.notas_crm}</p><p>{c.direccion} {["provincia", "canton", "distrito", "direccion", "senas"].map((k) => c.datos[k]).filter(Boolean).join(", ")}</p>
        {h.map((p) => <p key={p.id}>{dia(p.fecha)} #{p.id} {crc(p.total)} ({p.estado})</p>)}{editar("clientes", c)}</details>; })}
    </>}
    {vista === "Cierres de caja" && <>
      <Ficha key={abierta ? "c" : "a"} boton={abierta ? "Cerrar caja" : "Abrir caja"} campos={[["monto", abierta ? "Efectivo contado ₡" : "Fondo inicial ₡", "number"]]} onSave={(f) => hacer(db.rpc("caja", { p_monto: +f.monto }))} />
      <Tabla h={["Apertura", "Fondo", "Efectivo", "Tarjeta", "SINPE", "Esperado", "Contado", "Diferencia"]} f={x.cierres_caja.map((c) => [new Date(c.apertura).toLocaleString("es-CR"), crc(c.inicial), ...(c.cierre ? [crc(c.efectivo), crc(c.tarjeta), crc(c.sinpe), crc(c.esperado), crc(c.contado), crc(c.contado - c.esperado)] : ["Abierta", "", "", "", "", ""])])} />
    </>}
    {vista === "Joyas e inventario" && <>
      {rol === 3 && <form className="c" key={ed?.id || "n"} onSubmit={guardar}>
        {[["nombre", "Nombre"], ["categoria", "Categoría"], ["materiales", "Materiales"], ["medidas", "Medidas"], ["precio", "Precio ₡"], ["costo_fabricacion", "Costo de fabricación ₡"], ["stock", "Stock"]].map(([k, t], i) => <label key={k}>{t}<input name={k} required={k !== "materiales" && k !== "medidas"} type={i > 3 ? "number" : "text"} min="0" defaultValue={ed?.[k]} /></label>)}
        <label>Foto<input name="archivo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
                <button>{ed ? "Guardar cambios" : "Agregar joya"}</button></form>}
      {rol === 3 && <Tabla h={["Joya", "Precio", "Costo", "Margen", "Encendida"]} f={x.productos.map((p) => [p.nombre, crc(p.precio), crc(p.costo_fabricacion), crc(p.precio - p.costo_fabricacion), toggle(p.disponible, () => hacer(db.from("productos").update({ disponible: !p.disponible }).eq("id", p.id)))])} />}
      <div className="g">{x.productos.map((p) => <div className="c" key={p.id}><img src={foto(p)} alt="" /><p>{p.nombre}<br />{p.stock ? `Stock: ${p.stock}` : "Agotada"}</p>{rol === 3 && editar("productos", p)}</div>)}</div>
      <h3>Movimientos</h3><Tabla h={["Fecha", "Joya", "Cambio", "Queda"]} f={x.movimientos.slice(0, 50).map((m) => [dia(m.fecha), x.productos.find((p) => p.id === m.producto_id)?.nombre, m.cambio, m.stock])} />
    </>}
    {vista === "Compras y proveedores" && <>
      <h3>Proveedor</h3><Ficha inicial={ed?.t === "proveedores" ? ed : null} onSave={guardarEn("proveedores")} campos={[["nombre", "Nombre"], ["telefono", "Teléfono", "text", false], ["notas", "Notas", "text", false]]} />
      {x.proveedores.map((p) => <p key={p.id}>{p.nombre} {p.telefono} {editar("proveedores", p)}</p>)}
      <h3>Compra</h3><Ficha onSave={(f) => hacer(db.from("compras").insert(f))} boton="Registrar compra" campos={[["proveedor_id", "Proveedor", x.proveedores.map((p) => [p.id, p.nombre]), false], ["tipo", "Tipo", ["Plata", "Piedras", "Empaques", "Materiales", "Joya terminada"]], ["concepto", "Detalle"], ["monto", "Monto total ₡", "number"], ["pago", "Pago", PAGOS], ["producto_id", "Sumar stock a (opcional)", x.productos.map((p) => [p.id, p.nombre]), false], ["cantidad", "Unidades", "number", false]]} />
      <Tabla h={["Fecha", "Tipo", "Detalle", "Monto"]} f={x.compras.map((c) => [c.fecha, c.tipo, c.concepto, crc(c.monto)])} />
    </>}
    {vista === "Reportes" && <>{resumen("Entrega", ["Retiro", "Expres", "Correos"], "entrega")}{resumen("Canal", ["Online", "POS"], "canal")}{resumen("Pago", PAGOS, "pago")}</>}
    {vista === "Contabilidad" && <>
      <p>Los gastos se registran en “Presupuesto y gastos”.</p>
      <Tabla h={["Mes", "Ventas joyas", "Envíos cobrados", "Costo vendido", "Gastos", "Utilidad joyas", "Compras"]} f={conta.map((c) => [c.m, crc(c.joyas), crc(c.envio), crc(c.costo), crc(c.g), crc(c.joyas - c.costo - c.g), crc(c.c)])} />
      <Tabla h={["Fecha", "Gasto", "Monto"]} f={x.gastos.map((g) => [g.fecha, g.concepto, crc(g.monto)])} />
    </>}
    {vista === "Flujo anual" && <>
      <label>Crecimiento mensual %<input type="number" value={crec} onChange={(e) => setCrec(+e.target.value)} /></label>
      <p>Base: promedio de hasta 3 meses anteriores (o el actual si no hay). Los envíos entran y salen.</p>
      <Tabla h={["Mes", "Ingresos", "Egresos", "Flujo", "Acumulado"]} f={flujo} />
      <h3>Ingresos o egresos extraordinarios</h3><Ficha onSave={guardarEn("proyecciones_flujo")} campos={[["mes", "Mes", "month"], ["concepto", "Concepto"], ["ingreso", "Ingreso ₡", "number"], ["egreso", "Egreso ₡", "number"]]} />
    </>}
    {vista === "Planilla" && <Planilla x={x} hacer={hacer} />}
    {vista === "Presupuesto y gastos" && <Presupuesto x={x} hacer={hacer} />}
    {vista === "Reseñas" && x.resenas_clientes.map((r) => <div className="c" key={r.id}><b>{r.nombre}</b> · {r.pieza} · {r.estrellas}★<p>{r.comentario}</p>
      <label>Publicada {toggle(r.aprobada, () => hacer(db.from("resenas_clientes").update({ aprobada: !r.aprobada }).eq("id", r.id)))}</label>
      <button onClick={() => confirm("¿Eliminar esta reseña?") && hacer(db.from("resenas_clientes").delete().eq("id", r.id))}>Eliminar</button></div>)}
    {vista === "Bitácora" && <Tabla h={["Usuario", "Inicio", "Cierre"]} f={x.sesiones_usuarios.slice(0, 200).map((v) => [x.admins.find((a) => a.id === v.usuario_id)?.nombre || "Sin nombre", new Date(v.inicio_sesion).toLocaleString("es-CR"), v.cierre_sesion ? new Date(v.cierre_sesion).toLocaleString("es-CR") : "Sin cerrar"])} />}
    {vista === "Usuarios" && <>
      <p>Para agregar: creá el usuario en Supabase → Authentication y escribí su correo acá. Después editalo abajo.</p>
      <Ficha boton="Agregar al equipo" onSave={(f) => hacer(db.rpc("asignar_rol", { p_correo: f.correo, p_rol: "vendedor" }))} campos={[["correo", "Correo", "email"]]} />
      {ed?.t === "admins" && <Ficha inicial={ed} onSave={async (f) => { const v = { ...f, activo: f.activo === "Sí" }; if (!v.pin_rapido) delete v.pin_rapido; const ok = await hacer(db.from("admins").update(v).eq("id", ed.id)); if (ok) setEd(null); return ok; }} campos={[["nombre", "Nombre"], ["nivel_acceso", "Nivel", [[1, "1 · Taller"], [2, "2 · Ventas"], [3, "3 · Admin"]]], ["frecuencia_pago", "Frecuencia", ["semanal", "quincenal", "mensual"]], ["modalidad_cobro", "Cobra por", ["hora", "turno", "fijo"]], ["monto_tarifa", "Tarifa ₡", "number"], ["pin_rapido", "PIN nuevo (4 dígitos)", "password", false], ["activo", "Activo", ["Sí", "No"]]]} />}
      {x.admins.map((a) => <p key={a.id}>{a.nombre || a.id.slice(0, 8)} · nivel {a.nivel_acceso} · {a.activo ? "activo" : "bloqueado"} {editar("admins", { ...a, activo: a.activo ? "Sí" : "No" })}</p>)}
    </>}
    {vista === "Menú" && <div className="menu-grid">
      <style>{`.menu-grid{display:grid;grid-template-columns:1fr;gap:8px}@media(min-width:600px){.menu-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(min-width:1024px){.menu-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}.menu-grid .c{display:flex;align-items:center;gap:8px;margin:0;padding:6px 10px;font-size:14px}.menu-grid span{flex:1}.menu-grid .admin{margin:0;padding:4px 8px;font-size:12px;white-space:nowrap}.menu-grid .sw{flex:none;margin:0}`}</style>
      {MENU.filter((t) => t !== "Menú").map((t) => <div className="c" key={t}>{toggle(oculto[t] !== false, () => visible(t))}<span>{t}</span><Link className="admin" href={"/admin/" + RUTAS[t]}>Abrir módulo</Link></div>)}
    </div>}
    {vista === "Ajustes" && cfg.id && <QrTienda logo={cfg.logo_url} />}
    {vista === "Ajustes" && cfg.id && <Marca key={cfg.logo_url + cfg.eslogan} cfg={cfg} hacer={hacer} />}
    {vista === "Ajustes" && <Ficha key={JSON.stringify(cfg)} inicial={cfg} onSave={(f) => hacer(db.from("config").update(f).eq("id", 1))} campos={[["sinpe_numero", "Número SINPE"], ["sinpe_nombre", "Nombre del titular SINPE"], ["envio_expres", "Tarifa exprés ₡", "number"], ["envio_correos", "Tarifa Correos ₡", "number"], ["descuento_cumpleanos", "Descuento de cumpleaños %", "number"], ["vigencia_cumple", "Días de vigencia desde el cumpleaños", "number"]]} />}
    </section>
  </div>);
}
