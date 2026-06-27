import { createFileRoute, notFound, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { trackFunnel } from "@/lib/utm";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ProductGrid } from "@/components/ProductGrid";
import { products, formatBRL } from "@/lib/products";
import { useCart } from "@/lib/cart";
import {
  Heart,
  Maximize2,
  Star,
  Eye,
  CreditCard,
  Tag,
  Ruler,
  Plus,
  Shirt,
  Layers,
  Wind,
  Shield,
  Feather,
  Crown,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import freakySeasonBanner from "@/assets/products/freaky-season-banner.webp";

export const Route = createFileRoute("/produto/$slug")({
  head: ({ params }) => {
    const p = products.find((x) => x.slug === params.slug);
    return {
      meta: [
        { title: p ? `${p.title} — Berzerk` : "Produto — Berzerk" },
        {
          name: "description",
          content: p
            ? `${p.title} por ${formatBRL(p.price)}. Frete grátis acima de R$100.`
            : "Produto Berzerk",
        },
      ],
    };
  },
  loader: ({ params }) => {
    const p = products.find((x) => x.slug === params.slug);
    if (!p) throw notFound();
    return { product: p };
  },
  component: ProductPage,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center">
      Produto não encontrado.{" "}
      <Link to="/" className="underline ml-1">
        Voltar
      </Link>
    </div>
  ),
});

const SIZES = ["P", "M", "G", "GG", "XG"];

const FEATURES = [
  { Icon: Shirt, l1: "96%", l2: "ALGODÃO" },
  { Icon: Layers, l1: "GRAMATURA", l2: "195GSM" },
  { Icon: Wind, l1: "CAIMENTO", l2: "PERFEITO" },
  { Icon: Shield, l1: "RESISTENTE.", l2: "NÃO ENCOLHE." },
  { Icon: Feather, l1: "TOQUE", l2: "SUAVE" },
  { Icon: Crown, l1: "ESTILO", l2: "ÚNICO" },
];

