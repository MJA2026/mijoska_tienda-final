"use client";
import { useEffect, useState } from "react";
import Resenas from "./components/Resenas";
import { db, crc, foto } from "@/lib/db";

export default function Tienda() {
  const [ps, setPs] = useState(null), [cfg, setCfg] = useState({}), [car, setCar] = useState({});
  const [entrega, setEntrega] = useState("Retiro"), [d, setD] = useState({});
  const [file, setFile] = useState(null), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [cupon, setCupon] = useState(""), [pct, setPct] = useState(0);
  const cargar = () => {
    db.from("productos").select("id,nombre,categoria,materiales,medidas,precio,stock,foto").eq("activo", true).then((r) => { setPs(r.data || []); if (r.error) setMsg("No pudimos cargar el catálogo. Recargá la página."); });
    db.from("config").select("*").single().then((r) => setCfg(r.data || {}));
  };
  useEffect(cargar, []);
  const items = (ps || []).filter((p) => car[p.id]);
  const envio = { Retiro: 0, Expres: cfg.envio_expres, Correos: cfg.envio_correos }[entrega] || 0;
  const sub = items.reduce((s, p) => s + p.precio * car[p.id], 0), rebaja = Math.round(sub * pct / 100);
  const total = sub + envio - rebaja;
  async function validar() {
    const { data } = await db.rpc("cupon_valido", { p_codigo: cupon });
    setPct(data || 0); setMsg(data ? `🎂 ¡Feliz cumpleaños! ${data}% aplicado.` : "Ese teléfono o código no tiene descuento vigente.");
  }
  const campo = (k, t) => <input key={k} required placeholder={t} value={d[k] || ""} onChange={(e) => setD({ ...d, [k]: e.target.value })} />;
  const gps = () => navigator.geolocation.getCurrentPosition(
    ({ coords }) => setD((x) => ({ ...x, gps: `${coords.latitude},${coords.longitude}` })),
    () => setMsg("Activá la ubicación e intentá de nuevo"), { enableHighAccuracy: true });

  async function pedir(e) {
    e.preventDefault();
    if (!file) return setMsg("Adjuntá el comprobante SINPE");
    if (entrega === "Expres" && !d.gps) return setMsg("Compartí tu ubicación GPS");
    setBusy(true); setMsg("");
    const clave = crypto.randomUUID(), ruta = `${clave}/comprobante`;
    let { error, data } = await db.storage.from("comprobantes").upload(ruta, file);
    if (!error) ({ error, data } = await db.rpc("comprar", { p_pos: false, p_cupon: pct ? cupon : "", p: { clave, comprobante: ruta, entrega, datos: d, nombre: d.nombre, telefono: d.telefono, total: sub + envio, items: items.map((p) => ({ id: p.id, cantidad: car[p.id] })) } }));
    setBusy(false);
    if (error) { setMsg(error.message); return cargar(); }
    setCar({}); setFile(null); setPct(0); setCupon(""); cargar(); setMsg(`Pedido #${data} recibido. Verificaremos tu SINPE.`);
  }

  return (<>
    {msg && <p role="status" className="c">{msg}</p>}
    <section className="hero">
      {!ps ? <p role="status">✦ Preparando las primeras piezas…</p> : !ps.length && !msg && <p className="c">✦ Muy pronto vas a ver aquí nuestra colección.</p>}
    </section>
    <div className="g">{(ps || []).map((p) => (
      <article className="c" key={p.id}>
        <img src={foto(p)} alt={p.nombre} />
        <h3>{p.nombre}</h3><p>{p.materiales}<br />{p.medidas}</p><b>{crc(p.precio)}</b><br />
        {p.stock === 0 ? <button disabled>Agotada</button> : car[p.id]
          ? <><button onClick={() => setCar({ ...car, [p.id]: car[p.id] - 1 })}>−</button>{car[p.id]} <button disabled={car[p.id] >= p.stock} onClick={() => setCar({ ...car, [p.id]: car[p.id] + 1 })}>+</button></>
          : <button onClick={() => setCar({ ...car, [p.id]: 1 })}>Agregar</button>}
      </article>))}
    </div>
    {items.length > 0 && <form className="c" onSubmit={pedir}>
      <h2>Tu pedido</h2>
      {items.map((p) => <p key={p.id}>{car[p.id]} × {p.nombre}: {crc(p.precio * car[p.id])}</p>)}
      {campo("nombre", "Nombre")}{campo("telefono", "WhatsApp")}
      <select value={entrega} onChange={(e) => setEntrega(e.target.value)}>
        <option value="Retiro">Retiro personal</option><option value="Expres">Envío exprés local</option><option value="Correos">Correos de Costa Rica</option>
      </select>
      {entrega === "Expres" && <><button type="button" onClick={gps}>{d.gps ? "✓ Ubicación capturada" : "📍 Compartir ubicación GPS"}</button>{campo("senas", "Señas exactas")}</>}
      {entrega === "Correos" && [["provincia", "Provincia"], ["canton", "Cantón"], ["distrito", "Distrito"], ["direccion", "Dirección exacta"]].map(([k, t]) => campo(k, t))}
      <input placeholder="¿Cumpleaños? Tu teléfono o código" value={cupon} onChange={(e) => { setCupon(e.target.value); setPct(0); }} />
      <button type="button" onClick={validar}>Aplicar descuento</button>
      {rebaja > 0 && <p>Descuento de cumpleaños: −{crc(rebaja)}</p>}
      <p>Envío: {crc(envio)}</p><h2>Total: {crc(total)}</h2>
      <div className="sinpe">
        <h3>Pago por SINPE Móvil</h3>
        <p>Número</p><strong>{cfg.sinpe_numero || "Sin configurar"}</strong>
        {cfg.sinpe_numero && <button type="button" className="ancho" onClick={() => navigator.clipboard.writeText(cfg.sinpe_numero).then(() => setCopiado(true), () => setMsg("No se pudo copiar. Copiá el número a mano."))}>{copiado ? "✓ Número copiado" : "Copiar número"}</button>}
        <p>A nombre de <b>{cfg.sinpe_nombre || "(sin configurar)"}</b></p>
        <p>Monto exacto (joyas + envío)</p><strong>{crc(total)}</strong>
        <label>Foto o captura del comprobante (obligatoria)
          <input type="file" required accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files[0] || null)} />
        </label>
      </div>
      <button disabled={busy || !cfg.sinpe_numero || !file}>{busy ? "Enviando…" : "Confirmar pedido"}</button>
    </form>}
    <Resenas />
  </>);
}
