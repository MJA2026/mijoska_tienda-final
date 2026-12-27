import Link from "next/link";
import LogoDorado from "./LogoDorado";

export default function Bienvenida() {
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center gap-6 bg-gradient-to-b from-black via-neutral-950 to-black px-6 py-16 text-center">
      <LogoDorado className="h-56 md:h-72" />
      <h1 className="font-serif text-4xl text-[#F3D06B] md:text-5xl">MIJOSKA</h1>
      <p className="text-sm uppercase tracking-[0.35em] text-[#D4AF37]">Joyería Artesanal</p>
      <div className="h-px w-24 bg-[#D4AF37]" />
      <p className="max-w-md text-lg text-neutral-200">Muy pronto vas a descubrir aquí nuestras primeras piezas, hechas a mano.</p>
      <Link href="/admin" className="rounded-full border border-[#D4AF37] px-8 py-3 font-semibold text-[#F3D06B] transition hover:bg-[#D4AF37] hover:text-black">
        Entrar al panel Admin
      </Link>
    </section>
  );
}
