import "./globals.css";
import Link from "next/link";

export const metadata = { title: "MIJOSKA Joyería Artesanal" };

export default function RootLayout({ children }) {
  return (
    <html lang="es-CR">
      <body className="min-h-screen bg-black text-white antialiased">
        {/* Único logo del sitio */}
        <header className="flex justify-center border-b border-[#D4AF37]/20 bg-black py-6">
          <Link href="/" aria-label="Ir al inicio">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mijosca.png?v=2" alt="MIJOSKA Joyería Artesanal" className="h-24 w-auto md:h-28" />
          </Link>
        </header>
        {children}
      </body>
    </html>
  );
}
