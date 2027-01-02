import { and, desc, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, orders, orderItems, InsertOrder, InsertOrderItem, productFiles, InsertProductFile, productTitleOverrides, productOverrides } from "../drizzle/schema";
import { ENV } from './_core/env';
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// Local fallback (no DATABASE_URL): product files persist in DATA_DIR so the
// store runs standalone; production uses MySQL when DATABASE_URL is set.
type LocalFile = { id: number; productId: number; kind: string; fileName: string; fileKey: string; mimeType: string; fileSize: number; status: string; previewText: string | null; updatedAt: string };
const localFilePath = () => path.resolve(process.env.DATA_DIR || "data", "product-files.json");
async function readLocalFiles(): Promise<LocalFile[]> { try { return JSON.parse(await readFile(localFilePath(), "utf8")); } catch { return []; } }
async function writeLocalFiles(rows: LocalFile[]) { await mkdir(path.dirname(localFilePath()), { recursive: true }); await writeFile(localFilePath(), JSON.stringify(rows, null, 2)); }
type LocalProductTitle = { productId: number; title: string; updatedAt: string };
const localTitlePath = () => path.resolve(process.env.DATA_DIR || "data", "product-titles.json");
async function readLocalTitles(): Promise<LocalProductTitle[]> { try { return JSON.parse(await readFile(localTitlePath(), "utf8")); } catch { return []; } }
async function writeLocalTitles(rows: LocalProductTitle[]) { await mkdir(path.dirname(localTitlePath()), { recursive: true }); await writeFile(localTitlePath(), JSON.stringify(rows, null, 2)); }


let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function createOrder(order: InsertOrder, items: InsertOrderItem[]) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.insert(orders).values(order);
  const orderId = Number(result[0].insertId);
  if (items.length > 0) {
    await db.insert(orderItems).values(items.map((item) => ({ ...item, orderId })));
  }
  return { orderId };
}

export async function listOrders() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orders);
}

export async function getOrderItems(orderId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
}

export async function upsertProductFile(file: InsertProductFile) {
  const db = await getDb();
  if (!db) {
    const rows = await readLocalFiles();
    const kind = file.kind ?? "word";
    const existing = rows.findIndex((r) => r.productId === file.productId && r.kind === kind);
    const row: LocalFile = { id: existing >= 0 ? rows[existing].id : rows.length + 1, productId: file.productId, kind, fileName: file.fileName, fileKey: file.fileKey, mimeType: file.mimeType, fileSize: file.fileSize, status: file.status ?? "uploaded", previewText: file.previewText ?? null, updatedAt: new Date().toISOString() };
    if (existing >= 0) rows[existing] = row; else rows.push(row);
    await writeLocalFiles(rows);
    return row as any;
  }
  await db.insert(productFiles).values(file).onDuplicateKeyUpdate({
    set: {
      fileName: file.fileName,
      fileKey: file.fileKey,
      mimeType: file.mimeType,
      fileSize: file.fileSize,
      status: file.status ?? "uploaded",
      previewText: file.previewText ?? null,
      updatedAt: new Date(),
    },
  });
  const rows = await db.select().from(productFiles).where(and(eq(productFiles.productId, file.productId), eq(productFiles.kind, file.kind ?? "word"))).limit(1);
  return rows[0];
}

export async function deleteProductFiles(productId: number, kind?: "word" | "pdf") {
  const db = await getDb();
  if (!db) {
    const rows = await readLocalFiles();
    const deleted = rows.filter((r) => r.productId === productId && (!kind || r.kind === kind));
    await writeLocalFiles(rows.filter((r) => !(r.productId === productId && (!kind || r.kind === kind))));
    return deleted as any[];
  }
  const condition = kind ? and(eq(productFiles.productId, productId), eq(productFiles.kind, kind)) : eq(productFiles.productId, productId);
  const deleted = await db.select().from(productFiles).where(condition);
  await db.delete(productFiles).where(condition);
  return deleted as any[];
}

export async function getProductFile(productId: number, kind: "word" | "pdf" = "word") {
  const db = await getDb();
  if (!db) return (await readLocalFiles()).find((r) => r.productId === productId && r.kind === kind) as any;
  const rows = await db.select().from(productFiles).where(and(eq(productFiles.productId, productId), eq(productFiles.kind, kind))).limit(1);
  return rows[0];
}

export async function getOrder(orderId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  return rows[0];
}

