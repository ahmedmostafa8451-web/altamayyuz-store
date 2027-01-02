import { useState } from "react";
import { ArrowRight, FileText, Plus, ShieldCheck, ShoppingBag, MessageCircle, Layers3, Eye, Loader2, Star, Heart, Check, BarChart3 } from "lucide-react";
import { Link, useRoute } from "wouter";
import { toast } from "sonner";
import { products } from "./Home";
import { trpc } from "@/lib/trpc";
import PdfPreview from "@/components/PdfPreview";
import { useCatalogProducts } from "@/lib/useCatalogProducts";
import { activeDiscount, productBenefit, productRole, productSection, productSectionRole, productTask, productTypeBadge, sectionVariants, whatsappOrderLink } from "@/lib/catalogMeta";

const VIEWS = ["الغلاف", "صفحات داخلية", "المحتويات", "طريقة الاستلام"] as const;

export default function ProductDetail() {
  const [, params] = useRoute("/product/:id");
  const catalogProducts = useCatalogProducts(products);
  const foundProduct = catalogProducts.find((item) => item.id === Number(params?.id));
  const product = foundProduct ?? products[0];
  const bundle = product.bundleId ? catalogProducts.find((item) => item.id === product.bundleId) : undefined;
  const bundleItems = product.bundleId ? catalogProducts.filter((item) => item.bundleId === product.bundleId && item.id !== product.bundleId) : [];
  const related = catalogProducts.filter((item) => item.id !== product.id && productTask(item) === productTask(product)).slice(0, 4);
  const preview = trpc.files.preview.useQuery({ productId: product.id }, { enabled: Boolean(foundProduct) });
  const [view, setView] = useState<(typeof VIEWS)[number]>("الغلاف");
  const [fav, setFav] = useState(() => { try { return (JSON.parse(localStorage.getItem("altamayyuz-favorites") || "[]") as number[]).includes(product.id); } catch { return false; } });
  const discount = activeDiscount(product.price, product.compareAtPrice, product.discountEndsAt);
  const variants = sectionVariants(catalogProducts, product);
  const section = productSection(product);
  if (!foundProduct) return <div dir="rtl" className="detail-page"><main className="detail-content"><section className="detail-copy"><h1>هذا المنتج غير متاح حاليًا</h1><p>أخفاه مدير المتجر أو لم يعد معروضًا للبيع.</p><Link href="/" className="primary-button">العودة للمتجر</Link></section></main></div>;

  const toggleFav = () => {
    try {
      const cur = JSON.parse(localStorage.getItem("altamayyuz-favorites") || "[]") as number[];
      const next = cur.includes(product.id) ? cur.filter((x) => x !== product.id) : [...cur, product.id];
      localStorage.setItem("altamayyuz-favorites", JSON.stringify(next));
      setFav(next.includes(product.id));
    } catch { /* ignore */ }
  };
  const addToCart = () => {
    try {
      const cur = JSON.parse(localStorage.getItem("altamayyuz-cart") || "[]") as { id: number; quantity: number }[];
      const found = cur.find((x) => x.id === product.id);
      if (found) found.quantity += 1; else cur.push({ id: product.id, quantity: 1 });
      localStorage.setItem("altamayyuz-cart", JSON.stringify(cur));
    } catch { /* ignore */ }
    toast.success("تمت الإضافة إلى السلة. أكمل الشراء من الصفحة الرئيسية.");
  };

  return <div dir="rtl" className="detail-page">
    <header className="detail-header"><Link href="/" className="detail-brand"><span className="brand-mark"><FileText size={21} /></span><span><strong>التميز</strong><small>للسجلات المدرسية</small></span></Link><Link href="/" className="detail-back"><ArrowRight size={16} /> العودة للمتجر</Link></header>
    <nav className="breadcrumb"><Link href="/">الرئيسية</Link> / <Link href="/#products">{product.category}</Link> / <span>{product.title}</span></nav>
    <main className="detail-content">
      <section className="detail-gallery">
        {view === "صفحات داخلية" && preview.data?.previewPageUrls?.length ? <div className="detail-inline-preview" aria-label="معاينة صفحات المنتج داخل صفحته"><PdfPreview urls={preview.data.previewPageUrls} /></div> : <div className={`detail-cover square ${product.tone}`}>
          <span className="cover-label">{productTypeBadge(product)}</span>
          {view === "الغلاف" && <><FileText size={64} /><strong>{product.title}</strong><small>{productTask(product)} · {productRole(product)}</small></>}
          {view === "صفحات داخلية" && <><Eye size={52} /><strong>معاينة أول 3 صفحات</strong><small>PDF بعلامة مائية — المعاينة داخل صفحة المنتج</small></>}
          {view === "المحتويات" && <><Layers3 size={52} /><strong>{product.pages} صفحة</strong><small>Word قابل للتعديل + PDF للطباعة</small></>}
          {view === "طريقة الاستلام" && <><ShoppingBag size={52} /><strong>تسليم فوري</strong><small>بعد تأكيد STC Pay على الجوال والبريد</small></>}
          <b>التميز</b>
        </div>}
        <div className="gallery-thumbs">{VIEWS.map((v) => <button key={v} className={view === v ? "selected" : ""} onClick={() => setView(v)}>{v}</button>)}</div>
      </section>
      <section className="detail-copy buy-column">
        <span className="product-category">{product.category} · {productTask(product)} · {productRole(product)}</span>
        <h1>{product.title}</h1>{product.comingSoon && <span className="coming-soon-badge inline">قريباً سيتم التحميل</span>}
        <div className="rating-row"><span className="stars">{[1,2,3,4,5].map((i) => <Star key={i} size={15} />)}</span><small>لا تقييمات موثقة بعد — كن أول من يقيّم بعد الشراء</small></div>
        <p className="benefit-line">{productBenefit(product)}</p>
        <p>{product.description}</p>
        <div className="price-row big"><strong className="price-now">{product.price.toFixed(2)} ر.س</strong>{discount && <><del className="price-was">{discount.compareAtPrice.toFixed(2)} ر.س</del><span className="discount-badge inline">خصم {discount.percent}%{discount.endsAt ? ` حتى ${discount.endsAt}` : ""}</span></>}<small>شامل الضريبة</small></div>
        {variants["بنين"] && variants["بنات"] && <div className="variant-picker" aria-label="اختر النسخة"><span>اختر نسختك</span><div>{(["بنين", "بنات"] as const).map((sec) => <Link key={sec} href={`/product/${variants[sec]!.id}`} className={section === sec ? "variant-option selected" : "variant-option"} aria-pressed={section === sec}>{section === sec && <Check size={15} />} نسخة {sec}<small>{variants[sec]!.pages} صفحة · {variants[sec]!.price.toFixed(2)} ر.س</small></Link>)}</div></div>}
        <div className="selection-badges" aria-label="ملخص الاختيار">{section && <span>نسخة {section}</span>}<span>{productSectionRole(product)}</span><span>{product.pages} صفحة</span><span>{product.price.toFixed(2)} ر.س</span></div>
        <div className="file-cards" aria-label="ملفات المنتج">
          <a className="file-card" href="#protected-preview"><span className="file-card-icon"><FileText size={20} /></span><span><strong>ملف Word قابل للتعديل</strong><small>{product.pages} صفحة</small></span><Eye size={18} /></a>
          <a className="file-card" href="#protected-preview"><span className="file-card-icon"><FileText size={20} /></span><span><strong>نسخة PDF للطباعة</strong><small>{product.pages} صفحة · معاينة أول 3 صفحات</small></span><Eye size={18} /></a>
        </div>
        <div className="detail-facts"><div><small>عدد الصفحات</small><strong>{product.pages} صفحة</strong></div><div><small>الملفات</small><strong>Word + PDF</strong></div><div><small>الدفع</small><strong>STC Pay فقط</strong></div></div>
        {bundle && <Link className="detail-bundle-link" href={`/product/${bundle.id}`}><Layers3 size={17} /><span>هذا السجل جزء من <strong>{bundle.title}</strong></span><ArrowRight size={14} /></Link>}
        <div className="detail-actions">
          <button className="primary-button" onClick={addToCart}><ShoppingBag size={17} /> أضف إلى السلة</button>
          <a className="outline-button detail-preview" href="#protected-preview"><Eye size={16} /> معاينة 3 صفحات</a>
          <a className="whatsapp-order-button" href={whatsappOrderLink(product)} target="_blank" rel="noreferrer"><MessageCircle size={16} /> اطلبها عبر واتساب</a>
          <button className={`favorite-button static ${fav ? "active" : ""}`} onClick={toggleFav} aria-label="المفضلة"><Heart size={17} fill={fav ? "currentColor" : "none"} /></button>
        </div>
        <div className="detail-note"><ShieldCheck size={18} /><span>الدفع عبر STC Pay على رقم المتجر 0567054778، وبعد التأكيد تصلك روابط Word وPDF على جوالك وبريدك. للتواصل: <a href="https://wa.me/966567054778" target="_blank" rel="noreferrer">واتساب 0567054778</a></span></div>
        <a className="analysis-link" href="/analysis"><BarChart3 size={16} /> جرّب منصات التحليل الـ23 بجوار ملفاتك</a>
      </section>
    </main>

    <section id="protected-preview" className="protected-preview"><div className="preview-heading"><div><span className="section-kicker">قبل الشراء</span><h2>معاينة أول 3 صفحات PDF بعلامة مائية</h2></div><span><ShieldCheck size={15} /> النسخة الكاملة محمية</span></div>
      {preview.data?.previewPageUrls?.length ? <PdfPreview urls={preview.data.previewPageUrls} /> : null}
      <div className="preview-sheet"><div className="preview-watermark">التميز · معاينة فقط · التميز</div>{preview.isLoading ? <div className="preview-loading" role="status"><Loader2 className="spin" size={18} /> جارٍ تجهيز المعاينة المحمية...</div> : preview.data?.previewText ? <p className="preview-text">{preview.data.previewText}</p> : <><FileText size={38} /><p className="preview-text">تتوفر المعاينة الجزئية بعد رفع ملف المنتج من لوحة الإدارة.</p></>}<small className="preview-protection-note">لا يتوفر زر تحميل، ولا يُكشف رابط الملف الكامل قبل إتمام الشراء.</small></div>
    </section>

    <section className="detail-sections">
      <article><h2>كيف يعمل؟</h2><ol><li>عاين أول 3 صفحات PDF بعلامة مائية.</li><li>أضف المنتج إلى السلة وادفع عبر STC Pay برقم جوالك.</li><li>استلم Word وPDF فورًا على الجوال والبريد.</li><li>عدّل Word بهوية مدرستك واطبع PDF.</li></ol></article>
      <article><h2>ماذا ستحصل عليه؟</h2><ul><li><Check size={15} /> ملف Word قابل للتعديل ({product.pages} صفحة).</li><li><Check size={15} /> نسخة PDF جاهزة للطباعة.</li><li><Check size={15} /> روابط تنزيل في رسالة التأكيد وفي حسابك.</li></ul></article>
      <article><h2>مميزات إضافية</h2><ul><li><Check size={15} /> تنسيق عربي واضح للتوثيق والمتابعة.</li><li><Check size={15} /> مناسب لدور: {productRole(product)}.</li><li><Check size={15} /> منصات تحليل مدمجة في الموقع.</li></ul></article>
      <article><h2>حدود الاستخدام</h2><p>المعاينة جزئية ومحمية بعلامة مائية، والملف الكامل يصلك بعد تأكيد الدفع. الاستخدام لمدرستك، ولا تُعاد إعادة بيع الملفات أو توزيعها.</p></article>
    </section>

    {bundleItems.length > 0 && <section className="detail-bottom"><h2>السجلات التابعة لهذا المجمع</h2><div className="detail-related-grid">{bundleItems.map((item) => <Link key={item.id} href={`/product/${item.id}`} className="detail-related-item"><span><FileText size={16} /></span><p>{item.title}</p><small>{item.price.toFixed(2)} ر.س</small></Link>)}</div></section>}
    {related.length > 0 && <section className="detail-bottom"><h2>يُكمل هذه المهمة</h2><div className="detail-related-grid">{related.map((item) => <Link key={item.id} href={`/product/${item.id}`} className="detail-related-item"><span><Plus size={16} /></span><p>{item.title}</p><small>{item.price.toFixed(2)} ر.س</small></Link>)}</div></section>}
  </div>;
}
