import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isBlockedViewDownloadPath } from "./_core/noViewDownloads";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

describe("no downloads from view links", () => {
  it("blocks direct storage and document/archive links", () => {
    for (const path of [
      "/manus-storage/private/product-62/plan.docx",
      "/api/local-storage/private/product-62/plan.pdf",
      "/files/plan.pdf",
      "/files/plan.DOCX",
      "/files/report.xlsx",
      "/files/backup.zip",
      "/files/data.csv",
      "/media-generation.json",
    ]) {
      expect(isBlockedViewDownloadPath(path), path).toBe(true);
    }
  });

  it("keeps page, preview-image and asset links viewable inline", () => {
    for (const path of [
      "/",
      "/product/62",
      "/analysis/eval-report",
      "/api/preview/62/page/1.png",
      "/ahmed-shabana.webp",
      "/assets/index.js",
      "/assets/index.css",
    ]) {
      expect(isBlockedViewDownloadPath(path), path).toBe(false);
    }
  });

  it("registers the guard and removes the public storage proxy", () => {
    const index = read("./_core/index.ts");
    expect(index).toContain("registerNoViewDownloadGuard(app)");
    expect(index).not.toContain("registerStorageProxy");
    expect(existsSync(new URL("./_core/storageProxy.ts", import.meta.url))).toBe(false);
    expect(
      existsSync(
        new URL(
          "../client/public/media-generation-enhance-this-exact-portrait-photo-to-hig-1798650288.json",
          import.meta.url,
        ),
      ),
    ).toBe(false);
  });

  it("public view pages carry no download link or file href", () => {
    for (const page of ["Home.tsx", "ProductDetail.tsx", "Admin.tsx"]) {
      const source = read(`../client/src/pages/${page}`);
      expect(source, page).not.toMatch(/<a[^>]+download|download=/);
      expect(source, page).not.toMatch(
        /href=(?:"[^"]+\.(?:pdf|docx?|xlsx?|pptx?|zip|csv)"|\{`[^`]+\.(?:pdf|docx?|xlsx?|pptx?|zip|csv)`\})/i,
      );
    }
    const preview = read("../client/src/components/PdfPreview.tsx");
    expect(preview).not.toMatch(/<a[^>]+download|download=/);
    const routes = read("./commerceRoutes.ts");
    expect(routes).toContain('res.setHeader("Content-Disposition", "inline")');
    expect(routes).not.toContain('"attachment"');
  });
});
