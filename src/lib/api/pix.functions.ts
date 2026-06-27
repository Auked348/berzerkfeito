import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const trackingSchema = z
  .object({
    utm_source: z.string().max(200).optional(),
    utm_medium: z.string().max(200).optional(),
    utm_campaign: z.string().max(200).optional(),
    utm_content: z.string().max(200).optional(),
    utm_term: z.string().max(200).optional(),
    src: z.string().max(200).optional(),
    sck: z.string().max(200).optional(),
    xcod: z.string().max(200).optional(),
    fbc: z.string().max(500).optional(),
    fbp: z.string().max(500).optional(),
    fbclid: z.string().max(500).optional(),
    country: z.string().max(60).optional(),
    country_code: z.string().max(4).optional(),
    state: z.string().max(60).optional(),
    city: z.string().max(120).optional(),
    user_ip: z.string().max(60).optional(),
    latitude: z.string().max(30).optional(),
    longitude: z.string().max(30).optional(),
    zip_code: z.string().max(10).optional(),
    user_agent: z.string().max(500).optional(),
  })
  .partial()
  .default({});

const createSchema = z.object({
  amount: z.number().int().min(100),
  customer: z.object({
    name: z.string().trim().min(3).max(200),
    document: z.string().trim().regex(/^(\d{11}|\d{14})$/),
    email: z.string().trim().email().max(255).transform((value) => value.toLowerCase()),
    phone: z.string().trim().regex(/^\d{10,11}$/),
  }),
  item: z.object({
    title: z.string().trim().min(1).max(200),
    price: z.number().int().min(1),
    quantity: z.number().int().min(1),
  }),
  tracking: trackingSchema,
  utm: z.string().trim().max(2000).optional(),
});

type PixResponse = {
  pixCode: string;
  transactionId: string;
  status: string;
  trackEnabled?: boolean;
};

function buildUtmString(tracking: z.infer<typeof trackingSchema>, raw?: string): string {
  const entries: Record<string, string> = {};
  for (const [k, v] of Object.entries(tracking)) {
    if (v && typeof v === "string" && v.trim()) entries[k] = v;
  }
  if (Object.keys(entries).length === 0 && raw) return raw;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(entries)) qs.set(k, v);
  return qs.toString();
}

// Normaliza a base URL (aceita com ou sem /pix no final)
function apiBase(): string {
  return (process.env.ADVANCED_TRACKING_URL || "").replace(/\/pix\/?$/, "").replace(/\/$/, "");
}

async function pixPost(body: string): Promise<Response> {
  const url = `${apiBase()}/pix`;
  const delays = [1000, 2000, 4000];
  let lastErr: unknown;
  for (let i = 0; i < 3; i++) {
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 15000);
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: ctrl.signal,
      });
      clearTimeout(to);
      if (res.status >= 500) { lastErr = new Error(`${res.status}`); }
      else { return res; }
    } catch (err) { lastErr = err; }
    if (i < 2) await new Promise((r) => setTimeout(r, delays[i]));
  }
  throw lastErr ?? new Error("Falha na conexão com provedor de pagamento");
}

function parseError(text: string, status: number): string {
  if (!text) return `Falha ao criar cobrança PIX (${status})`;
  try {
    const p = JSON.parse(text) as { message?: string | string[]; error?: string };
    const m = Array.isArray(p.message) ? p.message[0] : p.message;
    if (typeof m === "string" && m.trim()) return m.trim();
    if (typeof p.error === "string" && p.error.trim()) return p.error.trim();
  } catch { if (text.trim()) return text.trim(); }
  return `Falha ao criar cobrança PIX (${status})`;
}

type StoredOrder = {
  transactionId: string;
  amount: number;
  customer: { name: string; email: string; phone: string; document: string };
  item: { title: string; price: number; quantity: number };
  tracking: z.infer<typeof trackingSchema>;
  utmString: string;
  ip: string;
  createdAt: string;
  status: "PENDING" | "COMPLETED";
  paidAt?: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __berzerkOrders: Map<string, StoredOrder> | undefined;
}
const orders = (globalThis.__berzerkOrders ??= new Map<string, StoredOrder>());

export function getOrder(transactionId: string): StoredOrder | undefined {
  return orders.get(transactionId);
}

export function setOrderPaid(transactionId: string, paidAt: string) {
  const o = orders.get(transactionId);
  if (!o) return;
  o.status = "COMPLETED";
  o.paidAt = paidAt;
}

export const createPixCharge = createServerFn({ method: "POST" })
  .inputValidator((input) => createSchema.parse(input))
  .handler(async ({ data }): Promise<PixResponse> => {
    const utmString = buildUtmString(data.tracking, data.utm);

    const payload = {
      amount: data.amount,
      customer: {
        name: data.customer.name,
        document: data.customer.document,
        email: data.customer.email,
        phone: data.customer.phone,
      },
      item: data.item,
      paymentMethod: "PIX" as const,
      utm: utmString,
      tracking: data.tracking,
    };

    const res = await pixPost(JSON.stringify(payload));
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(parseError(text, res.status));
    }
    const json = (await res.json()) as PixResponse;
    if (!json.pixCode || !json.transactionId) {
      throw new Error("Resposta inválida do provedor PIX");
    }

    orders.set(json.transactionId, {
      transactionId: json.transactionId,
      amount: data.amount,
      customer: data.customer,
      item: data.item,
      tracking: data.tracking,
      utmString,
      ip: data.tracking.user_ip ?? "",
      createdAt: new Date().toISOString().replace("T", " ").slice(0, 19),
      status: "PENDING",
    });

    return { pixCode: json.pixCode, transactionId: json.transactionId, status: json.status ?? "PENDING", trackEnabled: json.trackEnabled !== false };
  });

export const getPixStatus = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ transactionId: z.string().min(1).max(128) }).parse(input),
  )
  .handler(async ({ data }) => {
    const local = orders.get(data.transactionId);
    if (local && local.status === "COMPLETED") {
      return { status: "COMPLETED" as const, paidAt: local.paidAt };
    }

    const statusUrl = `${apiBase()}/pix/status?id=${encodeURIComponent(data.transactionId)}`;
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 10000);
    try {
      const res = await fetch(statusUrl, { method: "GET", signal: ctrl.signal });
      if (!res.ok) return { status: "PENDING" as const };
      const json = (await res.json()) as { status: string; paidAt?: string; trackEnabled?: boolean };

      if (json.status === "COMPLETED" && local && local.status !== "COMPLETED") {
        const paidAt = json.paidAt ?? new Date().toISOString().replace("T", " ").slice(0, 19);
        setOrderPaid(data.transactionId, paidAt);
      }

      return { status: json.status, paidAt: json.paidAt, trackEnabled: json.trackEnabled !== false };
    } catch {
      return { status: "PENDING" as const };
    } finally {
      clearTimeout(to);
    }
  });

export async function handlePixCompletion(transactionId: string, paidAt: string) {
  const order = orders.get(transactionId);
  if (!order) return false;
  setOrderPaid(transactionId, paidAt);
  return true;
}
