import "./globals.css";
import Encabezado from "./components/Encabezado";
export const metadata = { title: "MIJOSKA Joyería Artesanal", icons: { icon: "/logo-mijosca.png" } };
export default function L({ children }) {
  return <html lang="es-CR"><body><main><Encabezado />{children}</main></body></html>;
}
