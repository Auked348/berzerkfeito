import { type Product, formatBRL } from "@/lib/products";
import { Heart } from "lucide-react";
import { Link } from "@tanstack/react-router";

export function ProductCard({ p }: { p: Product }) {
  const installment = (p.price / 12).toFixed(2).replace(".", ",");
  return (
    <div className="group relative">
      <button
        aria-label="Favoritar"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
        className="absolute top-2 right-2 z-20 bg-white/90 hover:bg-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <Heart size={16} />
      </button>
      <Link to="/produto/$slug" params={{ slug: p.slug }} className="block">
        <div className="relative overflow-hidden bg-neutral-100 aspect-[3/4]">
          {p.badge && (
            <span className="absolute top-2 left-2 z-10 bg-black text-white text-xs font-bold px-2 py-1 rounded">
              {p.badge}
            </span>
          )}
          <img
            src={p.image}
            alt={p.title}
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300 group-hover:opacity-0"
            loading="lazy"
            width={400}
            height={533}
          />
          {p.hoverImage && (
            <img
              src={p.hoverImage}
              alt={p.title}
              className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              loading="lazy"
              width={400}
              height={533}
            />
          )}
        </div>
        <div className="pt-3 pb-6 px-1">
          <h3 className="text-sm font-medium text-black line-clamp-2 min-h-[2.5rem]">
            {p.title}
          </h3>
          <div className="mt-2 flex items-baseline gap-2">
            {p.compareAt && (
              <span className="text-xs text-neutral-500 line-through">
                {formatBRL(p.compareAt)}
              </span>
            )}
            <span className="text-base font-bold text-black">{formatBRL(p.price)}</span>
          </div>
          <p className="text-xs text-neutral-600 mt-1">Até 12x de R$ {installment}</p>
          <div className="mt-2 flex">
            <span className="inline-block bg-green-100 text-green-800 text-[11px] font-medium px-3 py-1 rounded-full text-center">
              Ganhe 10% de cashback
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
