import { useState } from "react";
import { Loader2 } from "lucide-react";

/**
 * View-only protected preview.
 * The first pages are rasterized on the server (PDFium) to watermarked
 * images, so Arabic text stays connected and readable and no PDF viewer,
 * download or print UI ever reaches the browser.
 */
export default function PdfPreview({ urls }: { urls: string[] }) {
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const visible = urls.map((url, index) => ({ url, index })).filter(({ index }) => !failed[index]);
  const readyCount = visible.filter(({ index }) => loaded[index]).length;
  const allFailed = urls.length > 0 && visible.length === 0;

  return (
    <div className="pdf-preview" dir="rtl" lang="ar" onContextMenu={(e) => e.preventDefault()}>
      {readyCount === 0 && !allFailed && (
        <div className="pdf-preview-state" role="status"><Loader2 className="spin" size={18} /> جارٍ تجهيز صفحات المعاينة...</div>
      )}
      {allFailed && (
        <div className="pdf-preview-state error" role="alert">تعذّر عرض صفحات المعاينة حاليًا. تواصل مع الإدارة قبل الشراء.</div>
      )}
      <div className="pdf-preview-pages" aria-live="polite">
        {visible.map(({ url, index }) => (
          <figure className="pdf-preview-page" key={url} hidden={!loaded[index]}>
            <img
              src={url}
              alt={`صفحة معاينة ${index + 1} من ${visible.length}`}
              draggable={false}
              loading={index === 0 ? "eager" : "lazy"}
              onLoad={() => setLoaded((prev) => ({ ...prev, [index]: true }))}
              onError={() => setFailed((prev) => ({ ...prev, [index]: true }))}
            />
            <span className="pdf-preview-watermark">التميز · معاينة فقط</span>
            <figcaption>صفحة {index + 1} من {visible.length} — معاينة فقط بعلامة مائية</figcaption>
          </figure>
        ))}
      </div>
      {readyCount > 0 && (
        <small className="pdf-preview-note">عرض فقط لأول {visible.length} صفحات بعلامة مائية — دون تحميل.</small>
      )}
    </div>
  );
}
