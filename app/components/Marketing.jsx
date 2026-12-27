"use client";
import { useState } from "react";
import { db, crc } from "@/lib/db";
import { cumple } from "@/lib/cumple";
import Cumples from "./Cumples";

const NIVELES = {
  inconsciente: ["1. Inconsciente", "Hay días que merecen recordarse, y a veces basta un pequeño brillo para lograrlo. ✨ En nuestro taller en Costa Rica cada pieza nace a mano, con su propia historia."],
  problema: ["2. Consciente de la ocasión", "¿Se acerca una fecha especial? 🎁 Un regalo hecho a mano dice “pensé en vos” de una forma que dura. Contanos para quién es y te acompañamos a encontrarlo."],
  solucion: ["3. Consciente de la solución", "Cuando buscás una joya con significado, lo artesanal marca la diferencia: hecha con paciencia, pensada para vos. 💛 ¿Te mostramos algunas ideas según tu estilo?"],
  mijoska: ["4. Consciente de Mijoska", "Ya conocés un poquito de nuestra magia ✨ Queremos que seás de las primeras personas en ver las piezas disponibles. ¿Te las enseñamos?"],
  muy: ["5. Muy consciente", "Sos parte de la familia Mijoska 💛 Te ofrecemos una atención especial para apartar tu próxima pieza antes que nadie. ¿Cuál te robó el corazón?"],
  cumple: ["🎂 Cumpleaños", ""],
};

export default function Marketing({ x, cfg, inicial, hacer }) {
  const [id, setId] = useState(inicial || ""), [nivel, setNivel] = useState(""), [texto, setTexto] = useState(null);
  const c = x.clientes.find((v) => v.id === +id);
  const historial = x.pedidos.filter((p) => p.cliente_id === +id && p.estado !== "Anulado");
  const k = c && cumple(c);
  const sugerido = k?.dias === 0 ? "cumple" : historial.length > 1 ? "muy" : historial.length ? "mijoska" : "problema";
  const n = nivel || sugerido;
  function mensaje() {
    const saludo = `¡Hola, ${c.nombre.split(" ")[0]}! ✨\n\n`, firma = `\n\nCon cariño,\nMIJOSKA Joyería Artesanal 🇨🇷\n${window.location.origin}`;
    if (n !== "cumple") return saludo + NIVELES[n][1] + firma;
    return `${saludo}🎂 ¡Feliz cumpleaños! Hoy la magia es toda tuya. Que tu nuevo año brille tanto como vos.\n\nNuestro regalo: ${cfg.descuento_cumpleanos}% de descuento en joyas, desde tu cumpleaños y hasta ${cfg.vigencia_cumple} días después, una vez. Tu código: ${c.codigo_cumple}` + firma;
  }
  const final = c ? texto ?? mensaje() : "";
  const cambiar = (f, v) => { f(v); setTexto(null); };
  return (<>
    <Cumples clientes={x.clientes} elegir={(i) => { cambiar(setId, i); setNivel("cumple"); }} />
    <div className="c">
      <select value={id} onChange={(e) => { cambiar(setId, e.target.value); setNivel(""); }}><option value="">Elegí un cliente</option>{x.clientes.map((v) => <option key={v.id} value={v.id}>{v.nombre} · {v.telefono}</option>)}</select>
      {c && <>
        <p>{historial.length} compras · {crc(historial.reduce((t, p) => t + p.total, 0))} · Nivel sugerido: {NIVELES[sugerido][0]}</p>
        <p>{c.notas_crm}</p>
        {historial.slice(0, 5).map((p) => <p key={p.id}>#{p.id}: {p.items.map((i) => i.nombre).join(", ")}</p>)}
        <select value={n} onChange={(e) => cambiar(setNivel, e.target.value)}>{Object.entries(NIVELES).map(([v, [t]]) => <option key={v} value={v}>{t}</option>)}</select>
        <textarea rows={10} value={final} onChange={(e) => setTexto(e.target.value)} />
        {c.telefono ? <a className="admin" target="_blank" rel="noreferrer" href={`https://wa.me/506${c.telefono}?text=${encodeURIComponent(final)}`} onClick={() => hacer(db.from("mensajes").insert({ cliente_id: c.id, nivel: NIVELES[n][0], texto: final }))}>Abrir WhatsApp</a> : <p>Este cliente no tiene teléfono.</p>}
        {x.mensajes.filter((m) => m.cliente_id === c.id).map((m) => <p key={m.id}>✓ {new Date(m.fecha).toLocaleDateString("es-CR")} · {m.nivel}</p>)}
      </>}
    </div>
  </>);
}
