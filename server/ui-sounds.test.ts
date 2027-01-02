import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { classifyClickTarget, isMutedValue, readMuted, shouldPlay } from "../client/src/lib/uiSounds";

function target(matching: string[], label = "") {
  return {
    textContent: label,
    getAttribute: (name: string) => (name === "aria-label" ? label : null),
    closest: (selector: string) => (matching.some((m) => selector.includes(m)) ? {} : null),
  };
}

describe("UI sounds", () => {
  it("respects a saved mute preference", () => {
    expect(isMutedValue("off")).toBe(true);
    expect(isMutedValue("on")).toBe(false);
    expect(isMutedValue(null)).toBe(false);
    expect(readMuted({ getItem: () => "off" })).toBe(true);
    expect(readMuted({ getItem: () => "on" })).toBe(false);
  });

  it("never plays before the first user interaction or when muted", () => {
    expect(shouldPlay({ interacted: false, muted: false, kind: "click" })).toBe(false);
    expect(shouldPlay({ interacted: true, muted: true, kind: "click" })).toBe(false);
    expect(shouldPlay({ interacted: true, muted: false, kind: null })).toBe(false);
    expect(shouldPlay({ interacted: true, muted: false, kind: "preview" })).toBe(true);
  });

  it("classifies buttons, links, record cards and preview openings", () => {
    expect(classifyClickTarget(target(["button"]))).toBe("click");
    expect(classifyClickTarget(target(["a[href]"]))).toBe("click");
    expect(classifyClickTarget(target([".product-card", "button"]))).toBe("card");
    expect(classifyClickTarget(target(["button"], "معاينة سجل"))).toBe("preview");
    expect(classifyClickTarget(target(["button"], "عرض سريع"))).toBe("preview");
    expect(classifyClickTarget(target([]))).toBeNull();
    expect(classifyClickTarget(null)).toBeNull();
  });

  it("uses Web Audio with no external audio files and is wired site-wide", () => {
    const lib = readFileSync("client/src/lib/uiSounds.ts", "utf8");
    expect(lib).toContain("AudioContext");
    expect(lib).not.toMatch(/\.mp3|\.wav|\.ogg|new Audio\(/);
    const app = readFileSync("client/src/App.tsx", "utf8");
    expect(app).toContain("installUiSounds");
    expect(app).toContain("كتم أصوات التصفح");
    const preview = readFileSync("client/src/components/PdfPreview.tsx", "utf8");
    expect(preview).toContain('playUiSound("preview")');
  });
});
