"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/db";

export default function Resenas() {
  const [l, setL] = useState([]), [abierto, setAbierto] = useState(false), [msg, setMsg] = useState("");
  useEffect(() => { db.from("resenas_clientes").select("id,nombre,pieza,estrellas,comentario").eq("aprobada", true).order("id", { ascending: false }).limit(30).then((r) => setL(r.data || [])); }, []);
  async function enviar(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const { error } = await db.from("resenas_clientes").insert({ ...f, estrellas: +f.estrellas, aprobada: false });
    setMsg(error ? "No se pudo enviar. Revisá los datos." : "¡Gracias! Tu reseña se publicará después de revisarla.");
    if (!error) setAbierto(false);
  }
  return (
    <section><h2>Lo que dicen nuestras clientas</h2>
      <div className="g">{l.map((r) => <article className="c" key={r.id}><b className="oro">{"★".repeat(r.estrellas)}{"☆".repeat(5 - r.estrellas)}</b><p>{r.comentario}</p><p>{r.nombre} · {r.pieza}</p></article>)}</div>
      <p role="status">{msg}</p>
      <button onClick={() => { setAbierto(!abierto); setMsg(""); }}>Dejar mi reseña</button>
      {abierto && <form className="c" onSubmit={enviar}>
        <input name="nombre" placeholder="Tu nombre" minLength={2} maxLength={60} required /><input name="pieza" placeholder="Pieza que compraste" maxLength={80} required />
        <select name="estrellas" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}</select>
        <textarea name="comentario" placeholder="Tu comentario" minLength={3} maxLength={600} required /><button>Enviar</button>
      </form>}
    </section>
  );
}
