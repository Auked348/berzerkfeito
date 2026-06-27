import { Link } from "@tanstack/react-router";

export function Hero() {
  const mobileImage = "https://uvifzzbfnyspqygbiyzd.supabase.co/storage/v1/object/public/lovadex-uploads/uploads/05o6haw6n9l8_1780674383992.png";
  const desktopImage = "https://cdn.shopify.com/s/files/1/0653/3975/2616/files/batch_Banner_Principal_-_Op5_-_Desktop.webp?v=1777644840";

  return (
    <section className="relative w-full">
      <Link to="/colecao/freaky-season" className="block relative">
        <picture>
          <source media="(max-width: 767px)" srcSet={mobileImage} width={941} height={1672} />
          <img
            src={desktopImage}
            alt="Entre no Modo Berzerk - Oversized"
            className="w-full object-cover block aspect-[941/1672] md:aspect-[3415/1251]"
            loading="eager"
            fetchPriority="high"
            width={3415}
            height={1251}
          />
        </picture>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center px-4 sm:flex sm:flex-col sm:items-center sm:justify-center hidden">
          <p className="text-[10px] sm:text-sm md:text-base tracking-[0.25em] sm:tracking-[0.3em] text-white/80 mb-2 sm:mb-3">
            ENTRE NO MODO BERZERK
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-8xl font-black tracking-tight">
            OVERSIZED
          </h1>
          <div className="mt-4 sm:mt-6 rounded-2xl bg-black/50 backdrop-blur px-5 sm:px-8 py-3 sm:py-4 border border-white/10">
            <p className="text-[10px] sm:text-xs tracking-widest text-white/70">A PARTIR DE</p>
            <p className="font-display text-3xl sm:text-4xl md:text-5xl font-black">
              R$ 59<span className="text-xl sm:text-2xl align-top">,90</span>
            </p>
          </div>
          <p className="mt-3 sm:mt-5 text-[11px] sm:text-sm md:text-base tracking-widest">
            ✦ O MELHOR CUSTO BENEFÍCIO DO BRASIL ✦
          </p>
          <span className="mt-3 sm:mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur px-3 sm:px-4 py-1 sm:py-1.5 text-[10px] sm:text-xs">
            🏷️ <strong>10% de cashback</strong> na próxima compra
          </span>
        </div>
      </Link>
    </section>
  );
}
