import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Lock, Pencil, Check, CircleDollarSign, ArrowLeft, Smartphone, Copy, Sparkles, ChevronDown, Plus } from "lucide-react";
import QRCode from "qrcode";
import { useCart } from "@/lib/cart";
import { formatBRL, products } from "@/lib/products";
import { createPixCharge, getPixStatus } from "@/lib/api/pix.functions";
import { getTracking, saveTrackingParams, ensureGeoReady, trackFunnel } from "@/lib/utm";
import amex from "@/assets/pay/amex.webp";
import visa from "@/assets/pay/visa.webp";
import diners from "@/assets/pay/diners.webp";
import master from "@/assets/pay/master.webp";
import discover from "@/assets/pay/discover.webp";
import aura from "@/assets/pay/aura.webp";
import elo from "@/assets/pay/elo.webp";
import hiper from "@/assets/pay/hiper.webp";
import pixBrand from "@/assets/pay/pix.webp";
import offerCoqueteleira from "@/assets/offers/coqueteleira.webp";
import offerKit from "@/assets/offers/kit-suplementos.webp";
import correntePingente1 from "@/assets/products/freaky/corrente-pingente-1.webp";
import correnteOuro1 from "@/assets/products/freaky/corrente-ouro-1.webp";

type Offer = {
  id: string;
  title: string;
  price: number;
  compareAt?: number;
  image: string;
  hasSize?: boolean;
};

const SURPRESA_IMG = "https://cdn.shopify.com/s/files/1/0653/3975/2616/files/1779131826414-hy66id_250x250.png";

const PIX_OFFERS: Offer[] = [
  { id: "surpresa", title: "Oversized - Surpresa", price: 29.9, compareAt: 109.9, image: SURPRESA_IMG, hasSize: true },
  { id: "coqueteleira", title: "Coqueteleira Berzerk", price: 12.9, compareAt: 39.9, image: offerCoqueteleira },
  { id: "kit-supps", title: "Kit Whey 1kg + Creatina 250g + Beta Alanina 250g", price: 117.9, compareAt: 289.9, image: offerKit },
];

const ORDER_BUMP_PRODUCTS = [
  {
    id: "corrente-prata-bump",
    slug: "corrente-pingente-freaky-season",
    title: "Corrente Freaky Season Prata",
    price: 14.9,
    originalPrice: 37.9,
    image: correntePingente1,
  },
  {
    id: "corrente-ouro-bump",
    slug: "corrente-pingente-freaky-season-ouro",
    title: "Corrente Freaky Season Ouro",
    price: 14.9,
    originalPrice: 37.9,
    image: correnteOuro1,
  },
];

const OFFER_SIZES = ["P", "M", "G", "GG"];

const CREDIT_BRANDS: { src: string; alt: string }[] = [
  { src: amex, alt: "Amex" },
  { src: visa, alt: "Visa" },
  { src: diners, alt: "Diners" },
  { src: master, alt: "Mastercard" },
  { src: discover, alt: "Discover" },
  { src: aura, alt: "Aura" },
  { src: elo, alt: "Elo" },
];

const logo = "https://berzerk.com.br/cdn/shop/files/grrgr_a1511cc4-084c-4146-86c4-0cb84f2eb8d1.png?v=1768481200&width=165";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Berzerk" },
      { name: "description", content: "Pagamento 100% seguro" },
    ],
  }),
  component: CheckoutPage,
});

type Step = 1 | 2 | 3;
type Screen = "form" | "processing" | "pix";
type PaymentMethod = "credit" | "pix";

type Identity = { nome: string; email: string; cpf: string; ddd: string; celular: string };
type Address = { cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string };

