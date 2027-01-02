/**
 * Lightweight UI sounds generated with the Web Audio API — no audio files.
 * Sounds only ever play after the visitor's first interaction (click/key),
 * and a saved mute preference in localStorage is always respected.
 */
export const SOUND_PREF_KEY = "altamayyuz-ui-sounds";

export type UiSoundKind = "click" | "card" | "preview";

export function isMutedValue(value: string | null | undefined): boolean {
  return value === "off" || value === "muted" || value === "0";
}

export function readMuted(storage?: Pick<Storage, "getItem"> | null): boolean {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    return isMutedValue(store?.getItem(SOUND_PREF_KEY));
  } catch {
    return false;
  }
}

export function writeMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, muted ? "off" : "on");
  } catch {
    /* private mode etc. — preference simply is not persisted */
  }
}

type ClosestLike = { closest?: (selector: string) => unknown; textContent?: string | null; getAttribute?: (name: string) => string | null };

/** Decide which sound a click target deserves, or null for silence. */
export function classifyClickTarget(target: ClosestLike | null | undefined): UiSoundKind | null {
  if (!target || typeof target.closest !== "function") return null;
  const label = `${target.getAttribute?.("aria-label") ?? ""} ${target.textContent ?? ""}`;
  if (
    target.closest('[data-sound="preview"], .pdf-preview, .quick-preview-document, a[href$="#protected-preview"]') ||
    /معاينة|عرض سريع/.test(label)
  ) {
    return "preview";
  }
  if (target.closest(".product-card, .showcase-card, .role-card, .group-card, [data-sound='card']")) return "card";
  if (target.closest("button, a[href], [role='button'], summary, select, input[type='checkbox'], input[type='radio']")) return "click";
  return null;
}

export function shouldPlay(opts: { interacted: boolean; muted: boolean; kind: UiSoundKind | null }): boolean {
  return opts.interacted && !opts.muted && opts.kind !== null;
}

let audioCtx: AudioContext | null = null;
let interacted = false;
let lastPlayedAt = 0;
let lastKind: UiSoundKind | null = null;

export function markInteracted(): void {
  interacted = true;
}
export function hasInteracted(): boolean {
  return interacted;
}

const TONES: Record<UiSoundKind, Array<{ freq: number; at: number; dur: number; gain: number }>> = {
  click: [{ freq: 880, at: 0, dur: 0.06, gain: 0.04 }],
  card: [
    { freq: 660, at: 0, dur: 0.07, gain: 0.035 },
    { freq: 990, at: 0.05, dur: 0.08, gain: 0.03 },
  ],
  preview: [
    { freq: 587, at: 0, dur: 0.1, gain: 0.04 },
    { freq: 880, at: 0.09, dur: 0.14, gain: 0.04 },
  ],
};

export function playUiSound(kind: UiSoundKind): void {
  if (!shouldPlay({ interacted, muted: readMuted(), kind })) return;
  const nowMs = Date.now();
  // Avoid double sounds when a preview click also mounts the preview viewer.
  if (kind === lastKind && nowMs - lastPlayedAt < 500) return;
  lastKind = kind;
  lastPlayedAt = nowMs;
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audioCtx ??= new Ctor();
    if (audioCtx.state === "suspended") void audioCtx.resume();
    const start = audioCtx.currentTime;
    for (const tone of TONES[kind]) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = tone.freq;
      gain.gain.setValueAtTime(0.0001, start + tone.at);
      gain.gain.exponentialRampToValueAtTime(tone.gain, start + tone.at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.at + tone.dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(start + tone.at);
      osc.stop(start + tone.at + tone.dur + 0.02);
    }
  } catch {
    /* audio unavailable — stay silent */
  }
}

/** Install one delegated listener for the whole site. Returns cleanup. */
export function installUiSounds(): () => void {
  const onPointer = (event: Event) => {
    markInteracted();
    const kind = classifyClickTarget(event.target as ClosestLike);
    if (kind) playUiSound(kind);
  };
  const onKey = () => markInteracted();
  document.addEventListener("click", onPointer, true);
  document.addEventListener("keydown", onKey, true);
  return () => {
    document.removeEventListener("click", onPointer, true);
    document.removeEventListener("keydown", onKey, true);
  };
}