export async function markOrderPaid(orderId: number, paymentReference: string) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  await db.update(orders).set({ status: "paid", paymentProvider: "stcpay", paymentReference }).where(eq(orders.id, orderId));
  return getOrder(orderId);
}

export async function listProductFiles(): Promise<any[]> {
  const db = await getDb();
  if (!db) return readLocalFiles() as Promise<any>;
  return db.select().from(productFiles);
}

export async function listCustomerPurchases(customerEmail: string) {
  const db = await getDb();
  if (!db || !customerEmail) return [];
  return db
    .select({
      orderId: orders.id,
      orderStatus: orders.status,
      purchasedAt: orders.updatedAt,
      productId: orderItems.productId,
      productTitle: orderItems.productTitle,
      quantity: orderItems.quantity,
      fileName: productFiles.fileName,
      kind: productFiles.kind,
      fileSize: productFiles.fileSize,
      fileStatus: productFiles.status,
    })
    .from(orders)
    .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .innerJoin(productFiles, eq(productFiles.productId, orderItems.productId))
    .where(and(eq(orders.customerEmail, customerEmail), inArray(orders.status, ["paid", "fulfilled"])))
    .orderBy(desc(orders.updatedAt));
}

export async function getCustomerDownload(customerEmail: string, orderId: number, productId: number, kind: "word" | "pdf" = "word") {
  const db = await getDb();
  if (!db || !customerEmail) return undefined;
  const rows = await db
    .select({
      orderId: orders.id,
      productId: orderItems.productId,
      fileKey: productFiles.fileKey,
      fileName: productFiles.fileName,
      kind: productFiles.kind,
      mimeType: productFiles.mimeType,
      fileStatus: productFiles.status,
    })
    .from(orders)
    .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .innerJoin(productFiles, eq(productFiles.productId, orderItems.productId))
    .where(and(
      eq(orders.id, orderId),
      eq(orderItems.productId, productId),
      eq(orders.customerEmail, customerEmail),
      inArray(orders.status, ["paid", "fulfilled"]),
      eq(productFiles.status, "ready"),
      eq(productFiles.kind, kind),
    ))
    .limit(1);
  return rows[0];
}

export type ProductOverridePatch = {
  title?: string;
  price?: number;
  compareAtPrice?: number | null;
  description?: string;
  category?: string;
  visible?: boolean;
  discountEndsAt?: string | null;
  pages?: number | null;
  isCustom?: boolean;
  section?: string;
  role?: string;
};
type LocalProductOverride = { isCustom?: boolean | null; section?: string | null; role?: string | null; productId: number; title: string | null; priceHalalas: number | null; compareAtHalalas: number | null; description: string | null; category: string | null; visible: boolean | null; discountEndsAt: string | null; pages: number | null; updatedAt: string };
const localOverridePath = () => path.resolve(process.env.DATA_DIR || "data", "product-overrides.json");
async function readLocalOverrides(): Promise<LocalProductOverride[]> { try { return JSON.parse(await readFile(localOverridePath(), "utf8")); } catch { return []; } }
async function writeLocalOverrides(rows: LocalProductOverride[]) { await mkdir(path.dirname(localOverridePath()), { recursive: true }); await writeFile(localOverridePath(), JSON.stringify(rows, null, 2)); }
const normalizeOverride = (row: any, hasFile = false) => ({
  productId: row.productId,
  title: row.title ?? null,
  price: row.priceHalalas == null ? null : row.priceHalalas / 100,
  compareAtPrice: row.compareAtHalalas == null ? null : row.compareAtHalalas / 100,
  description: row.description ?? null,
  category: row.category ?? null,
  visible: row.visible == null ? null : Boolean(row.visible),
  discountEndsAt: row.discountEndsAt ?? null,
  pages: row.pages ?? null,
  isCustom: Boolean(row.isCustom),
  section: row.section ?? null,
  role: row.role ?? null,
  hasFile,
  comingSoon: !hasFile,
});

