import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { pdfNameFor, prepareDocx } from "./convertWord";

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
  it("repairs missing display fonts in shapes and RTL header tables", async () => {
    const zip = new JSZip();
    zip.file(
      "word/fontTable.xml",
      '<w:fonts><w:font w:name="Sakkal Majalla"><w:embedRegular r:id="rId1" w:fontKey="{196D19FA-291E-4C49-BEA5-D59738D4CE78}"/></w:font></w:fonts>',
    );
    zip.file(
      "word/_rels/fontTable.xml.rels",
      '<Relationships><Relationship Id="rId1" Target="fonts/font1.odttf"/></Relationships>',
    );
    zip.file("word/fonts/font1.odttf", Buffer.alloc(64, 7));
    zip.file(
      "word/document.xml",
      '<w:document><w:txbxContent><w:p><w:r><w:rPr><w:rFonts w:cs="AbdoLine-Black"/><w:szCs w:val="96"/></w:rPr><w:t>الخطة</w:t></w:r></w:p></w:txbxContent></w:document>',
    );
    zip.file("word/header2.xml", "<w:hdr><w:tbl><w:tblPr><w:bidiVisual/></w:tblPr></w:tbl></w:hdr>");
    const prepared = await prepareDocx(await zip.generateAsync({ type: "nodebuffer" }));
    expect(prepared.missingFonts).toContain("AbdoLine-Black");
    expect(prepared.replacementFont).toBe("Sakkal Majalla");
    expect(prepared.fonts).toHaveLength(1);
    const out = await JSZip.loadAsync(prepared.docx);
    const document = await out.file("word/document.xml")!.async("string");
    expect(document).toContain('w:cs="Sakkal Majalla"');
    expect(document).toContain('w:szCs w:val="69"');
    const header = await out.file("word/header2.xml")!.async("string");
    expect(header).toContain('<w:jc w:val="right"/>');
  });
});
