import { Search, Heart, ShoppingBag, X } from "lucide-react";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useCart } from "@/lib/cart";

const logo = "https://berzerk.com.br/cdn/shop/files/grrgr_a1511cc4-084c-4146-86c4-0cb84f2eb8d1.png?v=1768481200&width=165";

type NavItem = { label: string; to?: string; params?: Record<string, string> };
const NAV: NavItem[] = [
  { label: "Freaky Season", to: "/colecao/freaky-season" },
  { label: "Hello Kitty", to: "/colecao/hello-kitty" },
  { label: "Oversized", to: "/colecao/$slug", params: { slug: "oversized" } },
  { label: "Tech Modal", to: "/colecao/$slug", params: { slug: "tech-modal" } },
  { label: "Poliamida Tech", to: "/colecao/$slug", params: { slug: "poliamida-tech" } },
];

function NavLink({ item, onClick, className }: { item: NavItem; onClick?: () => void; className?: string }) {
  const cls = className || "hover:text-white/70 transition-colors whitespace-nowrap";
  if (!item.to) return <a href="#" className={cls}>{item.label}</a>;
  const props: Record<string, unknown> = { to: item.to, onClick, className: cls };
  if (item.params) props.params = item.params;
  return <Link {...(props as any)}>{item.label}</Link>;
}

export function Header() {
  const [open, setOpen] = useState(false);
  const { openCart, totalItems } = useCart();
  return (
    <>
      <header className="sticky top-0 z-50 bg-black text-white">
        <div className="bg-black border-b border-white/10 py-2 text-center text-[11px] sm:text-xs tracking-wide px-2 min-h-[28px] sm:min-h-[32px] flex items-center justify-center">
          <strong className="font-semibold">FRETE GRÁTIS</strong>&nbsp;em compras acima de R$100,00
        </div>
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 sm:gap-4 px-3 sm:px-4 py-3 sm:py-4 min-h-[56px] sm:min-h-[64px] relative">
          <button
            className="lg:hidden text-white shrink-0 z-10"
            onClick={() => setOpen(true)}
            aria-label="Menu"
          >
            <svg width="22" height="14" viewBox="0 0 22 14" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M2 8H20C20.2812 8 20.5156 7.90625 20.7031 7.71875C20.9062 7.51562 21.0078 7.27344 21.0078 6.99219C21.0078 6.72656 20.9062 6.5 20.7031 6.3125C20.5156 6.10938 20.2812 6.00781 20 6.00781H2C1.71875 6.00781 1.47656 6.10938 1.27344 6.3125C1.08594 6.5 0.992188 6.72656 0.992188 6.99219C0.992188 7.27344 1.08594 7.51562 1.27344 7.71875C1.47656 7.90625 1.71875 8 2 8ZM2 2H20C20.2812 2 20.5156 1.90625 20.7031 1.71875C20.9062 1.51563 21.0078 1.27344 21.0078 0.992188C21.0078 0.726562 20.9062 0.5 20.7031 0.3125C20.5156 0.109375 20.2812 0.0078125 20 0.0078125H2C1.71875 0.0078125 1.47656 0.109375 1.27344 0.3125C1.08594 0.5 0.992188 0.726562 0.992188 0.992188C0.992188 1.27344 1.08594 1.51563 1.27344 1.71875C1.47656 1.90625 1.71875 2 2 2ZM2 14H20C20.2812 14 20.5156 13.9062 20.7031 13.7188C20.9062 13.5156 21.0078 13.2734 21.0078 12.9922C21.0078 12.7266 20.9062 12.5 20.7031 12.3125C20.5156 12.1094 20.2812 12.0078 20 12.0078H2C1.71875 12.0078 1.47656 12.1094 1.27344 12.3125C1.08594 12.5 0.992188 12.7266 0.992188 12.9922C0.992188 13.2734 1.08594 13.5156 1.27344 13.7188C1.47656 13.9062 1.71875 14 2 14Z" fill="currentColor"/>
            </svg>
          </button>
          <Link to="/" className="absolute left-1/2 -translate-x-1/2 lg:static lg:translate-x-0 flex items-center gap-2 shrink-0">
            <img src={logo} alt="Berzerk — Home" className="h-8 sm:h-10 w-auto object-contain" width={165} height={40} />
          </Link>
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
            {NAV.map((item) => (
              <NavLink key={item.label} item={item} />
            ))}
          </nav>
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <button aria-label="Buscar" className="hover:text-white/70">
              <Search size={20} />
            </button>
            <button aria-label="Favoritos" className="hover:text-white/70 hidden sm:block">
              <Heart size={20} />
            </button>
            <button
              aria-label="Carrinho"
              onClick={openCart}
              className="relative hover:text-white/70"
            >
              <ShoppingBag size={20} />
              {totalItems > 0 && (
                <span className="absolute -right-2 -top-2 rounded-full bg-white text-black text-[10px] font-bold w-4 h-4 flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu — slide from left */}
      <div
        className={`fixed inset-0 z-[100] lg:hidden transition-opacity duration-300 ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
        onClick={() => setOpen(false)}
      >
        <div className="absolute inset-0 bg-black/50" />
      </div>
      <div
        className={`fixed top-0 left-0 bottom-0 z-[101] w-[85%] max-w-[380px] flex flex-col lg:hidden transition-transform duration-300 ease-in-out ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        {/* Header do menu — fundo mais claro */}
        <div className="flex items-center justify-between px-5 py-5 bg-[#2a2a2a] border-b border-white/10">
          <span className="text-base font-bold text-white">Menu</span>
          <button onClick={() => setOpen(false)} aria-label="Fechar menu" className="text-white">
            <X size={22} />
          </button>
        </div>
        {/* Body do menu — fundo mais escuro */}
        <nav className="flex flex-col flex-1 overflow-y-auto px-5 bg-[#1a1a1a]">
          {NAV.map((item) => (
            <NavLink
              key={item.label}
              item={item}
              onClick={() => setOpen(false)}
              className="py-5 text-[15px] font-medium text-white border-b border-white/10 hover:text-white/70 transition-colors block"
            />
          ))}
          <a
            href="#"
            className="py-5 text-[15px] font-medium text-white border-b border-white/10 hover:text-white/70 transition-colors flex items-center gap-2"
          >
            <Heart size={16} />
            Lista de favoritos
          </a>
        </nav>
      </div>
    </>
  );
}