function ProductPage() {
  const { product } = Route.useLoaderData();
  useEffect(() => { trackFunnel("product_view"); }, [product.slug]);
  const [size, setSize] = useState<string>("");
  const [sizeError, setSizeError] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [openDesc, setOpenDesc] = useState(false);
  const [openDet, setOpenDet] = useState(false);
  const { addItem } = useCart();
  const navigate = useNavigate();

  const hasSizes = product.collection !== "acessorios";

  const handleAdd = (goToCheckout = false) => {
    if (hasSizes && !size) {
      setSizeError(true);
      return false;
    }
    addItem({
      slug: product.slug,
      title: product.title,
      price: product.price,
      compareAt: product.compareAt,
      image: product.image,
      size: hasSizes ? size : "",
    });
    trackFunnel("add_to_cart");
    if (goToCheckout) navigate({ to: "/checkout" });
    return true;
  };
  const gallery = (product.gallery?.length ? product.gallery : [product.image, product.hoverImage]).filter(Boolean) as string[];
  const installment = (product.price / 12).toFixed(2).replace(".", ",");
  const off = product.compareAt
    ? Math.round(product.compareAt - product.price)
    : 0;

  return (
    <div className="min-h-screen bg-white text-black">
      {lightboxOpen && (
        <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center" onClick={() => setLightboxOpen(false)}>
          <button
            onClick={() => setLightboxOpen(false)}
            aria-label="Fechar"
            className="absolute top-4 right-4 z-[101] bg-white/90 hover:bg-white rounded-full p-2"
          >
            <X size={24} />
          </button>
          <img
            src={gallery[activeImg] ?? product.image}
            alt={product.title}
            className="max-w-[90vw] max-h-[90vh] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
      <Header />
      <main className="mx-auto max-w-[1280px] px-4 py-6 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[80px_1fr_440px] gap-4 lg:gap-8">
          {/* Thumbs - desktop only */}
          <div className="hidden lg:flex flex-col gap-2 order-1">
            {gallery.map((src, i) => (
              <button
                key={i}
                onClick={() => setActiveImg(i)}
                className={`aspect-square overflow-hidden rounded-md border ${
                  activeImg === i ? "border-black" : "border-neutral-200"
                }`}
              >
                <img src={src} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>

          {/* Main image */}
          <div className="relative bg-neutral-100 rounded-lg overflow-hidden aspect-square order-1 lg:order-2 w-full">
            <button
              onClick={() => setLightboxOpen(true)}
              aria-label="Ampliar"
              className="absolute top-3 right-3 z-10 bg-white/90 hover:bg-white rounded-full p-2 shadow-sm"
            >
              <Maximize2 size={16} />
            </button>
            <img
              src={gallery[activeImg] ?? product.image}
              alt={product.title}
              className="w-full h-full object-contain"
              loading="eager"
            />
          </div>

          {/* Thumbs - mobile horizontal */}
          {gallery.length > 1 && (
            <div className="flex lg:hidden gap-2 order-2 overflow-x-auto">
              {gallery.map((src, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImg(i)}
                  className={`shrink-0 w-16 h-16 overflow-hidden rounded-md border ${
                    activeImg === i ? "border-black" : "border-neutral-200"
                  }`}
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Info */}
          <aside className="flex flex-col order-3">
            <h1 className="text-2xl font-semibold leading-tight">{product.title}</h1>

            <div className="mt-2 flex items-center gap-3 text-sm">
              <div className="flex items-center gap-1 text-amber-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={14} fill="currentColor" strokeWidth={0} />
                ))}
                <span className="text-neutral-700 ml-1">4,9/5</span>
              </div>
              <span className="inline-flex items-center gap-1 bg-neutral-100 text-neutral-700 text-xs px-2 py-1 rounded-full">
                <Eye size={12} /> 82 ao vivo
              </span>
            </div>

            <div className="mt-4">
              {product.compareAt && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-neutral-500 line-through">
                    {formatBRL(product.compareAt)}
                  </span>
                  <span className="bg-black text-white text-[11px] font-bold px-2 py-0.5 rounded">
                    {formatBRL(off).replace(",00", "")} OFF
                  </span>
                </div>
              )}
              <div className="text-3xl font-bold mt-1">{formatBRL(product.price)}</div>
              <div className="mt-1 flex items-center gap-1 text-sm text-neutral-700">
                <CreditCard size={14} /> em até 12x de R$ {installment}
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 bg-green-100 text-green-800 text-xs font-medium px-2.5 py-1 rounded-full">
                <Tag size={12} /> 10% de cashback na próxima compra
              </div>
            </div>

            <hr className="my-5 border-neutral-200" />

            {hasSizes && <div>
              <div className="text-sm">
                <span className="text-neutral-600">Tamanho: </span>
                <span className="font-semibold">{size || "selecione"}</span>
              </div>
              <div className="mt-2 flex gap-2 flex-wrap">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    onClick={() => { setSize(s); setSizeError(false); }}
                    className={`w-11 h-11 rounded-full border text-sm font-medium transition ${
                      size === s
                        ? "bg-black text-white border-black"
                        : sizeError
                          ? "bg-white text-black border-red-500 hover:border-black"
                          : "bg-white text-black border-neutral-300 hover:border-black"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {sizeError && (
                <p className="mt-2 text-xs text-red-600 font-medium">
                  Selecione um tamanho antes de continuar.
                </p>
              )}
              <Dialog>
                <DialogTrigger asChild>
                  <button className="mt-3 inline-flex items-center gap-1.5 text-sm text-neutral-700 hover:text-black">
                    <Ruler size={14} /> Tabela de Medidas
                  </button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="font-display text-2xl">Tabela de Medidas</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <p className="text-sm text-neutral-600">
                      Modelagem <strong>Oversized</strong>. As medidas abaixo são da peça (em cm),
                      não do corpo. Para um caimento mais justo, escolha um tamanho abaixo do usual.
                    </p>
                    <div className="overflow-hidden rounded-lg border border-neutral-200">
                      <table className="w-full text-sm">
                        <thead className="bg-neutral-100 text-neutral-700">
                          <tr>
                            <th className="px-3 py-2 text-left font-semibold">Tamanho</th>
                            <th className="px-3 py-2 text-center font-semibold">Comprimento</th>
                            <th className="px-3 py-2 text-center font-semibold">Manga</th>
                            <th className="px-3 py-2 text-center font-semibold">Ombro</th>
                            <th className="px-3 py-2 text-center font-semibold">Tórax</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200">
                          {[
                            { t: "P", c: 74, m: 20, o: 56, x: 116 },
                            { t: "M", c: 78, m: 22, o: 58, x: 120 },
                            { t: "G", c: 80, m: 23, o: 60, x: 128 },
                            { t: "GG", c: 84, m: 25, o: 62, x: 136 },
                            { t: "XG", c: 87, m: 26, o: 64, x: 144 },
                          ].map((r) => (
                            <tr key={r.t} className="hover:bg-neutral-50">
                              <td className="px-3 py-2 font-semibold">{r.t}</td>
                              <td className="px-3 py-2 text-center">{r.c} cm</td>
                              <td className="px-3 py-2 text-center">{r.m} cm</td>
                              <td className="px-3 py-2 text-center">{r.o} cm</td>
                              <td className="px-3 py-2 text-center">{r.x} cm</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="rounded-lg bg-neutral-50 p-3 text-xs text-neutral-600 leading-relaxed">
                      <p><strong>Comprimento:</strong> do ombro até a barra.</p>
                      <p><strong>Manga:</strong> da costura do ombro até a ponta.</p>
                      <p><strong>Ombro a ombro:</strong> de uma costura de ombro à outra.</p>
                      <p><strong>Tórax (circunferência):</strong> medida total ao redor do peito da peça.</p>
                      <p className="mt-2">Pode haver variação de até 2 cm devido ao processo de confecção.</p>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>}

            <div className="mt-5 space-y-2">
              <button
                onClick={() => handleAdd(true)}
                className="w-full h-12 bg-black text-white rounded-md font-semibold hover:bg-neutral-800 transition"
              >
                Comprar agora
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleAdd(false)}
                  className="flex-1 h-12 bg-white text-black border border-black rounded-md font-semibold hover:bg-neutral-100 transition"
                >
                  Adicionar ao carrinho
                </button>
                <button
                  aria-label="Favoritar"
                  className="w-12 h-12 rounded-full border border-neutral-300 flex items-center justify-center hover:border-black"
                >
                  <Heart size={18} />
                </button>
              </div>
            </div>
            <p className="mt-2 text-xs text-neutral-600">
              Frete grátis nas compras acima de R$ 100
            </p>

            <div className="mt-5 grid grid-cols-3 sm:grid-cols-6 gap-3 text-center">
              {FEATURES.map(({ Icon, l1, l2 }, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <Icon size={22} />
                  <span className="text-[10px] sm:text-[9px] font-semibold leading-tight">
                    {l1}
                    <br />
                    {l2}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-neutral-200">
              <button
                onClick={() => setOpenDesc((v) => !v)}
                className="w-full flex items-center justify-between py-4 text-left font-medium"
              >
                Descrição <Plus size={18} className={openDesc ? "rotate-45 transition" : "transition"} />
              </button>
              {openDesc && (
                <div className="pb-4 text-sm text-neutral-700 whitespace-pre-wrap leading-relaxed">
                  {product.collection === "acessorios" ? (
                    <>
                      - Conheça o Conjunto Corrente + Pingente Freaky Season (Banho Ouro!){"\n\n"}
                      - Desenvolvido para quem busca estilo, personalidade e presença em qualquer ocasião, combinando design marcante com versatilidade para o dia a dia.{"\n\n"}
                      - Fabricado com acabamento premium e banho de ouro de alta qualidade, proporcionando brilho intenso e visual sofisticado.{"\n"}
                      Corrente resistente e confortável para uso prolongado, com excelente durabilidade e acabamento refinado.{"\n\n"}
                      - Pingente exclusivo Freaky Season, criado para destacar sua identidade e complementar diferentes estilos.{"\n"}
                      Tratamento especial que ajuda a preservar o brilho e a aparência da peça por mais tempo.{"\n\n"}
                      - Ideal para compor looks casuais, urbanos ou sofisticados, agregando autenticidade e elegância ao visual.
                    </>
                  ) : (
                    <>
                      - Conheça a Oversized by BERZERK!{"\n\n"}
                      - Reune alta performance com o casual, perfeito para o seu treino e para o casual, combinando estilo e versatilidade.{"\n"}
                      - Tecido Tech - 96% algodão 4% elastano. (proporcionando caimento perfeito ao corpo).{"\n"}
                      Gramatura de 195GSM.{"\n"}
                      - Gola 2x1 em Ribana Canelada (com elastano), não esgarça com o tempo.{"\n"}
                      - Tecido tecnológico com tingimento reativo (não desbota) e pré encolhido para manter sua forma original.{"\n"}
                      - Estampa em Silk Screen no Plastisol, para alta durabilidade do produto e qualidade no uso.
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="border-t border-neutral-200">
              <button
                onClick={() => setOpenDet((v) => !v)}
                className="w-full flex items-center justify-between py-4 text-left font-medium"
              >
                Detalhes do Produto <Plus size={18} className={openDet ? "rotate-45 transition" : "transition"} />
              </button>
              {openDet && (
                <ul className="pb-4 text-sm text-neutral-700 list-disc pl-5 space-y-1">
                  {product.collection === "acessorios" ? (
                    <>
                      <li>Conjunto: Corrente + Pingente Freaky Season</li>
                      <li>Acabamento: Banho Ouro</li>
                      <li>Design exclusivo Freaky Season</li>
                      <li>Alta durabilidade e resistência</li>
                      <li>Brilho intenso e acabamento premium</li>
                      <li>Fecho seguro e prático</li>
                      <li>Uso unissex</li>
                    </>
                  ) : (
                    <>
                      <li>96% Algodão / 4% Elastano</li>
                      <li>Gramatura 195GSM</li>
                      <li>Modelagem Oversized Premium</li>
                      <li>Lavar do avesso, água fria</li>
                    </>
                  )}
                </ul>
              )}
            </div>

            <div className="mt-6 border-t border-neutral-200 pt-5">
              <p className="text-xs tracking-[0.2em] text-neutral-500 mb-3">INFORMAÇÕES</p>
              <ul className="space-y-3 text-sm">
                <li className="flex gap-2">
                  <Tag size={16} className="mt-0.5 text-neutral-500" />
                  <div>
                    10% de Cashback na próxima compra.
                    <br />
                    <a href="#" className="underline text-neutral-600">
                      Saiba mais sobre o cashback.
                    </a>
                  </div>
                </li>
                <li className="flex gap-2">
                  <Shield size={16} className="mt-0.5 text-neutral-500" />
                  <div>
                    Melhor custo benefício do Brasil.
                    <br />
                    <a href="#" className="underline text-neutral-600">
                      Entenda o motivo.
                    </a>
                  </div>
                </li>
                <li className="flex gap-2">
                  <Shirt size={16} className="mt-0.5 text-neutral-500" />
                  <div>
                    Mais cuidado, mais durabilidade.
                    <br />
                    <a href="#" className="underline text-neutral-600">
                      Veja como conservar seu produto.
                    </a>
                  </div>
                </li>
                <li className="flex gap-2">
                  <CreditCard size={16} className="mt-0.5 text-neutral-500" />
                  <div>
                    A primeira troca é fácil e gratuita.
                    <br />
                    <a href="#" className="underline text-neutral-600">
                      Confira as opções de troca aqui.
                    </a>
                  </div>
                </li>
              </ul>
            </div>
          </aside>
        </div>

        {/* Leve mais, pague menos — somente fora da Freaky Season */}
        {!product.freakySeason && (
          <section className="mt-12 border-t border-neutral-200 pt-8 text-center">
            <h2 className="text-xl font-semibold">Leve mais, pague menos</h2>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {[
                { q: 3, v: 199.9 },
                { q: 4, v: 259.9 },
                { q: 5, v: 299.9 },
              ].map((o) => (
                <span
                  key={o.q}
                  className="bg-green-100 text-green-800 text-sm font-medium px-4 py-2 rounded-full"
                >
                  {o.q} por {formatBRL(o.v)}
                </span>
              ))}
            </div>
          </section>
        )}

        {product.freakySeason && (
          <section className="mt-12 flex flex-col items-center">
            <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-neutral-50 p-6 text-center shadow-sm">
              <p className="text-xs tracking-[0.25em] font-bold text-red-600">
                LEVE 3, PAGUE APENAS 2!
              </p>
              <p className="mt-3 text-sm text-neutral-700 leading-relaxed">
                Na compra de <strong>2 unidades</strong>, você ganha a{" "}
                <strong>terceira grátis</strong>.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 bg-black text-white text-sm font-semibold px-5 py-2.5 rounded-full">
                <Tag size={14} />
                10% cashback <span className="font-normal opacity-80">na próxima compra</span>
              </div>
              <p className="mt-4 text-[11px] tracking-wider text-neutral-500 uppercase">
                Desconto aplicado automaticamente no carrinho
              </p>
            </div>

          </section>
        )}
      </main>

      <ProductGrid
        eyebrow="VOCÊ TAMBÉM PODE GOSTAR"
        title="Produtos relacionados"
        products={products.filter((p) => p.slug !== product.slug).slice(0, 8)}
      />

      <Footer />
    </div>
  );
}
