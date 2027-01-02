// تصنيف مزدوج: بحسب الدور وبحسب المهمة، وبحث ذكي بمرادفات مدرسية.
export const ROLES = ["مدير مدرسة", "وكيل مدرسة", "معلم", "موجه طلابي", "رائد نشاط"] as const;
export type Role = (typeof ROLES)[number];
export const STAGES = ["كل المراحل", "ابتدائي", "متوسط", "ثانوي"] as const;
export const FORMATS = ["Word + PDF", "Word", "PDF", "أداة تحليل"] as const;

const SYNONYMS: Record<string, string[]> = {
  "سجل": ["كشف", "نموذج", "استمارة", "ملف"],
  "كشف": ["سجل", "قائمة", "حصر"],
  "خطة": ["تخطيط", "برنامج", "تشغيلية"],
  "شاهد": ["شواهد", "دليل", "أدلة", "إنجاز"],
  "اعتماد": ["تقويم", "جودة", "مؤشرات"],
  "تقويم": ["تقييم", "اعتماد", "ذاتي"],
  "غياب": ["حضور", "تأخر", "انصراف"],
  "اختبار": ["اختبارات", "لجان", "أسئلة", "إجابة"],
  "نشاط": ["برامج", "فعاليات", "مبادرات"],
  "توجيه": ["إرشاد", "موجه", "حالات"],
  "تحليل": ["نتائج", "مؤشرات", "نسب"],
  "مجمع": ["حزمة", "مجموعة", "كامل"],
  "حزمة": ["مجمع", "مجموعة"],
};

