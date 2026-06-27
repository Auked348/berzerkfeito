import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { trackFunnel } from "@/lib/utm";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductGrid } from "@/components/ProductGrid";
import { products, type Product } from "@/lib/products";

const COLLECTIONS: Record<
  string,
  { title: string; eyebrow: string; subtitle: string; filter: Product["collection"] }
> = {
  oversized: {
    title: "Oversized",
    eyebrow: "Coleção",
    subtitle:
      "Materiais premium, caimento perfeito e a identidade que ajudou a popularizar o Oversized nas academias do Brasil.",
    filter: "oversized",
  },
  "tech-modal": {
    title: "Tech Modal",
    eyebrow: "Coleção",
    subtitle:
      "Toque suave, leveza e respirabilidade. Tech Modal para treinar e usar o dia inteiro.",
    filter: "tech-modal",
  },
  "poliamida-tech": {
    title: "Poliamida Tech",
    eyebrow: "Coleção",
    subtitle:
      "Tecido de alta performance, secagem rápida e resistência. Feito para suportar intensidade.",
    filter: "poliamida-tech",
  },
  acessorios: {
    title: "Acessórios",
    eyebrow: "Coleção",
    subtitle: "Complementos para reforçar o estilo Berzerk.",
    filter: "acessorios",
  },
  "hello-kitty": {
    title: "Hello Kitty",
    eyebrow: "Coleção",
    subtitle: "Estilo oversized com o charme da Hello Kitty. Edição limitada.",
    filter: "hello-kitty",
  },
};

export const Route = createFileRoute("/colecao/$slug")({
  head: ({ params }) => {
    const cfg = COLLECTIONS[params.slug];
    const title = cfg ? `${cfg.title} | Berzerk` : "Coleção | Berzerk";
    return {
      meta: [
        { title },
        {
          name: "description",
          content: cfg?.subtitle ?? "Coleção Berzerk.",
        },
      ],
    };
  },
  loader: ({ params }) => {
    if (!COLLECTIONS[params.slug]) throw notFound();
    return null;
  },
  notFoundComponent: () => (
    <div className="min-h-screen bg-white text-black">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-black">Coleção não encontrada</h1>
        <p className="mt-3 text-neutral-600">
          A coleção que você procura não existe.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-md bg-black px-6 py-3 text-sm font-semibold text-white"
        >
          Voltar para a home
        </Link>
      </main>
      <Footer />
    </div>
  ),
  errorComponent: () => (
    <div className="min-h-screen bg-white text-black">
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-black">Erro ao carregar coleção</h1>
      </main>
      <Footer />
    </div>
  ),
  component: CollectionPage,
});

function CollectionPage() {
  const { slug } = Route.useParams();
  useEffect(() => { trackFunnel("collection_view"); }, [slug]);
  const cfg = COLLECTIONS[slug]!;
  const items = products.filter((p) => p.collection === cfg.filter);

  return (
    <div className="min-h-screen bg-white text-black">
      <Header />
      <main>
        <ProductGrid
          eyebrow={cfg.eyebrow}
          title={cfg.title}
          subtitle={cfg.subtitle}
          products={items}
        />
        {items.length === 0 && (
          <p className="pb-16 text-center text-sm text-neutral-500">
            Nenhum produto disponível nesta coleção no momento.
          </p>
        )}
      </main>
      <Footer />
    </div>
  );
}