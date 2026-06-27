/**
 * Tracking avançado — UTMs + Facebook (fbc/fbp/fbclid) + Geo (GeoJS).
 * Salva no primeiro toque, persiste cross-page via localStorage + cookies.
 */

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  // Extras do UTMify
  "src",
  "sck",
  "xcod",
] as const;

const UTM_STORAGE_KEY = "berzerk_utm";
const GEO_STORAGE_KEY = "berzerk_geo";
const GEO_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const FB_COOKIE_MAX_AGE = 60 * 60 * 24 * 90; // 90 dias

export type Tracking = {
  // UTMs
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  utm_term: string;
  src: string;
  sck: string;
  xcod: string;
  // Facebook
  fbc: string;
  fbp: string;
  fbclid: string;
  // Geo
  country: string;
  country_code: string;
  state: string;
  city: string;
  user_ip: string;
  latitude: string;
  longitude: string;
  zip_code: string;
  // Device
  user_agent: string;
};

type Geo = {
  user_ip: string;
  country: string;
  country_code: string;
  region: string;
  city: string;
  latitude: string;
  longitude: string;
  _t: number;
};

// Geo promise pra garantir que dados estão prontos antes do checkout
let geoPromise: Promise<void> | null = null;

function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]+)"));
  return m ? decodeURIComponent(m[1]) : "";
}

