import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * STC Pay checkout structure.
 * STC Pay is accepted through a Saudi payment gateway merchant account
 * (Moyasar by default). No keys are hard-coded: Ahmed supplies them via env:
 *   MOYASAR_SECRET_KEY, MOYASAR_WEBHOOK_SECRET, PUBLIC_BASE_URL
 * Without keys, checkout stays in "not configured" state and no payment is faked.
 */
export type CommerceConfig = {
  moyasarSecretKey: string;
  moyasarWebhookSecret: string;
  publicBaseUrl: string;
  resendApiKey: string;
  emailFrom: string;
  smsWebhookUrl: string;
  smsWebhookToken: string;
};

export function commerceConfig(env: NodeJS.ProcessEnv = process.env): CommerceConfig {
  return {
    moyasarSecretKey: env.MOYASAR_SECRET_KEY ?? "",
    moyasarWebhookSecret: env.MOYASAR_WEBHOOK_SECRET ?? "",
    publicBaseUrl: (env.PUBLIC_BASE_URL ?? "").replace(/\/+$/, ""),
    resendApiKey: env.RESEND_API_KEY ?? "",
    emailFrom: env.EMAIL_FROM ?? "",
    smsWebhookUrl: env.SMS_WEBHOOK_URL ?? "",
    smsWebhookToken: env.SMS_WEBHOOK_TOKEN ?? "",
  };
}

export function paymentConfigured(cfg = commerceConfig()) {
  return Boolean(cfg.moyasarSecretKey && cfg.publicBaseUrl);
}

export function normalizeSaudiMobile(phone: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (/^9665\d{8}$/.test(digits)) return digits;
  if (/^05\d{8}$/.test(digits)) return `966${digits.slice(1)}`;
  if (/^5\d{8}$/.test(digits)) return `966${digits}`;
  throw new Error("رقم جوال STC Pay غير صالح؛ أدخل رقمًا سعوديًا يبدأ بـ 05");
}

export async function createStcPayPayment(input: {
  orderId: number;
  amountHalalas: number;
  customerPhone: string;
  description: string;
}, cfg = commerceConfig(), fetchFn: typeof fetch = fetch) {
  if (!paymentConfigured(cfg)) {
    return { configured: false as const, message: "الدفع عبر STC Pay غير مفعّل بعد: يلزم حساب تاجر ومفاتيح البوابة في متغيرات البيئة." };
  }
  const mobile = normalizeSaudiMobile(input.customerPhone);
  const auth = Buffer.from(`${cfg.moyasarSecretKey}:`).toString("base64");
  const resp = await fetchFn("https://api.moyasar.com/v1/payments", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: input.amountHalalas,
      currency: "SAR",
      description: input.description,
      callback_url: `${cfg.publicBaseUrl}/account?order=${input.orderId}`,
      source: { type: "stcpay", mobile },
      metadata: { order_id: String(input.orderId) },
    }),
  });
  const data: any = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(data?.message || `تعذر إنشاء عملية STC Pay (${resp.status})`);
  return {
    configured: true as const,
    paymentId: String(data.id ?? ""),
    status: String(data.status ?? "initiated"),
    transactionUrl: data.source?.transaction_url ?? null,
    message: "أُنشئت عملية STC Pay؛ أكمل التأكيد برمز التحقق المرسل إلى جوالك.",
  };
}

export function verifyWebhookSecret(received: unknown, expected: string): boolean {
  if (!expected || typeof received !== "string") return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function fetchMoyasarPayment(paymentId: string, cfg = commerceConfig(), fetchFn: typeof fetch = fetch) {
  const auth = Buffer.from(`${cfg.moyasarSecretKey}:`).toString("base64");
  const resp = await fetchFn(`https://api.moyasar.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  if (!resp.ok) throw new Error(`تعذر التحقق من عملية الدفع (${resp.status})`);
  return resp.json() as Promise<any>;
}

/** Signed, expiring download token so email/SMS links work without exposing storage keys. */
export function signDownloadToken(orderId: number, productId: number, kind: string, secret: string, ttlSeconds = 7 * 24 * 3600, now = Date.now()) {
  const exp = Math.floor(now / 1000) + ttlSeconds;
  const payload = `${orderId}.${productId}.${kind}.${exp}`;
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyDownloadToken(token: string, secret: string, now = Date.now()) {
  const parts = token.split(".");
  if (parts.length !== 5) return null;
  const [orderId, productId, kind, exp, sig] = parts;
  if (!secret || Number(exp) < Math.floor(now / 1000)) return null;
  const expected = createHmac("sha256", secret).update(`${orderId}.${productId}.${kind}.${exp}`).digest("base64url");
  const a = Buffer.from(sig); const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return { orderId: Number(orderId), productId: Number(productId), kind };
}

export type DeliveryItem = { productTitle: string; wordUrl?: string; pdfUrl?: string };

export function deliveryMessage(orderId: number, items: DeliveryItem[]) {
  const lines = items.flatMap((i) => [
    `• ${i.productTitle}`,
    i.wordUrl ? `  Word: ${i.wordUrl}` : "",
    i.pdfUrl ? `  PDF: ${i.pdfUrl}` : "",
  ].filter(Boolean));
  return `تم تأكيد دفعك في متجر التميز. طلبك رقم ${orderId}.\nروابط ملفاتك (Word وPDF):\n${lines.join("\n")}\nالروابط صالحة 7 أيام، وملفاتك محفوظة أيضًا في صفحة «ملفاتي المشتراة».`;
}

export async function deliverOrder(input: {
  orderId: number; customerEmail: string; customerPhone: string; items: DeliveryItem[];
}, cfg = commerceConfig(), fetchFn: typeof fetch = fetch) {
  const text = deliveryMessage(input.orderId, input.items);
  const results: Record<string, string> = {};
  if (cfg.resendApiKey && cfg.emailFrom) {
    const r = await fetchFn("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.resendApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: cfg.emailFrom, to: [input.customerEmail], subject: `تأكيد طلبك #${input.orderId} — ملفاتك من متجر التميز`, text }),
    });
    results.email = r.ok ? "sent" : `failed:${r.status}`;
  } else results.email = "not-configured";
  if (cfg.smsWebhookUrl) {
    const r = await fetchFn(cfg.smsWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(cfg.smsWebhookToken ? { Authorization: `Bearer ${cfg.smsWebhookToken}` } : {}) },
      body: JSON.stringify({ to: normalizeSaudiMobile(input.customerPhone), text }),
    });
    results.sms = r.ok ? "sent" : `failed:${r.status}`;
  } else results.sms = "not-configured";
  return results;
}
