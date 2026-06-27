import { useRef } from "react";
import Autoplay from "embla-carousel-autoplay";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { Link } from "@tanstack/react-router";

const cats = [
  {
    title: "Oversized",
    image:
      "https://berzerk.com.br/cdn/shop/files/batch_Oversized_-_Desktop_copia_2.webp?v=1770147149&width=1126",
    slug: "oversized",
  },
  {
    title: "Tech Modal",
    image:
      "https://berzerk.com.br/cdn/shop/files/batch_Tech_Modal_-_Desktop_copia_2_1.webp?v=1770148556&width=1126",
    slug: "tech-modal",
  },
  {
    title: "Poliamida Tech",
    image:
      "https://berzerk.com.br/cdn/shop/files/batch_Poliamida_Tech_-_Desktop_copia_2.webp?v=1770147149&width=1126",
    slug: "poliamida-tech",
  },
];

function Card({ c }: { c: (typeof cats)[number] }) {
  return (
    <Link
      to="/colecao/$slug"
      params={{ slug: c.slug }}
      className="group block relative overflow-hidden rounded-2xl bg-neutral-50"
    >
      <img
        src={c.image}
        alt={c.title}
        className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105"
        loading="lazy"
        width={600}
        height={750}
      />
    </Link>
  );
}

export function CategoryCards() {
  const autoplay = useRef(
    Autoplay({ delay: 3000, stopOnInteraction: true, stopOnMouseEnter: true }),
  );

  return (
    <section className="py-6">
      {/* Mobile carousel */}
      <div className="md:hidden">
        <Carousel
          opts={{ loop: true, align: "center", dragFree: false }}
          plugins={[autoplay.current]}
          className="w-full"
        >
          <CarouselContent className="-ml-3 px-4">
            {cats.map((c) => (
              <CarouselItem key={c.title} className="pl-3 basis-[85%]">
                <Card c={c} />
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </div>

      {/* Desktop grid */}
      <div className="hidden md:grid mx-auto max-w-[1400px] px-4 grid-cols-3 gap-4">
        {cats.map((c) => (
          <Card key={c.title} c={c} />
        ))}
      </div>
    </section>
  );
}