export function normalizeArabic(text: string): string {
  return text
    .replace(/[ً-ٰٟ]/g, "")
    .replace(/[إأآا]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .toLowerCase()
    .trim();
}

export function expandQuery(query: string): string[] {
  const q = normalizeArabic(query);
  if (!q) return [];
  const terms = new Set<string>([q]);
  for (const [key, values] of Object.entries(SYNONYMS)) {
    if (q.includes(normalizeArabic(key))) values.forEach((v) => terms.add(normalizeArabic(v)));
  }
  return Array.from(terms);
}

export function matchesSearch(haystack: string, query: string): boolean {
  const terms = expandQuery(query);
  if (!terms.length) return true;
  const text = normalizeArabic(haystack);
  return terms.some((t) => text.includes(t));
}

type MetaInput = { role?: string; section?: string; title: string; category: string; description: string; pages: number; bundleId?: number; recordsCount?: number; powerpoint?: boolean; stage?: string; year?: string };

export function productRole(p: MetaInput): Role {
  if (p.role) { if (/رائد/.test(p.role)) return "رائد نشاط"; if (/موجه|توجيه/.test(p.role)) return "موجه طلابي"; if (/وكيل/.test(p.role)) return "وكيل مدرسة"; if (/معلم/.test(p.role)) return "معلم"; return "مدير مدرسة"; }
  const t = `${p.title} ${p.category}`;
  if (/رائد النشاط|الأنشطة|النشاط|الإذاعة|مسابقات|الأيام والمناسبات/.test(t)) return "رائد نشاط";
  if (/التوجيه|الإرشاد|الموجه|الوعي الفكري|حقوق المتعلمين|قيمنا|السلوك المتميز|الدعم التعليمي/.test(t)) return "موجه طلابي";
  if (/وكيل|الشؤون التعليمية|شؤون الطلاب|الشؤون المدرسية/.test(t)) return "وكيل مدرسة";
  if (/الخطة الفصلية|توزيع المادة|التجارب العملية|زيارات الفصول/.test(t)) return "معلم";
  return "مدير مدرسة";
}

export function productTask(p: MetaInput): string {
  const t = `${p.title} ${p.category}`;
  if (/اختبار|مظروف|إجابة|درجة/.test(t)) return "الاختبارات النهائية";
  if (/اعتماد|تقويم|ISO|جودة|شواهد/.test(t)) return "الاعتماد والتقويم";
  if (/غياب|حضور|تأخر|انصراف|استئذان/.test(t)) return "الحضور والانضباط";
  if (/خطة|تشغيلية|برامج/.test(t)) return "التخطيط والمتابعة";
  if (/تحليل|نتائج/.test(t)) return "تحليل النتائج";
  if (p.bundleId || /مجمع|حزمة/.test(t)) return "حزم ومجمعات";
  return "سجلات ونماذج";
}

export function productTypeBadge(p: MetaInput): string {
  if (/مجمع|حزمة/.test(p.title)) return "حزمة ملفات";
  if (/تحليل/.test(p.title)) return "أداة تحليل";
  return "قابل للتعديل";
}

export function productBenefit(p: MetaInput): string {
  const parts = ["Word للتعديل + PDF للطباعة"];
  if (p.powerpoint) parts.push("بوربوينت مصاحب");
  if (p.recordsCount) parts.push(`${p.recordsCount} سجلًا/مؤشرًا`);
  parts.push(`${p.pages} صفحة`, p.stage ?? "كل المراحل", p.year ?? "1448هـ", "معاينة 3 صفحات قبل الشراء");
  return parts.join(" · ");
}

export function activeDiscount(price: number, compareAtPrice?: number, discountEndsAt?: string, now = new Date()) {
  if (!compareAtPrice || compareAtPrice <= price) return null;
  if (discountEndsAt && new Date(discountEndsAt) < now) return null;
  return { compareAtPrice, percent: Math.round((1 - price / compareAtPrice) * 100), endsAt: discountEndsAt };
}

// قسما الملفات الرئيسيان ومجلدات الأدوار داخل كل قسم.
export const SECTIONS = ["بنين", "بنات"] as const;
export type Section = (typeof SECTIONS)[number];
export const SECTION_ROLES = ["سجلات الوكيل", "الموجه الطلابي", "الموجه الصحي", "الأمن والسلامة", "رائد النشاط", "المدير", "الخطة التشغيلية", "الاعتماد المدرسي والتقويم الذاتي", "أخرى"] as const;

export function productSection(p: MetaInput): Section | null {
  if (p.section === "بنين" || p.section === "بنات") return p.section;
  const m = p.category.match(/^(بنين|بنات)\s*[-—]/);
  if (m) return m[1] as Section;
  if (/—\s*بنين\s*$/.test(p.title)) return "بنين";
  if (/—\s*بنات\s*$/.test(p.title)) return "بنات";
  return null;
}

export function productSectionRole(p: MetaInput): string {
  if (p.role && (SECTION_ROLES as readonly string[]).includes(p.role)) return p.role;
  const m = p.category.match(/^(?:بنين|بنات)\s*[-—]\s*(.+)$/);
  if (m) {
    const r = m[1].trim();
    if ((SECTION_ROLES as readonly string[]).includes(r)) return r;
    if (/موجه صحي|مرشد صحي|صحة/.test(r)) return "الموجه الصحي";
    if (/أمن وسلامة|السلامة/.test(r)) return "الأمن والسلامة";
    if (/موجه|توجيه/.test(r)) return "الموجه الطلابي";
    if (/وكيل/.test(r)) return "سجلات الوكيل";
    if (/رائد/.test(r)) return "رائد النشاط";
    if (/مدير/.test(r)) return "المدير";
    if (/خطة تشغيلية/.test(r)) return "الخطة التشغيلية";
    if (/اعتماد|تقويم/.test(r)) return "الاعتماد المدرسي والتقويم الذاتي";
  }
  return "أخرى";
}

// اختيار النسخة بنين/بنات: نفس السجل بقسمين.
export function baseProductTitle(title: string): string {
  return title.replace(/\s*[—-]\s*(بنين|بنات)\s*$/, "").trim();
}

export function sectionVariants<T extends MetaInput & { id: number }>(products: T[], product: T): Partial<Record<Section, T>> {
  const base = normalizeArabic(baseProductTitle(product.title));
  const role = productSectionRole(product);
  const out: Partial<Record<Section, T>> = {};
  for (const item of products) {
    const section = productSection(item);
    if (!section) continue;
    if (normalizeArabic(baseProductTitle(item.title)) === base && productSectionRole(item) === role) out[section] = item;
  }
  return out;
}

export function whatsappOrderLink(product: MetaInput & { price: number }): string {
  const section = productSection(product);
  const lines = [
    "السلام عليكم، أرغب بطلب هذا الملف من متجر التميز:",
    `المنتج: ${product.title}`,
    section ? `القسم: قسم ${section} — ${productSectionRole(product)}` : `الفئة: ${product.category}`,
    `عدد الصفحات: ${product.pages} صفحة`,
    `السعر: ${product.price.toFixed(2)} ر.س`,
  ];
  return `https://wa.me/966567054778?text=${encodeURIComponent(lines.join("\n"))}`;
}
