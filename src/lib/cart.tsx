import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { products } from "./products";

export type CartItem = {
  slug: string;
  title: string;
  price: number;
  compareAt?: number;
  image: string;
  size: string;
  quantity: number;
};

type CartContextValue = {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (slug: string, size: string) => void;
  updateQuantity: (slug: string, size: string, quantity: number) => void;
  clear: () => void;
  totalItems: number;
  subtotal: number;
  discount3for2: number;
  total: number;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "berzerk:cart";

const keyOf = (slug: string, size: string) => `${slug}__${size}`;

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, hydrated]);

  const subtotal = useMemo(() => items.reduce((s, i) => s + i.price * i.quantity, 0), [items]);

  const discount3for2 = useMemo(() => {
    // Pegamos todos os itens que são camisas (oversized, tech-modal ou poliamida-tech)
    const shirtCollections = ["oversized", "tech-modal", "poliamida-tech", "hello-kitty"];
    const eligibleUnits: number[] = [];
    
    items.forEach(item => {
      // Buscamos o produto para saber a coleção
      const product = products.find(p => p.slug === item.slug);
      if (product && shirtCollections.includes(product.collection)) {
        for (let i = 0; i < item.quantity; i++) {
          eligibleUnits.push(item.price);
        }
      }
    });

    // Ordenamos do mais caro para o mais barato
    eligibleUnits.sort((a, b) => b - a);
    
    let discount = 0;
    // Para cada grupo de 3, o terceiro (mais barato do grupo) é grátis
    for (let i = 2; i < eligibleUnits.length; i += 3) {
      discount += eligibleUnits[i];
    }
    
    return discount;
  }, [items]);

  const value = useMemo<CartContextValue>(() => ({
    items,
    isOpen,
    openCart: () => setIsOpen(true),
    closeCart: () => setIsOpen(false),
    addItem: (item, quantity = 1) => {
      setItems((prev) => {
        const k = keyOf(item.slug, item.size);
        const exists = prev.find((p) => keyOf(p.slug, p.size) === k);
        if (exists) {
          return prev.map((p) =>
            keyOf(p.slug, p.size) === k ? { ...p, quantity: p.quantity + quantity } : p
          );
        }
        return [...prev, { ...item, quantity }];
      });
      setIsOpen(true);
    },
    removeItem: (slug, size) =>
      setItems((prev) => prev.filter((p) => keyOf(p.slug, p.size) !== keyOf(slug, size))),
    updateQuantity: (slug, size, quantity) =>
      setItems((prev) =>
        quantity <= 0
          ? prev.filter((p) => keyOf(p.slug, p.size) !== keyOf(slug, size))
          : prev.map((p) =>
              keyOf(p.slug, p.size) === keyOf(slug, size) ? { ...p, quantity } : p
            )
      ),
    clear: () => setItems([]),
    totalItems: items.reduce((s, i) => s + i.quantity, 0),
    subtotal,
    discount3for2,
    total: subtotal - discount3for2,
  }), [items, isOpen, subtotal, discount3for2]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
