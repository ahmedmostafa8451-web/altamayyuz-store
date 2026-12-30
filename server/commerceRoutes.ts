import type { Express } from "express";
import { getCustomerDownload, getOrder, getOrderItems, getProductFile, markOrderPaid } from "./db";
import { storageGetBytes, storageGetSignedUrl } from "./storage";
import { renderPreviewPages } from "./previewImages";
import { commerceConfig, deliverOrder, fetchMoyasarPayment, signDownloadToken, verifyDownloadToken, verifyWebhookSecret } from "./commerce";

const previewCache = new Map<string, Promise<Buffer[]>>();

export function registerCommerceRoutes(app: Express) {
  // Public partial preview: first 3 pages rasterized on the server to
  // watermarked PNG images (readable Arabic; no PDF reaches the browser,
  // so there is no viewer/download/print UI).
  app.get("/api/preview/:productId/page/:page.png", async (req, res) => {
    try {
      const productId = Number(req.params.productId);
      const pageNumber = Number(req.params.page);
      if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 3) {
        return res.status(404).json({ error: "صفحة معاينة غير متاحة" });
      }
      const file = await getProductFile(productId, "pdf");
      if (!file) return res.status(404).json({ error: "لا تتوفر معاينة لهذا المنتج" });
      const cacheKey = `${productId}:${file.fileKey}:${file.fileSize ?? ""}:${file.updatedAt ?? ""}`;
      let pending = previewCache.get(cacheKey);
      if (!pending) {
        if (previewCache.size >= 20) previewCache.clear();
        pending = renderPreviewPages(await storageGetBytes(file.fileKey), 3);
        previewCache.set(cacheKey, pending);
        pending.catch(() => previewCache.delete(cacheKey));
      }
      const images = await pending;
      const image = images[pageNumber - 1];
      if (!image) return res.status(404).json({ error: "صفحة معاينة غير متاحة" });
      res.setHeader("Content-Type", "image/png");
      res.setHeader("Content-Disposition", "inline");
      res.setHeader("Cache-Control", "private, max-age=300");
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.send(image);
    } catch (e) {
      return res.status(500).json({ error: e instanceof Error ? e.message : "خطأ في المعاينة" });
    }
  });



  // Signed download links sent by email/SMS after payment.
  app.get("/api/download/:token", async (req, res) => {
    const secret = process.env.DOWNLOAD_TOKEN_SECRET || process.env.JWT_SECRET || "";
    const parsed = verifyDownloadToken(req.params.token, secret);
    if (!parsed) return res.status(403).json({ error: "رابط التنزيل منتهٍ أو غير صالح" });
    const order = await getOrder(parsed.orderId);
    if (!order || !["paid", "fulfilled"].includes(order.status)) return res.status(403).json({ error: "الملف متاح فقط بعد تأكيد الدفع" });
    const file = await getCustomerDownload(order.customerEmail, parsed.orderId, parsed.productId, parsed.kind as "word" | "pdf");
    if (!file) return res.status(404).json({ error: "الملف غير متاح" });
    return res.redirect(await storageGetSignedUrl(file.fileKey));
  });

  // Moyasar (STC Pay) webhook: verify secret_token, re-fetch payment, then deliver.
  app.post("/api/webhooks/moyasar", async (req, res) => {
    try {
      const cfg = commerceConfig();
      const body: any = req.body ?? {};
      if (!verifyWebhookSecret(body.secret_token, cfg.moyasarWebhookSecret)) return res.status(401).json({ error: "invalid secret" });
      const paymentId = body.data?.id;
      if (!paymentId) return res.status(200).json({ ok: true, ignored: true });
      const payment: any = await fetchMoyasarPayment(String(paymentId), cfg);
      const orderId = Number(payment.metadata?.order_id ?? body.data?.metadata?.order_id ?? 0);
      if (!orderId || payment.status !== "paid") return res.status(200).json({ ok: true, status: payment.status });
      const order = await getOrder(orderId);
      if (!order) return res.status(404).json({ error: "order not found" });
      if (payment.amount !== order.totalAmount || payment.currency !== "SAR") return res.status(400).json({ error: "amount mismatch" });
      if (order.status === "paid" || order.status === "fulfilled") return res.status(200).json({ ok: true, duplicate: true });
      await markOrderPaid(orderId, String(payment.id));
      const items = await getOrderItems(orderId);
      const secret = process.env.DOWNLOAD_TOKEN_SECRET || process.env.JWT_SECRET || "";
      const deliveryItems = items.map((i) => ({
        productTitle: i.productTitle,
        wordUrl: secret && cfg.publicBaseUrl ? `${cfg.publicBaseUrl}/api/download/${signDownloadToken(orderId, i.productId, "word", secret)}` : undefined,
        pdfUrl: secret && cfg.publicBaseUrl ? `${cfg.publicBaseUrl}/api/download/${signDownloadToken(orderId, i.productId, "pdf", secret)}` : undefined,
      }));
      const delivery = await deliverOrder({ orderId, customerEmail: order.customerEmail, customerPhone: order.customerPhone, items: deliveryItems }, cfg);
      return res.status(200).json({ ok: true, delivery });
    } catch (e) {
      return res.status(500).json({ error: e instanceof Error ? e.message : "webhook error" });
    }
  });
}
