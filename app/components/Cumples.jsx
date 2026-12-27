import { cumple, delMes } from "@/lib/cumple";

export default function Cumples({ clientes, elegir }) {
  const l = delMes(clientes);
  return (
    <div className="c"><h3>🎂 Cumpleañeros de hoy y del mes</h3>
      {!l.length && <p>Nadie por ahora. Agregá las fechas en Clientes.</p>}
      {l.map((c) => { const k = cumple(c); return <p key={c.id}><b>{c.nombre}</b> · {k.dias === 0 ? "¡HOY!" : `día ${k.dia}`} <button onClick={() => elegir(c.id)}>Felicitar</button></p>; })}
    </div>
  );
}
