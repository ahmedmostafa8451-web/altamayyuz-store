import { boolean, int, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  customerName: varchar("customerName", { length: 160 }).notNull(),
  customerPhone: varchar("customerPhone", { length: 32 }).notNull(),
  customerEmail: varchar("customerEmail", { length: 320 }).notNull(),
  status: mysqlEnum("status", ["pending", "paid", "cancelled", "fulfilled"]).default("pending").notNull(),
  totalAmount: int("totalAmount").notNull(),
  paymentProvider: varchar("paymentProvider", { length: 32 }).default("stripe"),
  paymentReference: varchar("paymentReference", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const orderItems = mysqlTable("orderItems", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  productId: int("productId").notNull(),
  productTitle: varchar("productTitle", { length: 255 }).notNull(),
  unitAmount: int("unitAmount").notNull(),
  quantity: int("quantity").notNull(),
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;

export const productFiles = mysqlTable("productFiles", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  kind: mysqlEnum("kind", ["word", "pdf"]).default("word").notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileKey: varchar("fileKey", { length: 512 }).notNull().unique(),
  mimeType: varchar("mimeType", { length: 120 }).notNull(),
  fileSize: int("fileSize").notNull(),
  status: mysqlEnum("status", ["draft", "uploaded", "ready"]).default("uploaded").notNull(),
  previewText: text("previewText"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});


export type ProductFile = typeof productFiles.$inferSelect;
export type InsertProductFile = typeof productFiles.$inferInsert;

export const productTitleOverrides = mysqlTable("productTitleOverrides", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull().unique(),
  title: varchar("title", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProductTitleOverride = typeof productTitleOverrides.$inferSelect;
export type InsertProductTitleOverride = typeof productTitleOverrides.$inferInsert;

/** Full admin control over a catalog product; null fields keep catalog defaults. */
export const productOverrides = mysqlTable("productOverrides", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull().unique(),
  title: varchar("title", { length: 255 }),
  priceHalalas: int("priceHalalas"),
  compareAtHalalas: int("compareAtHalalas"),
  description: text("description"),
  category: varchar("category", { length: 120 }),
  visible: boolean("visible"),
  discountEndsAt: varchar("discountEndsAt", { length: 10 }),
  /** Actual page count of the uploaded file, set automatically on upload. */
  pages: int("pages"),
  /** True for products created in admin (not in the built-in catalog). */
  isCustom: boolean("isCustom"),
  section: varchar("section", { length: 20 }),
  role: varchar("role", { length: 120 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProductOverride = typeof productOverrides.$inferSelect;
export type InsertProductOverride = typeof productOverrides.$inferInsert;
