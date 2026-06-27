import type { Product } from "@/lib/products";
import { ProductCard } from "./ProductCard";

type Props = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  products: Product[];
};

export function ProductGrid({ title, subtitle, eyebrow, products }: Props) {
  const hasHeader = !!(title || eyebrow || subtitle);
  return (
    <section className={`mx-auto max-w-[1400px] px-4 ${hasHeader ? "py-12" : "pt-6 pb-12"}`}>
      {hasHeader && (
        <div className="mb-8 text-center">
          {eyebrow && (
            <p className="text-xs tracking-[0.3em] text-neutral-500 mb-2">{eyebrow}</p>
          )}
          {title && (
            <h2 className="font-display text-3xl md:text-4xl font-black tracking-tight">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="mt-3 text-sm text-neutral-600 max-w-2xl mx-auto">{subtitle}</p>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-6 md:gap-x-4">
        {products.map((p) => (
          <ProductCard key={p.slug} p={p} />
        ))}
      </div>
    </section>
  );
}
