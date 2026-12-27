import Bienvenida from "./components/Bienvenida";

// Agregá tus piezas aquí. Las fotos van en public/productos/
// Ejemplo: { nombre: "Nombre de la pieza", precio: 12000, foto: "/productos/foto.jpg" },
const PRODUCTOS = [];

export default function Inicio() {
  return (
    <main className="min-h-screen bg-black text-white">
      <Bienvenida />
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <h2 className="mb-8 text-center font-serif text-3xl text-[#F3D06B]">Catálogo</h2>
        {PRODUCTOS.length === 0 ? (
          <p className="rounded-2xl border border-[#D4AF37]/40 p-10 text-center text-neutral-300">
            Estamos preparando las primeras piezas. ¡Volvé pronto! ✨
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {PRODUCTOS.map((p) => (
              <article key={p.nombre} className="overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-neutral-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.foto} alt={p.nombre} className="aspect-square w-full object-cover" />
                <div className="p-4 text-center">
                  <h3 className="font-serif text-lg">{p.nombre}</h3>
                  <p className="font-semibold text-[#F3D06B]">₡{p.precio.toLocaleString("es-CR")}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
