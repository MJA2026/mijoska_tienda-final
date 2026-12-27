"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

const imagen = (src) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = no; i.src = src; });

export default function QrTienda({ logo }) {
  const [png, setPng] = useState(""), [url, setUrl] = useState(""), [error, setError] = useState("");
  useEffect(() => {
    let vivo = true;
    (async () => {
      const u = window.location.origin, c = document.createElement("canvas");
      await QRCode.toCanvas(c, u, { width: 1200, margin: 4, errorCorrectionLevel: "H" });
      const g = c.getContext("2d");
      try {
        const i = await imagen(logo || "/logo-mijosca.png"), caja = c.width * 0.22, x = (c.width - caja) / 2, k = (caja * 0.88) / Math.max(i.width, i.height);
        g.fillStyle = "#111111"; g.fillRect(x, x, caja, caja);
        g.drawImage(i, (c.width - i.width * k) / 2, (c.height - i.height * k) / 2, i.width * k, i.height * k);
      } catch { if (vivo) setError("No se pudo cargar el logo; el QR salió sin él."); }
      if (vivo) { setUrl(u); setPng(c.toDataURL("image/png")); }
    })();
    return () => { vivo = false; };
  }, [logo]);
  function imprimir() {
    const w = window.open();
    if (!w) return setError("Permití las ventanas emergentes para imprimir.");
    const i = w.document.createElement("img");
    i.style.cssText = "display:block;width:12cm;margin:auto";
    i.onload = () => w.print(); i.src = png; w.document.body.appendChild(i);
  }
  return (
    <div className="c qr">
      <h3>Código QR de la tienda</h3>
      {png ? <><img src={png} alt="Código QR de la tienda" /><p>{url}</p>
        <a className="admin" href={png} download="qr-mijoska.png">Descargar QR</a><button onClick={imprimir}>Imprimir</button></> : <p>Generando…</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
