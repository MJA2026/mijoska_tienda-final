export default function LogoDorado({ className = "h-28 md:h-32" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-mijosca.png?v=2"
      alt="MIJOSKA Joyería Artesanal"
      className={"w-auto object-contain drop-shadow-[0_0_12px_rgba(243,208,107,0.4)] " + className}
    />
  );
}