function writeCookie(name: string, value: string, maxAgeSec: number) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=${encodeURIComponent(value)};path=/;max-age=${maxAgeSec}`;
}

function ensureFbp() {
  if (typeof document === "undefined") return;
  if (!readCookie("_fbp")) {
    const rand = Math.random().toString(36).slice(2);
    writeCookie("_fbp", `fb.1.${Date.now()}.${rand}`, FB_COOKIE_MAX_AGE);
  }
}

/** Captura UTMs da URL e fbclid; salva em localStorage + cookies _fbc/_fbp. */
export function saveTrackingParams() {
  if (typeof window === "undefined") return;

  const params = new URLSearchParams(window.location.search);

  // 1. UTMs → localStorage
  const stored: Record<string, string> = {};
  try {
    const raw = localStorage.getItem(UTM_STORAGE_KEY);
    if (raw) Object.assign(stored, JSON.parse(raw));
  } catch {
    // ignore
  }
  let touched = false;
  for (const key of UTM_KEYS) {
    const v = params.get(key);
    if (v) {
      stored[key] = v;
      touched = true;
    }
  }
  // Persiste fbclid no localStorage pra não perder cross-page
  const fbclidParam = params.get("fbclid");
  if (fbclidParam) {
    stored["fbclid"] = fbclidParam;
    touched = true;
  }
  if (touched) {
    try {
      localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // ignore
    }
  }

  // 2. fbclid → cookie _fbc (SEMPRE atualiza quando tem fbclid na URL — garante fbc fresco em cada clique de anúncio)
  const fbclid = params.get("fbclid");
  if (fbclid) {
    writeCookie("_fbc", `fb.1.${Date.now()}.${fbclid}`, FB_COOKIE_MAX_AGE);
  }

  // 3. _fbp (browser ID) gerado 1x por usuário, mesmo SEM fbclid
  ensureFbp();

  // 4. Geo via GeoJS (cache 24h) — armazena promise pra await no checkout
  if (!geoPromise) {
    geoPromise = loadGeo();
  }
}

async function loadGeo() {
  if (typeof window === "undefined") return;
  try {
    const cached = localStorage.getItem(GEO_STORAGE_KEY);
    if (cached) {
      const obj = JSON.parse(cached) as Geo;
      if (obj && obj._t && Date.now() - obj._t < GEO_TTL_MS) return;
    }
  } catch {
    // ignore
  }
  try {
    const r = await fetch("https://get.geojs.io/v1/ip/geo.json");
    const d = (await r.json()) as {
      ip?: string;
      country?: string;
      country_code?: string;
      region?: string;
      city?: string;
      latitude?: string;
      longitude?: string;
    };
    const geo: Geo = {
      user_ip: d.ip || "",
      country: d.country || "Brazil",
      country_code: (d.country_code || "BR").slice(0, 2).toUpperCase(),
      region: d.region || "",
      city: d.city || "",
      latitude: d.latitude || "",
      longitude: d.longitude || "",
      _t: Date.now(),
    };
    localStorage.setItem(GEO_STORAGE_KEY, JSON.stringify(geo));
  } catch {
    // ignore — fallback no tracking final
  }
}

/** Aguarda geo estar pronto (max timeout). Usar antes de getTracking() no checkout. */
export async function ensureGeoReady(timeoutMs = 5000): Promise<void> {
  if (typeof window === "undefined") return;
  if (!geoPromise) {
    geoPromise = loadGeo();
  }
  await Promise.race([
    geoPromise,
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

/** Lê tudo de uma vez: UTMs + cookies + geo + UA. Pronto pra mandar pro backend. */
export function getTracking(): Tracking {
  const empty: Tracking = {
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    utm_content: "",
    utm_term: "",
    src: "",
    sck: "",
    xcod: "",
    fbc: "",
    fbp: "",
    fbclid: "",
    country: "Brazil",
    country_code: "BR",
    state: "",
    city: "",
    user_ip: "",
    latitude: "",
    longitude: "",
    zip_code: "",
    user_agent:
      typeof navigator !== "undefined" ? navigator.userAgent : "",
  };

  if (typeof window === "undefined") return empty;

  // Garante fbp antes de qualquer leitura
  ensureFbp();

  const params = new URLSearchParams(window.location.search);

  let utm: Record<string, string> = {};
  try {
    utm = JSON.parse(localStorage.getItem(UTM_STORAGE_KEY) || "{}");
  } catch {
    // ignore
  }

  let geo: Partial<Geo> = {};
  try {
    geo = JSON.parse(localStorage.getItem(GEO_STORAGE_KEY) || "null") || {};
  } catch {
    // ignore
  }

  return {
    utm_source:   params.get("utm_source")   || utm.utm_source   || "",
    utm_medium:   params.get("utm_medium")   || utm.utm_medium   || "",
    utm_campaign: params.get("utm_campaign") || utm.utm_campaign || "",
    utm_content:  params.get("utm_content")  || utm.utm_content  || "",
    utm_term:     params.get("utm_term")     || utm.utm_term     || "",
    src:          params.get("src")          || utm.src          || "",
    sck:          params.get("sck")          || utm.sck          || "",
    xcod:         params.get("xcod")         || utm.xcod         || "",
    fbc:          readCookie("_fbc"),
    fbp:          readCookie("_fbp"),
    fbclid:       params.get("fbclid")       || utm.fbclid || "",
    country:      geo.country      || "Brazil",
    country_code: geo.country_code || "BR",
    state:        geo.region       || "",
    city:         geo.city         || "",
    user_ip:      geo.user_ip      || "",
    latitude:     geo.latitude     || "",
    longitude:    geo.longitude    || "",
    zip_code:     "",
    user_agent:   typeof navigator !== "undefined" ? navigator.userAgent : "",
  };
}

/** Mantém o link com as UTMs pra navegação interna (compatibilidade com chamadas existentes). */
export function withUtm(path: string) {
  if (typeof window === "undefined") return path;

  saveTrackingParams();

  const t = getTracking();
  const query = new URLSearchParams();

  for (const key of UTM_KEYS) {
    const v = t[key];
    if (v) query.set(key, v);
  }

  const final = query.toString();
  return final ? `${path}?${final}` : path;
}

/** Session id estável pra medir etapas únicas (persistido no localStorage). */
function getSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    let sid = localStorage.getItem("berzerk_sid");
    if (!sid) {
      sid = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      localStorage.setItem("berzerk_sid", sid);
    }
    return sid;
  } catch {
    return "";
  }
}

/**
 * Registra uma etapa do funil (analytics interno).
 * Endpoint genérico — não bloqueia a UI, falha silenciosamente.
 */
export function trackFunnel(event: string) {
  if (typeof window === "undefined") return;
  const base = import.meta.env.VITE_FUNNEL_URL;
  if (!base) return;
  try {
    const body = JSON.stringify({ event, sid: getSessionId() });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(base, new Blob([body], { type: "application/json" }));
    } else {
      fetch(base, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  } catch {
    // silent
  }
}
