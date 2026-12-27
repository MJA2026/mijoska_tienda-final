"use client";
import { useState } from "react";
import { db } from "@/lib/db";

export default function Marca({ cfg, hacer }) {
  const [file, setFile] = useState(null), [vista, setVista] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const guardar = async (cambios) => {
    const ok = await hacer(db.from("config").update(cambios).eq("id", 1));
    if (ok) window.dispatchEvent(new Event("config"));
    return ok;
  };
  async function enviar(e) {
    e.preventDefault();
    const cambios = { eslogan: new FormData(e.target).get("eslogan").trim() };
    setBusy(true); setError("");
    if (file) {
      const ruta = `logo-${crypto.randomUUID()}`;
      const r = await db.storage.from("joyas").upload(ruta, file);
      if (r.error) { setBusy(false); return setError(r.error.message); }
      cambios.logo_url = db.storage.from("joyas").getPublicUrl(ruta).data.publicUrl;
    }
    await guardar(cambios);
    setBusy(false);
  }
  return (
    <form className="c" onSubmit={enviar}>
      <h3>Logo y eslogan</h3>
      <img className="vista" src={vista || cfg.logo_url || "/logo-mijosca.png"} alt="Vista previa del logo" />
      <label>Nuevo logo (PNG, JPG o WEBP, máx. 8 MB)
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files[0]; setFile(f || null); setVista(f ? URL.createObjectURL(f) : ""); }} />
      </label>
      <label>Eslogan<input name="eslogan" maxLength={120} defaultValue={cfg.eslogan} /></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{busy ? "Guardando…" : "Guardar logo y eslogan"}</button>
      <button type="button" onClick={async () => { if (await guardar({ logo_url: null })) { setFile(null); setVista(""); } }}>Restaurar logo dorado</button>
    </form>
  );
}
