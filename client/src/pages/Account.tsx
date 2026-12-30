import { ArrowRight, Download, FileText, LockKeyhole, PackageCheck, RefreshCw, UserRound } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { startLogin } from "@/const";

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} بايت`;
  return `${(bytes / 1024).toFixed(1)} كيلوبايت`;
}

export default function Account() {
  const me = trpc.auth.me.useQuery();
  const purchases = trpc.orders.mine.useQuery(undefined, { enabled: Boolean(me.data) });
  const utils = trpc.useUtils();

  const downloadFile = async (orderId: number, productId: number, fileName: string) => {
    try {
      const result = await utils.files.download.fetch({ orderId, productId });
      const anchor = document.createElement("a");
      anchor.href = result.url;
      anchor.download = result.fileName || fileName;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      toast.success("بدأ تنزيل الملف المشتَرى");
    } catch {
      toast.error("التنزيل متاح بعد تأكيد الدفع فقط");
    }
  };

  if (me.isLoading) {
    return <div dir="rtl" className="account-page account-state"><RefreshCw className="spin" size={24} /><p>جارٍ التحقق من الحساب...</p></div>;
  }

  if (!me.data) {
    return <div dir="rtl" className="account-page account-state"><div className="account-state-card"><span className="account-icon"><UserRound size={28} /></span><h1>حسابي ومشترياتي</h1><p>سجّل الدخول للوصول إلى الملفات التي أصبحت متاحة بعد الدفع.</p><button className="primary-button" onClick={() => startLogin("/account")}><UserRound size={17} /> تسجيل الدخول</button><Link className="detail-back" href="/"><ArrowRight size={16} /> العودة للمتجر</Link></div></div>;
  }

  return <div dir="rtl" className="account-page"><header className="account-header"><Link href="/" className="detail-brand"><span className="brand-mark"><FileText size={21} /></span><span><strong>التميز</strong><small>للسجلات المدرسية</small></span></Link><Link href="/" className="detail-back"><ArrowRight size={16} /> العودة للمتجر</Link></header><main className="account-content"><div className="account-hero"><div><span className="section-kicker">منطقة العميل</span><h1>ملفاتي المشتراة</h1><p>ستظهر هنا الملفات بعد تأكيد الدفع، ويمكن تنزيلها من خلال الزر الآمن لكل منتج.</p></div><span className="account-icon"><PackageCheck size={30} /></span></div><div className="account-security"><LockKeyhole size={17} /><span>التنزيلات مرتبطة بحسابك ولا تتاح إلا للطلبات المدفوعة أو المكتملة.</span></div>{purchases.isLoading ? <div className="account-empty"><RefreshCw className="spin" size={22} /><p>جارٍ تحميل مشترياتك...</p></div> : purchases.data?.length ? <div className="purchases-grid">{purchases.data.map((item) => <article className="purchase-card" key={`${item.orderId}-${item.productId}`}><div className="purchase-card-icon"><FileText size={22} /></div><div className="purchase-card-copy"><span>طلب #{item.orderId} · {item.orderStatus === "fulfilled" ? "مكتمل" : "مدفوع"}</span><h2>{item.productTitle}</h2><p>{item.fileName} · {formatSize(item.fileSize)}</p></div><button className="download-button" onClick={() => downloadFile(item.orderId, item.productId, item.fileName)}><Download size={17} /> تحميل الملف</button></article>)}</div> : <div className="account-empty"><PackageCheck size={32} /><h2>لا توجد ملفات متاحة بعد</h2><p>بعد نجاح الدفع وتأكيد الطلب ستظهر ملفاتك هنا تلقائيًا.</p><Link className="primary-button" href="/">تصفح المنتجات</Link></div>}</main></div>;
}
