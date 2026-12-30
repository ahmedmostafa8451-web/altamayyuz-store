import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { commerceConfig, createStcPayPayment, deliveryMessage, normalizeSaudiMobile, signDownloadToken, verifyDownloadToken, verifyWebhookSecret } from "./commerce";
import { makeWatermarkedPreview } from "./previewPdf";
import { KNOWN_GOOD, levelOf, mean, parseIndicators, percentOf, validateSelfEvaluation } from "@shared/analysis";

describe("STC Pay structure", () => {
  it("normalizes Saudi mobiles and rejects others", () => {
    expect(normalizeSaudiMobile("0512345678")).toBe("966512345678");
    expect(normalizeSaudiMobile("+966 512 345 678")).toBe("966512345678");
    expect(() => normalizeSaudiMobile("123")).toThrow();
  });
  it("does not fake payment without merchant keys", async () => {
    const r = await createStcPayPayment({ orderId: 1, amountHalalas: 1000, customerPhone: "0512345678", description: "x" }, commerceConfig({} as any));
    expect(r.configured).toBe(false);
  });
  it("creates stcpay payment via gateway when configured (mocked fetch)", async () => {
    let body: any;
    const fake = async (_u: any, init: any) => { body = JSON.parse(init.body); return { ok: true, json: async () => ({ id: "pay_1", status: "initiated", source: { transaction_url: "https://example.test/otp" } }) } as any; };
    const cfg = commerceConfig({ MOYASAR_SECRET_KEY: "sk_test_x", PUBLIC_BASE_URL: "https://store.example" } as any);
    const r: any = await createStcPayPayment({ orderId: 7, amountHalalas: 7900, customerPhone: "0512345678", description: "طلب" }, cfg, fake as any);
    expect(body.source).toEqual({ type: "stcpay", mobile: "966512345678" });
    expect(body.amount).toBe(7900); expect(r.paymentId).toBe("pay_1");
  });
  it("verifies webhook secret and signed download tokens", () => {
    expect(verifyWebhookSecret("s3cret", "s3cret")).toBe(true);
    expect(verifyWebhookSecret("wrong", "s3cret")).toBe(false);
    const t = signDownloadToken(3, 9, "pdf", "key");
    expect(verifyDownloadToken(t, "key")).toEqual({ orderId: 3, productId: 9, kind: "pdf" });
    expect(verifyDownloadToken(t, "other")).toBeNull();
  });
  it("delivery message contains Word and PDF links", () => {
    const m = deliveryMessage(5, [{ productTitle: "سجل", wordUrl: "https://x/w", pdfUrl: "https://x/p" }]);
    expect(m).toContain("Word: https://x/w"); expect(m).toContain("PDF: https://x/p");
  });
});

describe("watermarked partial PDF preview", () => {
  it("keeps only first 3 pages", async () => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < 6; i++) doc.addPage([300, 400]);
    const { bytes, pages, totalPages } = await makeWatermarkedPreview(await doc.save(), 3);
    expect(pages).toBe(3); expect(totalPages).toBe(6);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(3);
  });
});

describe("analysis calculations and self-evaluation validation", () => {
  it("known arithmetic", () => {
    expect(mean([80, 90, 100])).toBe(90);
    expect(percentOf(45, 50)).toBe(90);
    expect(levelOf(93)).toBe("التميز"); expect(levelOf(87.75)).toBe("التقدم");
    expect(levelOf(61.977)).toBe("الانطلاق"); expect(levelOf(40)).toBe("التهيئة");
  });
  it("known-good report: 93%, 49 indicators, exactly four below 90", () => {
    const rest = Array.from({ length: 45 }, (_, i) => ({ code: `9-9-9-${i}`, percent: 95 }));
    const r = validateSelfEvaluation(KNOWN_GOOD.overall, [...KNOWN_GOOD.below90, ...rest]);
    expect(r.valid).toBe(true); expect(r.level).toBe("التميز"); expect(r.count).toBe(49);
    expect(r.below90.map((i) => i.code)).toEqual(["3-1-1-1", "3-1-1-2", "3-1-1-3", "1-4-1-4"]);
  });
  it("rejects the wrong reading (88.3%, 53 indicators) instead of producing a plan", () => {
    const wrong = Array.from({ length: 53 }, (_, i) => ({ code: `8-8-8-${i}`, percent: 80 }));
    const r = validateSelfEvaluation(88.3, wrong);
    expect(r.valid).toBe(false); expect(r.problems.join(" ")).toContain("53");
  });
  it("parses Arabic-Indic digits and percents", () => {
    expect(parseIndicators("٣-١-١-١ ٦١.٩٧٧٪")).toEqual([{ code: "3-1-1-1", percent: 61.977 }]);
  });
});
