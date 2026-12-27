import Link from "next/link";
import LogoDorado from "./LogoDorado";

export default function Bienvenida() {
  return (
    <section className="flex flex-col items-center gap-6 px-6 py-16 text-center">
      <LogoDorado className="h-56 md:h-80" />
      <h1 className="font-serif text-4xl text-[#F3D06B] md:text-5xl">MIJOSKA</h1>
      <p className="text-sm uppercase tracking-[0.35em] text-[#D4AF37]">Joyería Artesanal</p>
      <div className="h-px w-24 bg-[#D4AF37]" />
      <p className="max-w-md text-lg text-neutral-200">Piezas hechas a mano para acompañar tus momentos especiales.</p>
      <Link href="/admin?email=admin@mijoska.com" className="rounded-full border border-[#D4AF37] px-8 py-3 font-semibold text-[#F3D06B] transition hover:bg-[#D4AF37] hover:text-black">
        Iniciar sesión como Admin
      </Link>
    </section>
  );
}
