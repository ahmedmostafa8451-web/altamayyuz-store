import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import JSZip from "jszip";

const execFileAsync = promisify(execFile);

/**
 * Convert an uploaded Word document (DOC/DOCX) to PDF on the server with
 * LibreOffice, preserving the document's own layout, tables, colours and
 * Arabic shaping, so the protected preview shows the file as it really is.
 * The admin uploads ONE Word file; the PDF is derived automatically and is
 * used for the watermarked preview and for delivery after payment.
 *
 * Fidelity fixes applied to a conversion copy only (the uploaded Word file
 * itself is stored unchanged):
 * - Fonts embedded in the DOCX (word/fonts/*.odttf) are de-obfuscated and
 *   given to LibreOffice through fontconfig, so it renders with the
 *   document's own fonts instead of substitutes.
 * - Display fonts that are neither embedded nor installed (for example
 *   AbdoLine-Black on a cover) are replaced inside text boxes/shapes by an
 *   embedded Arabic font of the document and scaled down, because a wider
 *   substitute otherwise overflows the shape and the text is clipped or
 *   disappears (the operational-plan cover lost its title and year).
 * - RTL header tables get an explicit right alignment; LibreOffice
 *   otherwise puts them on the left under the header logo.
 */
export async function convertWordToPdf(fileName: string, data: Buffer): Promise<Buffer> {
  const ext = path.extname(fileName).toLowerCase();
  if (ext !== ".docx" && ext !== ".doc") throw new Error("التحويل التلقائي متاح لملفات Word بصيغة DOC أو DOCX فقط");
  const dir = await mkdtemp(path.join(tmpdir(), "altamayyuz-convert-"));
  try {
    let input = data;
    const env: NodeJS.ProcessEnv = { ...process.env, HOME: dir };
    if (ext === ".docx") {
      const prepared = await prepareDocx(data).catch(() => null);
      if (prepared) {
        input = prepared.docx;
        if (prepared.fonts.length > 0) {
          const fontsDir = path.join(dir, "fonts");
          await mkdir(fontsDir, { recursive: true });
          for (const [index, font] of Array.from(prepared.fonts.entries())) {
            await writeFile(path.join(fontsDir, `embedded-${index}.ttf`), font);
          }
          const aliases = prepared.missingFonts
            .map(
              (font) =>
                `<alias binding="strong"><family>${escapeXml(font)}</family><prefer><family>${escapeXml(prepared.replacementFont)}</family></prefer></alias>`,
            )
            .join("");
          const fontconfig = `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${fontsDir}</dir>${aliases}<include ignore_missing="yes">/etc/fonts/fonts.conf</include><cachedir>${path.join(dir, "fontcache")}</cachedir></fontconfig>`;
          const fontconfigPath = path.join(dir, "fonts.conf");
          await writeFile(fontconfigPath, fontconfig);
          env.FONTCONFIG_FILE = fontconfigPath;
        }
      }
    }
    const inputPath = path.join(dir, `input${ext}`);
    await writeFile(inputPath, input);
    const soffice = process.env.SOFFICE_PATH || "soffice";
    await execFileAsync(
      soffice,
      [
        "--headless",
        "--norestore",
        `-env:UserInstallation=file://${path.join(dir, "profile")}`,
        "--convert-to",
        "pdf",
        "--outdir",
        dir,
        inputPath,
      ],
      { timeout: 180_000, maxBuffer: 4 * 1024 * 1024, env },
    );
    const pdf = await readFile(path.join(dir, "input.pdf"));
    if (pdf.subarray(0, 4).toString() !== "%PDF" || pdf.length === 0) {
      throw new Error("تعذر تحويل ملف Word إلى PDF");
    }
    return pdf;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("تعذر تحويل")) throw error;
    throw new Error("تعذر تحويل ملف Word إلى PDF تلقائيًا؛ تأكد أن الملف سليم ثم حاول مرة أخرى");
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

interface PreparedDocx {
  docx: Buffer;
  fonts: Buffer[];
  missingFonts: string[];
  replacementFont: string;
}

/** Fonts LibreOffice can be expected to have or substitute metrically. */
const KNOWN_FONTS = new Set(
  [
    "Arial", "Calibri", "Calibri Light", "Cambria", "Courier New", "Georgia",
    "Symbol", "Tahoma", "Times New Roman", "Trebuchet MS", "Verdana",
    "Wingdings", "Liberation Sans", "Liberation Serif", "Carlito", "Caladea",
    "DejaVu Sans", "DejaVu Serif", "Noto Sans", "Noto Serif",
    "Noto Naskh Arabic", "Noto Sans Arabic", "Noto Kufi Arabic",
  ].map((font) => font.toLowerCase()),
);

export async function prepareDocx(data: Buffer): Promise<PreparedDocx> {
  const zip = await JSZip.loadAsync(data);
  const fontTableFile = zip.file("word/fontTable.xml");
  const relsFile = zip.file("word/_rels/fontTable.xml.rels");
  const embedded = new Map<string, { target: string; key: string }[]>();
  if (fontTableFile && relsFile) {
    const rels = new Map<string, string>();
    for (const match of Array.from((await relsFile.async("string")).matchAll(/Id="([^"]+)"[^>]*Target="([^"]+)"/g))) {
      rels.set(match[1], match[2]);
    }
    const fontTable = await fontTableFile.async("string");
    for (const font of Array.from(fontTable.matchAll(/<w:font w:name="([^"]+)">([\s\S]*?)<\/w:font>/g))) {
      const entries: { target: string; key: string }[] = [];
      for (const embed of Array.from(font[2].matchAll(/<w:embed\w+ r:id="([^"]+)" w:fontKey="\{([^}]+)\}"/g))) {
        const target = rels.get(embed[1]);
        if (target) entries.push({ target: `word/${target.replace(/^\//, "")}`, key: embed[2] });
      }
      if (entries.length > 0) embedded.set(font[1], entries);
    }
  }

  const fonts: Buffer[] = [];
  for (const entries of Array.from(embedded.values())) {
    for (const entry of entries) {
      const file = zip.file(entry.target);
      if (!file) continue;
      const bytes = Buffer.from(await file.async("uint8array"));
      // ODTTF: the first 32 bytes are XOR-obfuscated with the reversed GUID.
      const key = Buffer.from(entry.key.replace(/-/g, ""), "hex").reverse();
      for (let i = 0; i < Math.min(32, bytes.length); i += 1) bytes[i] ^= key[i % 16];
      if (bytes.length > 4) fonts.push(bytes);
    }
  }

  const embeddedNames = Array.from(embedded.keys());
  const replacementFont =
    embeddedNames.find((name) => /sakkal|majalla|naskh|amiri|arab/i.test(name)) ??
    embeddedNames[0] ??
    "Noto Naskh Arabic";
  const missing = new Set<string>();

  const fixTextBox = (box: string): string => {
    let fixed = box.replace(/<w:r(?: [^>]*)?>[\s\S]*?<\/w:r>/g, (run) => {
      const runFonts = Array.from(run.matchAll(/w:(?:ascii|hAnsi|cs|eastAsia)="([^"]+)"/g)).map((m) => m[1]);
      const missingInRun = runFonts.filter(
        (font) => !embedded.has(font) && !KNOWN_FONTS.has(font.toLowerCase()) && !font.startsWith("+"),
      );
      if (missingInRun.length === 0) return run;
      for (const font of missingInRun) missing.add(font);
      let replaced = run;
      for (const font of missingInRun) replaced = replaced.split(`"${font}"`).join(`"${replacementFont}"`);
      // The replacement is wider than a condensed display font; shrink the
      // shape text so it stays inside its box instead of being clipped.
      return replaced.replace(
        /(w:sz(?:Cs)? w:val=")(\d+)(")/g,
        (_all, before: string, size: string, after: string) =>
          `${before}${Math.max(16, Math.round(Number(size) * 0.72))}${after}`,
      );
    });
    return fixed;
  };

  for (const name of Object.keys(zip.files)) {
    if (!name.endsWith(".xml") || !name.startsWith("word/")) continue;
    const file = zip.file(name);
    if (!file) continue;
    const original = await file.async("string");
    let xml = original
      .replace(/<w:txbxContent>[\s\S]*?<\/w:txbxContent>/g, fixTextBox)
      .replace(/<v:textbox[^>]*>[\s\S]*?<\/v:textbox>/g, fixTextBox);
    if (/word\/header\d*\.xml$/.test(name)) {
      xml = xml.replace(/<w:tblPr>(?![\s\S]{0,200}<w:jc )/g, '<w:tblPr><w:jc w:val="right"/>');
    }
    if (xml !== original) zip.file(name, xml);
  }

  return {
    docx: await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }),
    fonts,
    missingFonts: Array.from(missing),
    replacementFont,
  };
}

export function pdfNameFor(fileName: string): string {
  return fileName.replace(/\.docx?$/i, ".pdf");
}