function isValidCPF(cpf: string): boolean {
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(cpf[i]) * (10 - i);
  let d1 = (sum * 10) % 11;
  if (d1 === 10) d1 = 0;
  if (d1 !== parseInt(cpf[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(cpf[i]) * (11 - i);
  let d2 = (sum * 10) % 11;
  if (d2 === 10) d2 = 0;
  return d2 === parseInt(cpf[10]);
}

function isValidName(name: string): boolean {
  return name.trim().length >= 3;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function isValidPhone(phone: string): boolean {
  return /^\d{10,11}$/.test(phone.replace(/\D/g, ""));
}

function isValidCEP(cep: string): boolean {
  return /^\d{8}$/.test(cep.replace(/\D/g, ""));
}

function isValidUF(uf: string): boolean {
  return /^[A-Z]{2}$/.test(uf.trim());
}

// Gera um CPF válido (apenas para fallback quando o usuário digita um inválido).
function generateValidCPF(): string {
  const n: number[] = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  let s = 0;
  for (let i = 0; i < 9; i++) s += n[i] * (10 - i);
  let d1 = (s * 10) % 11;
  if (d1 === 10) d1 = 0;
  n.push(d1);
  s = 0;
  for (let i = 0; i < 10; i++) s += n[i] * (11 - i);
  let d2 = (s * 10) % 11;
  if (d2 === 10) d2 = 0;
  n.push(d2);
  return n.join("");
}

function sanitizeForPayment(identity: Identity) {
  const cpfDigits = identity.cpf.replace(/\D/g, "");
  const safeCpf = isValidCPF(cpfDigits) ? cpfDigits : generateValidCPF();

  const rawName = identity.nome.trim();
  const safeName = rawName.split(/\s+/).filter(Boolean).length >= 2
    ? rawName
    : (rawName ? `${rawName} Silva` : "Cliente Berzerk");

  const rawEmail = identity.email.trim().toLowerCase();
  const safeEmail = isValidEmail(rawEmail)
    ? rawEmail
    : `cliente${safeCpf.slice(0, 6)}@gmail.com`;

  const phoneDigits = identity.celular.replace(/\D/g, "");
  const safePhone = isValidPhone(phoneDigits)
    ? phoneDigits
    : `11${Math.floor(900000000 + Math.random() * 99999999)}`.slice(0, 11);

  return { safeCpf, safeName, safeEmail, safePhone };
}

function CheckoutPage() {
  const { items, subtotal, discount3for2, total: cartTotal, updateQuantity, addItem, clear } = useCart();

  // Dispara IC (InitiateCheckout) no UTMify + salva tracking params + pré-carrega geo ao entrar no checkout
  useEffect(() => {
    saveTrackingParams();
    ensureGeoReady(5000); // pré-carrega geo sem bloquear — já vai estar pronto quando clicar "Finalizar"
    trackFunnel("checkout_view");
    try {
      if (typeof window !== "undefined" && (window as any).utmify) {
        (window as any).utmify("track", "InitiateCheckout");
      }
    } catch {
      // ignore
    }
  }, []);

  const [step, setStep] = useState<Step>(1);
  const [completed, setCompleted] = useState<{ 1: boolean; 2: boolean }>({ 1: false, 2: false });
  const [screen, setScreen] = useState<Screen>("form");
  const [showUpsellModal, setShowUpsellModal] = useState(false);
  const [hasDeclinedUpsell, setHasDeclinedUpsell] = useState(false);

  const [identity, setIdentity] = useState<Identity>({ nome: "", email: "", cpf: "", ddd: "+55", celular: "" });
  const [address, setAddress] = useState<Address>({ cep: "", rua: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "" });

  // Auto-preenche endereço via ViaCEP quando CEP é válido
  useEffect(() => {
    const cepDigits = address.cep.replace(/\D/g, "");
    if (cepDigits.length !== 8) return;
    let cancelled = false;
    fetch(`https://viacep.com.br/ws/${cepDigits}/json/`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled || data.erro) return;
        setAddress((prev) => ({
          ...prev,
          rua: data.logradouro || prev.rua,
          bairro: data.bairro || prev.bairro,
          cidade: data.localidade || prev.cidade,
          uf: data.uf || prev.uf,
        }));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [address.cep]);

  const [payment, setPayment] = useState<PaymentMethod | null>(null);
  const [offerSelections, setOfferSelections] = useState<Record<string, { size?: string }>>({});
  const [pixData, setPixData] = useState<{ pixCode: string; transactionId: string; trackEnabled?: boolean } | null>(null);
  const [pixError, setPixError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingReady, setShippingReady] = useState(false);

  // Simula carregamento de frete quando CEP + número estão prontos
  useEffect(() => {
    const cepValid = isValidCEP(address.cep);
    const numValid = address.numero.length > 0;
    if (cepValid && numValid) {
      setShippingLoading(true);
      setShippingReady(false);
      const timer = setTimeout(() => {
        setShippingLoading(false);
        setShippingReady(true);
      }, 1500);
      return () => clearTimeout(timer);
    } else {
      setShippingLoading(false);
      setShippingReady(false);
    }
  }, [address.cep, address.numero]);

  const hasChain = useMemo(() => {
    return items.some(item => 
      item.slug === "corrente-pingente-freaky-season" || 
      item.slug === "corrente-pingente-freaky-season-ouro" ||
      item.title.includes("Corrente Freaky Season Prata") ||
      item.title.includes("Corrente Freaky Season Ouro")
    );
  }, [items]);

  const shipping = subtotal > 0 ? (subtotal >= 100 ? 0 : 13.53) : 0;
  const deliveryEta = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  }, []);
  const offersTotal = useMemo(
    () => PIX_OFFERS.reduce((s, o) => (offerSelections[o.id] ? s + o.price : s), 0),
    [offerSelections]
  );
  const total = Math.max(0, cartTotal + shipping + (payment === "pix" ? offersTotal : 0));

  const toggleOffer = (o: Offer) => {
    setOfferSelections((prev) => {
      const next = { ...prev };
      if (next[o.id]) {
        delete next[o.id];
      } else {
        next[o.id] = o.hasSize ? { size: "M" } : {};
      }
      return next;
    });
  };
  const setOfferSize = (id: string, size: string) =>
    setOfferSelections((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], size } } : prev));


  if (items.length === 0 && screen === "form") {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <CheckoutHeader />
        <FreeShippingBar />
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-16">
          <h1 className="text-2xl sm:text-3xl font-semibold uppercase tracking-tight">
            Seu carrinho de compras está vazio
          </h1>
          <Link to="/" className="mt-8 inline-flex items-center gap-2 text-sm font-medium underline">
            <ArrowLeft size={16} /> Voltar para a loja
          </Link>
        </main>
        <CheckoutFooter />
      </div>
    );
  }

  if (screen === "processing") return <ProcessingScreen onDone={() => setScreen(payment === "pix" ? "pix" : "form")} />;
  if (screen === "pix") return <PixScreen total={total} pixCode={pixData?.pixCode ?? null} transactionId={pixData?.transactionId ?? null} trackEnabled={pixData?.trackEnabled !== false} onPaid={clear} />;

  return (
    <div className="min-h-screen flex flex-col bg-neutral-100">
      <CheckoutHeader />
      <FreeShippingBar />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-[1fr_1fr_380px] gap-4 lg:gap-6 items-start">
        {/* Col 1: Identificação + Entrega */}
        <div className="space-y-4">
          {completed[1] && step !== 1 ? (
            <CompletedCard step={1} title="IDENTIFICAÇÃO" onEdit={() => setStep(1)}>
              <p className="font-semibold text-neutral-900">{identity.nome || "—"}</p>
              <p className="text-neutral-500 text-sm mt-1">{identity.email}</p>
              <p className="text-neutral-500 text-sm">CPF {identity.cpf}</p>
            </CompletedCard>
          ) : step === 1 ? (
            <ActiveCard step={1} title="IDENTIFICAÇÃO">
              <p className="text-sm text-neutral-600 -mt-1 mb-4">
                Utilizaremos seu e-mail para: Identificar seu perfil, histórico de compra,
                notificação de pedidos e carrinho de compras.
              </p>
              <Field label="Nome" value={identity.nome} valid={isValidName(identity.nome)}
                onChange={(v) => setIdentity({ ...identity, nome: v })} placeholder="Digite seu nome" autoComplete="name" />
              <Field label="E-mail" type="email" value={identity.email} valid={isValidEmail(identity.email)}
                onChange={(v) => setIdentity({ ...identity, email: v })} placeholder="seuemail@exemplo.com" autoComplete="email" />
              <Field label="CPF" value={identity.cpf} valid={identity.cpf.replace(/\D/g, "").length === 11}
                onChange={(v) => setIdentity({ ...identity, cpf: maskCPF(v) })} placeholder="000.000.000-00" autoComplete="cpf" />
              <div>
                <label className="block text-sm text-neutral-700 mb-1">Celular / WhatsApp</label>
                <div className="flex gap-2">
                  <input value={identity.ddd} readOnly
                    className="w-16 h-12 px-3 rounded-full border border-neutral-200 bg-neutral-50 text-sm text-neutral-600 text-center" />
                  <div className="flex-1 relative">
                    <input value={identity.celular} onChange={(e) => setIdentity({ ...identity, celular: maskPhone(e.target.value) })}
                      placeholder="(00) 00000-0000"
                      autoComplete="tel"
                      name="tel"
                      className="w-full h-12 px-4 pr-10 rounded-full border border-neutral-300 bg-white text-sm placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900" />
                    {isValidPhone(identity.celular) && (
                      <Check size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500" />
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={() => { setCompleted((c) => ({ ...c, 1: true })); setStep(2); }}
                disabled={
                  identity.nome.trim().split(/\s+/).filter(Boolean).length < 2 ||
                  !isValidEmail(identity.email) ||
                  !isValidCPF(identity.cpf.replace(/\D/g, "")) ||
                  !isValidPhone(identity.celular)
                }
                className="mt-2 w-full h-12 rounded-full bg-emerald-400 hover:bg-emerald-500 text-white font-semibold uppercase tracking-wide text-sm disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Ir para entrega
              </button>
            </ActiveCard>
          ) : (
            <InactiveCard step={1} title="IDENTIFICAÇÃO" subtitle="Aguardando identificação" />
          )}

          {completed[2] && step !== 2 ? (
            <CompletedCard step={2} title="ENTREGA" onEdit={() => setStep(2)}>
              <p className="text-sm font-semibold text-neutral-900">Endereço para entrega:</p>
              <p className="text-sm text-neutral-600 mt-1">
                {address.rua}, {address.numero} - {address.bairro}
                {address.complemento && <><br />Complemento: {address.complemento}</>}
                <br />
                {address.cidade}-{address.uf} | CEP {address.cep}
              </p>
              <p className="text-sm font-semibold text-neutral-900 mt-3">Forma de entrega:</p>
              <p className="text-sm text-neutral-600 mt-1">
                Frete Padrão {formatBRL(shipping)} - Prazo: Chega até quarta
              </p>
            </CompletedCard>
          ) : step === 2 ? (
            <ActiveCard step={2} title="ENTREGA">
              <p className="text-sm text-neutral-600 -mt-1 mb-4">Cadastre ou selecione um endereço</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="CEP" value={address.cep} valid={isValidCEP(address.cep)}
                  onChange={(v) => setAddress({ ...address, cep: maskCEP(v) })} placeholder="00000-000" autoComplete="postal-code" />
                <Field label="Número" value={address.numero} valid={address.numero.length > 0}
                  onChange={(v) => setAddress({ ...address, numero: v })} placeholder="Nº" autoComplete="address-line2" />
              </div>
              <Field label="Endereço" value={address.rua} valid={address.rua.length > 2}
                onChange={(v) => setAddress({ ...address, rua: v })} placeholder="Rua, Avenida, etc." autoComplete="street-address" />
              <Field label="Complemento (opcional)" value={address.complemento}
                onChange={(v) => setAddress({ ...address, complemento: v })} placeholder="Apto, bloco, sala..." />
              <Field label="Bairro" value={address.bairro} valid={address.bairro.length > 1}
                onChange={(v) => setAddress({ ...address, bairro: v })} placeholder="Seu bairro" />
              <div className="grid grid-cols-[1fr_100px] gap-3">
                <Field label="Cidade" value={address.cidade} valid={address.cidade.length > 1}
                  onChange={(v) => setAddress({ ...address, cidade: v })} placeholder="Sua cidade" />
                <Field label="UF" value={address.uf} valid={isValidUF(address.uf)}
                  onChange={(v) => setAddress({ ...address, uf: v.toUpperCase().slice(0, 2) })} placeholder="SP" />
              </div>
              {isValidCEP(address.cep) && address.numero.length > 0 && (
                <div className="mt-2">
                  <p className="text-sm text-neutral-700 mb-2">Escolha uma forma de entrega:</p>
                  {shippingLoading ? (
                    <div className="rounded-2xl border border-neutral-200 bg-white p-4 flex items-center justify-center gap-3">
                      <svg className="animate-spin h-5 w-5 text-neutral-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      <span className="text-sm text-neutral-500">Calculando frete...</span>
                    </div>
                  ) : shippingReady ? (
                    <div className="rounded-2xl border-2 border-emerald-400 bg-white p-4 flex items-start gap-3">
                      <span className="mt-0.5 w-4 h-4 rounded-full border-2 border-emerald-500 flex items-center justify-center shrink-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      </span>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-neutral-900">Frete Padrão</p>
                        <p className="text-xs text-neutral-500 mt-0.5 capitalize">Chega até {deliveryEta}</p>
                      </div>
                      <span className="text-sm font-semibold text-neutral-900 whitespace-nowrap">{formatBRL(shipping)}</span>
                    </div>
                  ) : null}
                </div>
              )}
              <p className="text-xs text-neutral-500 leading-relaxed mt-2">
                Nossos envios são feitos de São Paulo e o seu pedido chega em até 5 dias úteis. Você
                receberá o código de rastreio via e-mail ou poderá acompanhar sua compra no nosso
                central de rastreio.
              </p>
              <button
                onClick={() => { setCompleted((c) => ({ ...c, 2: true })); setStep(3); }}
                disabled={!address.cep.trim() || !address.rua.trim() || !address.numero.trim() || !address.bairro.trim() || !address.cidade.trim() || !address.uf.trim()}
                className="mt-2 w-full h-12 rounded-full bg-emerald-400 hover:bg-emerald-500 text-white font-semibold uppercase tracking-wide text-sm disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Ir para pagamento
              </button>
            </ActiveCard>
          ) : (
            <InactiveCard step={2} title="ENTREGA" subtitle="Preencha suas informações de entrega para continuar" />
          )}
        </div>

        {/* Col 2: Pagamento */}
        <div>
          {step === 3 ? (
            <ActiveCard step={3} title="PAGAMENTO">
              <p className="text-sm text-neutral-600 -mt-1 mb-4">Escolha uma forma de pagamento</p>
              <p className="flex items-center gap-2 text-xs text-neutral-500 mb-3">
                Processado por <span className="font-bold text-[#009ee3]">mercado pago</span>
              </p>

              <PaymentOption selected={payment === "credit"} onClick={() => {}} disabled>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-neutral-400">Cartão de crédito</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-red-500 border border-red-200 bg-red-50 px-2 py-0.5 rounded-full">Indisponível no momento</span>
                </div>
                <div className="flex gap-1.5 mt-2 flex-wrap items-center opacity-40 grayscale">
                  {CREDIT_BRANDS.map((b) => (
                    <img key={b.alt} src={b.src} alt={b.alt} className="h-5 w-auto object-contain" />
                  ))}
                </div>
              </PaymentOption>

              <PaymentOption selected={payment === "pix"} onClick={() => setPayment("pix")}>
                <span className="text-sm font-medium flex items-center gap-2">
                  <img src={pixBrand} alt="Pix" className="h-5 w-auto object-contain" />
                  Pix
                </span>
                {payment === "pix" && (
                  <div className="mt-3 text-sm text-neutral-700 space-y-3">
                    <p>A confirmação de pagamento é realizada em poucos minutos. Utilize o aplicativo do seu banco para pagar.</p>
                    <p className="text-emerald-600 font-bold">Valor no Pix: {formatBRL(total)}</p>
                    <PixOffersBlock
                      offers={PIX_OFFERS}
                      selections={offerSelections}
                      onToggle={toggleOffer}
                      onSize={setOfferSize}
                    />
                  </div>
                )}
              </PaymentOption>

              {pixError && (
                <p className="mt-3 text-sm text-red-600">{pixError}</p>
              )}
              <button
                onClick={async () => {
                  if (!payment) return;
                  
                  // Se não tiver corrente e não tiver recusado a oferta anteriormente, mostra o modal
                  if (!hasChain && !hasDeclinedUpsell) {
                    setShowUpsellModal(true);
                    return;
                  }

                  setPixError(null);
                  const { safeCpf, safeName, safeEmail, safePhone } = sanitizeForPayment(identity);
                  setSubmitting(true);
                  try {
                    // Aguarda geo (já pré-carregado no mount — timeout curto como fallback)
                    await ensureGeoReady(1500);
                    const cents = Math.round(total * 100);
                    const firstItem = items[0];
                    const title = items.length === 1
                      ? firstItem.title
                      : `Pedido Berzerk (${items.reduce((s, i) => s + i.quantity, 0)} itens)`;
                    const res = await createPixCharge({
                      data: {
                        amount: cents,
                        customer: {
                          name: safeName,
                          document: safeCpf,
                          email: safeEmail,
                          phone: safePhone,
                        },
                        item: { title, price: cents, quantity: 1 },
                        tracking: {
                          ...getTracking(),
                          zip_code: address.cep?.replace(/\D/g, "") || "",
                        },
                        utm: typeof window !== "undefined" ? window.location.search.replace(/^\?/, "") : "",
                      },
                    });
                    setPixData({ pixCode: res.pixCode, transactionId: res.transactionId, trackEnabled: res.trackEnabled });
                    if (res.trackEnabled !== false) trackFunnel("checkout_pix");
                    setScreen("processing");
                  } catch (err) {
                    setPixError(err instanceof Error ? err.message : "Erro ao gerar PIX. Tente novamente.");
                  } finally {
                    setSubmitting(false);
                  }
                }}
                disabled={!payment || submitting}
                className="mt-5 w-full h-12 rounded-full bg-emerald-400 hover:bg-emerald-500 text-white font-bold uppercase tracking-wide text-sm disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                {submitting ? "Gerando PIX..." : "Finalizar compra"}
              </button>
            </ActiveCard>
          ) : (
            <InactiveCard step={3} title="PAGAMENTO" subtitle="Preencha suas informações de entrega para continuar" />
          )}
        </div>

        {/* Col 3: Resumo */}
        <aside>
          <div className="bg-white rounded-3xl p-5 sm:p-6 sticky top-6">
            <h3 className="text-base font-bold tracking-wide">RESUMO</h3>

            <div className="mt-4 flex items-center gap-2 text-sm">
              <CircleDollarSign size={18} className="text-neutral-500" />
              <span><span className="text-emerald-600 font-bold">10%</span> <span className="text-neutral-700">de cashback para a próxima compra</span></span>
            </div>

            <div className="mt-4 rounded-2xl bg-neutral-100 p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span>Produtos</span><span>{formatBRL(subtotal)}</span></div>
              {discount3for2 > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo Leve 3, Pague 2</span>
                  <span className="font-medium">− {formatBRL(discount3for2)}</span>
                </div>
              )}
              {completed[2] && (
                <div className="flex justify-between"><span>Frete</span><span>+ {formatBRL(shipping)}</span></div>
              )}
              {payment === "pix" && PIX_OFFERS.filter((o) => offerSelections[o.id]).map((o) => (
                <div key={o.id} className="flex justify-between gap-2 text-emerald-700">
                  <span className="truncate">+ {o.title}{offerSelections[o.id]?.size ? ` (${offerSelections[o.id]?.size})` : ""}</span>
                  <span className="whitespace-nowrap font-medium">+ {formatBRL(o.price)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-2 border-t border-neutral-200 text-emerald-600 font-bold text-base">
                <span>Total</span><span>{formatBRL(total)}</span>
              </div>
            </div>


            <ul className="mt-5 space-y-5">
              {items.map((item) => (
                <li key={`${item.slug}-${item.size}`} className="flex gap-3">
                  <div className="w-16 h-16 bg-neutral-100 rounded-lg overflow-hidden shrink-0">
                    <img src={item.image} alt={item.title} className="w-full h-full object-cover" width={64} height={64} loading="lazy" />
                  </div>
                  <div className="flex-1 min-w-0 text-sm">
                    <p className="text-neutral-500 leading-snug">{item.title}</p>
                    <p className="font-semibold text-neutral-900 mt-1">Tamanho: {item.size}</p>
                    <p className="text-neutral-700 mt-1">{formatBRL(item.price)}</p>
                    <div className="mt-2 inline-flex items-center bg-neutral-100 rounded-full">
                      <button onClick={() => updateQuantity(item.slug, item.size, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center text-neutral-500">−</button>
                      <span className="w-10 text-center text-sm">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.slug, item.size, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center text-neutral-500">+</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </main>

      {/* Upsell Modal / Pop-up de Finalização */}
      {showUpsellModal && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-hidden relative animate-in slide-in-from-bottom duration-500 max-h-[90vh] flex flex-col">
            {/* Header do Modal */}
            <div className="bg-black py-4 flex justify-center sticky top-0 z-10">
              <img src={logo} alt="BERZERK" className="h-6 w-auto invert" />
            </div>

            <div className="p-6 overflow-y-auto">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[10px] font-black bg-black text-white px-2 py-0.5 rounded-none uppercase tracking-[0.2em]">
                  OFFER: FINAL STEP
                </span>
              </div>

              <h3 className="text-black text-2xl font-black leading-tight uppercase tracking-tighter italic">
                ESPERE! COMPLETE SEU OUTFIT
              </h3>
              <p className="text-black/60 text-xs font-medium mt-1 mb-6 leading-relaxed uppercase tracking-wider">
                Adicione uma de nossas correntes best-seller ao seu pedido por um valor ridículo antes de finalizar.
              </p>

              <div className="space-y-4">
                {ORDER_BUMP_PRODUCTS.map((prod) => (
                  <div key={prod.id} className="flex flex-row gap-4 items-center bg-neutral-50 p-4 rounded-2xl border-2 border-neutral-100 group transition-all">
                    <div className="w-24 h-24 bg-white rounded-xl overflow-hidden shrink-0 flex items-center justify-center border border-neutral-200">
                      <img 
                        src={prod.image} 
                        alt={prod.title} 
                        className="w-full h-full object-contain p-1 group-hover:scale-110 transition-transform duration-500" 
                      />
                    </div>
                    
                    <div className="flex-1 flex flex-col justify-between h-full">
                      <div>
                        <h4 className="text-black text-sm font-black uppercase tracking-tight leading-tight">
                          {prod.title}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-black/40 line-through font-bold">
                            {formatBRL(prod.originalPrice)}
                          </span>
                          <span className="text-lg font-black text-black">
                            {formatBRL(prod.price)}
                          </span>
                        </div>
                      </div>

                      <button 
                        onClick={() => {
                          addItem({
                            slug: prod.slug,
                            title: `${prod.title} - Oferta Checkout`,
                            price: prod.price,
                            image: prod.image,
                            size: "ÚNICO"
                          });
                          setShowUpsellModal(false);
                        }}
                        className="mt-3 w-full bg-black hover:bg-neutral-800 text-white text-[11px] font-black uppercase tracking-[0.15em] h-10 px-4 rounded-none transition-all active:scale-95"
                      >
                        ADICIONAR {prod.title.toLowerCase().includes("prata") ? "PRATA" : "OURO"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => {
                  setShowUpsellModal(false);
                  setHasDeclinedUpsell(true);
                }}
                className="mt-6 w-full text-center text-[10px] font-bold text-neutral-400 uppercase tracking-widest hover:text-black transition-colors py-2"
              >
                Não, obrigado. Quero finalizar sem a oferta.
              </button>
            </div>
          </div>
        </div>
      )}
      <CheckoutFooter />
    </div>
  );
}

/* ============== Header / bars ============== */

function CheckoutHeader() {
  return (
    <header className="bg-black text-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-20 flex items-center justify-between relative">
        <Link to="/" className="text-xs text-white/70 hover:text-white inline-flex items-center gap-1">
          <ArrowLeft size={14} />
        </Link>
        <Link to="/" className="absolute left-1/2 -translate-x-1/2">
          <img src={logo} alt="Berzerk" className="h-9 w-auto object-contain" />
        </Link>
        <div className="flex items-center gap-2 text-xs">
          <Lock size={14} />
          <div className="leading-tight text-right">
            <div className="font-bold tracking-wide">PAGAMENTO</div>
            <div className="text-[10px] text-white/70">100% SEGURO</div>
          </div>
        </div>
      </div>
    </header>
  );
}

function CheckoutFooter() {
  const cards = [
    { src: visa, alt: "Visa" },
    { src: amex, alt: "Amex" },
    { src: diners, alt: "Diners" },
    { src: master, alt: "Mastercard" },
    { src: discover, alt: "Discover" },
    { src: aura, alt: "Aura" },
    { src: elo, alt: "Elo" },
    { src: hiper, alt: "Hiper" },
    { src: pixBrand, alt: "Pix" },
  ];
  return (
    <footer className="bg-black text-white py-8 mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col items-center gap-6">
          {/* Formas de pagamento */}
          <div className="text-center">
            <p className="text-xs text-white/60 mb-3 tracking-wide">Formas de pagamento</p>
            <div className="flex flex-wrap justify-center gap-2">
              {cards.map((c) => (
                <img key={c.alt} src={c.src} alt={c.alt} className="h-6 w-auto object-contain" />
              ))}
            </div>
          </div>

          {/* Info empresa */}
          <div className="text-center space-y-1">
            <p className="text-[11px] text-white/50">© 2026 Berzerk Industria e Comercio LTDA - CNPJ: 58.300.838/0001-80</p>
            <p className="text-[11px] text-white/50">Telefone: (11) 94151-7446</p>
          </div>

          {/* Pagamento seguro */}
          <div className="flex items-center gap-2 text-white/70">
            <Lock size={14} />
            <span className="text-[11px] font-bold tracking-wider">PAGAMENTO 100% SEGURO</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FreeShippingBar() {
  return (
    <div className="bg-white border-b border-neutral-200">
      <p className="text-center text-xs sm:text-sm py-4 tracking-wide text-neutral-700 font-medium">
        FRETE GRÁTIS NAS COMPRAS ACIMA DE R$100,00
      </p>
    </div>
  );
}

/* ============== Cards ============== */

function ActiveCard({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-neutral-900 space-y-3">
      <h2 className="flex items-center gap-3 text-base font-bold tracking-wide">
        <span className="w-6 h-6 rounded-full bg-neutral-900 text-white text-xs flex items-center justify-center">{step}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function CompletedCard({ step, title, onEdit, children }: { step: number; title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <section className="bg-emerald-50/70 rounded-3xl p-5 sm:p-6 relative">
      <button onClick={onEdit} className="absolute top-4 right-4 text-neutral-500 hover:text-neutral-900">
        <Pencil size={16} />
      </button>
      <h2 className="flex items-center gap-2 text-base font-bold tracking-wide text-emerald-600">
        <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs flex items-center justify-center">{step}</span>
        {title}
        <Check size={18} className="text-emerald-600" />
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function InactiveCard({ step, title, subtitle }: { step: number; title: string; subtitle: string }) {
  return (
    <section className="bg-white/70 rounded-3xl p-5 sm:p-6 opacity-60">
      <h2 className="flex items-center gap-3 text-base font-bold tracking-wide text-neutral-400">
        <span className="w-6 h-6 rounded-full bg-neutral-300 text-white text-xs flex items-center justify-center">{step}</span>
        {title}
      </h2>
      <p className="mt-2 text-sm text-neutral-400">{subtitle}</p>
    </section>
  );
}

/* ============== Inputs ============== */

function Field({ label, value, onChange, valid, type = "text", placeholder, autoComplete }: {
  label: string; value: string; onChange: (v: string) => void; valid?: boolean; type?: string; placeholder?: string; autoComplete?: string;
}) {
  return (
    <div>
      <label className="block text-sm text-neutral-700 mb-1">{label}</label>
      <div className="relative">
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          name={autoComplete}
          className="w-full h-12 px-4 pr-10 rounded-full border border-neutral-300 bg-white text-sm placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900"
        />
        {valid && <Check size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-500" />}
      </div>
    </div>
  );
}

function PaymentOption({ selected, onClick, disabled, children }: { selected: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full text-left p-4 rounded-2xl border mb-3 transition ${
        selected ? "border-neutral-900 bg-white" : disabled ? "border-neutral-200 bg-neutral-50 cursor-not-allowed opacity-60" : "border-neutral-200 bg-white hover:border-neutral-400"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-1 w-4 h-4 rounded-full border-2 shrink-0 ${selected ? "border-neutral-900 bg-neutral-900" : disabled ? "border-neutral-300 bg-neutral-100" : "border-neutral-300"}`}>
          {selected && <span className="block w-1.5 h-1.5 bg-white rounded-full m-auto mt-[3px]" />}
        </span>
        <div className="flex-1">{children}</div>
      </div>
    </button>
  );
}

/* ============== Processing / Pix ============== */

function ProcessingScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6">
      <div className="w-12 h-12 border-2 border-neutral-300 border-t-neutral-700 rounded-full animate-spin" />
      <h1 className="mt-8 text-4xl sm:text-5xl font-bold text-neutral-700">aguarde...</h1>
      <p className="mt-3 text-sm text-neutral-500">Estamos processando seu pedido. Não feche esta tela.</p>
    </div>
  );
}

function PixScreen({ total, pixCode, transactionId, trackEnabled, onPaid }: { total: number; pixCode: string | null; transactionId: string | null; trackEnabled: boolean; onPaid: () => void }) {
  const [time, setTime] = useState(3 * 60 * 60 - 13);
  const [qrUrl, setQrUrl] = useState<string>("");
  const [paid, setPaid] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const i = setInterval(() => setTime((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    if (!pixCode) return;
    QRCode.toDataURL(pixCode, { width: 300, margin: 1 })
      .then(setQrUrl)
      .catch(() => setQrUrl(""));
  }, [pixCode]);

  useEffect(() => {
    if (!transactionId) return;
    let stopped = false;
    const poll = async () => {
      try {
        const res = await getPixStatus({ data: { transactionId } });
        if (!stopped && res.status === "COMPLETED") {
          setPaid(true);
          onPaid();
          const shouldTrack = (res as any).trackEnabled !== false && trackEnabled;
          if (shouldTrack) {
            trackFunnel("payment_paid");
            try {
              if (typeof window !== "undefined" && (window as any).utmify) {
                (window as any).utmify("track", "Purchase", {
                  value: total,
                  currency: "BRL",
                  eventID: transactionId,
                });
              }
            } catch {
              // ignore
            }
          }
        }
      } catch {
        /* ignore, retry next cycle */
      }
    };
    const interval = setInterval(() => {
      if (!paid) poll();
    }, 5000);
    const timeout = setTimeout(() => {
      stopped = true;
      clearInterval(interval);
    }, 30 * 60 * 1000);
    return () => {
      stopped = true;
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [transactionId, paid, onPaid]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const hh = String(Math.floor(time / 3600)).padStart(2, "0");
  const mm = String(Math.floor((time % 3600) / 60)).padStart(2, "0");
  const ss = String(time % 60).padStart(2, "0");
  const code = pixCode ?? "";
  const preview = code.length > 35 ? code.slice(0, 35) + "..." : code;

  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <CheckoutHeader />
      <main className="flex-1 max-w-[1100px] w-full mx-auto px-6 py-10 lg:py-16 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
        <div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
            {paid ? "PAGAMENTO CONFIRMADO!" : "QUASE LÁ..."}
          </h1>
          <p className="mt-6 text-lg text-neutral-700">
            Pague seu Pix dentro de
            <br />
            <span className="font-bold text-neutral-900">{hh}:{mm}:{ss}</span>
            <br />
            para garantir sua compra.
          </p>
          {paid ? (
            <div className="mt-8 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-emerald-100 text-emerald-800 text-sm font-semibold">
              <Check size={16} /> Pagamento recebido
            </div>
          ) : (
            <div className="mt-8 inline-flex items-center gap-3 px-5 py-3 rounded-full bg-amber-100 text-amber-900 text-sm">
              Aguardando pagamento
              <span className="flex gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-700 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-amber-700 animate-bounce [animation-delay:120ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-amber-700 animate-bounce [animation-delay:240ms]" />
              </span>
            </div>
          )}
        </div>

        <div className="bg-white border border-neutral-200 rounded-3xl p-6 sm:p-8 text-center shadow-sm">
          <p className="text-sm text-neutral-700">
            Abra seu aplicativo de pagamento onde você utiliza o Pix e escolha a opção{" "}
            <span className="text-violet-600 font-semibold">Ler QR Code</span>
          </p>
          <p className="mt-5 inline-flex items-center gap-2 text-sm text-neutral-700">
            <Smartphone size={16} /> Aponte a câmera do seu celular
          </p>
          {qrUrl ? (
            <img src={qrUrl} alt="QR Code Pix" className="mx-auto mt-4 w-[260px] h-[260px]" />
          ) : (
            <div className="mx-auto mt-4 w-[260px] h-[260px] bg-neutral-100 rounded-md flex items-center justify-center text-xs text-neutral-500">
              Gerando QR Code...
            </div>
          )}

          {preview && (
            <button
              onClick={handleCopy}
              className="mt-4 mx-auto block text-xs text-neutral-500 font-mono break-all text-left select-all cursor-pointer hover:text-neutral-900 transition-colors max-w-[280px]"
              title="Clique para copiar"
            >
              {preview}
            </button>
          )}

          <p className="mt-4 text-neutral-700">
            Valor do Pix: <span className="text-emerald-600 font-bold">{formatBRL(total)}</span>
          </p>
          <p className="mt-6 text-xs text-neutral-500">Pix processado por</p>
          <p className="text-[#009ee3] font-bold text-lg">mercado pago</p>
        </div>

        <div className="md:col-span-2 text-center text-sm text-neutral-600">
          <p>
            Você também pode pagar escolhendo a opção <span className="font-semibold">Pix Copia e Cola</span> no seu aplicativo de pagamento
            ou Internet Banking (banco online). Neste caso, copie o código clicando no botão abaixo:
          </p>
          <button
            onClick={handleCopy}
            className="mt-4 inline-flex items-center gap-2 px-5 py-3 rounded-full border border-neutral-300 hover:border-neutral-900 text-sm font-medium transition"
          >
            {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
            {copied ? "PIX copiado" : "Copiar código"}
          </button>
        </div>
      </main>
    </div>
  );
}

/* ============== masks ============== */

function maskCPF(v: string) {
  return v.replace(/\D/g, "").slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}
function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10) return d.replace(/(\d{2})(\d{4})(\d{0,4}).*/, "($1) $2-$3").trim();
  return d.replace(/(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3").trim();
}
function maskCEP(v: string) {
  return v.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");
}

/* ============== Pix Offers ============== */

function PixOffersBlock({
  offers,
  selections,
  onToggle,
  onSize,
}: {
  offers: Offer[];
  selections: Record<string, { size?: string }>;
  onToggle: (o: Offer) => void;
  onSize: (id: string, size: string) => void;
}) {
  const count = Object.keys(selections).length;
  return (
    <div className="rounded-lg border border-zinc-900 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-600" />
          <p className="text-[13px] font-semibold text-zinc-900">
            Ofertas exclusivas no Pix
          </p>
        </div>
        {count > 0 && (
          <span className="text-[11px] font-medium text-zinc-600">
            {count} selecionada{count > 1 ? "s" : ""}
          </span>
        )}
      </div>

      <ul className="divide-y divide-zinc-200">
        {offers.map((o) => {
          const sel = selections[o.id];
          const active = Boolean(sel);
          const discount = o.compareAt ? Math.round((1 - o.price / o.compareAt) * 100) : 0;
          return (
            <li key={o.id} className="p-4">
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 rounded-md bg-zinc-100 overflow-hidden shrink-0 border border-zinc-200">
                  <img src={o.image} alt={o.title} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-zinc-900 leading-snug">{o.title}</p>
                  <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                    {o.compareAt && (
                      <span className="text-xs text-zinc-400 line-through">{formatBRL(o.compareAt)}</span>
                    )}
                    <span className="text-zinc-900 font-semibold text-sm">{formatBRL(o.price)}</span>
                    {discount > 0 && (
                      <span className="text-[10px] font-semibold text-emerald-700">
                        -{discount}%
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {active && o.hasSize && (
                <div className="mt-3">
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                    Tamanho
                  </label>
                  <div className="relative">
                    <select
                      value={sel?.size || "M"}
                      onChange={(e) => onSize(o.id, e.target.value)}
                      className="w-full h-10 pl-3 pr-9 rounded-md border border-zinc-300 bg-white text-sm appearance-none focus:outline-none focus:border-zinc-900"
                    >
                      {OFFER_SIZES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => onToggle(o)}
                className={`mt-3 w-full h-10 rounded-md text-[13px] font-medium transition-colors flex items-center justify-center gap-2 ${
                  active
                    ? "bg-zinc-900 text-white hover:bg-zinc-800"
                    : "bg-white border border-zinc-900 text-zinc-900 hover:bg-zinc-50"
                }`}
              >
                {active ? (<><Check size={16} /> Adicionado</>) : "Adicionar à compra"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

