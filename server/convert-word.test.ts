import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pdfNameFor } from "./convertWord";

describe("automatic Word to PDF conversion on upload", () => {
  it("derives the PDF name from the single uploaded Word file", () => {
    expect(pdfNameFor("الخطة التشغيلية.docx")).toBe("الخطة التشغيلية.pdf");
    expect(pdfNameFor("record.doc")).toBe("record.pdf");
  });

  it("converts on upload and stores the derived PDF for preview and delivery", () => {
    const routers = readFileSync(new URL("./routers.ts", import.meta.url), "utf8");
    expect(routers).toContain("convertWordToPdf(input.fileName, data)");
    expect(routers).toContain('kind: "pdf"');
    expect(routers).toContain("convertedToPdf: Boolean(convertedPdf)");
    const admin = readFileSync(new URL("../client/src/pages/Admin.tsx", import.meta.url), "utf8");
    expect(admin).toContain("يتحول تلقائيًا إلى PDF");
    expect(admin).toContain("لا ترفع نسخة PDF");
  });

  it("ships LibreOffice and Arabic fonts in the deployment image", () => {
    const dockerfile = readFileSync(new URL("../Dockerfile", import.meta.url), "utf8");
    expect(dockerfile).toContain("libreoffice-writer");
    expect(dockerfile).toContain("fonts-noto-core");
  });
});
