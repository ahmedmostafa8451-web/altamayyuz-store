import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, FilePlus2, LayoutDashboard, Loader2, Package, ShieldCheck, Upload, XCircle } from "lucide-react";
import { Link } from "wouter";
import { products } from "./Home";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useCatalogProducts } from "@/lib/useCatalogProducts";

const formatSize = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} ميجابايت`;

export default function Admin() {
  const { user, loading, isAuthenticated } = useAuth();
  const files = trpc.files.list.useQuery(undefined, { enabled: Boolean(user?.role === "admin") });
  const upload = trpc.files.upload.useMutation({ onSuccess: () => files.refetch() });
  const catalogProducts = useCatalogProducts(products);
  const titleUtils = trpc.useUtils();
  const rename = trpc.products.rename.useMutation({ onSuccess: async () => { await titleUtils.products.titles.invalidate(); } });
  const [productId, setProductId] = useState(String(products[0]?.id ?? 1));
  const [file, setFile] = useState<File | null>(null);
  const [previewText, setPreviewText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [productTitle, setProductTitle] = useState(products[0]?.title ?? "");

  useEffect(() => { setProductTitle(catalogProducts.find((product) => product.id === Number(productId))?.title ?? ""); }, [catalogProducts, productId]);
  const fileByProduct = useMemo(() => new Map((files.data ?? []).map((item) => [item.productId, item])), [files.data]);

  const [configured, setConfigured] = useState<boolean | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  useEffect(() => { fetch("/api/admin/status").then((r) => r.json()).then((d) => setConfigured(Boolean(d.configured))).catch(() => setConfigured(true)); }, []);
  const submitAuth = async () => {
    setAuthBusy(true); setAuthMessage(null);
    try {
      const res = await fetch(configured ? "/api/admin/login" : "/api/admin/setup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "تعذر تسجيل الدخول");
      window.location.reload();
    } catch (e) { setAuthMessage(e instanceof Error ? e.message : "تعذر تسجيل الدخول"); setAuthBusy(false); }
  };
  if (loading || configured === null) return <div dir="rtl" className="admin-gate"><Loader2 className="spin" size={24} /> جارٍ التحقق من صلاحية الدخول...</div>;
  if (!isAuthenticated || user?.role !== "admin") return <div dir="rtl" className="admin-gate"><ShieldCheck size={34} /><h1>{configured ? "تسجيل دخول المدير" : "إنشاء حساب المدير"}</h1><p>{configured ? "سجّل الدخول بحساب مدير متجر التميز لرفع الملفات وإدارة المنتجات." : "أول مرة: أنشئ حساب مدير المتجر باسم مستخدم وكلمة مرور من اختيارك، وستدخل لوحة الإدارة مباشرة."}</p><div className="admin-login-form"><label>اسم المستخدم<input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" /></label><label>كلمة المرور<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={configured ? "current-password" : "new-password"} onKeyDown={(e) => { if (e.key === "Enter") submitAuth(); }} /></label>{authMessage && <div className="upload-message error"><XCircle size={17} />{authMessage}</div>}<div className="admin-gate-actions"><button className="primary-button" onClick={submitAuth} disabled={authBusy || !username || !password}>{authBusy ? "جارٍ الدخول..." : configured ? "تسجيل الدخول للوحة الإدارة" : "إنشاء حساب المدير والدخول"}</button><Link href="/" className="outline-button">العودة للمتجر</Link></div></div></div>;

  const handleUpload = async () => {
    if (!file) return setMessage("اختر ملف Word أو PDF أولًا.");
    if (!["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/msword", "application/pdf"].includes(file.type)) return setMessage("يسمح برفع ملفات Word بصيغة DOC أو DOCX أو PDF.");
    if (file.size > 8 * 1024 * 1024) return setMessage("الحد الأقصى لحجم الملف 8 ميجابايت.");
    const base64 = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("تعذر قراءة الملف")); reader.readAsDataURL(file); });
    setMessage(null);
    try {
      await upload.mutateAsync({ productId: Number(productId), fileName: file.name, mimeType: file.type as "application/msword" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document" | "application/pdf", base64, previewText });
      setMessage("تم رفع الملف وربطه بالمنتج بنجاح."); setFile(null); setPreviewText("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر رفع الملف."); }
  };

  const handleRename = async () => {
    const title = productTitle.trim();
    if (title.length < 2) return setMessage("اكتب اسم منتج صحيحًا من حرفين على الأقل.");
    setMessage(null);
    try {
      await rename.mutateAsync({ productId: Number(productId), title });
      setMessage("تم حفظ اسم المنتج بنجاح وسيظهر للزوار بالاسم الجديد.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر حفظ اسم المنتج."); }
  };

  return <div dir="rtl" className="admin-page"><header className="admin-page-header"><Link href="/" className="admin-back"><ArrowRight size={17} /> العودة للمتجر</Link><div className="admin-page-brand"><span className="brand-mark"><LayoutDashboard size={19} /></span><div><strong>لوحة تحكم التميز</strong><small>رفع ملفات المنتجات والمعاينات</small></div></div><div className="admin-user"><span>{user.name?.slice(0, 1) ?? "م"}</span><div><strong>{user.name ?? "مدير المتجر"}</strong><small>مسؤول</small></div></div></header><main className="admin-content admin-content-wide"><div className="admin-content-heading"><div><span className="section-kicker">إدارة الملفات الرقمية</span><h1>رفع ملفات Word وPDF للمنتجات</h1><p>اربط ملف DOC أو DOCX وملف PDF بالمنتج نفسه (ارفع كل صيغة على حدة)، وأدخل نصًا مختصرًا ليظهر في المعاينة المحمية قبل الشراء.</p></div><span className="admin-secure-badge"><ShieldCheck size={16} /> روابط الملفات الكاملة غير ظاهرة للزوار</span></div><section className="admin-upload-panel"><div className="upload-field"><label>المنتج</label><select value={productId} onChange={(event) => setProductId(event.target.value)}>{catalogProducts.map((product) => <option key={product.id} value={product.id}>{product.title} — {product.price.toFixed(2)} ر.س</option>)}</select></div><div className="upload-field"><label>اسم المنتج</label><input value={productTitle} onChange={(event) => setProductTitle(event.target.value)} maxLength={255} placeholder="اكتب اسم المنتج كما سيظهر للزوار" /><button type="button" className="outline-button" onClick={handleRename} disabled={rename.isPending}>{rename.isPending ? "جارٍ الحفظ..." : "حفظ اسم المنتج"}</button></div><div className="upload-field"><label>ملف Word أو PDF</label><label className="file-drop"><Upload size={22} /><span>{file ? file.name : "اختر ملف DOC أو DOCX أو PDF"}</span><small>بحد أقصى 8 ميجابايت</small><input type="file" accept=".doc,.docx,.pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></label></div><div className="upload-field upload-preview-field"><label>نص المعاينة المحمية</label><textarea value={previewText} onChange={(event) => setPreviewText(event.target.value)} placeholder="اكتب مقتطفًا مختصرًا سيظهر للزائر داخل المعاينة مع علامة مائية..." maxLength={4000} /><small>لا تضع هنا كامل محتوى الملف.</small></div><button className="primary-button upload-submit" onClick={handleUpload} disabled={upload.isPending}><FilePlus2 size={17} /> {upload.isPending ? "جارٍ الرفع..." : "رفع وربط الملف"}</button>{message && <div className={`upload-message ${message.includes("بنجاح") ? "success" : "error"}`}>{message.includes("بنجاح") ? <CheckCircle2 size={17} /> : <XCircle size={17} />}{message}</div>}</section><section className="admin-panel"><div className="panel-heading"><div><h2>الملفات المرتبطة بالمنتجات</h2><p>تظهر هنا حالة الملف دون كشف رابط التخزين.</p></div><span className="file-count"><Package size={15} /> {(files.data ?? []).length} ملف</span></div><div className="admin-file-grid">{catalogProducts.map((product) => { const attached = fileByProduct.get(product.id); return <div className="admin-file-card" key={product.id}><div><strong>{product.title}</strong><small>{product.category}</small></div>{attached ? <span className={`status-pill ${attached.status === "ready" ? "ready" : "uploaded"}`}><CheckCircle2 size={13} /> {attached.status === "ready" ? "جاهز للمعاينة" : "مرفوع دون مقتطف"} · {formatSize(attached.fileSize)}</span> : <span className="status-pill muted">لم يُرفع بعد</span>}</div>; })}</div></section></main></div>;
}
