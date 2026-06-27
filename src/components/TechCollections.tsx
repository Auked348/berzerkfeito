import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import type { Product } from "@/lib/products";
import { ProductCard } from "./ProductCard";

type Props = {
  title: string;
  subtitle?: string;
  techModal: Product[];
  poliamida: Product[];
};

type TabKey = "tech-modal" | "poliamida-tech";

export function TechCollections({ title, subtitle, techModal, poliamida }: Props) {
  const items = useMemo(
    () => [
      ...techModal.map((p) => ({ p, cat: "tech-modal" as TabKey })),
      ...poliamida.map((p) => ({ p, cat: "poliamida-tech" as TabKey })),
    ],
    [techModal, poliamida],
  );
  const poliStart = techModal.length;

  const autoplay = useRef(
    Autoplay({
      delay: 3000,
      stopOnInteraction: false,
      stopOnMouseEnter: true,
      stopOnFocusIn: true,
    }),
  );

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: "start", dragFree: true, containScroll: "trimSnaps" },
    [autoplay.current],
  );

  const [active, setActive] = useState<TabKey>("tech-modal");

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    const idx = emblaApi.selectedScrollSnap();
    setActive(idx >= poliStart ? "poliamida-tech" : "tech-modal");
  }, [emblaApi, poliStart]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi, onSelect]);

  const handleClick = (key: TabKey) => {
    setActive(key);
    if (emblaApi) {
      emblaApi.scrollTo(key === "tech-modal" ? 0 : poliStart);
      autoplay.current.reset();
    }
  };

  return (
    <section className="bg-white py-12 md:py-16">
      <div className="mx-auto max-w-[1400px] px-4">
        <div className="mb-6 text-center">
          <h2 className="font-display text-3xl md:text-4xl font-black tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-3 text-sm text-neutral-600 max-w-2xl mx-auto">
              {subtitle}
            </p>
          )}
        </div>

        <div className="sticky top-16 z-30 -mx-4 mb-6 bg-white/95 backdrop-blur px-4 py-3">
          <div className="flex justify-center gap-2">
            <TabButton
              label="Tech Modal"
              active={active === "tech-modal"}
              onClick={() => handleClick("tech-modal")}
            />
            <TabButton
              label="Poliamida Tech"
              active={active === "poliamida-tech"}
              onClick={() => handleClick("poliamida-tech")}
            />
          </div>
        </div>

        <div className="overflow-hidden -mx-4 px-4" ref={emblaRef}>
          <div className="flex gap-3 md:gap-5">
            {items.map(({ p }) => (
              <div
                key={p.slug}
                className="shrink-0 basis-[78%] sm:basis-[45%] md:basis-[32%] lg:basis-[24%]"
              >
                <div className="overflow-hidden rounded-3xl bg-neutral-50 transition-transform duration-500 ease-out hover:-translate-y-1">
                  <ProductCard p={p} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function TabButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
        active
          ? "bg-black text-white"
          : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
      }`}
    >
      {label}
    </button>
  );
}
