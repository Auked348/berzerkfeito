import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { trackFunnel } from "@/lib/utm";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductGrid } from "@/components/ProductGrid";
import { products } from "@/lib/products";
import bannerDesktop from "@/assets/hello-kitty-banner-desktop.png";
import bannerMobile from "@/assets/hello-kitty-banner-mobile.png";

export const Route = createFileRoute("/colecao/hello-kitty")({
  head: () => ({
    meta: [
      { title: "Hello Kitty — Colaboração Sanrio Brasil | Berzerk" },
      {
        name: "description",
        content:
          "Coleção Hello Kitty — colaboração oficial com a Sanrio Brasil. Oversized exclusivas, edição limitada.",
      },
    ],
  }),
  component: HelloKittyPage,
});

function HelloKittyPage() {
  useEffect(() => { trackFunnel("collection_view"); }, []);
  const helloKitty = products.filter((p) => p.collection === "hello-kitty");
  return (
    <div className="min-h-screen bg-white text-black">
      <Header />
      <main>
        <section className="bg-black">
          <picture>
            <source media="(max-width: 767px)" srcSet={bannerMobile} />
            <img
              src={bannerDesktop}
              alt="Hello Kitty — Colaboração Sanrio Brasil x Berzerk"
              className="w-full h-auto object-cover"
              loading="eager"
            />
          </picture>
        </section>

        {/* Promo Banner */}
        <section className="relative overflow-hidden bg-neutral-900 py-10 md:py-14">
          <div className="absolute inset-0 opacity-20">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)",
                animation: "shimmer 2.5s infinite",
              }}
            />
          </div>
          <div className="relative z-10 mx-auto max-w-4xl px-4 text-center">
            <p className="mb-2 text-xs font-semibold tracking-[0.25em] text-neutral-400 uppercase">
              Promoção Exclusiva
            </p>
            <h2
              className="font-display text-4xl font-black tracking-tight sm:text-5xl md:text-6xl text-pink-500"
              style={{
                textShadow: "0 0 30px rgba(255,255,255,0.15)",
              }}
            >
              LEVE 3 PAGUE 2
            </h2>
            <p className="mt-3 text-sm font-medium text-neutral-300 md:text-base">
              Na coleção Hello Kitty — adicione 3 camisas no carrinho e pague apenas 2
            </p>
          </div>
          <style>{`
            @keyframes shimmer {
              0% { transform: translateX(-100%); }
              100% { transform: translateX(100%); }
            }
          `}</style>
        </section>

        <ProductGrid
          eyebrow=""
          title=""
          products={helloKitty}
        />
      </main>
      <Footer />
    </div>
  );
}
