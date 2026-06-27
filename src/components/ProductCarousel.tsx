import { useRef } from "react";
import Autoplay from "embla-carousel-autoplay";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { ProductCard } from "./ProductCard";
import type { Product } from "@/lib/products";

type Props = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  products: Product[];
};

export function ProductCarousel({ title, subtitle, eyebrow, products }: Props) {
  const autoplay = useRef(
    Autoplay({ delay: 3500, stopOnInteraction: false, stopOnMouseEnter: true }),
  );

  return (
    <section className="bg-neutral-100 py-12 md:py-16">
      <div className="mx-auto max-w-[1400px] px-4">
        <div className="mb-8 text-center">
          {eyebrow && (
            <p className="text-xs tracking-[0.3em] text-neutral-500 mb-2">
              {eyebrow}
            </p>
          )}
          <h2 className="font-display text-3xl md:text-4xl font-black tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-3 text-sm text-neutral-600 max-w-2xl mx-auto">
              {subtitle}
            </p>
          )}
        </div>

        <Carousel
          opts={{ loop: true, align: "start" }}
          plugins={[autoplay.current]}
          className="relative"
        >
          <CarouselContent className="-ml-4 md:-ml-6">
            {products.map((p) => (
              <CarouselItem
                key={p.slug}
                className="pl-4 md:pl-6 basis-full sm:basis-1/2 lg:basis-1/4"
              >
                <ProductCard p={p} />
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="hidden md:flex -left-2 lg:-left-6 size-12 bg-white shadow-md border-0 hover:bg-white" />
          <CarouselNext className="hidden md:flex -right-2 lg:-right-6 size-12 bg-white shadow-md border-0 hover:bg-white" />
        </Carousel>
      </div>
    </section>
  );
}