export async function listProductOverrides() {
  const db = await getDb();
  if (!db) {
    const rows = await readLocalOverrides();
    // Merge legacy title-only overrides so earlier renames keep applying.
    for (const legacy of await readLocalTitles()) {
      const existing = rows.find((row) => row.productId === legacy.productId);
      if (!existing) rows.push({ productId: legacy.productId, title: legacy.title, priceHalalas: null, compareAtHalalas: null, description: null, category: null, visible: null, discountEndsAt: null, pages: null, updatedAt: legacy.updatedAt });
      else if (!existing.title) existing.title = legacy.title;
    }
    const fileIds = new Set((await readLocalFiles()).map((r) => r.productId));
    return rows.map((row) => normalizeOverride(row, fileIds.has(row.productId)));
  }
  const rows = await db.select().from(productOverrides);
  const legacy = await db.select({ productId: productTitleOverrides.productId, title: productTitleOverrides.title }).from(productTitleOverrides);
  const merged = rows.map((row: any) => ({ ...row }));
  for (const item of legacy) {
    const existing = merged.find((row: any) => row.productId === item.productId);
    if (!existing) merged.push({ productId: item.productId, title: item.title, priceHalalas: null, compareAtHalalas: null, description: null, category: null, visible: null, discountEndsAt: null, pages: null });
    else if (!existing.title) existing.title = item.title;
  }
  const fileRows = await db.select({ productId: productFiles.productId }).from(productFiles);
  const fileIds = new Set(fileRows.map((r: any) => r.productId));
  return merged.map((row: any) => normalizeOverride(row, fileIds.has(row.productId)));
}

export async function updateProductOverride(productId: number, patch: ProductOverridePatch) {
  const values: Record<string, unknown> = { productId };
  if (patch.title !== undefined) values.title = patch.title.trim();
  if (patch.price !== undefined) values.priceHalalas = Math.round(patch.price * 100);
  if (patch.compareAtPrice !== undefined) values.compareAtHalalas = patch.compareAtPrice === null ? null : Math.round(patch.compareAtPrice * 100);
  if (patch.description !== undefined) values.description = patch.description.trim();
  if (patch.category !== undefined) values.category = patch.category.trim();
  if (patch.visible !== undefined) values.visible = patch.visible;
  if (patch.discountEndsAt !== undefined) values.discountEndsAt = patch.discountEndsAt;
  if (patch.pages !== undefined) values.pages = patch.pages;
  if (patch.isCustom !== undefined) values.isCustom = patch.isCustom;
  if (patch.section !== undefined) values.section = patch.section.trim();
  if (patch.role !== undefined) values.role = patch.role.trim();
  const db = await getDb();
  if (!db) {
    const rows = await readLocalOverrides();
    const existing = rows.findIndex((row) => row.productId === productId);
    const base: LocalProductOverride = existing >= 0 ? rows[existing] : { productId, title: null, priceHalalas: null, compareAtHalalas: null, description: null, category: null, visible: null, discountEndsAt: null, pages: null, updatedAt: new Date().toISOString() };
    const row = { ...base, ...values, updatedAt: new Date().toISOString() } as LocalProductOverride;
    if (existing >= 0) rows[existing] = row; else rows.push(row);
    await writeLocalOverrides(rows);
    return normalizeOverride(row, (await readLocalFiles()).some((r) => r.productId === productId));
  }
  const { productId: _ignored, ...updateSet } = values;
  await db.insert(productOverrides).values(values as any).onDuplicateKeyUpdate({ set: { ...updateSet, updatedAt: new Date() } as any });
  const rows = await db.select().from(productOverrides).where(eq(productOverrides.productId, productId)).limit(1);
  const fileRows = await db.select({ productId: productFiles.productId }).from(productFiles).where(eq(productFiles.productId, productId)).limit(1);
  return normalizeOverride(rows[0], fileRows.length > 0);
}

export async function listProductTitles() {
  return (await listProductOverrides()).filter((row) => row.title).map((row) => ({ productId: row.productId, title: row.title as string }));
}

export async function renameProduct(productId: number, title: string) {
  const row = await updateProductOverride(productId, { title });
  return { productId, title: row.title as string };
}

export type CreateProductInput = { title: string; section: "بنين" | "بنات"; role: string; price: number; compareAtPrice?: number | null; description: string; visible?: boolean; discountEndsAt?: string | null };
/** Creates a brand-new product (id >= 1000, clear of the built-in catalog)
 * persisted like overrides, so it survives redeploys on the volume/DB. */
export async function createProduct(input: CreateProductInput) {
  const existing = await listProductOverrides();
  const productId = Math.max(999, ...existing.map((row) => row.productId)) + 1;
  return updateProductOverride(productId, {
    title: input.title,
    price: input.price,
    compareAtPrice: input.compareAtPrice ?? null,
    description: input.description,
    category: `${input.section} - ${input.role}`,
    visible: input.visible ?? true,
    discountEndsAt: input.discountEndsAt ?? null,
    isCustom: true,
    section: input.section,
    role: input.role,
  });
}
