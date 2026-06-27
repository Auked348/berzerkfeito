import { handlePixCompletion } from "./pix.functions";

type _WPayload = {
  _id?: { $oid?: string };
  transactionId?: string;
  status?: string;
  paidAt?: string;
  amount?: number;
  customer?: Record<string, unknown>;
  utm?: string;
  items?: unknown;
  paymentMethod?: string;
};

export async function handleWebhookPix(request: Request): Promise<Response> {
  const _json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });

  let body: _WPayload;
  try {
    body = (await request.json()) as _WPayload;
  } catch {
    return _json(200, { received: false });
  }

  const transactionId = body.transactionId ?? body._id?.$oid ?? "";
  const status = String(body.status ?? "").toUpperCase();

  if (!transactionId) {
    return _json(200, { received: false });
  }

  if (status === "COMPLETED") {
    const paidAt =
      body.paidAt ?? new Date().toISOString().replace("T", " ").slice(0, 19);
    try {
      const ok = await handlePixCompletion(transactionId, paidAt);
      return _json(200, { received: true, processed: ok });
    } catch {
      return _json(200, { received: true, processed: false });
    }
  }

  return _json(200, { received: true });
}
