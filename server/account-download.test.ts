import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  listCustomerPurchases: vi.fn(async () => [{ orderId: 21, orderStatus: "paid", purchasedAt: new Date(), productId: 9, productTitle: "سجل توزيع الانتظار اليومي", quantity: 1, fileName: "سجل توزيع الانتظار اليومي.docx", fileSize: 46153, fileStatus: "ready" }]),
  getCustomerDownload: vi.fn(async (email: string) => email === "buyer@example.com" ? ({ orderId: 21, productId: 9, fileKey: "private/9/file.docx", fileName: "سجل توزيع الانتظار اليومي.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", fileStatus: "ready" }) : undefined),
  storageGetSignedUrl: vi.fn(async () => "https://signed.example/download-token"),
}));

vi.mock("./storage", () => ({ storagePut: vi.fn(), storageGetSignedUrl: mocks.storageGetSignedUrl }));
vi.mock("./db", () => ({
  createOrder: vi.fn(), getOrderItems: vi.fn(), listOrders: vi.fn(), listCustomerPurchases: mocks.listCustomerPurchases,
  getCustomerDownload: mocks.getCustomerDownload, getProductFile: vi.fn(), listProductFiles: vi.fn(), upsertProductFile: vi.fn(),
}));

import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function context(email: string | null): TrpcContext {
  return {
    user: email ? { id: 7, openId: "buyer-open-id", name: "مشتري", email, loginMethod: "test", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() } : null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("customer purchase downloads", () => {
  it("lists only the authenticated customer's paid purchases", async () => {
    const result = await appRouter.createCaller(context("buyer@example.com")).orders.mine();
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ orderId: 21, productId: 9, fileStatus: "ready" });
    expect(mocks.listCustomerPurchases).toHaveBeenCalledWith("buyer@example.com");
  });

  it("returns a temporary download URL without exposing the storage key", async () => {
    const result = await appRouter.createCaller(context("buyer@example.com")).files.download({ orderId: 21, productId: 9 });
    expect(result).toEqual({ url: "https://signed.example/download-token", fileName: "سجل توزيع الانتظار اليومي.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    expect(result).not.toHaveProperty("fileKey");
    expect(mocks.storageGetSignedUrl).toHaveBeenCalledWith("private/9/file.docx");
  });

  it("blocks download when the request is unauthenticated or not entitled", async () => {
    await expect(appRouter.createCaller(context(null)).files.download({ orderId: 21, productId: 9 })).rejects.toThrow();
    await expect(appRouter.createCaller(context("other@example.com")).files.download({ orderId: 21, productId: 9 })).rejects.toThrow(/الملف متاح/);
  });
});
