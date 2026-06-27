import { useState } from "react";
import { Plus, Minus } from "lucide-react";

export function Footer() {
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <footer className="bg-[#1a1a1a] text-white">
      {/* Banner image */}
      <div>
        <picture>
          <source media="(max-width: 767px)" srcSet="https://berzerk.com.br/cdn/shop/files/batch_Berzerk-Rodape-Mobile-1200px.webp?v=1769518024&width=360 360w, https://berzerk.com.br/cdn/shop/files/batch_Berzerk-Rodape-Mobile-1200px.webp?v=1769518024&width=480 480w, https://berzerk.com.br/cdn/shop/files/batch_Berzerk-Rodape-Mobile-1200px.webp?v=1769518024&width=720 720w" sizes="100vw" />
          <img
            src="https://berzerk.com.br/cdn/shop/files/batch_Berzerk-Rodape-Desktop-3840px.webp?v=1769518024&width=1920"
            srcSet="https://berzerk.com.br/cdn/shop/files/batch_Berzerk-Rodape-Desktop-3840px.webp?v=1769518024&width=720 720w, https://berzerk.com.br/cdn/shop/files/batch_Berzerk-Rodape-Desktop-3840px.webp?v=1769518024&width=1100 1100w, https://berzerk.com.br/cdn/shop/files/batch_Berzerk-Rodape-Desktop-3840px.webp?v=1769518024&width=1500 1500w, https://berzerk.com.br/cdn/shop/files/batch_Berzerk-Rodape-Desktop-3840px.webp?v=1769518024&width=1920 1920w, https://berzerk.com.br/cdn/shop/files/batch_Berzerk-Rodape-Desktop-3840px.webp?v=1769518024&width=2400 2400w, https://berzerk.com.br/cdn/shop/files/batch_Berzerk-Rodape-Desktop-3840px.webp?v=1769518024&width=3840 3840w"
            sizes="100vw"
            alt=""
            className="w-full h-auto block"
            loading="lazy"
          />
        </picture>
      </div>

      {/* Newsletter - grudado no banner */}
      <div className="px-6 pt-0 pb-8 text-center">
        <h3 className="font-display text-2xl sm:text-3xl font-black tracking-tight mb-2">
          ENTRE NO MODO BERZERK
        </h3>
        <p className="text-sm text-white/70 mb-6">
          Receba novidades, promoções e lançamentos.
        </p>
        <form className="max-w-md mx-auto flex gap-0">
          <input
            type="email"
            placeholder="Escreva seu e-mail"
            className="flex-1 h-12 px-5 rounded-l-md border border-white/20 border-r-0 bg-transparent text-sm placeholder-white/40 focus:outline-none focus:border-white"
          />
          <button
            type="submit"
            className="h-12 px-6 bg-[#f7f7f7] text-[#111] font-bold rounded-r-md text-sm hover:bg-white transition whitespace-nowrap"
          >
            Cadastrar
          </button>
        </form>
      </div>

      {/* Informações accordion */}
      <div className="border-t border-white/10 px-6">
        <button
          onClick={() => setInfoOpen((o) => !o)}
          className="w-full flex items-center justify-between py-5 text-left"
        >
          <span className="text-sm font-bold tracking-wider uppercase">INFORMAÇÕES</span>
          {infoOpen ? <Minus size={18} /> : <Plus size={18} />}
        </button>
        {infoOpen && (
          <div className="pb-5 flex flex-col gap-3 text-sm text-white/70">
            <a href="#" className="hover:text-white">Lista de favoritos</a>
            <a href="https://api.whatsapp.com/send?phone=5511947174882" className="hover:text-white">SAC</a>
            <a href="#" className="hover:text-white">Meus Pedidos</a>
            <a href="#" className="hover:text-white">Troca e Devolução</a>
            <a href="#" className="hover:text-white">Política de Privacidade</a>
            <a href="#" className="hover:text-white">Termos de Uso</a>
          </div>
        )}
      </div>

      {/* Redes sociais - border-t separa de informações */}
      <div className="border-t border-white/10 px-6 py-5">
        <p className="text-sm font-bold tracking-wider uppercase mb-4">NOSSAS REDES SOCIAIS</p>
        <div className="flex gap-3">
          <a href="#" aria-label="Facebook" className="w-10 h-10 rounded-full border border-white/30 flex items-center justify-center hover:bg-white/10 transition">
            <svg width="10" height="18" viewBox="0 0 10 20" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M8.174 3.32H10V0.14C9.686 0.097 8.602 0 7.34 0C4.708 0 2.906 1.656 2.906 4.7V7.5H0V11.06H2.906V20H6.47V11.06H9.254L9.698 7.5H6.47V5.05C6.47 4.022 6.742 3.32 8.174 3.32Z"/>
            </svg>
          </a>
          <a href="#" aria-label="Instagram" className="w-10 h-10 rounded-full border border-white/30 flex items-center justify-center hover:bg-white/10 transition">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
            </svg>
          </a>
          <a href="#" aria-label="YouTube" className="w-10 h-10 rounded-full border border-white/30 flex items-center justify-center hover:bg-white/10 transition">
            <svg width="20" height="14" viewBox="0 0 24 18" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M23.498 3.174C23.223 2.12 22.396 1.293 21.342 1.018C19.474 0.5 12 0.5 12 0.5S4.526 0.5 2.658 1.018C1.604 1.293 0.777 2.12 0.502 3.174C0 5.042 0 9 0 9S0 12.958 0.502 14.826C0.777 15.88 1.604 16.672 2.658 16.947C4.526 17.5 12 17.5 12 17.5S19.474 17.5 21.342 16.947C22.396 16.672 23.223 15.88 23.498 14.826C24 12.958 24 9 24 9S24 5.042 23.498 3.174ZM9.546 12.932V5.068L15.818 9L9.546 12.932Z"/>
            </svg>
          </a>
        </div>
      </div>

      {/* Site seguro - com imagens reais do Berzerk */}
      <div className="border-t border-white/10 px-6 py-5">
        <p className="text-sm font-bold tracking-wider uppercase mb-4">SITE SEGURO</p>
        <div className="flex items-center gap-5">
          <img src="https://cdn.shopify.com/s/files/1/0553/3633/7480/files/GOOGLE_BRANCO.webp?v=1756422645" alt="Google Site Seguro" className="h-8 w-auto" />
          <img src="https://cdn.shopify.com/s/files/1/0553/3633/7480/files/NORTON_RBANCO.webp?v=1756422645" alt="Norton Secured" className="h-8 w-auto" />
        </div>
      </div>

      {/* Copyright + payment icons */}
      <div className="border-t border-white/10 px-6 py-6 text-center">
        <p className="text-sm text-white font-medium mb-5">Berzerk &reg; - Todos os direitos reservados.</p>
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <img src="https://cdn.shopify.com/shopifycloud/checkout-web/assets/c1.pt-BR/assets/pix.BiPKIIQK.svg" alt="Pix" className="h-7" />
          <img src="https://cdn.shopify.com/shopifycloud/checkout-web/assets/c1.pt-BR/assets/master.CzeoQWmc.svg" alt="Mastercard" className="h-7" />
          <img src="https://cdn.shopify.com/shopifycloud/checkout-web/assets/c1.pt-BR/assets/visa.sxIq5Dot.svg" alt="Visa" className="h-7" />
          <img src="https://cdn.shopify.com/shopifycloud/checkout-web/assets/c1.pt-BR/assets/elo.Clup5T29.svg" alt="Elo" className="h-7" />
          <img src="https://cdn.shopify.com/shopifycloud/checkout-web/assets/c1.pt-BR/assets/american_express.C3z4WB9r.svg" alt="Amex" className="h-7" />
        </div>
      </div>
    </footer>
  );
}
