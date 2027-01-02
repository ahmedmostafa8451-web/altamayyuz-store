import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  storagePut: vi.fn(async () => ({ key: "private/product-1/sample.docx", url: "/manus-storage/private/product-1/sample.docx" })),
  upsertProductFile: vi.fn(async (file: any) => ({ id: 1, ...file })),
  getProductFile: vi.fn(async () => ({ productId: 1, fileName: "sample.docx", fileKey: "private/sample.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", fileSize: 1024, status: "ready", previewText: "مقتطف محمي", createdAt: new Date(), updatedAt: new Date() })),
}));

vi.mock("./storage", () => ({ storagePut: mocks.storagePut, storageDelete: vi.fn(async () => undefined), storageGetSignedUrl: vi.fn(async () => "https://signed.example/file") }));
vi.mock("./convertWord", () => ({
  convertWordToPdf: vi.fn(async () => {
    const { PDFDocument } = await import("pdf-lib");
    const doc = await PDFDocument.create();
    doc.addPage(); doc.addPage();
    return Buffer.from(await doc.save());
  }),
  pdfNameFor: (name: string) => name.replace(/\.docx?$/i, ".pdf"),
}));
vi.mock("./db", () => ({ createOrder: vi.fn(), getOrderItems: vi.fn(), listOrders: vi.fn(), getProductFile: mocks.getProductFile, listProductFiles: vi.fn(async () => []), upsertProductFile: mocks.upsertProductFile, listCustomerPurchases: vi.fn(async () => []), getCustomerDownload: vi.fn(async () => undefined), listProductTitles: vi.fn(async () => []), renameProduct: vi.fn(), listProductOverrides: vi.fn(async () => []), updateProductOverride: vi.fn(), createProduct: vi.fn(async (input: any) => ({ productId: 1000, ...input, category: `${input.section} - ${input.role}`, isCustom: true, comingSoon: true })), deleteProductFiles: vi.fn(async () => [{ productId: 1, kind: "word", fileKey: "private/sample.docx" }, { productId: 1, kind: "pdf", fileKey: "private/sample.pdf" }]) }));

import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function context(role: "admin" | "user"): TrpcContext {
  return {
    user: { id: role === "admin" ? 1 : 2, openId: `${role}-test`, name: role, email: `${role}@example.com`, loginMethod: "test", role, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

const baseInput = {
  productId: 1,
  fileName: "sample.docx",
  mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" as const,
  base64: `data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,${Buffer.from("valid word placeholder content that passes input validation").toString("base64")}`,
};

describe("product file router procedures", () => {
  beforeEach(() => { mocks.storagePut.mockClear(); mocks.upsertProductFile.mockClear(); mocks.getProductFile.mockClear(); });

  it("rejects upload attempts from a non-admin and accepts an admin upload", async () => {
    const userCaller = appRouter.createCaller(context("user"));
    await expect(userCaller.files.upload(baseInput)).rejects.toThrow(/permission/i);

    const adminCaller = appRouter.createCaller(context("admin"));
    const result = await adminCaller.files.upload({ ...baseInput, previewText: "مقتطف المعاينة" });
    expect(result).toMatchObject({ productId: 1, fileName: "sample.docx", convertedToPdf: true, pdfFileName: "sample.pdf", pageCount: 2 });
    expect(mocks.storagePut).toHaveBeenCalledTimes(2);
    expect(mocks.upsertProductFile).toHaveBeenCalledWith(expect.objectContaining({ status: "ready" }));
  });

  it("rejects non-Word files and Word files larger than 40MB through the upload procedure", async () => {
    const caller = appRouter.createCaller(context("admin"));
    await expect(caller.files.upload({ ...baseInput, fileName: "sample.pdf", mimeType: "application/pdf" as never })).rejects.toThrow();
    const oversized = Buffer.alloc(40 * 1024 * 1024 + 1).toString("base64");
    await expect(caller.files.upload({ ...baseInput, base64: oversized })).rejects.toThrow(/حجم الملف/);
  });

  it("lets only the admin create a new product in boys/girls sections", async () => {
    const input = { title: "سجل التبليغات", section: "بنين" as const, role: "سجلات الوكيل", price: 40, compareAtPrice: 60, description: "سجل تبليغات" };
    await expect(appRouter.createCaller(context("user")).products.create(input)).rejects.toThrow(/permission/i);
    await expect(appRouter.createCaller(context("admin")).products.create(input)).resolves.toMatchObject({ productId: 1000, category: "بنين - سجلات الوكيل", comingSoon: true });
  });

  it("lets only the admin delete a product file", async () => {
    await expect(appRouter.createCaller(context("user")).files.delete({ productId: 1 })).rejects.toThrow(/permission/i);
    await expect(appRouter.createCaller(context("admin")).files.delete({ productId: 1 })).resolves.toEqual({ productId: 1, deleted: 2 });
  });

  it("returns a real protected preview without storage key or URL", async () => {
    const caller = appRouter.createCaller(context("user"));
    const result = await caller.files.preview({ productId: 1 });
    expect(result).toMatchObject({ productId: 1, fileName: "sample.docx", previewText: "مقتطف محمي", status: "ready", isProtected: true }); expect(result).not.toHaveProperty("fileKey");
    expect(result).not.toHaveProperty("fileKey");
    expect(result).not.toHaveProperty("url");
  });
});
