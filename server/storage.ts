// Preconfigured storage helpers for Manus WebDev templates
// Uploads via Forge Server presigned URL to S3 (PUT direct).
// No public file link is ever returned: view links must not download files.
// Files are read server-side (preview images, paid delivery) by key only.

import { ENV } from "./_core/env";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const localDir = () => path.resolve(process.env.DATA_DIR || "data", "uploads");
const localPath = (key: string) => path.join(localDir(), normalizeKey(key).replace(/\.\./g, ""));
export const storageConfigured = () => Boolean(ENV.forgeApiUrl && ENV.forgeApiKey);
export async function storageGetBytes(relKey: string): Promise<Uint8Array> {
  if (!storageConfigured()) return new Uint8Array(await readFile(localPath(relKey)));
  const resp = await fetch(await storageGetSignedUrl(relKey));
  if (!resp.ok) throw new Error(`Storage fetch failed (${resp.status})`);
  return new Uint8Array(await resp.arrayBuffer());
}

function getForgeConfig() {
  const forgeUrl = ENV.forgeApiUrl;
  const forgeKey = ENV.forgeApiKey;

  if (!forgeUrl || !forgeKey) {
    throw new Error(
      "Storage config missing: set BUILT_IN_FORGE_API_URL and BUILT_IN_FORGE_API_KEY",
    );
  }

  return { forgeUrl: forgeUrl.replace(/\/+$/, ""), forgeKey };
}

function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

function appendHashSuffix(relKey: string): string {
  const hash = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const lastDot = relKey.lastIndexOf(".");
  if (lastDot === -1) return `${relKey}_${hash}`;
  return `${relKey.slice(0, lastDot)}_${hash}${relKey.slice(lastDot)}`;
}

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream",
): Promise<{ key: string; url: string }> {
  const key = appendHashSuffix(normalizeKey(relKey));
  if (!storageConfigured()) {
    const dest = localPath(key);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, typeof data === "string" ? data : Buffer.from(data as Uint8Array));
    return { key, url: "" };
  }
  const { forgeUrl, forgeKey } = getForgeConfig();

  // 1. Get presigned PUT URL from Forge
  const presignUrl = new URL("v1/storage/presign/put", forgeUrl + "/");
  presignUrl.searchParams.set("path", key);

  const presignResp = await fetch(presignUrl, {
    headers: { Authorization: `Bearer ${forgeKey}` },
  });

  if (!presignResp.ok) {
    const msg = await presignResp.text().catch(() => presignResp.statusText);
    throw new Error(`Storage presign failed (${presignResp.status}): ${msg}`);
  }

  const { url: s3Url } = (await presignResp.json()) as { url: string };
  if (!s3Url) throw new Error("Forge returned empty presign URL");

  // 2. PUT file directly to S3
  const blob =
    typeof data === "string"
      ? new Blob([data], { type: contentType })
      : new Blob([data as any], { type: contentType });

  const uploadResp = await fetch(s3Url, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: blob,
  });

  if (!uploadResp.ok) {
    throw new Error(`Storage upload to S3 failed (${uploadResp.status})`);
  }

  return { key, url: "" };
}

export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);
  return { key, url: "" };
}

export async function storageGetSignedUrl(relKey: string): Promise<string> {
  if (!storageConfigured()) return `/api/local-storage/${normalizeKey(relKey)}`;
  const { forgeUrl, forgeKey } = getForgeConfig();
  const key = normalizeKey(relKey);

  const getUrl = new URL("v1/storage/presign/get", forgeUrl + "/");
  getUrl.searchParams.set("path", key);

  const resp = await fetch(getUrl, {
    headers: { Authorization: `Bearer ${forgeKey}` },
  });

  if (!resp.ok) {
    const msg = await resp.text().catch(() => resp.statusText);
    throw new Error(`Storage signed URL failed (${resp.status}): ${msg}`);
  }

  const { url } = (await resp.json()) as { url: string };
  return url;
}

export async function storageDelete(relKey: string): Promise<void> {
  if (!storageConfigured()) {
    try { await unlink(localPath(relKey)); } catch { /* already gone */ }
    return;
  }
  // Forge storage has no documented delete endpoint in this template; removing
  // the product-file record makes the object unreachable from the store.
}
