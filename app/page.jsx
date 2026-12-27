import Link from "next/link";

// Agregá tus piezas aquí. Las fotos van en public/productos/
// Ejemplo: { nombre: "Nombre de la pieza", precio: 12000, foto: "/productos/foto.jpg" },
const PRODUCTOS = [];

export default function Inicio() {
  return (
    <main className="mx-auto max-w-6xl px-6 pb-20">
      <section className="flex flex-col items-center gap-5 py-16 text-center">
        <h1 className="font-serif text-4xl tracking-wide text-[#F3D06B] md:text-5xl">MIJOSKA</h1>
        <p className="text-xs uppercase tracking-[0.35em] text-[#D4AF37]">Joyería Artesanal</p>
        <div className="h-px w-20 bg-[#D4AF37]/60" />
        <p className="max-w-md text-neutral-300">Piezas hechas a mano para acompañar tus momentos especiales.</p>
        <Link href="/admin?email=admin@mijoska.com" className="mt-2 rounded-full border border-[#D4AF37] px-7 py-2.5 text-sm text-[#F3D06B] transition hover:bg-[#D4AF37] hover:text-black">
          Iniciar sesión como Admin
        </Link>
      </section>

      <h2 className="mb-8 text-center font-serif text-2xl text-[#F3D06B]">Catálogo</h2>
      {PRODUCTOS.length === 0 ? (
        <p className="border-y border-[#D4AF37]/30 py-12 text-center text-neutral-400">
          Estamos preparando las primeras piezas. ¡Volvé pronto!
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {PRODUCTOS.map((p) => (
            <article key={p.nombre} className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.foto} alt={p.nombre} className="aspect-square w-full rounded-lg object-cover" />
              <h3 className="mt-3 font-serif text-lg">{p.nombre}</h3>
              <p className="text-[#F3D06B]">₡{p.precio.toLocaleString("es-CR")}</p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
