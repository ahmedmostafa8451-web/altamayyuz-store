import { describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({
  createOrder: vi.fn().mockResolvedValue({ orderId: 42 }),
  getOrderItems: vi.fn(),
  listOrders: vi.fn(),
}));

import { appRouter } from "./routers";
import { createOrder } from "./db";

const ctx = { user: null, req: {} as any, res: {} as any };

describe("orders.create", () => {
  it("stores a pending order with customer and item details", async () => {
    const caller = appRouter.createCaller(ctx);
    const result = await caller.orders.create({
      customerName: "عميل التميز",
      customerPhone: "0500000000",
      customerEmail: "customer@example.com",
      totalAmount: 2900,
      items: [{ productId: 2, productTitle: "سجل خطة رائد النشاط", unitAmount: 2900, quantity: 1 }],
    });

    expect(result.orderId).toBe(42); expect(result.payment.configured).toBe(false);
    expect(createOrder).toHaveBeenCalledWith(
      expect.objectContaining({ customerEmail: "customer@example.com", status: "pending", totalAmount: 2900 }),
      [expect.objectContaining({ productId: 2, quantity: 1 })],
    );
  });
});
