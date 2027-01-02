export const MAX_UPLOAD_BYTES = 40 * 1024 * 1024;
const WORD_MIME_TYPES = new Set([
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export function validateWordUpload(fileName: string, mimeType: string, size: number) {
  if (!/^[^/\\]+\.docx?$/i.test(fileName)) throw new Error("يسمح بملفات DOC أو DOCX فقط");
  if (!WORD_MIME_TYPES.has(mimeType)) throw new Error("نوع ملف Word غير مدعوم");
  if (size <= 0 || size > MAX_UPLOAD_BYTES) throw new Error("حجم الملف غير صالح");
  return true;
}

export function toProtectedPreview(file: { productId: number; fileName: string; previewText: string | null; status: string }) {
  return {
    productId: file.productId,
    fileName: file.fileName,
    previewText: file.previewText,
    status: file.status,
    isProtected: true,
  };
}
