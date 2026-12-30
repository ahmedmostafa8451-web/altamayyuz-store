import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Convert an uploaded Word document (DOC/DOCX) to PDF on the server with
 * LibreOffice, preserving the document's own layout, tables, colours and
 * Arabic shaping, so the protected preview shows the file as it really is.
 * The admin uploads ONE Word file; the PDF is derived automatically and is
 * used for the watermarked preview and for delivery after payment.
 */
export async function convertWordToPdf(fileName: string, data: Buffer): Promise<Buffer> {
  const ext = path.extname(fileName).toLowerCase();
  if (ext !== ".docx" && ext !== ".doc") throw new Error("التحويل التلقائي متاح لملفات Word بصيغة DOC أو DOCX فقط");
  const dir = await mkdtemp(path.join(tmpdir(), "altamayyuz-convert-"));
  try {
    const inputPath = path.join(dir, `input${ext}`);
    await writeFile(inputPath, data);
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
      { timeout: 180_000, maxBuffer: 4 * 1024 * 1024 },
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

export function pdfNameFor(fileName: string): string {
  return fileName.replace(/\.docx?$/i, ".pdf");
}
