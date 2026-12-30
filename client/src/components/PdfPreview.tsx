import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
// @ts-ignore Vite resolves the worker URL at build time.
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

/**
 * View-only protected preview.
 * Pages are rendered to canvas (no browser PDF viewer, no download/print
 * toolbar and no file link in the UI), with a visible watermark overlay.
 */
export default function PdfPreview({ url }: { url: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;
    host.replaceChildren();
    setState("loading");
    setPageCount(0);

    (async () => {
      try {
        const pdfjs: any = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
        const response = await fetch(url, { credentials: "same-origin" });
        if (!response.ok) throw new Error(`preview ${response.status}`);
        const data = new Uint8Array(await response.arrayBuffer());
        if (data.length < 5 || String.fromCharCode(data[0], data[1], data[2], data[3], data[4]) !== "%PDF-") {
          throw new Error("preview is not a PDF");
        }
        const pdf = await pdfjs.getDocument({ data }).promise;
        const count = Math.min(3, pdf.numPages);
        for (let pageNumber = 1; pageNumber <= count; pageNumber++) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNumber);
          const baseViewport = page.getViewport({ scale: 1 });
          const targetWidth = Math.min(1100, Math.max(320, host.clientWidth || 760));
          // Render well above display size so Arabic glyphs stay crisp on
          // retina/mobile screens instead of looking separated/blurry.
          const pixelRatio = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
          const scale = Math.min(4, Math.max(2.75, (targetWidth * pixelRatio) / baseViewport.width));
          const viewport = page.getViewport({ scale });
          const wrap = document.createElement("figure");
          wrap.className = "pdf-preview-page";
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.setAttribute("aria-label", `صفحة معاينة ${pageNumber} من ${count}`);
          const mark = document.createElement("span");
          mark.className = "pdf-preview-watermark";
          mark.textContent = "التميز · معاينة فقط";
          const caption = document.createElement("figcaption");
          caption.textContent = `صفحة ${pageNumber} من ${count} — معاينة فقط بعلامة مائية`;
          wrap.append(canvas, mark, caption);
          host.append(wrap);
          const context = canvas.getContext("2d", { alpha: false });
          if (!context) throw new Error("canvas unavailable");
          context.fillStyle = "#fff";
          context.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: context, viewport, intent: "print", annotationMode: 0 }).promise;
        }
        if (!cancelled) {
          setPageCount(count);
          setState(count ? "ready" : "error");
        }
        await pdf.destroy();
      } catch {
        if (!cancelled) setState("error");
      }
    })();

    return () => { cancelled = true; };
  }, [url]);

  return (
    <div className="pdf-preview" dir="rtl" lang="ar" onContextMenu={(e) => e.preventDefault()}>
      {state === "loading" && <div className="pdf-preview-state" role="status"><Loader2 className="spin" size={18} /> جارٍ تجهيز صفحات المعاينة...</div>}
      {state === "error" && <div className="pdf-preview-state error" role="alert">تعذّر عرض صفحات المعاينة حاليًا. تواصل مع الإدارة قبل الشراء.</div>}
      <div ref={hostRef} className="pdf-preview-pages" aria-live="polite" />
      {state === "ready" && <small className="pdf-preview-note">عرض فقط لأول {pageCount} صفحات بعلامة مائية — دون تحميل.</small>}
    </div>
  );
}
