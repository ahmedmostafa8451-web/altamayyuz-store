import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const routerSource = readFileSync(resolve(here, "routers.ts"), "utf8");
const validationSource = readFileSync(resolve(here, "productFilesValidation.ts"), "utf8");

describe("protected product files", () => {
  it("restricts uploads and excludes storage keys from public previews", () => {
    expect(routerSource).toContain("upload: adminProcedure");
    expect(routerSource).toContain("preview: publicProcedure");
    expect(routerSource).toContain("toProtectedPreview(file)");
    expect(validationSource).toContain("isProtected: true");
    expect(routerSource).not.toContain("fileKey: file.fileKey");
  });
});
