import { X, Minus, Plus, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { useCart } from "@/lib/cart";
import { formatBRL } from "@/lib/products";

const FREE_SHIPPING = 100;

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, subtotal, discount3for2, total, totalItems } = useCart();

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const remaining = Math.max(0, FREE_SHIPPING - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING) * 100);

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={closeCart}
        className={`fixed inset-0 z-[60] bg-black/50 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!isOpen}
      />
      {/* Drawer */}
      <aside
        className={`fixed top-0 right-0 z-[70] h-full w-full sm:w-[420px] bg-[#1a1a1a] text-white shadow-2xl flex flex-col transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-label="Carrinho"
        aria-hidden={!isOpen}
      >
        {/* Header */}
        <header className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="text-base font-bold">
            Carrinho de compras <span className="font-normal text-neutral-400">({totalItems})</span>
          </h2>
          <button
            onClick={closeCart}
            aria-label="Fechar"
            className="p-1 hover:opacity-70"
          >
            <X size={18} />
          </button>
        </header>

        {/* Free shipping progress */}
        <div className="px-5 py-3 border-b border-white/10 bg-[#222]">
          <div className="relative h-2 w-full bg-neutral-700 rounded-full">
            <div
              className="h-full bg-emerald-500 transition-all duration-500 rounded-full"
              style={{ width: `${progress}%` }}
            />
            {/* Bolinha indicador */}
            <span
              className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-neutral-400 border-2 border-neutral-600 transition-all duration-500"
              style={{ left: `calc(${progress}% - 8px)` }}
            />
          </div>
          <p className="text-[12px] text-neutral-400 mt-2.5">
            {remaining > 0 ? (
              <>Adicione mais {formatBRL(remaining)} para ganhar <span className="text-white font-semibold">Frete Grátis!</span></>
            ) : (
              <span className="text-emerald-400 font-semibold">Parabéns! Você ganhou Frete Grátis!</span>
            )}
          </p>
        </div>

        {/* Size alert banner */}
        {items.length > 0 && (
          <div className="mx-5 mt-3 bg-amber-500/10 border border-amber-500/30 rounded-md px-3 py-2 flex items-start gap-2">
            <span className="w-5 h-5 rounded-full bg-amber-500 text-black text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">i</span>
            <p className="text-[11px] text-amber-200/90 leading-tight">
              Atencao! Antes de finalizar sua compra, confira se escolheu o tamanho correto das pecas.
            </p>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-neutral-400">
              <svg width="70" height="78" fill="none" className="mb-4 opacity-50">
                <path fill="currentColor" fillRule="evenodd" d="m2.357 32.177.732 3.764a1.13 1.13 0 1 1-2.216.433L.14 32.609c-.891-4.581 2.577-8.87 7.23-8.87H62.63c4.597 0 8.053 4.194 7.254 8.738l-6.933 39.386C62.329 75.406 59.278 78 55.698 78H15.73c-3.438 0-6.41-2.398-7.179-5.767l-1.08-4.735a1.129 1.129 0 1 1 2.201-.504l1.08 4.735c.538 2.355 2.607 4.01 4.978 4.01h39.968c2.468 0 4.594-1.79 5.03-4.268l6.933-39.386C68.22 28.899 65.798 26 62.63 26H7.37c-3.206 0-5.638 2.965-5.013 6.177Z" clipRule="evenodd"/>
                <path fill="currentColor" d="M32.633 2.802a1.805 1.805 0 0 0-.489-2.496 1.786 1.786 0 0 0-2.485.49L11.027 28.684a1.805 1.805 0 0 0 .489 2.497A1.786 1.786 0 0 0 14 30.689L32.633 2.802ZM56.038 30.501a1.786 1.786 0 0 0 2.447-.657c.495-.86.203-1.96-.654-2.458L35.096 14.172a1.786 1.786 0 0 0-2.447.656c-.495.86-.203 1.96.654 2.459L56.038 30.5Z"/>
              </svg>
              <p className="text-base font-semibold text-white mb-2">Seu carrinho esta vazio no momento!</p>
              <p className="text-xs text-neutral-500 max-w-[85%]">
                Voce pode conferir todos os produtos disponiveis e comprar alguns na loja.
              </p>
              <button
                onClick={closeCart}
                className="mt-5 h-10 px-6 bg-white text-black rounded-md text-sm font-semibold hover:bg-neutral-200 transition"
              >
                Continuar comprando
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={`${item.slug}-${item.size}`}
                  className="bg-[#232323] border border-neutral-700/50 rounded-lg p-3 flex gap-3"
                >
                  <div className="w-[85px] h-[100px] bg-white rounded-md overflow-hidden shrink-0">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-contain"
                      width={85}
                      height={100}
                      loading="lazy"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white leading-tight line-clamp-2">{item.title}</h3>
                      <p className="text-[11px] text-neutral-500 mt-1">Tamanho: {item.size}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.compareAt && (
                        <span className="text-[12px] text-neutral-500 line-through">
                          {formatBRL(item.compareAt)}
                        </span>
                      )}
                      <span className="text-[15px] font-bold text-white">
                        {formatBRL(item.price)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center border border-neutral-600 rounded-full overflow-hidden">
                        <button
                          onClick={() => updateQuantity(item.slug, item.size, item.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center text-white hover:bg-neutral-700 transition"
                          aria-label="Diminuir"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="w-7 text-center text-sm text-white font-medium border-x border-neutral-600">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.slug, item.size, item.quantity + 1)}
                          className="w-8 h-8 flex items-center justify-center text-white hover:bg-neutral-700 transition"
                          aria-label="Aumentar"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.slug, item.size)}
                        aria-label="Remover"
                        className="text-neutral-500 hover:text-red-400 transition"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <footer className="border-t border-white/10 px-5 py-4 space-y-3 bg-[#1a1a1a]">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-neutral-400">Subtotal</span>
                <span className="text-white">{formatBRL(subtotal)}</span>
              </div>
              {discount3for2 > 0 && (
                <div className="flex items-center justify-between text-sm text-emerald-400">
                  <span>Promo Leve 3, Pague 2</span>
                  <span>- {formatBRL(discount3for2)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-base font-bold pt-1 text-white">
                <span>Total</span>
                <span>{formatBRL(total)}</span>
              </div>
            </div>
            {/* Cashback */}
            <p className="text-[12px] text-emerald-400 font-medium">
              Ganhe de cashback {formatBRL(total * 0.05)}
            </p>
            <p className="text-[11px] text-neutral-500">
              Frete e descontos calculados no checkout.
            </p>
            <Link
              to="/checkout"
              onClick={closeCart}
              className="w-full h-12 bg-[#333] border border-neutral-600 text-white rounded-md font-bold text-sm hover:bg-[#444] transition flex items-center justify-center uppercase tracking-wide"
            >
              Finalizar compra
            </Link>
            <button
              onClick={closeCart}
              className="w-full h-10 border border-neutral-600 text-neutral-300 rounded-md text-xs font-medium hover:border-white hover:text-white transition"
            >
              Continuar comprando
            </button>
          </footer>
        )}
      </aside>
    </>
  );
}
