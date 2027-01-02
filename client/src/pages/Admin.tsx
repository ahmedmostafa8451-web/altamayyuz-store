import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, FilePlus2, LayoutDashboard, Loader2, Package, Pencil, RefreshCw, ShieldCheck, Trash2, Upload, XCircle } from "lucide-react";
import { Link } from "wouter";
import { categories, products } from "./Home";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useCatalogProducts } from "@/lib/useCatalogProducts";
import AnnouncementsAdmin from "@/components/AnnouncementsAdmin";
import { applyBeforePrice, applyDiscountPercent, applySalePrice, discountPercentBetween } from "@/lib/discount";

const formatSize = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} ميجابايت`;

export default function Admin() {
  const { user, loading, isAuthenticated } = useAuth();
  const files = trpc.files.list.useQuery(undefined, { enabled: Boolean(user?.role === "admin") });
  const upload = trpc.files.upload.useMutation({ onSuccess: async () => { await files.refetch(); await titleUtils.products.overrides.invalidate(); } });
  const deleteFile = trpc.files.delete.useMutation({ onSuccess: async () => { await files.refetch(); await titleUtils.products.overrides.invalidate(); } });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const catalogProducts = useCatalogProducts(products, { includeHidden: true });
  const titleUtils = trpc.useUtils();
  const updateProduct = trpc.products.update.useMutation({ onSuccess: async () => { await titleUtils.products.overrides.invalidate(); } });
  const [productId, setProductId] = useState(String(products[0]?.id ?? 1));
  const [file, setFile] = useState<File | null>(null);
  const [previewText, setPreviewText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [productTitle, setProductTitle] = useState(products[0]?.title ?? "");
  const [price, setPrice] = useState(String(products[0]?.price ?? ""));
  const [compareAtPrice, setCompareAtPrice] = useState(String(products[0]?.compareAtPrice ?? ""));
  const [discountPercent, setDiscountPercent] = useState(() => { const pct = products[0]?.compareAtPrice ? discountPercentBetween(products[0].compareAtPrice, products[0].price) : null; return pct === null ? "" : String(pct); });
  const [description, setDescription] = useState(products[0]?.description ?? "");
  const [category, setCategory] = useState<string>(products[0]?.category ?? "");
  const [visible, setVisible] = useState(true);
  const [discountEndsAt, setDiscountEndsAt] = useState(products[0]?.discountEndsAt ?? "");
  const createProduct = trpc.products.create.useMutation({ onSuccess: async () => { await titleUtils.products.overrides.invalidate(); } });
  const [newTitle, setNewTitle] = useState("");
  const [newSection, setNewSection] = useState<"بنين" | "بنات">("بنين");
  const [newRole, setNewRole] = useState("سجلات الوكيل");
  const [newPrice, setNewPrice] = useState("");
  const [newCompareAtPrice, setNewCompareAtPrice] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newVisible, setNewVisible] = useState(true);

  useEffect(() => {
    const selected = catalogProducts.find((product) => product.id === Number(productId));
    if (!selected) return;
    setProductTitle(selected.title);
    setPrice(String(selected.price));
    setCompareAtPrice(selected.compareAtPrice ? String(selected.compareAtPrice) : "");
    const pct = selected.compareAtPrice ? discountPercentBetween(selected.compareAtPrice, selected.price) : null;
    setDiscountPercent(pct === null ? "" : String(pct));
    setDescription(selected.description);
    setCategory(selected.category);
    setVisible(selected.visible !== false);
    setDiscountEndsAt(selected.discountEndsAt ?? "");
  }, [catalogProducts, productId]);
  const filesByProduct = useMemo(() => { const map = new Map<number, any[]>(); for (const item of files.data ?? []) map.set(item.productId, [...(map.get(item.productId) ?? []), item]); return map; }, [files.data]);
  const selectedFiles = filesByProduct.get(Number(productId)) ?? [];
  const discountFields = { price, compareAtPrice, discountPercent };
  const setDiscountFields = (next: typeof discountFields) => { setPrice(next.price); setCompareAtPrice(next.compareAtPrice); setDiscountPercent(next.discountPercent); };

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
    if (!file) return setMessage("اختر ملف Word واحدًا أولًا، وسيتحول تلقائيًا إلى PDF.");
    if (!["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/msword", "application/pdf"].includes(file.type)) return setMessage("يسمح برفع ملفات Word بصيغة DOC أو DOCX أو PDF.");
    if (file.size > 40 * 1024 * 1024) return setMessage("الحد الأقصى لحجم الملف 40 ميجابايت.");
    const base64 = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("تعذر قراءة الملف")); reader.readAsDataURL(file); });
    setMessage(null);
    try {
      const result = await upload.mutateAsync({ productId: Number(productId), fileName: file.name, mimeType: file.type as "application/msword" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document" | "application/pdf", base64, previewText, replace: selectedFiles.length > 0 });
      setMessage(file.type === "application/pdf" ? `تم رفع الملف وربطه بالمنتج بنجاح، وعدد صفحاته ${result.pageCount} صفحة كما سيظهر للزوار.` : `تم رفع ملف Word وتحويله تلقائيًا إلى PDF وربطهما بالمنتج بنجاح، وعدد صفحاته ${result.pageCount} صفحة كما سيظهر للزوار، والمعاينة بشكل الملف نفسه.`); setFile(null); setPreviewText("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر رفع الملف."); }
  };

  const handleSaveProduct = async () => {
    const title = productTitle.trim();
    const priceValue = Number(price);
    const compareValue = compareAtPrice.trim() === "" ? null : Number(compareAtPrice);
    if (title.length < 2) return setMessage("اكتب اسم منتج صحيحًا من حرفين على الأقل.");
    if (!Number.isFinite(priceValue) || priceValue <= 0) return setMessage("اكتب سعر بيع صحيحًا أكبر من صفر.");
    const percentValue = discountPercent.trim() === "" ? null : Number(discountPercent);
    if (percentValue !== null && (!Number.isFinite(percentValue) || percentValue < 0 || percentValue >= 100)) return setMessage("اكتب نسبة خصم صحيحة أكبر من صفر وأقل من 100٪، أو اتركها فارغة لإلغاء الخصم.");
    if (compareValue !== null && (!Number.isFinite(compareValue) || compareValue <= priceValue)) return setMessage("السعر قبل الخصم يجب أن يكون أكبر من سعر البيع، أو اتركه فارغًا لإلغاء الخصم.");
    if (description.trim().length < 2) return setMessage("اكتب وصفًا للمنتج.");
    if (category.trim().length < 2) return setMessage("اختر فئة المنتج.");
    setMessage(null);
    try {
      await updateProduct.mutateAsync({ productId: Number(productId), title, price: priceValue, compareAtPrice: compareValue, description: description.trim(), category: category.trim(), visible, discountEndsAt: compareValue === null ? null : discountEndsAt || null });
      setMessage("تم حفظ بيانات المنتج بنجاح وستظهر للزوار كما حددتها.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر حفظ بيانات المنتج."); }
  };

  const handleCreateProduct = async () => {
    const priceValue = Number(newPrice);
    const compareValue = newCompareAtPrice.trim() === "" ? null : Number(newCompareAtPrice);
    if (newTitle.trim().length < 2) return setMessage("اكتب اسم المنتج الجديد.");
    if (!Number.isFinite(priceValue) || priceValue <= 0) return setMessage("اكتب سعر البيع بعد الخصم أكبر من صفر.");
    if (compareValue !== null && (!Number.isFinite(compareValue) || compareValue <= priceValue)) return setMessage("السعر قبل الخصم يجب أن يكون أكبر من سعر البيع، أو اتركه فارغًا.");
    if (newDescription.trim().length < 2) return setMessage("اكتب وصف المنتج الجديد.");
    setMessage(null);
    try {
      const created = await createProduct.mutateAsync({ title: newTitle.trim(), section: newSection, role: newRole, price: priceValue, compareAtPrice: compareValue, description: newDescription.trim(), visible: newVisible });
      setProductId(String(created.productId));
      setNewTitle(""); setNewPrice(""); setNewCompareAtPrice(""); setNewDescription("");
      setMessage("تم إنشاء المنتج الجديد بنجاح وسيظهر للزوار موسومًا «قريباً سيتم التحميل» حتى ترفع ملفه.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "تعذر إنشاء المنتج."); }
  };

  const editProduct = (id: number) => { setProductId(String(id)); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const replaceProductFile = (id: number) => { setProductId(String(id)); window.scrollTo({ top: 0, behavior: "smooth" }); window.setTimeout(() => fileInputRef.current?.click(), 350); };
  const handleDeleteFile = async (id: number, title: string) => {
    if (!window.confirm(`حذف ملف «${title}» نهائيًا من المنتج؟ لن تظهر له معاينة بعد الحذف.`)) return;
    try { const result = await deleteFile.mutateAsync({ productId: id }); setMessage(result.deleted ? "تم حذف ملف المنتج بنجاح." : "لا يوجد ملف مرتبط بهذا المنتج لحذفه."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "تعذر حذف الملف."); }
  };

  return <div dir="rtl" className="admin-page"><header className="admin-page-header"><Link href="/" className="admin-back"><ArrowRight size={17} /> العودة للمتجر</Link><div className="admin-page-brand"><span className="brand-mark"><LayoutDashboard size={19} /></span><div><strong>لوحة تحكم التميز</strong><small>التحكم الكامل في المنتجات والملفات</small></div></div><div className="admin-user"><span>{user.name?.slice(0, 1) ?? "م"}</span><div><strong>{user.name ?? "مدير المتجر"}</strong><small>مسؤول</small></div></div></header><main className="admin-content admin-content-wide"><div className="admin-content-heading"><div><span className="section-kicker">إدارة المتجر</span><h1>التحكم الكامل في المنتج</h1><p>مدير النظام يتحكم في اسم المنتج وسعره ونسبة الخصم التي يريدها والسعر قبل الخصم ووصفه وفئته وإظهاره أو إخفاءه، ويرفع ملف Word واحدًا لكل منتج فيتحول تلقائيًا إلى PDF للمعاينة والتسليم، دون رفع نسختين، ويحذف أي ملف موجود أو يستبدله بملف آخر من هنا.</p></div><span className="admin-secure-badge"><ShieldCheck size={16} /> روابط الملفات الكاملة غير ظاهرة للزوار</span></div><section className="admin-upload-panel"><div className="upload-field"><label>إنشاء منتج جديد — اسم المنتج</label><input value={newTitle} onChange={(event) => setNewTitle(event.target.value)} maxLength={255} placeholder="مثال: سجل التبليغات" /></div><div className="upload-field"><label>القسم</label><select value={newSection} onChange={(event) => setNewSection(event.target.value as "بنين" | "بنات")}><option value="بنين">قسم البنين</option><option value="بنات">قسم البنات</option></select></div><div className="upload-field"><label>الدور / المجلد</label><select value={newRole} onChange={(event) => setNewRole(event.target.value)}>{["سجلات الوكيل","الموجه الطلابي","الموجه الصحي","الأمن والسلامة","رائد النشاط","المدير","الخطة التشغيلية","الاعتماد المدرسي والتقويم الذاتي","أخرى"].map((role) => <option key={role} value={role}>{role}</option>)}</select></div><div className="upload-field"><label>السعر قبل الخصم (ر.س)</label><input type="number" min="0" step="0.01" value={newCompareAtPrice} onChange={(event) => setNewCompareAtPrice(event.target.value)} placeholder="مثال: 60" /></div><div className="upload-field"><label>سعر البيع بعد الخصم (ر.س)</label><input type="number" min="0" step="0.01" value={newPrice} onChange={(event) => setNewPrice(event.target.value)} placeholder="مثال: 40" /></div><div className="upload-field"><label>إظهار المنتج الجديد للزوار</label><label className="visibility-toggle"><input type="checkbox" checked={newVisible} onChange={(event) => setNewVisible(event.target.checked)} /><span>{newVisible ? "ظاهر في المتجر" : "مخفي عن الزوار"}</span></label><small>إن لم يُرفع ملفه بعد يظهر موسومًا «قريباً سيتم التحميل».</small></div><div className="upload-field upload-preview-field"><label>وصف المنتج الجديد</label><textarea value={newDescription} onChange={(event) => setNewDescription(event.target.value)} maxLength={2000} placeholder="اكتب وصف المنتج كما سيظهر للزوار..." /></div><button type="button" className="primary-button upload-submit" onClick={handleCreateProduct} disabled={createProduct.isPending}>{createProduct.isPending ? "جارٍ الإنشاء..." : "إنشاء منتج جديد"}</button></section><section className="admin-upload-panel"><div className="upload-field"><label>المنتج</label><select value={productId} onChange={(event) => setProductId(event.target.value)}>{catalogProducts.map((product) => <option key={product.id} value={product.id}>{product.title} — {product.price.toFixed(2)} ر.س</option>)}</select></div><div className="upload-field"><label>اسم المنتج</label><input value={productTitle} onChange={(event) => setProductTitle(event.target.value)} maxLength={255} placeholder="اكتب اسم المنتج كما سيظهر للزوار" /></div><div className="upload-field"><label>سعر البيع بعد الخصم (ر.س)</label><input type="number" min="0" step="0.01" value={price} onChange={(event) => setDiscountFields(applySalePrice(discountFields, event.target.value))} placeholder="مثال: 69" /></div><div className="upload-field"><label>نسبة الخصم ٪ — فارغة يعني بلا خصم</label><input type="number" min="0" max="99.9" step="0.1" value={discountPercent} onChange={(event) => setDiscountFields(applyDiscountPercent(discountFields, event.target.value))} placeholder="مثال: 20" /><small>اكتب النسبة التي تريدها وسيُحسب السعر قبل الخصم وبعده تلقائيًا.</small></div><div className="upload-field"><label>السعر قبل الخصم (ر.س) — فارغ يعني بلا خصم</label><input type="number" min="0" step="0.01" value={compareAtPrice} onChange={(event) => setDiscountFields(applyBeforePrice(discountFields, event.target.value))} placeholder="مثال: 97" />{compareAtPrice && price && discountPercent ? <small>قبل الخصم {Number(compareAtPrice).toFixed(2)} ر.س، وبعده {Number(price).toFixed(2)} ر.س، توفير {(Number(compareAtPrice) - Number(price)).toFixed(2)} ر.س ({discountPercent}٪).</small> : null}</div><div className="upload-field"><label>نهاية الخصم</label><input type="date" value={discountEndsAt} onChange={(event) => setDiscountEndsAt(event.target.value)} /></div><div className="upload-field"><label>فئة المنتج</label><input value={category} onChange={(event) => setCategory(event.target.value)} maxLength={120} list="product-categories" placeholder="اختر الفئة أو اكتب فئة جديدة" /><datalist id="product-categories">{categories.map((item) => <option key={item.label} value={item.label} />)}</datalist></div><div className="upload-field"><label>إظهار المنتج للزوار</label><label className="visibility-toggle"><input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} /><span>{visible ? "ظاهر في المتجر" : "مخفي عن الزوار"}</span></label><small>المنتج المخفي لا يظهر في الصفحة الرئيسية ولا تُفتح صفحته، ويبقى ظاهرًا لك هنا.</small></div><div className="upload-field upload-preview-field"><label>وصف المنتج</label><textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} placeholder="اكتب وصف المنتج كما سيظهر للزوار..." /></div><button type="button" className="primary-button upload-submit" onClick={handleSaveProduct} disabled={updateProduct.isPending}>{updateProduct.isPending ? "جارٍ الحفظ..." : "حفظ كل بيانات المنتج"}</button><div className="upload-field"><label>ملف Word واحد — يتحول تلقائيًا إلى PDF</label><label className="file-drop"><Upload size={22} /><span>{file ? file.name : "اختر ملف DOC أو DOCX واحدًا"}</span><small>بحد أقصى 40 ميجابايت — لا ترفع نسخة PDF، تُنشأ تلقائيًا بشكل الملف نفسه</small><input ref={fileInputRef} type="file" accept=".doc,.docx,.pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /></label></div><div className="upload-field upload-preview-field"><label>نص المعاينة المحمية</label><textarea value={previewText} onChange={(event) => setPreviewText(event.target.value)} placeholder="اكتب مقتطفًا مختصرًا سيظهر للزائر داخل المعاينة مع علامة مائية..." maxLength={4000} /><small>لا تضع هنا كامل محتوى الملف.</small></div><button className="primary-button upload-submit" onClick={handleUpload} disabled={upload.isPending}><FilePlus2 size={17} /> {upload.isPending ? "جارٍ الرفع والتحويل إلى PDF..." : selectedFiles.length ? "استبدال الملف الحالي وتحويله تلقائيًا" : "رفع Word وتحويله تلقائيًا"}</button>{selectedFiles.length > 0 && <div className="admin-current-files"><strong>الملف الحالي لهذا المنتج:</strong>{selectedFiles.map((item: any) => <span key={item.id ?? item.kind}>{item.kind === "pdf" ? "PDF" : "Word"} · {item.fileName} · {formatSize(item.fileSize)}</span>)}<button type="button" className="admin-danger-button" onClick={() => handleDeleteFile(Number(productId), productTitle)} disabled={deleteFile.isPending}><Trash2 size={15} /> حذف الملف الحالي</button></div>}{message && <div className={`upload-message ${message.includes("بنجاح") ? "success" : "error"}`}>{message.includes("بنجاح") ? <CheckCircle2 size={17} /> : <XCircle size={17} />}{message}</div>}</section><AnnouncementsAdmin /><section className="admin-panel"><div className="panel-heading"><div><h2>الملفات المرتبطة بالمنتجات</h2><p>تظهر هنا حالة الملف دون كشف رابط التخزين.</p></div><span className="file-count"><Package size={15} /> {(files.data ?? []).length} ملف</span></div><div className="admin-file-grid">{catalogProducts.map((product) => { const attached = filesByProduct.get(product.id) ?? []; return <div className="admin-file-card" key={product.id}><div><strong>{product.title}</strong><small>{product.category} · {product.price.toFixed(2)} ر.س{product.visible === false ? " · مخفي عن الزوار" : ""}</small>{attached.map((item: any) => <small key={item.id ?? item.kind}>{item.kind === "pdf" ? "PDF" : "Word"} · {item.fileName} · {formatSize(item.fileSize)}</small>)}</div><div className="admin-file-actions">{attached.length ? <span className="status-pill ready"><CheckCircle2 size={13} /> جاهز للمعاينة · {attached.length} ملف</span> : <span className="status-pill muted">لم يُرفع بعد</span>}<div><button type="button" onClick={() => editProduct(product.id)}><Pencil size={14} /> تعديل السعر والبيانات</button><button type="button" onClick={() => replaceProductFile(product.id)}><RefreshCw size={14} /> {attached.length ? "استبدال الملف" : "رفع ملف"}</button>{attached.length > 0 && <button type="button" className="danger" onClick={() => handleDeleteFile(product.id, product.title)} disabled={deleteFile.isPending}><Trash2 size={14} /> حذف الملف</button>}</div></div></div>; })}</div></section></main></div>;
}
