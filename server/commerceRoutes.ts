import type { Express } from "express";
import { getCustomerDownload, getOrder, getOrderItems, getProductFile, markOrderPaid } from "./db";
import { storageGetSignedUrl } from "./storage";
import { makeWatermarkedPreview } from "./previewPdf";
import { commerceConfig, deliverOrder, fetchMoyasarPayment, signDownloadToken, verifyDownloadToken, verifyWebhookSecret } from "./commerce";

export function registerCommerceRoutes(app: Express) {
  // Public partial PDF preview with watermark (first 3 pages only).
  app.get("/api/preview/:productId.pdf", async (req, res) => {
    try {
      const productId = Number(req.params.productId);
      const file = await getProductFile(productId, "pdf");
      if (!file) return res.status(404).json({ error: "لا تتوفر معاينة PDF لهذا المنتج" });
      const signed = await storageGetSignedUrl(file.fileKey);
      const resp = await fetch(signed);
      if (!resp.ok) return res.status(502).json({ error: "تعذر جلب ملف المعاينة" });
      const { bytes } = await makeWatermarkedPreview(new Uint8Array(await resp.arrayBuffer()), 3);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", "inline; filename=preview.pdf");
      res.setHeader("Cache-Control", "private, max-age=300");
      return res.send(Buffer.from(bytes));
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
