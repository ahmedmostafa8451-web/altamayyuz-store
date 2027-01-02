import { describe, expect, it } from "vitest";
import { toProtectedPreview, validateWordUpload } from "./productFilesValidation";

describe("product file validation", () => {
  it("accepts valid Word files and rejects invalid type or size", () => {
    expect(validateWordUpload("سجل.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", 1024)).toBe(true);
    expect(() => validateWordUpload("سجل.pdf", "application/pdf", 1024)).toThrow();
    expect(validateWordUpload("سجل.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", 31 * 1024 * 1024)).toBe(true);
    expect(() => validateWordUpload("سجل.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", 41 * 1024 * 1024)).toThrow();
  });

  it("returns a protected preview without storage key or full file URL", () => {
    const preview = toProtectedPreview({ productId: 1, fileName: "سجل.docx", previewText: "مقتطف", status: "ready" });
    expect(preview).toMatchObject({ productId: 1, previewText: "مقتطف", isProtected: true });
    expect(preview).not.toHaveProperty("fileKey");
    expect(preview).not.toHaveProperty("url");
  });
});
