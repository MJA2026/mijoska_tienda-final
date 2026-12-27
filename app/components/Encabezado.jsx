"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/db";

export default function Encabezado() {
  const [c, setC] = useState(null);
  useEffect(() => {
    const leer = () => db.from("config").select("logo_url,eslogan").eq("id", 1).single().then((r) => setC(r.data || { eslogan: "Piezas hechas a mano en Costa Rica" }));
    leer();
    window.addEventListener("config", leer);
    return () => window.removeEventListener("config", leer);
  }, []);
  return (
    <header>
      <a className="discreto" href="/admin">Admin</a>
      <a className="logo" href="/">{c && <img src={c.logo_url || "/logo-mijosca.png"} alt="MIJOSKA Joyería Artesanal" />}</a>
      {c?.eslogan && <p>{c.eslogan}</p>}
    </header>
  );
}
