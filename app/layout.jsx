import "./globals.css";
export const metadata = { title: "MIJOSKA Joyería Artesanal", icons: { icon: "/logo-mijosca.png" } };
export default function L({ children }) {
  return <html lang="es-CR"><body><main><header><a href="/"><img src="/logo-mijosca.png" alt="MIJOSKA Joyería Artesanal" /></a><br /><a className="admin" href="/admin">Panel Admin</a></header>{children}</main></body></html>;
}
