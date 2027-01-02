import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Maximize, Minimize } from "lucide-react";
import { playUiSound } from "@/lib/uiSounds";

/**
 * View-only protected preview, book style: cover alone, then facing
 * pages (2-3) side by side, with counter, arrows and fullscreen.
 * Pages are server-rasterized watermarked images; no PDF/download UI.
 */
export default function PdfPreview({ urls }: { urls: string[] }) {
  useEffect(() => { playUiSound("preview"); }, []);
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const [spread, setSpread] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const visible = urls.map((url, index) => ({ url, index })).filter(({ index }) => !failed[index]);
  const readyCount = visible.filter(({ index }) => loaded[index]).length;
  const allFailed = urls.length > 0 && visible.length === 0;
  // Spreads: [page1], [page2, page3]
  const spreads: (typeof visible)[] = visible.length ? [[visible[0]], visible.slice(1, 3)].filter((s) => s.length) : [];
  const current = Math.min(spread, Math.max(spreads.length - 1, 0));
  const currentPages = spreads[current] ?? [];
  const counter = currentPages.length > 1
    ? `صفحتا ${currentPages[0].index + 1} و${currentPages[1].index + 1} من ${visible.length}`
    : `صفحة ${(currentPages[0]?.index ?? 0) + 1} من ${visible.length}`;

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    // Flipping must always land on the whole spread, never mid-page:
    // reset every scroll position that could offset it.
    requestAnimationFrame(() => {
      const root = rootRef.current;
      if (!root) return;
      if (document.fullscreenElement === root) {
        root.scrollTop = 0;
        root.scrollLeft = 0;
      } else {
        root.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    });
  }, [current]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen?.();
    requestAnimationFrame(() => { if (rootRef.current) rootRef.current.scrollTop = 0; });
  };

  return (
    <div className="pdf-preview" dir="rtl" lang="ar" ref={rootRef} onContextMenu={(e) => e.preventDefault()}>
      {readyCount === 0 && !allFailed && (
        <div className="pdf-preview-state" role="status"><Loader2 className="spin" size={18} /> جارٍ تجهيز صفحات المعاينة...</div>
      )}
      {allFailed && (
        <div className="pdf-preview-state error" role="alert">تعذّر عرض صفحات المعاينة حاليًا. تواصل مع الإدارة قبل الشراء.</div>
      )}
      <div className="pdf-preview-spread" aria-live="polite">
        {visible.map(({ url, index }) => {
          const inCurrent = currentPages.some((p) => p.index === index);
          return (
            <figure className={`pdf-preview-page${inCurrent ? " in-spread" : " off-spread"}`} key={url} aria-hidden={!inCurrent}>
              <img
                src={url}
                alt={`صفحة معاينة ${index + 1} من ${visible.length}`}
                draggable={false}
                loading="eager"
                onLoad={() => setLoaded((prev) => ({ ...prev, [index]: true }))}
                onError={() => setFailed((prev) => ({ ...prev, [index]: true }))}
              />
              <span className="pdf-preview-watermark">التميز · معاينة فقط</span>
              <figcaption>صفحة {index + 1} من {visible.length} — معاينة فقط بعلامة مائية</figcaption>
            </figure>
          );
        })}
      </div>
      {visible.length > 0 && (
        <div className="pdf-preview-controls">
          <button type="button" aria-label="الصفحات التالية" disabled={current >= spreads.length - 1} onClick={() => setSpread(current + 1)}><ChevronLeft size={18} /></button>
          <span className="pdf-preview-counter">{counter}</span>
          <button type="button" aria-label="الصفحات السابقة" disabled={current <= 0} onClick={() => setSpread(current - 1)}><ChevronRight size={18} /></button>
          <button type="button" className="pdf-preview-fullscreen" onClick={toggleFullscreen}>{fullscreen ? <Minimize size={16} /> : <Maximize size={16} />} {fullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة"}</button>
        </div>
      )}
      {readyCount > 0 && (
        <small className="pdf-preview-note">عرض فقط لأول {visible.length} صفحات بعلامة مائية — دون تحميل.</small>
      )}
    </div>
  );
}
