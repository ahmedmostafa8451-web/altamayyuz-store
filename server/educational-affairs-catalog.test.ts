import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const homeSource = readFileSync(resolve(here, "../client/src/pages/Home.tsx"), "utf8");

describe("educational affairs catalog naming", () => {
  it("uses the new category, accurate count, and bundle name", () => {
    expect(homeSource).toContain('label: "سجلات الشؤون التعليمية", icon: "04", count: "13 سجلًا"');
    expect(homeSource).toContain('title: "المجمع الكامل لسجلات الشؤون التعليمية"');
    expect(homeSource).toContain("حزمة سجلات الوكلاء");
  });
});
