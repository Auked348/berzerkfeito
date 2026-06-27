import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { trackFunnel } from "@/lib/utm";

import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { CategoryCards } from "@/components/CategoryCards";
import { TechCollections } from "@/components/TechCollections";
import { ProductCarousel } from "@/components/ProductCarousel";
import { Footer } from "@/components/Footer";
import { InstagramStrip } from "@/components/InstagramStrip";
import { Link } from "@tanstack/react-router";
import { products } from "@/lib/products";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Berzerk — Oversized, Tech Modal e Poliamida Tech" },
      {
        name: "description",
        content:
          "Roupas oversized e tech para academia. O melhor custo benefício do Brasil. Frete grátis em compras acima de R$100.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  useEffect(() => { trackFunnel("home_view"); }, []);
  const oversized = products.filter((p) => p.collection === "oversized");
  const helloKitty = products.filter((p) => p.collection === "hello-kitty");
  const techModal = products.filter((p) => p.collection === "tech-modal");
  const poliamida = products.filter((p) => p.collection === "poliamida-tech");
  return (
    <div className="min-h-screen bg-white text-black">
      <Header />
      <main>
        <Hero />
        <CategoryCards />

        <ProductCarousel
          eyebrow="Em Alta"
          title="Mais que Oversized"
          subtitle="Materiais premium, caimento perfeito e a identidade que ajudou a popularizar o Oversized nas academias do Brasil."
          products={[...helloKitty.slice(0, 3), ...oversized]}
        />

        <TechCollections
          title="Design funcional. Performance real."
          subtitle="Toda peça é criada para suportar intensidade, movimento e rotina. Tecidos tech, design clean e funcionalidade do treino ao dia a dia."
          techModal={techModal}
          poliamida={poliamida}
        />
        <InstagramStrip />
      </main>
      <Footer />
    </div>
  );
}
