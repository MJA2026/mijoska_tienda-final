import "./globals.css";
export const metadata = { title: "MIJOSKA Joyería Artesanal", icons: { icon: "/logo.png" } };
export default function L({ children }) {
  return <html lang="es-CR"><body><main><header><img src="/logo.png" alt="MIJOSKA Joyería Artesanal" /></header>{children}</main></body></html>;
}
