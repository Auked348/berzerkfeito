import { Instagram } from "lucide-react";

export function InstagramStrip() {
  return (
    <section className="bg-neutral-50 py-12 text-center px-4">
      <Instagram className="mx-auto mb-3" size={32} />
      <h3 className="font-display text-2xl md:text-3xl font-black">
        SIGA NO INSTAGRAM
      </h3>
      <a
        href="https://www.instagram.com/berzerk.club/"
        target="_blank"
        rel="noreferrer"
        className="text-sm text-neutral-600 hover:text-black"
      >
        @berzerk.club
      </a>
    </section>
  );
}
