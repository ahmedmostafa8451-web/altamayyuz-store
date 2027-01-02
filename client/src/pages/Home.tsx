import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
const STORE_PHONE = "0567054778";
const STORE_WHATSAPP = "https://wa.me/966567054778";
import { trpc } from "@/lib/trpc";
import PdfPreview from "@/components/PdfPreview";
import AnnouncementsBar from "@/components/AnnouncementsBar";
import { useCatalogProducts } from "@/lib/useCatalogProducts";
import { getBundleLink } from "@/lib/catalogRelations";
import { ROLES, SECTIONS, SECTION_ROLES, STAGES, activeDiscount, matchesSearch, productBenefit, productRole, productSection, productSectionRole, productTask, productTypeBadge, type Role, type Section } from "@/lib/catalogMeta";
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Brain,
  BookOpenCheck,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Menu,
  MessageCircle,
  Minus,
  PackageCheck,
  Plus,
  Search,
  SlidersHorizontal,
  RotateCcw,
  Send,
  ShoppingBag,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  X,
  GraduationCap,
  HeartPulse,
  ShieldAlert,
  ClipboardCheck,
  CalendarDays,
  Compass,
  ClipboardList,
  Loader2,
  Heart,
  Star,
  Eye,
  BarChart3,
  HelpCircle,
} from "lucide-react";

type Category = "الكل" | "الاعتماد المدرسي" | "رائد النشاط" | "التوجيه الطلابي" | "سجلات الشؤون التعليمية" | "سجلات شؤون الطلاب" | "سجلات الشؤون المدرسية" | "ملفات ISO" | "مجمعات خاصة" | "سجلات وبرامج جديدة" | "حزم التقويم الخارجي";

type Product = {
  id: number;
  title: string;
  category: Exclude<Category, "الكل">;
  description: string;
  price: number;
  pages: number;
  featured?: boolean;
  tone: string;
  bundleId?: number;
  compareAtPrice?: number;
  discountEndsAt?: string;
  stage?: string;
  recordsCount?: number;
  powerpoint?: boolean;
  year?: string;
  visible?: boolean;
  section?: string;
  role?: string;
  comingSoon?: boolean;
  hasFile?: boolean;
};

type CartItem = Product & { quantity: number };

const professionalSpecialties = ["اللغة العربية", "الرياضيات", "العلوم", "اللغة الإنجليزية", "الدراسات الاجتماعية", "التربية الإسلامية", "الحاسب الآلي", "التربية الفنية", "التربية البدنية", "التخصصات التربوية"];

export const categories: { label: Exclude<Category, "الكل">; icon: string; count: string }[] = [
  { label: "الاعتماد المدرسي", icon: "01", count: "12 سجلًا" },
  { label: "رائد النشاط", icon: "02", count: "9 سجلات" },
  { label: "التوجيه الطلابي", icon: "03", count: "مجمع + سجل" },
  { label: "سجلات الشؤون التعليمية", icon: "04", count: "13 سجلًا" },
  { label: "سجلات شؤون الطلاب", icon: "05", count: "15 سجلًا" },
  { label: "سجلات الشؤون المدرسية", icon: "06", count: "20 سجلًا" },
  { label: "ملفات ISO", icon: "07", count: "3 ملفات" },
  { label: "مجمعات خاصة", icon: "08", count: "مجمعان" },
  { label: "سجلات وبرامج جديدة", icon: "09", count: "وعي فكري وبرامج" },
  { label: "حزم التقويم الخارجي", icon: "10", count: "43 مؤشرًا" },
];

export const products: Product[] = [
  { id: 1, title: "ملخص مقابلات الإدارة المدرسية من فريق التقويم الخارجي", category: "الاعتماد المدرسي", description: "حزمة منظمة لتوثيق مؤشرات الاعتماد المدرسي ومتابعة الأدلة والشواهد.", price: 69, compareAtPrice: 97, discountEndsAt: "2027-01-31", pages: 86, featured: true, tone: "navy" },
  { id: 2, title: "سجل خطة رائد النشاط", category: "رائد النشاط", description: "سجل عملي لتخطيط البرامج والفعاليات والإنجازات طوال العام الدراسي.", price: 49, compareAtPrice: 69, discountEndsAt: "2027-01-31", pages: 72, featured: true, tone: "gold" },
  { id: 3, title: "سجل التوجيه والإرشاد الطلابي", category: "التوجيه الطلابي", description: "نماذج مرتبة للمتابعة والإرشاد والخطط الفردية وتقارير الحالات.", price: 59, compareAtPrice: 83, discountEndsAt: "2027-01-31", pages: 94, featured: true, tone: "teal" },
  { id: 4, title: "سجل وكيل الشؤون التعليمية", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "مرجع إداري متكامل لمهام الوكيل ومحاضر الاجتماعات وسجلات المتابعة.", price: 59, compareAtPrice: 83, discountEndsAt: "2027-01-31", pages: 78, tone: "slate" },
  { id: 5, title: "سجل الشواهد والإنجاز المدرسي", category: "الاعتماد المدرسي", description: "قوالب جاهزة لتجميع الشواهد وتنظيم ملفات الإنجاز المدرسية.", price: 45, compareAtPrice: 63, discountEndsAt: "2027-01-31", pages: 64, tone: "plum" },
  { id: 6, title: "سجل البرامج والأنشطة الطلابية", category: "رائد النشاط", description: "نماذج مرنة لتوثيق البرامج والمبادرات والميزانيات والتقييم.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 58, tone: "orange" },
  { id: 7, title: "حزمة التميز الشاملة للسجلات المدرسية", category: "الاعتماد المدرسي", description: "حزمة كاملة تضم مجموعة واسعة من السجلات والنماذج بصيغة Word قابلة للتعديل.", price: 449, compareAtPrice: 629, discountEndsAt: "2027-01-31", pages: 680, featured: true, tone: "navy" },
  { id: 8, title: "المجمع الكامل لسجلات الشؤون التعليمية", category: "سجلات الشؤون التعليمية", description: "مجمع مستقل يضم سجلات الشؤون التعليمية الواردة في الملف المرفق بصيغة Word قابلة للتعديل.", price: 149, compareAtPrice: 209, discountEndsAt: "2027-01-31", pages: 240, featured: true, tone: "slate" },
  { id: 9, title: "سجل توزيع الانتظار اليومي", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "سجل لتنظيم توزيع حصص الانتظار اليومية وتوثيق التنفيذ والتوقيع.", price: 29, compareAtPrice: 41, discountEndsAt: "2027-01-31", pages: 18, tone: "slate" },
  { id: 10, title: "سجل المناوبة والإشراف اليومي", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "نموذج عملي لمتابعة المناوبة والإشراف اليومي داخل المدرسة.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 16, tone: "slate" },
  { id: 11, title: "سجل تقرير المناوبة اليومي", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "سجل لتوثيق تقرير المناوبة اليومية والملاحظات والإجراءات المتخذة.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 14, tone: "slate" },
  { id: 12, title: "مهام لجان الاختبارات", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "نماذج تنظيم مهام لجان الاختبارات وتوزيع المسؤوليات والمتابعة.", price: 29, compareAtPrice: 41, discountEndsAt: "2027-01-31", pages: 22, tone: "slate" },
  { id: 13, title: "الخطة الفصلية لتوزيع المادة الدراسية", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "خطة فصلية منظمة لتوزيع المادة الدراسية ومتابعة الإنجاز.", price: 29, compareAtPrice: 41, discountEndsAt: "2027-01-31", pages: 20, tone: "slate" },
  { id: 14, title: "سجل محضر فتح مظروف أسئلة", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "محضر رسمي لتوثيق فتح مظاريف الأسئلة وفق إجراءات الاختبارات.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 10, tone: "slate" },
  { id: 15, title: "سجل محضر مخالفة الأنظمة والتعليمات", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "نموذج محضر لتوثيق مخالفات الأنظمة والتعليمات والإجراءات المرتبطة بها.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "slate" },
  { id: 16, title: "سجل كشف الغياب اليومي للطلاب في الاختبارات", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "كشف يومي لمتابعة غياب الطلاب أثناء الاختبارات وتوثيق البيانات.", price: 29, compareAtPrice: 41, discountEndsAt: "2027-01-31", pages: 18, tone: "slate" },
  { id: 17, title: "سجل تسليم أوراق الإجابة", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "سجل لضبط تسليم أوراق الإجابة وتوثيق الاستلام والتنظيم.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "slate" },
  { id: 18, title: "سجل تسليم واستلام أوراق إجابات الاختبار", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "نموذج متكامل لتوثيق تسليم واستلام أوراق إجابات الاختبارات.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 14, tone: "slate" },
  { id: 19, title: "سجل تعديل درجة", category: "سجلات الشؤون التعليمية", bundleId: 8, description: "نموذج رسمي لتوثيق طلبات تعديل الدرجات واعتماد الإجراءات.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 10, tone: "slate" },
  { id: 20, title: "مجمع سجلات وكيل شؤون الطلاب", category: "سجلات شؤون الطلاب", description: "مجمع مستقل يضم 15 سجلًا لعمل وكيل شؤون الطلاب بصيغة Word قابلة للتعديل.", price: 179, compareAtPrice: 251, discountEndsAt: "2027-01-31", pages: 310, featured: true, tone: "teal" },
  { id: 21, title: "سجل طلب تحويل إلى التعليم العام", category: "سجلات شؤون الطلاب", bundleId: 20, description: "نموذج طلب تحويل من مدارس التحفيظ والمعاهد العلمية إلى التعليم العام.", price: 29, compareAtPrice: 41, discountEndsAt: "2027-01-31", pages: 18, tone: "teal" },
  { id: 22, title: "سجل البيانات الشخصية للطالب", category: "سجلات شؤون الطلاب", bundleId: 20, description: "استمارة منظمة لجمع البيانات الشخصية الأساسية للطالب.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "teal" },
  { id: 23, title: "سجل تسليم المقررات الدراسية للطالب", category: "سجلات شؤون الطلاب", bundleId: 20, description: "سجل لتوثيق تسليم المقررات الدراسية للطلاب.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "teal" },
  { id: 24, title: "سجل الطلاب المتأخرين صباحًا", category: "سجلات شؤون الطلاب", bundleId: 20, description: "كشف لمتابعة الطلاب المتأخرين عن الاصطفاف وبداية الدوام.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "teal" },
  { id: 25, title: "سجل تحويل طالب متكرر الغياب", category: "سجلات شؤون الطلاب", bundleId: 20, description: "نموذج تحويل الطالب المتكرر الغياب لوكيل شؤون الطلاب.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "teal" },
  { id: 26, title: "سجل كشف حضور وغياب طلاب المدرسة", category: "سجلات شؤون الطلاب", bundleId: 20, description: "كشف منظم لمتابعة حضور وغياب طلاب المدرسة.", price: 29, compareAtPrice: 41, discountEndsAt: "2027-01-31", pages: 18, tone: "teal" },
  { id: 27, title: "سجل استئذان الطالب أثناء الدوام الرسمي", category: "سجلات شؤون الطلاب", bundleId: 20, description: "سجل لتوثيق استئذان الطلاب أثناء ساعات الدوام.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "teal" },
  { id: 28, title: "سجل الطلاب المستحقين للإعانة والمكافأة", category: "سجلات شؤون الطلاب", bundleId: 20, description: "كشف بأسماء الطلاب المستحقين للإعانة والمكافأة.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "teal" },
  { id: 29, title: "سجل الحالات المرضية في المدرسة", category: "سجلات شؤون الطلاب", bundleId: 20, description: "كشف لتوثيق الحالات المرضية ومتابعة بياناتها داخل المدرسة.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "teal" },
  { id: 30, title: "سجل إبلاغ عن حالة طالب", category: "سجلات شؤون الطلاب", bundleId: 20, description: "نموذج إبلاغ ومتابعة لحالة طالب تحتاج إلى إجراء أو دعم.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "teal" },
  { id: 31, title: "سجل تحويل طالب لوكيل شؤون الطلاب", category: "سجلات شؤون الطلاب", bundleId: 20, description: "نموذج تحويل الطالب ومتابعة الإجراء الإداري المناسب.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "teal" },
  { id: 32, title: "سجل البرامج الإرشادية المقدمة للطلاب", category: "سجلات شؤون الطلاب", bundleId: 20, description: "سجل لتوثيق البرامج الإرشادية المقدمة للطلاب.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 16, tone: "teal" },
  { id: 33, title: "سجل التقرير الفصلي للإرشاد الطلابي", category: "سجلات شؤون الطلاب", bundleId: 20, description: "نموذج تقرير فصلي لأعمال وبرامج الإرشاد الطلابي.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 16, tone: "teal" },
  { id: 34, title: "سجل حضور الطلاب لمجالات وجماعات النشاط", category: "سجلات شؤون الطلاب", bundleId: 20, description: "كشف حضور الطلاب في مجالات وجماعات النشاط المدرسي.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "teal" },
  { id: 35, title: "سجل موافقة ولي الأمر على نشاط مدرسي", category: "سجلات شؤون الطلاب", bundleId: 20, description: "نموذج موافقة ولي الأمر لمشاركة الطالب في نشاط مدرسي.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 10, tone: "teal" },
  { id: 36, title: "مجمع سجلات وكيل الشؤون المدرسية", category: "سجلات الشؤون المدرسية", description: "مجمع مستقل يضم 20 سجلًا للشؤون المدرسية بصيغة Word قابلة للتعديل.", price: 199, compareAtPrice: 279, discountEndsAt: "2027-01-31", pages: 390, featured: true, tone: "plum" },
  { id: 37, title: "سجل العمل الرسمي", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "سجل تنظيم العمل الرسمي ودوام الموظفين داخل المدرسة.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 16, tone: "plum" },
  { id: 38, title: "سجل تنبيه على تأخر أو انصراف", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "نموذج تنبيه على التأخر أو الانصراف المبكر.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 39, title: "سجل قرار حسم ساعات التأخر والانصراف المبكر", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "قرار حسم مجموع ساعات التأخر والخروج المبكر.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 14, tone: "plum" },
  { id: 40, title: "سجل مساءلة غياب", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "نموذج مساءلة غياب وطلب إفادة الموظف.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 14, tone: "plum" },
  { id: 41, title: "سجل قرار حسم غياب", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "قرار حسم غياب الموظف وفق النموذج الإداري.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 42, title: "سجل استئذان الموظف أثناء الدوام الرسمي", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "سجل لتوثيق استئذان الموظفين أثناء الدوام الرسمي.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 43, title: "سجل طلب صيانة", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "نموذج طلب ومتابعة أعمال الصيانة المدرسية.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 44, title: "سجل موافقة ولي الأمر على النقل المدرسي", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "استمارة موافقة ولي الأمر للاشتراك في النقل المدرسي.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 45, title: "سجل موجودات المستودع", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "سجل جرد ومتابعة موجودات المستودع المدرسي.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 16, tone: "plum" },
  { id: 46, title: "سجل استلام العهدة", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "نموذج توثيق استلام العهد والأدوات المدرسية.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 47, title: "سجل محضر فقد أو إتلاف مواد", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "محضر توثيق فقد أو إتلاف المواد والإجراءات المرتبطة.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 48, title: "سجل استعارة كتب للطلاب", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "سجل متابعة استعارة الكتب للطلاب.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 49, title: "سجل استعارة كتب للموظفين", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "سجل متابعة استعارة الكتب للموظفين.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 50, title: "سجل زيارات الفصول", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "نموذج لتوثيق زيارات الفصول والملاحظات.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 51, title: "سجل التردد اليومي", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "سجل متابعة التردد اليومي وفق النموذج الإداري.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 52, title: "سجل جرد المختبر والمواد الكيميائية", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "سجل جرد المختبر والمواد الكيميائية ومتابعة الكميات.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 16, tone: "plum" },
  { id: 53, title: "سجل الناقص والزائد والتالف في المختبر", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "سجل حصر الناقص والزائد والتالف في المختبر.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 14, tone: "plum" },
  { id: 54, title: "الخطة الفصلية للتجارب العملية", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "خطة فصلية لتنظيم التجارب العملية ومتابعة تنفيذها.", price: 24, compareAtPrice: 34, discountEndsAt: "2027-01-31", pages: 16, tone: "plum" },
  { id: 55, title: "سجل تنفيذ التجارب العملية", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "سجل توثيق تنفيذ التجارب العملية في المدرسة.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 56, title: "سجل جرد المعامل", category: "سجلات الشؤون المدرسية", bundleId: 36, description: "سجل جرد المعامل ومتابعة الأدوات والتجهيزات.", price: 19, compareAtPrice: 27, discountEndsAt: "2027-01-31", pages: 12, tone: "plum" },
  { id: 57, title: "ملف نظام إدارة الجودة ISO", category: "ملفات ISO", description: "ملف منظم لتوثيق سياسات الجودة وإجراءاتها ومؤشرات المتابعة داخل المدرسة.", price: 45, compareAtPrice: 63, discountEndsAt: "2027-01-31", pages: 96, featured: true, tone: "navy" },
  { id: 58, title: "نماذج وإجراءات الأمن والسلامة ISO", category: "ملفات ISO", description: "نماذج عملية لتوثيق المخاطر والإجراءات التصحيحية وخطط الاستجابة.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 68, tone: "slate" },
  { id: 59, title: "حزمة ملفات الجودة والاعتماد ISO", category: "ملفات ISO", description: "حزمة متكاملة من النماذج والسياسات وقوائم التحقق لدعم جاهزية المدرسة.", price: 69, compareAtPrice: 97, discountEndsAt: "2027-01-31", pages: 240, featured: true, tone: "plum" },
  { id: 60, title: "مجمع التقويم الذاتي", category: "مجمعات خاصة", description: "مجمع متكامل ومنظم لملفات التقويم الذاتي المدرسي بصيغة Word قابلة للتعديل.", price: 450, compareAtPrice: 630, discountEndsAt: "2027-01-31", pages: 520, featured: true, tone: "gold" },
  { id: 61, title: "مجمع سجلات التوجيه الطلابي", category: "التوجيه الطلابي", description: "مجمع متكامل لسجلات التوجيه والإرشاد الطلابي بصيغة Word قابلة للتعديل.", price: 249, compareAtPrice: 349, discountEndsAt: "2027-01-31", pages: 360, featured: true, tone: "teal" },
  { id: 62, title: "مجمع الخطة التشغيلية ومتابعة التنفيذ والبرامج", category: "مجمعات خاصة", description: "مجمع متكامل لتخطيط الأعمال والبرامج ومتابعة التنفيذ وقياس الإنجاز بصيغة Word قابلة للتعديل.", price: 499, compareAtPrice: 699, discountEndsAt: "2027-01-31", pages: 620, featured: true, tone: "navy" },
  { id: 63, title: "تحليل النتائج", category: "مجمعات خاصة", description: "ملف عملي لتحليل نتائج الطلاب واستخراج المؤشرات والقرارات التطويرية بصيغة Word قابلة للتعديل.", price: 59, compareAtPrice: 83, discountEndsAt: "2027-01-31", pages: 86, featured: true, tone: "gold" },
  { id: 64, title: "سجل الوعي الفكري — ابتدائي", category: "سجلات وبرامج جديدة", stage: "ابتدائي", year: "1448هـ", description: "سجل برامج الوعي الفكري للمرحلة الابتدائية: خطط وتقارير وشواهد تنفيذ.", price: 45, compareAtPrice: 63, discountEndsAt: "2027-01-31", pages: 64, featured: true, tone: "teal" },
  { id: 65, title: "سجل الوعي الفكري — متوسط", category: "سجلات وبرامج جديدة", stage: "متوسط", year: "1448هـ", description: "سجل برامج الوعي الفكري للمرحلة المتوسطة: خطط وتقارير وشواهد تنفيذ.", price: 45, compareAtPrice: 63, discountEndsAt: "2027-01-31", pages: 68, featured: true, tone: "teal" },
  { id: 66, title: "سجل الوعي الفكري — ثانوي", category: "سجلات وبرامج جديدة", stage: "ثانوي", year: "1448هـ", description: "سجل برامج الوعي الفكري للمرحلة الثانوية: خطط وتقارير وشواهد تنفيذ.", price: 45, compareAtPrice: 63, discountEndsAt: "2027-01-31", pages: 72, tone: "teal" },
  { id: 67, title: "سجل التوجيه المهني", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "خطط ونماذج التوجيه المهني واكتشاف الميول ومتابعة الطلاب.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 60, tone: "gold" },
  { id: 68, title: "ملف سفير الثقافة المؤسسية", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "ملف مهام سفير الثقافة المؤسسية وخطط النشر والتوثيق.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 48, tone: "navy" },
  { id: 69, title: "ملف الاتصال المؤسسي", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "نماذج الاتصال المؤسسي الداخلي والخارجي ومتابعة الرسائل.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 52, tone: "navy" },
  { id: 70, title: "سجل المبادرات المدرسية والحملات الوطنية", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "توثيق المبادرات المدرسية والحملات الوطنية بالخطط والتقارير والشواهد.", price: 45, compareAtPrice: 63, discountEndsAt: "2027-01-31", pages: 70, featured: true, tone: "orange" },
  { id: 71, title: "ملفات مسابقات جاهزة", category: "سجلات وبرامج جديدة", recordsCount: 12, year: "1448هـ", description: "حزمة 12 ملف مسابقة جاهزًا: إعلان وشروط ومحاضر تحكيم ونتائج.", price: 49, compareAtPrice: 69, discountEndsAt: "2027-01-31", pages: 96, tone: "gold" },
  { id: 72, title: "حزمة مؤشرات التقويم الخارجي — الإدارة المدرسية", category: "حزم التقويم الخارجي", recordsCount: 13, year: "1448هـ", description: "حزمة 13 مؤشرًا لمجال الإدارة المدرسية بنماذج وشواهد مرتبة.", price: 69, compareAtPrice: 97, discountEndsAt: "2027-01-31", pages: 180, featured: true, tone: "navy" },
  { id: 73, title: "حزمة مؤشرات التقويم الخارجي — التعلم والتعليم", category: "حزم التقويم الخارجي", recordsCount: 13, year: "1448هـ", description: "حزمة 13 مؤشرًا لمجال التعلم والتعليم بنماذج وشواهد مرتبة.", price: 69, compareAtPrice: 97, discountEndsAt: "2027-01-31", pages: 180, tone: "teal" },
  { id: 74, title: "حزمة مؤشرات التقويم الخارجي — نواتج التعلم", category: "حزم التقويم الخارجي", recordsCount: 10, year: "1448هـ", description: "حزمة 10 مؤشرات لمجال نواتج التعلم بنماذج وشواهد مرتبة.", price: 59, compareAtPrice: 83, discountEndsAt: "2027-01-31", pages: 140, tone: "gold" },
  { id: 75, title: "حزمة مؤشرات التقويم الخارجي — البيئة المدرسية", category: "حزم التقويم الخارجي", recordsCount: 7, year: "1448هـ", description: "حزمة 7 مؤشرات لمجال البيئة المدرسية بنماذج وشواهد مرتبة.", price: 59, compareAtPrice: 83, discountEndsAt: "2027-01-31", pages: 100, tone: "slate" },
  { id: 76, title: "شواهد الأداء الوظيفي — مدير مدرسة", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "ملف شواهد أداء وظيفي لمدير المدرسة مرتب بعناصر التقييم.", price: 59, compareAtPrice: 83, discountEndsAt: "2027-01-31", pages: 80, tone: "navy" },
  { id: 77, title: "شواهد الأداء الوظيفي — وكيل مدرسة", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "ملف شواهد أداء وظيفي لوكيل المدرسة مرتب بعناصر التقييم.", price: 59, compareAtPrice: 83, discountEndsAt: "2027-01-31", pages: 76, tone: "slate" },
  { id: 78, title: "شواهد الأداء الوظيفي — معلم", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "ملف شواهد أداء وظيفي للمعلم مرتب بعناصر التقييم.", price: 45, compareAtPrice: 63, discountEndsAt: "2027-01-31", pages: 64, tone: "teal" },
  { id: 79, title: "شواهد الأداء الوظيفي — موجه طلابي", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "ملف شواهد أداء وظيفي للموجه الطلابي مرتب بعناصر التقييم.", price: 45, compareAtPrice: 63, discountEndsAt: "2027-01-31", pages: 64, tone: "plum" },
  { id: 80, title: "شواهد الأداء الوظيفي — رائد نشاط", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "ملف شواهد أداء وظيفي لرائد النشاط مرتب بعناصر التقييم.", price: 45, compareAtPrice: 63, discountEndsAt: "2027-01-31", pages: 60, tone: "orange" },
  { id: 81, title: "سجل النشاط اللاصفي — ابتدائي", category: "رائد النشاط", stage: "ابتدائي", year: "1448هـ", description: "سجل النشاط اللاصفي للمرحلة الابتدائية بالخطط والتقارير.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 56, tone: "orange" },
  { id: 82, title: "سجل النشاط اللاصفي — متوسط", category: "رائد النشاط", stage: "متوسط", year: "1448هـ", description: "سجل النشاط اللاصفي للمرحلة المتوسطة بالخطط والتقارير.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 60, tone: "orange" },
  { id: 83, title: "سجل النشاط اللاصفي — ثانوي", category: "رائد النشاط", stage: "ثانوي", year: "1448هـ", description: "سجل النشاط اللاصفي للمرحلة الثانوية بالخطط والتقارير.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 60, tone: "orange" },
  { id: 84, title: "بوربوينت برامج النشاط المصاحب", category: "رائد النشاط", powerpoint: true, year: "1448هـ", description: "عروض بوربوينت مصاحبة لبرامج النشاط جاهزة للعرض والتعديل.", price: 45, compareAtPrice: 63, discountEndsAt: "2027-01-31", pages: 90, featured: true, tone: "gold" },
  { id: 85, title: "ملف الأيام والمناسبات المدرسية", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "تقويم ونماذج الأيام والمناسبات المدرسية والوطنية طوال العام.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 58, tone: "gold" },
  { id: 86, title: "سجل رصد الغياب وقت الاختبارات", category: "سجلات الشؤون التعليمية", year: "1448هـ", description: "رصد يومي لغياب الطلاب وقت الاختبارات مع الأعذار والإجراءات.", price: 29, compareAtPrice: 41, discountEndsAt: "2027-01-31", pages: 24, tone: "slate" },
  { id: 87, title: "ملف حقوق المتعلمين", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "وثيقة ونماذج حقوق المتعلمين وحمايتهم ومتابعة التطبيق.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 50, tone: "navy" },
  { id: 88, title: "سجل الدعم التعليمي المكثف", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "خطط ومتابعة الدعم التعليمي المكثف للطلاب المستهدفين.", price: 45, compareAtPrice: 63, discountEndsAt: "2027-01-31", pages: 66, tone: "teal" },
  { id: 89, title: "سجل الانضباط المدرسي", category: "سجلات شؤون الطلاب", year: "1448هـ", description: "متابعة الانضباط المدرسي والمخالفات والإجراءات والتحفيز.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 58, tone: "plum" },
  { id: 90, title: "ملف قيمنا حياة", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "برامج وأنشطة غرس القيم بشعار قيمنا حياة وتقارير تنفيذ.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 54, tone: "gold" },
  { id: 91, title: "سجل الصحة المدرسية", category: "سجلات وبرامج جديدة", year: "1448هـ", description: "سجل المرشد الصحي: حالات وتوعية وتقارير الصحة المدرسية.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 56, tone: "teal" },
  { id: 92, title: "سجل الإذاعة المدرسية", category: "رائد النشاط", year: "1448هـ", description: "خطط ونصوص ومتابعة برامج الإذاعة المدرسية اليومية.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 48, tone: "orange" },
  { id: 93, title: "حزمة سجلات الوكلاء", category: "سجلات وبرامج جديدة", recordsCount: 9, year: "1448هـ", description: "حزمة 9 سجلات للوكلاء: تعليمية وطلاب ومدرسية في ملف واحد.", price: 69, compareAtPrice: 97, discountEndsAt: "2027-01-31", pages: 220, featured: true, tone: "slate" },
  { id: 94, title: "سجل رصد السلوك المتميز", category: "سجلات شؤون الطلاب", year: "1448هـ", description: "رصد وتحفيز السلوك المتميز ونقاط التميز وتكريم الطلاب.", price: 39, compareAtPrice: 55, discountEndsAt: "2027-01-31", pages: 44, tone: "gold" },
];

const money = (value: number) => `${value.toFixed(2)} ر.س`;

export type PriceFilter = "all" | "under50" | "50to150" | "over150";

export type SortKey = "featured" | "priceAsc" | "priceDesc" | "pages" | "title";
export type CatalogFilters = { role?: Role | "الكل"; stage?: string; format?: string; favoritesOnly?: boolean; favorites?: number[]; tab?: string };

export const filterAndSortProducts = (items: Product[], activeCategory: Category, search: string, priceFilter: PriceFilter = "all", sort: SortKey = "priceDesc", extra: CatalogFilters = {}) => items
  .filter((product) => {
    const matchesCategory = activeCategory === "الكل" || product.category === activeCategory;
    const haystack = `${product.section ?? ""} ${product.role ?? ""} ${product.title} ${product.category} ${product.description} ${productRole(product)} ${productTask(product)} ${productTypeBadge(product)}`;
    const matchesPrice = priceFilter === "all"
      || (priceFilter === "under50" && product.price < 50)
      || (priceFilter === "50to150" && product.price >= 50 && product.price <= 150)
      || (priceFilter === "over150" && product.price > 150);
    const matchesRole = !extra.role || extra.role === "الكل" || productRole(product) === extra.role;
    const matchesStage = !extra.stage || extra.stage === "كل المراحل" || !product.stage || product.stage === extra.stage;
    const matchesFormat = !extra.format || extra.format === "الكل" || (extra.format === "أداة تحليل" ? productTypeBadge(product) === "أداة تحليل" : true);
    const matchesFav = !extra.favoritesOnly || (extra.favorites ?? []).includes(product.id);
    const matchesTab = !extra.tab || extra.tab === "الكل"
      || (extra.tab === "المميزة" && product.featured)
      || (extra.tab === "المجمعات" && /مجمع|حزمة/.test(product.title))
      || (extra.tab === "أقل من 50" && product.price < 50);
    return matchesCategory && matchesSearch(haystack, search) && matchesPrice && matchesRole && matchesStage && matchesFormat && matchesFav && matchesTab;
  })
  .sort((a, b) => sort === "priceAsc" ? a.price - b.price
    : sort === "pages" ? b.pages - a.pages
    : sort === "title" ? a.title.localeCompare(b.title, "ar")
    : sort === "featured" ? Number(b.featured ?? false) - Number(a.featured ?? false) || b.price - a.price
    : b.price - a.price);

export default function Home() {
  const catalogProducts = useCatalogProducts(products);
  const [activeCategory, setActiveCategory] = useState<Category>("الكل");
  const [cart, setCart] = useState<CartItem[]>(() => { try { const saved = JSON.parse(localStorage.getItem("altamayyuz-cart") || "[]") as { id: number; quantity: number }[]; return saved.flatMap((x) => { const prod = catalogProducts.find((y) => y.id === x.id); return prod ? [{ ...prod, quantity: x.quantity }] : []; }); } catch { return []; } });
  useEffect(() => { localStorage.setItem("altamayyuz-cart", JSON.stringify(cart.map((x) => ({ id: x.id, quantity: x.quantity })))); }, [cart]);
  const [search, setSearch] = useState("");
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [roleFilter, setRoleFilter] = useState<Role | "الكل">("الكل");
  const [stageFilter, setStageFilter] = useState("كل المراحل");
  const [formatFilter, setFormatFilter] = useState("الكل");
  const [sortKey, setSortKey] = useState<SortKey>("featured");
  const [tab, setTab] = useState("الكل");
  const [openGroup, setOpenGroup] = useState<{ kind: "role" | "task" | "category" | "section"; value: string; section?: Section; folder?: string } | null>(null);
  const [activeSection, setActiveSection] = useState<Section | null>(null);
  const [showcaseTab, setShowcaseTab] = useState("الأكثر طلبًا");
  const [heroSlide, setHeroSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const showcaseRef = useRef<HTMLDivElement>(null);
  const heroSlides = [
    { kicker: "حلول مدرسية تصنع الفرق", title: "كل سجل تحتاجه مدرستك،", accent: "في مكان واحد.", text: "سجلات إدارية ومدرسية مصممة بعناية لتمنحك تنظيمًا أوضح، إنجازًا أسرع، وملفات تليق بعملك التربوي.", cta: "تصفح المجمعات", href: "#groups", card: "سجل الاعتماد|المدرسي", tag: "اعتماد مدرسي", num: "01" },
    { kicker: "منصات التحليل — 23 أداة", title: "حلّل نتائجك وتقويمك،", accent: "واخرج بخطة تحسين.", text: "أدوات تحليل النتائج ونافس والتقويم الذاتي وخطط التحسين بجوار ملفاتك، مع تحقق من قراءة الأرقام والمؤشرات.", cta: "افتح منصات التحليل", href: "/analysis", card: "منصات|التحليل", tag: "تحليل وتقويم", num: "23" },
    { kicker: "معاينة قبل الشراء", title: "عاين أول 3 صفحات،", accent: "ثم اشترِ بثقة.", text: "معاينة PDF بعلامة مائية قبل الدفع، وتسليم Word وPDF فورًا بعد تأكيد STC Pay على جوالك وبريدك.", cta: "شاهد العروض", href: "#showcase", card: "معاينة|محمية", tag: "تسليم فوري", num: "3" },
  ];
  useEffect(() => { if (heroPaused) return; const t = setInterval(() => setHeroSlide((v) => (v + 1) % heroSlides.length), 5200); return () => clearInterval(t); }, [heroPaused]);
  useEffect(() => { const onScroll = () => setScrolled(window.scrollY > 24); onScroll(); window.addEventListener("scroll", onScroll, { passive: true }); return () => window.removeEventListener("scroll", onScroll); }, []);
  useEffect(() => { const els = Array.from(document.querySelectorAll(".site-shell .section, .site-shell .learning-paths, .site-shell .support-paths, .site-shell .benefits-section, .site-shell .newsletter, .site-shell .research-section, .site-shell .supervisor-strip, .site-shell .stats-strip")); els.forEach((el) => el.classList.add("reveal")); const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("inview"); io.unobserve(e.target); } }), { threshold: 0.08 }); els.forEach((el) => io.observe(el)); return () => io.disconnect(); }, []);
  const scrollShowcase = (dir: number) => showcaseRef.current?.scrollBy({ left: dir * 560, behavior: "smooth" });
  const openGroupView = (kind: "role" | "task" | "category", value: string) => { setOpenGroup({ kind, value }); setRoleFilter(kind === "role" ? value as Role : "الكل"); setActiveCategory(kind === "category" ? value as Category : "الكل"); setSearch(""); setPriceFilter("all"); setStageFilter("كل المراحل"); setFormatFilter("الكل"); setTab("الكل"); setFavoritesOnly(false); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" }))); };
  const openSection = (section: Section) => { setActiveSection(section); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("section-folders")?.scrollIntoView({ behavior: "smooth", block: "start" }))); };
  const openSectionFolder = (section: Section, folder: string) => { setActiveSection(section); setOpenGroup({ kind: "section", value: `قسم ال${section} — ${folder}`, section, folder }); setRoleFilter("الكل"); setActiveCategory("الكل"); setSearch(""); setPriceFilter("all"); setStageFilter("كل المراحل"); setFormatFilter("الكل"); setTab("الكل"); setFavoritesOnly(false); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" }))); };
  const closeGroupView = () => { setOpenGroup(null); setRoleFilter("الكل"); setActiveCategory("الكل"); setSearch(""); document.getElementById("groups")?.scrollIntoView({ behavior: "smooth" }); };
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState<number[]>(() => { try { return JSON.parse(localStorage.getItem("altamayyuz-favorites") || "[]"); } catch { return []; } });
  useEffect(() => { localStorage.setItem("altamayyuz-favorites", JSON.stringify(favorites)); }, [favorites]);
  const toggleFavorite = (id: number) => setFavorites((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  const [preview, setPreview] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [researchOpen, setResearchOpen] = useState(false);
  const [researchSent, setResearchSent] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [researchDraft, setResearchDraft] = useState("");
  const [researchMessages, setResearchMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const orderCreate = trpc.orders.create.useMutation({
    onSuccess: () => { toast.success("تم إنشاء طلبك. أكمل دفع STC Pay برمز التحقق المرسل إلى جوالك."); setCheckoutOpen(false); },
    onError: () => toast.error("تعذر حفظ الطلب، حاول مرة أخرى."),
  });
  const protectedPreview = trpc.files.preview.useQuery({ productId: preview?.id ?? 0 }, { enabled: Boolean(preview), retry: false });
  const researchChat = trpc.research.chat.useMutation({
    onSuccess: (response) => setResearchMessages((current) => [...current, { role: "assistant", content: response.content }]),
    onError: () => toast.error("تعذر الاتصال بمساعد الأبحاث، حاول مرة أخرى."),
  });
  const sendResearchMessage = () => {
    const content = researchDraft.trim();
    if (!content || researchChat.isPending) return;
    const next = [...researchMessages, { role: "user" as const, content }];
    setResearchMessages(next);
    setResearchDraft("");
    researchChat.mutate({ messages: next });
  };

  const filteredProducts = useMemo(() => filterAndSortProducts(catalogProducts, activeCategory, search, priceFilter, sortKey, { role: roleFilter, stage: stageFilter, format: formatFilter, favoritesOnly, favorites, tab }).filter((x) => !openGroup || (openGroup.kind === "task" ? productTask(x) === openGroup.value : openGroup.kind === "section" ? productSection(x) === openGroup.section && productSectionRole(x) === openGroup.folder : true)), [catalogProducts, activeCategory, search, priceFilter, sortKey, roleFilter, stageFilter, formatFilter, favoritesOnly, favorites, tab, openGroup]);
  const TASKS = ["الاعتماد والتقويم", "الاختبارات النهائية", "الحضور والانضباط", "التخطيط والمتابعة", "تحليل النتائج", "حزم ومجمعات", "سجلات ونماذج"];
  const showcaseProducts = (showcaseTab === "المجمعات" ? catalogProducts.filter((x) => /مجمع|حزمة/.test(x.title)) : showcaseTab === "الجديدة" ? catalogProducts.filter((x) => x.category === "سجلات وبرامج جديدة" || x.category === "حزم التقويم الخارجي") : showcaseTab === "أقل من 50" ? catalogProducts.filter((x) => x.price < 50) : catalogProducts.filter((x) => x.featured)).slice(0, 8);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount = couponApplied ? Math.round(subtotal * 0.1 * 100) / 100 : 0;
  const total = subtotal - discountAmount;
  const suggested = catalogProducts.filter((x) => x.featured && !cart.some((c) => c.id === x.id)).slice(0, 3);

  const addToCart = (product: Product) => {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) return current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...current, { ...product, quantity: 1 }];
    });
    toast.success("تمت إضافة السجل إلى السلة");
  };

  const updateQuantity = (id: number, delta: number) => setCart((current) => current.flatMap((item) => item.id === id ? [{ ...item, quantity: item.quantity + delta }].filter((next) => next.quantity > 0) : [item]));
  const removeItem = (id: number) => setCart((current) => current.filter((item) => item.id !== id));

  return (
    <div dir="rtl" className="site-shell">
      <div className="announcement"><Sparkles size={15} /> ملفات مدرسية مرتبة، جاهزة للتعديل والطباعة <span>•</span> تسليم رقمي فوري بعد الدفع <button className="announcement-custom" onClick={() => setCustomOpen(true)}>اطلب ملفًا مخصصًا</button></div>
      <header className={`site-header ${scrolled ? "scrolled" : ""}`}>
        <div className="header-inner">
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="فتح القائمة"><Menu size={22} /></button>
          <a className="brand" href="#top" aria-label="التميز">
            <span className="brand-mark"><FileText size={22} /></span>
            <span><strong>التميز</strong><small>للسجلات المدرسية</small></span>
          </a>
          <nav className={`main-nav ${menuOpen ? "is-open" : ""}`}>
            <a href="#top" onClick={() => setMenuOpen(false)}>الرئيسية</a>
            <a href="#categories" onClick={() => setMenuOpen(false)}>التصنيفات</a>
            <a href="#groups" onClick={() => setMenuOpen(false)}>المجمعات</a>
            <a href="#why" onClick={() => setMenuOpen(false)}>لماذا التميز؟</a>
            <a href="#research" onClick={() => { setMenuOpen(false); setResearchOpen(true); }}>اطلب بحثًا</a>
          </nav>
          <div className="header-actions">
            <label className="header-search"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث عن سجل..." /></label>
            <a className="account-trigger" href="/account" aria-label="حسابي"><PackageCheck size={18} /><span>حسابي</span></a>
            <button className="icon-button cart-trigger" onClick={() => setCartOpen(true)} aria-label="السلة"><ShoppingBag size={20} />{cartCount > 0 && <b>{cartCount}</b>}</button>
          </div>
        </div>
      </header>

      <main id="top">
        <AnnouncementsBar />
        <section className="hero-section" onMouseEnter={() => setHeroPaused(true)} onMouseLeave={() => setHeroPaused(false)}>
          <div className="hero-bg" aria-hidden="true"><i className="blob blob-a" /><i className="blob blob-b" /><i className="blob blob-c" /></div>
          <div className="hero-grid" key={heroSlide}>
            <div className="hero-copy slide-anim">
              <div className="eyebrow"><span></span> {heroSlides[heroSlide].kicker}</div>
              <h1>{heroSlides[heroSlide].title} <em>{heroSlides[heroSlide].accent}</em></h1>
              <p>{heroSlides[heroSlide].text}</p>
              <div className="hero-actions"><a className="primary-button gold-button" href={heroSlides[heroSlide].href}>{heroSlides[heroSlide].cta} <ArrowLeft size={18} /></a><button className="text-button light" onClick={() => openGroupView("task", "الاعتماد والتقويم")}>اكتشف الأكثر طلبًا <ChevronLeft size={17} /></button></div>
              <div className="hero-proof"><div className="avatars"><span>م</span><span>ن</span><span>س</span><span>+</span></div><p><strong>معاينة قبل الشراء</strong><br /><small>أول 3 صفحات PDF بعلامة مائية</small></p></div>
            </div>
            <div className="hero-visual slide-anim">
              <div className="hero-orbit orbit-one"></div><div className="hero-orbit orbit-two"></div>
              <div className="hero-card hero-card-back"><span>التميز</span><strong>{heroSlides[heroSlide].num}</strong><small>{heroSlides[heroSlide].tag}</small></div>
              <div className="hero-card hero-card-main"><div className="card-topline"><span>التميز</span><span>١٤٤٨ هـ</span></div><div className="hero-document-icon"><FileText size={38} /></div><h3>{heroSlides[heroSlide].card.split("|").map((line, i) => <span key={i}>{line}<br /></span>)}</h3><div className="document-lines"><i></i><i></i><i></i></div><span className="watermark">التميز</span></div>
              <div className="floating-note"><BadgeCheck size={18} /><span><strong>جودة موثوقة</strong><small>قوالب مدروسة بعناية</small></span></div>
              <div className="hero-stamp"><span>ملفات<br />جاهزة</span></div>
            </div>
          </div>
          <div className="hero-controls">
            <button aria-label="الشريحة السابقة" onClick={() => setHeroSlide((heroSlide + heroSlides.length - 1) % heroSlides.length)}><ChevronRight size={18} /></button>
            <div className="hero-dots">{heroSlides.map((_, i) => <button key={i} aria-label={`شريحة ${i + 1}`} className={i === heroSlide ? "active" : ""} onClick={() => setHeroSlide(i)} />)}</div>
            <button aria-label="الشريحة التالية" onClick={() => setHeroSlide((heroSlide + 1) % heroSlides.length)}><ChevronLeft size={18} /></button>
          </div>
        </section>

        <div className="trust-marquee" aria-hidden="true"><div className="marquee-track">{Array.from({ length: 2 }).map((_, k) => <span key={k}>معاينة 3 صفحات بعلامة مائية ✦ تسليم Word وPDF فورًا ✦ دفع STC Pay ✦ منصات تحليل 23 أداة ✦ إشراف تربوي معتمد ✦ دعم واتساب 0567054778 ✦&nbsp;</span>)}</div></div>

        <section className="stats-strip"><div><strong>{catalogProducts.length}</strong><span>منتجًا في المتجر</span></div><div><strong>23</strong><span>أداة في منصات التحليل</span></div><div><strong>3 صفحات</strong><span>معاينة PDF بعلامة مائية</span></div><div><strong>STC Pay</strong><span>الدفع والتسليم الفوري</span></div></section>

        
        <section className="supervisor-strip" aria-label="إشراف وإدارة المتجر"><picture><source srcSet="/ahmed-shabana.webp" type="image/webp" /><img className="supervisor-photo" src="/ahmed-shabana.png" alt="الأستاذ أحمد شبانه" width={1024} height={1024} decoding="async" /></picture><div className="supervisor-seal"><BookOpenCheck size={24} /></div><div className="supervisor-copy"><span className="section-kicker">إشراف وإدارة المتجر</span><h2>الأستاذ أحمد شبانه</h2><p>مدرب إدارة مدرسية معتمد يشرف على تطوير محتوى التميز لخدمة الميدان التعليمي</p></div><a className="supervisor-whatsapp" href={STORE_WHATSAPP} target="_blank" rel="noreferrer"><MessageCircle size={19} /> واتساب {STORE_PHONE}</a><span className="supervisor-badge"><BadgeCheck size={20} /> محتوى بإشراف تربوي</span></section>

        <section className="section sections-section" id="sections"><div className="section-heading"><div><span className="section-kicker">ملفات الموقع مقسمة قسمين</span><h2>قسم البنين <em>وقسم البنات.</em></h2></div><p>اختر القسم، ثم مجلد الدور، تنزل إلى ملفاته مباشرة.</p></div><div className="section-grid">{SECTIONS.map((section) => <button key={section} className={`section-card ${activeSection === section ? "active" : ""}`} aria-pressed={activeSection === section} onClick={() => openSection(section)}><span className="section-card-icon"><GraduationCap size={30} /></span><strong>قسم ال{section}</strong><small>{catalogProducts.filter((x) => productSection(x) === section).length} ملفًا · اضغط لعرض مجلدات الأدوار</small><span className="task-group-open">عرض المجلدات <ChevronLeft size={15} /></span></button>)}</div>{activeSection && <div className="section-folders" id="section-folders"><h3>مجلدات قسم ال{activeSection}</h3><div className="task-group-grid">{SECTION_ROLES.map((folder) => <button key={folder} className={`task-group-card ${openGroup?.kind === "section" && openGroup.section === activeSection && openGroup.folder === folder ? "active" : ""}`} aria-pressed={openGroup?.kind === "section" && openGroup.section === activeSection && openGroup.folder === folder} onClick={() => openSectionFolder(activeSection, folder)}><span className="task-group-icon"><ClipboardList size={22} /></span><strong>{folder}</strong><small>{catalogProducts.filter((x) => productSection(x) === activeSection && productSectionRole(x) === folder).length} ملفًا</small><span className="task-group-open">عرض الملفات <ChevronLeft size={15} /></span></button>)}</div></div>}</section>

        <section className="section roles-section" id="groups"><div className="section-heading"><div><span className="section-kicker">تسوق بحسب دورك</span><h2>أقسامنا <em>حسب المهمة.</em></h2></div><p>اختر دورك لتصفية المنتجات المناسبة لعملك مباشرة.</p></div><div className="role-grid">{ROLES.map((role) => <button key={role} className={`role-card ${roleFilter === role ? "active" : ""}`} onClick={() => openGroupView("role", role)}><span className="role-avatar">{role.charAt(0)}</span><strong>{role}</strong><small>{catalogProducts.filter((x) => productRole(x) === role).length} سجلًا · اضغط لعرضها</small></button>)}</div>
        <div className="analysis-banner"><div><span className="section-kicker">ميزة التميز</span><h3><BarChart3 size={22} /> منصات التحليل — 23 أداة</h3><p>تحليل النتائج والتقويم الذاتي وخطط التحسين بجوار ملفاتك الإدارية، مع تحقق من قراءة الأرقام والمؤشرات قبل إخراج النسب.</p></div><a className="primary-button" href="/analysis">افتح منصات التحليل <ArrowLeft size={17} /></a></div></section>

        <section className="section task-groups-section"><div className="section-heading"><div><span className="section-kicker">مجمعات حسب المهمة</span><h2>اختر مهمتك، <em>تظهر سجلاتها.</em></h2></div><p>كل مجموعة في قسمها؛ لا نعرض كل السجلات في الصفحة الرئيسية.</p></div><div className="task-group-grid">{TASKS.map((task) => <button key={task} className={`task-group-card ${openGroup?.kind === "task" && openGroup.value === task ? "active" : ""}`} aria-pressed={openGroup?.kind === "task" && openGroup.value === task} onClick={() => openGroupView("task", task)}><span className="task-group-icon"><ClipboardList size={22} /></span><strong>{task}</strong><small>{catalogProducts.filter((x) => productTask(x) === task).length} سجلًا</small><span className="task-group-open">عرض المجموعة <ChevronLeft size={15} /></span></button>)}</div></section>

        <section className="section showcase-section" id="showcase"><div className="section-heading"><div><span className="section-kicker">عروض تفاعلية</span><h2>مختارات <em>هذا الفصل.</em></h2></div><div className="product-tabs showcase-tabs">{["الأكثر طلبًا", "المجمعات", "الجديدة", "أقل من 50"].map((t) => <button key={t} className={showcaseTab === t ? "selected" : ""} onClick={() => setShowcaseTab(t)}>{t}</button>)}</div></div><div className="slider-controls"><button aria-label="تمرير العروض يمينًا" onClick={() => scrollShowcase(1)}><ChevronRight size={18} /></button><button aria-label="تمرير العروض يسارًا" onClick={() => scrollShowcase(-1)}><ChevronLeft size={18} /></button></div><div className="showcase-slider" ref={showcaseRef}>{showcaseProducts.map((product) => <article className="showcase-card" key={product.id}><button className={`product-cover square ${product.tone}`} onClick={() => setPreview(product)} aria-label={`معاينة ${product.title}`}><span className="cover-label">{productTypeBadge(product)}</span><span className="cover-meta">التميز · ١٤٤٨ هـ</span><div className="cover-title"><strong>{product.title}</strong><small>{productTask(product)} · {productRole(product)}</small></div><span className="cover-watermark">التميز</span></button><div className="showcase-info"><span className="product-category">{product.category}</span><h3><a href={`/product/${product.id}`}>{product.title}</a></h3><div className="price-row"><strong className="price-now">{money(product.price)}</strong><small>شامل الضريبة</small></div><div className="product-card-actions"><button className="outline-button" onClick={() => setPreview(product)}>عرض سريع</button><button className="add-button" onClick={() => addToCart(product)}>أضف إلى السلة <Plus size={16} /></button></div></div></article>)}</div></section>

        <section className="section categories-section" id="categories"><div className="section-heading"><div><span className="section-kicker">تسوق حسب احتياجك</span><h2>سجلات مصممة <em>لمهمتك.</em></h2></div><p>اختر القسم المناسب واستعرض مجموعة من النماذج العملية التي تساعدك على إنجاز أعمالك بثقة.</p></div><div className="category-grid">{categories.map((category) => <button key={category.label} className={`category-card ${activeCategory === category.label ? "active" : ""}`} onClick={() => openGroupView("category", category.label)}><span className="category-number">{category.icon}</span><span className="category-icon"><BookOpen size={22} /></span><strong>{category.label}</strong><small>{category.count}</small><ChevronLeft className="category-arrow" size={18} /></button>)}</div></section>

        <section className="learning-paths" id="learning-paths"><div className="section-heading"><div><span className="section-kicker">مسارات تعليمية جديدة</span><h2>تعلّم، طوّر،<br /><em>واصنع أثرًا.</em></h2></div><p className="learning-intro">إلى جانب السجلات المدرسية، يقدم متجر التميز مسارات مساندة للموهوبين والمعلمين الراغبين في الاستعداد للرخصة المهنية.</p></div><div className="learning-grid"><article className="learning-card gifted"><div className="learning-icon"><Brain size={27} /></div><span className="section-kicker">مسار الموهوبين</span><h3>رعاية الموهبة وصناعة الفرص</h3><p>نماذج وأفكار وخطط تساعد المدارس على اكتشاف الموهوبين، متابعة تقدمهم، وتوثيق البرامج والمبادرات.</p><button className="outline-button" onClick={() => toast.info("سيتم تجهيز منتجات مسار الموهوبين قريبًا")}>استكشف المسار <ChevronLeft size={14} /></button></article><article className="learning-card license"><div className="learning-icon"><Award size={27} /></div><span className="section-kicker">التدريب على الرخصة المهنية</span><h3>استعد بثقة لكل تخصص</h3><p>مواد تدريبية ومراجعات منظمة للرخصة المهنية، تشمل التخصصات التربوية والتخصصات العامة.</p><div className="specialty-chips">{professionalSpecialties.slice(0, 6).map((specialty) => <span key={specialty}>{specialty}</span>)}</div><button className="outline-button" onClick={() => toast.info(`يشمل المسار ${professionalSpecialties.length} تخصصات ومسارات تدريبية`) }>عرض جميع التخصصات <GraduationCap size={15} /></button></article></div></section>

        <section className="support-paths"><div className="section-heading"><div><span className="section-kicker">مسارات داعمة للمدرسة</span><h2>رعاية وصيانة،<br /><em>بمنهجية واضحة.</em></h2></div><p className="learning-intro">أدوات عملية تساعد فرق المدرسة على دعم صحة الطلاب وتعزيز بيئة آمنة ومنظمة.</p></div><div className="support-grid"><article className="support-card health"><div className="support-icon"><HeartPulse size={27} /></div><div><span className="section-kicker">مسار المرشد الصحي</span><h3>صحة الطالب أولًا</h3><p>سجلات ونماذج للمتابعة الصحية، التوعية، الحالات المرضية، والتقارير الصحية المدرسية.</p><button className="outline-button" onClick={() => toast.info("سيتم تجهيز منتجات المرشد الصحي قريبًا")}>استكشف المسار <ChevronLeft size={14} /></button></div></article><article className="support-card safety"><div className="support-icon"><ShieldAlert size={27} /></div><div><span className="section-kicker">مسار مسؤول الأمن والسلامة</span><h3>مدرسة أكثر أمانًا</h3><p>نماذج وخطط للتفقد، الإخلاء، إدارة المخاطر، وتوثيق إجراءات الأمن والسلامة.</p><button className="outline-button" onClick={() => toast.info("سيتم تجهيز منتجات الأمن والسلامة قريبًا")}>استكشف المسار <ChevronLeft size={14} /></button></div></article><article className="support-card iso"><div className="support-icon"><ClipboardCheck size={27} /></div><div><span className="section-kicker">ملفات ISO</span><h3>معايير، جودة، واعتماد</h3><p>نماذج وملفات تنظيمية تساعد على توثيق إجراءات الجودة والاستعداد لمتطلبات المعايير والاعتماد.</p><button className="outline-button" onClick={() => openGroupView("category", "ملفات ISO")}>استكشف ملفات ISO <ChevronLeft size={14} /></button></div></article><article className="support-card self-evaluation"><div className="support-icon"><CalendarDays size={27} /></div><div><span className="section-kicker">مجمعات خاصة</span><h3>مجمع التقويم الذاتي</h3><p>مجمع شامل يساعد المدرسة على تنظيم ملفات التقويم الذاتي والمتابعة والتوثيق في مكان واحد.</p><button className="outline-button" onClick={() => openGroupView("category", "مجمعات خاصة")}>عرض المجمع <ChevronLeft size={14} /></button></div></article><article className="support-card guidance"><div className="support-icon"><Compass size={27} /></div><div><span className="section-kicker">مجمعات التوجيه</span><h3>مجمع سجلات التوجيه الطلابي</h3><p>مجموعة منظمة لدعم أعمال التوجيه والإرشاد الطلابي والمتابعة والتوثيق المدرسي.</p><button className="outline-button" onClick={() => openGroupView("category", "التوجيه الطلابي")}>عرض المجمع <ChevronLeft size={14} /></button></div></article><article className="support-card operations"><div className="support-icon"><ClipboardList size={27} /></div><div><span className="section-kicker">مجمعات الإدارة المدرسية</span><h3>الخطة التشغيلية ومتابعة التنفيذ</h3><p>مجمع عملي يجمع الخطة التشغيلية والبرامج ومؤشرات المتابعة وتوثيق نسب الإنجاز.</p><button className="outline-button" onClick={() => openGroupView("category", "مجمعات خاصة")}>عرض المجمع <ChevronLeft size={14} /></button></div></article></div></section>

        {(openGroup || search.trim()) && <section className="section products-section" id="products"><div className="section-heading product-heading"><div><span className="section-kicker">منتجات مختارة</span><h2>{openGroup ? <>{openGroup.value} <em>بجودة التميز.</em></> : <>نتائج البحث <em>عن «{search}».</em></>}</h2><button className="outline-button back-groups" onClick={closeGroupView}>عودة إلى المجمعات</button></div><div className="filter-pills"><button className={activeCategory === "الكل" ? "selected" : ""} onClick={() => setActiveCategory("الكل")}>الكل</button>{categories.map((category) => <button key={category.label} className={activeCategory === category.label ? "selected" : ""} onClick={() => setActiveCategory(category.label)}>{category.label}</button>)}</div></div><div className="product-tabs">{["الكل","المميزة","المجمعات","أقل من 50"].map((t) => <button key={t} className={tab === t ? "selected" : ""} onClick={() => setTab(t)}>{t === "المميزة" ? "الأكثر طلبًا" : t}</button>)}<button className={favoritesOnly ? "selected" : ""} onClick={() => setFavoritesOnly(!favoritesOnly)}><Heart size={14} /> المفضلة ({favorites.length})</button></div><div className="catalog-toolbar"><label className="catalog-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث: سجل، كشف، خطة، شاهد، اعتماد..." aria-label="البحث المتقدم في المنتجات" />{search && <button type="button" onClick={() => setSearch("")} aria-label="مسح البحث"><X size={16} /></button>}</label><label className="price-filter"><SlidersHorizontal size={16} /><span>السعر</span><select value={priceFilter} onChange={(event) => setPriceFilter(event.target.value as PriceFilter)} aria-label="تصفية المنتجات حسب السعر"><option value="all">كل الأسعار</option><option value="under50">أقل من 50 ر.س</option><option value="50to150">من 50 إلى 150 ر.س</option><option value="over150">أكثر من 150 ر.س</option></select></label><label className="price-filter"><span>الدور</span><select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as Role | "الكل")} aria-label="تصفية حسب الدور"><option value="الكل">كل الأدوار</option>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select></label><label className="price-filter"><span>المرحلة</span><select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} aria-label="تصفية حسب المرحلة">{STAGES.map((r) => <option key={r} value={r}>{r}</option>)}</select></label><label className="price-filter"><span>الصيغة</span><select value={formatFilter} onChange={(e) => setFormatFilter(e.target.value)} aria-label="تصفية حسب الصيغة"><option value="الكل">كل الصيغ</option><option value="Word + PDF">Word + PDF</option><option value="أداة تحليل">أداة تحليل</option></select></label><label className="price-filter"><span>الفرز</span><select value={sortKey} onChange={(e) => setSortKey(e.target.value as SortKey)} aria-label="فرز المنتجات"><option value="featured">الأكثر طلبًا</option><option value="priceAsc">السعر: من الأقل</option><option value="priceDesc">السعر: من الأعلى</option><option value="pages">عدد الصفحات</option><option value="title">الاسم</option></select></label><div className="catalog-result-count">عرض <strong>{filteredProducts.length}</strong> منتجًا</div><button className="reset-filters" type="button" onClick={() => { setSearch(""); setActiveCategory("الكل"); setPriceFilter("all"); setRoleFilter("الكل"); setStageFilter("كل المراحل"); setFormatFilter("الكل"); setTab("الكل"); setFavoritesOnly(false); }}><RotateCcw size={14} /> إعادة ضبط</button></div><div className="product-grid">{filteredProducts.map((product) => { const discount = activeDiscount(product.price, product.compareAtPrice, product.discountEndsAt); const fav = favorites.includes(product.id); return <article className="product-card" key={product.id}><div className="product-cover-wrap"><button className={`product-cover square ${product.tone}`} onClick={() => setPreview(product)} aria-label={`معاينة ${product.title}`}><span className="cover-label">{productTypeBadge(product)}</span><span className="cover-meta">التميز · ١٤٤٨ هـ</span><div className="cover-title"><strong>{product.title}</strong><small>{productTask(product)} · {productRole(product)}</small></div><span className="cover-watermark">التميز</span><small className="cover-footer-label"><Eye size={13} /> معاينة 3 صفحات بعلامة مائية</small></button><button className={`favorite-button ${fav ? "active" : ""}`} onClick={() => toggleFavorite(product.id)} aria-label={fav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}><Heart size={17} fill={fav ? "currentColor" : "none"} /></button>{product.comingSoon && <span className="coming-soon-badge">قريباً سيتم التحميل</span>}{discount && <span className="discount-badge">خصم {discount.percent}%{discount.endsAt ? ` حتى ${discount.endsAt}` : ""}</span>}</div><div className="product-info"><span className="product-category">{product.category} · {productTask(product)}</span><h3><a href={`/product/${product.id}`}>{product.title}</a></h3><div className="tag-row">{product.section && <span>{product.section}</span>}<span>{productRole(product)}</span><span>{product.stage ?? "كل المراحل"}</span><span>{product.year ?? "1448هـ"}</span>{product.recordsCount && <span>{product.recordsCount} سجلًا/مؤشرًا</span>}{product.powerpoint && <span>بوربوينت مصاحب</span>}</div><p className="benefit-line">{productBenefit(product)}</p><p>{product.description}</p>{getBundleLink(product) && <a className="bundle-link" href={getBundleLink(product)!}>ضمن المجمع الكامل <ChevronLeft size={12} /></a>}<div className="price-row"><strong className="price-now">{money(product.price)}</strong>{discount && <del className="price-was">{money(discount.compareAtPrice)}</del>}<small>شامل الضريبة</small></div><div className="product-card-actions"><button className="outline-button" onClick={() => setPreview(product)}>عرض سريع</button><button className="add-button" onClick={() => addToCart(product)}>أضف إلى السلة <Plus size={16} /></button></div></div></article>; })}</div>{filteredProducts.length === 0 && <div className="empty-state">لا توجد نتائج مطابقة للبحث الحالي.</div>}</section>}

        <section className="benefits-section" id="why"><div className="benefit-intro"><span className="section-kicker">اختيارك الأذكى</span><h2>نرتب التفاصيل،<br /><em>لتتفرغ للأهم.</em></h2><p>نؤمن أن السجل الجيد لا يختصر الوقت فقط، بل يمنحك وضوحًا واحترافية في كل خطوة.</p></div><div className="benefit-list"><div><span><ShieldCheck size={22} /></span><div><strong>جودة تليق بمدرستك</strong><p>نماذج عملية بتنسيق أنيق ومحتوى واضح.</p></div></div><div><span><PackageCheck size={22} /></span><div><strong>تسليم رقمي فوري</strong><p>استلم ملفاتك Word وPDF مباشرة بعد تأكيد الدفع.</p></div></div><div><span><Truck size={22} /></span><div><strong>تحديثات مستمرة</strong><p>نطوّر السجلات بما يواكب احتياج الميدان.</p></div></div></div><div className="benefit-quote"><Sparkles size={20} /><p>“التميز ليس في إنجاز العمل فقط، بل في طريقة إنجازه.”</p><small>— فلسفة التميز</small></div></section>

        <section className="section how-save" id="how-save"><div className="section-heading"><div><span className="section-kicker">بعد الشراء</span><h2>كيف أحفظ <em>الملفات؟</em></h2></div></div><ol className="how-steps"><li>ادفع عبر STC Pay برقم جوالك.</li><li>تصلك رسالة تأكيد وروابط Word وPDF على الجوال والبريد.</li><li>احفظ الملفات في جهازك وعدّل Word بهوية مدرستك.</li><li>ارجع إليها أي وقت من «ملفاتي المشتراة» بحسابك.</li></ol><div className="reviews-box"><strong>آراء العملاء</strong><p>لا تقييمات موثقة منشورة بعد؛ تظهر هنا تقييمات المشترين الموثقة بعد الشراء فقط.</p></div></section>
        <section className="section faq-section" id="faq"><div className="section-heading"><div><span className="section-kicker"><HelpCircle size={14} /> أسئلة شائعة</span><h2>قبل أن <em>تشتري.</em></h2></div></div><div className="faq-list">
        <details><summary>كيف أستلم الملف بعد الدفع؟</summary><p>بعد تأكيد دفع STC Pay تصلك رسالة تأكيد وروابط تنزيل ملفي Word وPDF على جوالك وبريدك، وتجدها أيضًا في «ملفاتي المشتراة» بحسابك.</p></details>
        <details><summary>هل أستطيع معاينة الملف قبل الشراء؟</summary><p>نعم، تعرض صفحة كل منتج أول 3 صفحات من PDF بعلامة مائية، دون كشف الملف الكامل.</p></details>
        <details><summary>ما طرق الدفع المتاحة؟</summary><p>الدفع عبر STC Pay فقط على رقم المتجر 0567054778، وهو رقم التواصل واتساب أيضًا.</p></details>
        <details><summary>هل الملفات قابلة للتعديل؟</summary><p>نعم، تستلم Word قابلًا للتعديل وPDF جاهزًا للطباعة.</p></details>
        <details><summary>ما منصات التحليل؟</summary><p>23 أداة لتحليل النتائج والتقويم الذاتي وخطط التحسين، مدمجة في الموقع بجوار الملفات الإدارية.</p></details>
        </div></section>

        <section className="newsletter"><div><span className="section-kicker">كن على اطلاع</span><h2>أفكار ونماذج جديدة<br /><em>تصلك أولًا.</em></h2></div><div className="newsletter-form"><input placeholder="أدخل بريدك الإلكتروني" type="email" /><button onClick={() => toast.success("تم تسجيل بريدك بنجاح")}>اشترك الآن <Send size={17} /></button><small>لا رسائل مزعجة. فقط كل ما يفيدك.</small></div></section>

        <section className="research-section" id="research"><div className="research-copy"><span className="section-kicker">خدمة إضافية من التميز</span><h2>تحتاج بحثًا مرتبًا؟<br /><em>ابدأ محادثة.</em></h2><p>اطلب إعداد بحث أو خطة أو تقرير بطريقة منظمة عبر محادثة داخلية، مع تحديد الموضوع والمرحلة الدراسية وعدد الصفحات والموعد المطلوب.</p><button className="primary-button" onClick={() => setResearchOpen(true)}>ابدأ طلب البحث <Send size={17} /></button></div><div className="research-card"><div className="research-card-head"><span><Sparkles size={16} /> مساعد التميز</span><i></i></div><div className="research-bubble assistant">مرحبًا، كيف أساعدك في إعداد بحثك اليوم؟</div><div className="research-bubble user">أحتاج بحثًا عن أساليب التواصل الداخلي في المدرسة.</div><div className="research-bubble assistant">ممتاز. سأحتاج المرحلة الدراسية، عدد الصفحات، والمراجع المطلوبة.</div><span className="research-watermark">التميز</span></div></section>
      </main>

      <footer className="site-footer"><div className="brand footer-brand"><span className="brand-mark"><FileText size={20} /></span><span><strong>التميز</strong><small>للسجلات المدرسية</small></span></div><p>سجلات مدرسية وإدارية ترفع جودة العمل.</p><div className="footer-links"><a href="#categories">التصنيفات</a><a href="#groups">المجمعات</a><a href="/analysis">منصة التحليل</a><button onClick={() => { window.location.href = "/admin"; }}>دخول الإدارة</button></div><div className="footer-trust"><span><ShieldCheck size={15} /> دفع آمن عبر STC Pay فقط</span><a href={STORE_WHATSAPP} target="_blank" rel="noreferrer"><MessageCircle size={15} /> واتساب وتواصل ودفع STC Pay: <bdi dir="ltr">{STORE_PHONE}</bdi></a><span><PackageCheck size={15} /> تسليم رقمي فوري Word + PDF</span><span><Eye size={15} /> معاينة 3 صفحات بعلامة مائية قبل الشراء</span></div><small>© 2025 التميز. جميع الحقوق محفوظة.</small></footer>

      <a className="whatsapp-float" href={STORE_WHATSAPP} target="_blank" rel="noreferrer" aria-label="تواصل واتساب مع متجر التميز"><MessageCircle size={24} /><span>واتساب</span></a>

      {preview && <div className="modal-backdrop quick-preview-backdrop" onClick={() => setPreview(null)}><div className="preview-modal preview-modal-fullscreen" role="dialog" aria-modal="true" aria-label={`عرض سريع: ${preview.title}`} onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setPreview(null)} aria-label="إغلاق العرض السريع"><X size={20} /></button><section className="quick-preview-document" aria-label="معاينة المستند بحجم النافذة"><div className="quick-preview-document-head"><div><span className="section-kicker">عرض سريع بحجم النافذة</span><h2>{preview.title}</h2></div><span><Eye size={16} /> أول 3 صفحات بعلامة مائية</span></div>{protectedPreview.data?.previewPageUrls?.length ? <PdfPreview urls={protectedPreview.data.previewPageUrls} /> : <div className="modal-preview-content" aria-live="polite">{protectedPreview.isLoading ? <div className="modal-preview-loading"><Loader2 className="spin" size={18} /> جارٍ تجهيز صفحات المعاينة...</div> : protectedPreview.data?.previewText ? <p className="modal-preview-text">{protectedPreview.data.previewText}</p> : <p className="modal-preview-empty">لا تتوفر معاينة لهذا الملف حاليًا. يمكنك الاستفسار من الإدارة قبل الشراء.</p>}</div>}</section><aside className="preview-body quick-preview-info"><span className="product-category">{preview.category}</span><h2>{preview.title}</h2><p>{preview.description}</p><div className="preview-detail"><span>عدد الصفحات <strong>{preview.pages}</strong></span><span>الصيغة <strong>Word + PDF</strong></span><span>السعر <strong>{money(preview.price)}</strong></span></div><div className="protected-note"><ShieldCheck size={17} /> المعاينة محمية بعلامة مائية ولا تتضمن الملف الكامل أو زر تحميل.</div><a className="outline-button quick-preview-product-link" href={`/product/${preview.id}#protected-preview`}>فتح صفحة المنتج والمعاينة بداخلها <Eye size={16} /></a><div className="similar-row"><strong>منتجات مشابهة</strong>{catalogProducts.filter((x) => x.id !== preview.id && x.category === preview.category).slice(0,3).map((x) => <button key={x.id} onClick={() => setPreview(x)}>{x.title} · {money(x.price)}</button>)}</div><button className="primary-button full-button" onClick={() => { addToCart(preview); setPreview(null); setCartOpen(true); }}>أضف إلى السلة <ShoppingBag size={17} /></button></aside></div></div>}

      {cartOpen && <div className="modal-backdrop" onClick={() => setCartOpen(false)}><aside className="cart-drawer" onClick={(e) => e.stopPropagation()}><div className="drawer-header"><div><span className="section-kicker">مراجعة الطلب</span><h2>سلة المشتريات</h2></div><button className="modal-close" onClick={() => setCartOpen(false)}><X size={20} /></button></div>{cart.length === 0 ? <div className="cart-empty"><ShoppingBag size={42} /><h3>السلة فارغة</h3><p>أضف سجلاتك المفضلة لتبدأ.</p><button className="primary-button" onClick={() => setCartOpen(false)}>تصفح المنتجات</button></div> : <><div className="cart-items">{cart.map((item) => <div className="cart-item" key={item.id}><div className={`mini-cover ${item.tone}`}><FileText size={18} /></div><div className="cart-item-info"><strong>{item.title}</strong><small>{money(item.price)}</small><div className="quantity"><button onClick={() => updateQuantity(item.id, -1)}><Minus size={13} /></button><b>{item.quantity}</b><button onClick={() => updateQuantity(item.id, 1)}><Plus size={13} /></button></div></div><button className="delete-button" onClick={() => removeItem(item.id)} aria-label="حذف"><Trash2 size={16} /></button></div>)}</div><div className="cart-suggested"><strong>قد يعجبك أيضًا</strong>{suggested.map((x) => <div key={x.id}><span>{x.title}</span><button onClick={() => addToCart(x)}>أضف · {money(x.price)}</button></div>)}</div><div className="coupon-row"><input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="كود الخصم" aria-label="كود الخصم" /><button onClick={() => { if (coupon.trim().toUpperCase() === "TAMAYYUZ10") { setCouponApplied(true); toast.success("تم تطبيق خصم 10%"); } else toast.error("كود الخصم غير صحيح"); }}>تطبيق</button></div><div className="cart-summary"><div><span>الإجمالي</span><strong>{money(subtotal)}</strong></div>{discountAmount > 0 && <div><span>خصم الكوبون</span><strong>-{money(discountAmount)}</strong></div>}<div><span>المستحق</span><strong>{money(total)}</strong></div><small>تُرسل ملفات Word وPDF إلى جوالك وبريدك بعد تأكيد الدفع.</small><button className="primary-button full-button" onClick={() => { setCartOpen(false); setCheckoutOpen(true); }}>متابعة الدفع <ArrowLeft size={17} /></button></div></>}</aside></div>}

      {checkoutOpen && <div className="modal-backdrop" onClick={() => setCheckoutOpen(false)}><div className="checkout-modal" onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setCheckoutOpen(false)}><X size={20} /></button><div className="checkout-header"><span className="section-kicker">الخطوة الأخيرة</span><h2>أكمل طلبك بأمان</h2><p>بعد تأكيد دفع STC Pay، تصلك ملفات Word وPDF على جوالك وبريدك الإلكتروني.</p></div><div className="checkout-progress"><span className="done"><Check size={14} /></span><i></i><span className="current">2</span><i></i><span>3</span></div><form onSubmit={(e) => { e.preventDefault(); const formData = new FormData(e.currentTarget); orderCreate.mutate({ customerName: String(formData.get("customerName") || ""), customerPhone: String(formData.get("customerPhone") || ""), customerEmail: String(formData.get("customerEmail") || ""), totalAmount: Math.round(total * 100), items: cart.map((item) => ({ productId: item.id, productTitle: item.title, unitAmount: Math.round(item.price * 100), quantity: item.quantity })) }); }}><label>الاسم الكامل<input name="customerName" required placeholder="اكتب اسمك" /></label><label>رقم الجوال<input name="customerPhone" required type="tel" placeholder="05xxxxxxxx" /></label><label>البريد الإلكتروني<input name="customerEmail" required type="email" placeholder="name@example.com" /></label><div className="payment-summary"><span>المبلغ المستحق</span><strong>{money(total)}</strong></div><button className="primary-button full-button" type="submit" disabled={orderCreate.isPending}>{orderCreate.isPending ? "جارٍ حفظ الطلب…" : "الدفع عبر STC Pay"} <ShieldCheck size={17} /></button><small className="secure-text">الدفع عبر STC Pay على رقم المتجر 0567054778 · للتواصل واتساب على الرقم نفسه · سيصلك رمز تحقق على جوالك</small></form></div></div>}

      {researchOpen && <div className="modal-backdrop" onClick={() => setResearchOpen(false)}><div className="research-modal" onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setResearchOpen(false)}><X size={20} /></button><div className="research-modal-head"><span className="admin-icon"><Sparkles size={20} /></span><div><span className="section-kicker">محادثة التميز</span><h2>اطلب إعداد بحث</h2></div></div><p>اكتب تفاصيل طلبك، وسيتم تحويله إلى خدمة إعداد بحث للمراجعة والتسعير قبل التنفيذ.</p><div className="research-prompts"><button onClick={() => toast.info("اكتب عنوان البحث والمرحلة الدراسية")}>بحث تربوي</button><button onClick={() => toast.info("اكتب عدد الصفحات والمراجع المطلوبة")}>خطة أو تقرير</button><button onClick={() => toast.info("اكتب الموضوع والموعد المطلوب")}>بحث مخصص</button></div><div className="research-live-chat">{researchMessages.length === 0 ? <div className="research-live-empty">ابدأ بكتابة موضوع البحث، وسيساعدك المساعد في ترتيب الفكرة والمتطلبات.</div> : researchMessages.map((message, index) => <div key={index} className={`research-live-message ${message.role}`}>{message.content}</div>)}{researchChat.isPending && <div className="research-live-message assistant">جاري ترتيب الأفكار…</div>}</div><div className="research-composer"><textarea value={researchDraft} onChange={(e) => setResearchDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendResearchMessage(); } }} placeholder="اكتب موضوع البحث والتفاصيل المطلوبة..."></textarea><button type="button" onClick={sendResearchMessage} disabled={!researchDraft.trim() || researchChat.isPending}><Send size={16} /></button></div><div className="research-fields"><label>المرحلة الدراسية<select defaultValue=""><option value="" disabled>اختر المرحلة</option><option>ابتدائي</option><option>متوسط</option><option>ثانوي</option><option>تعليم عام</option></select></label><label>عدد الصفحات<select defaultValue=""><option value="" disabled>اختر العدد</option><option>5 صفحات</option><option>10 صفحات</option><option>15 صفحة</option><option>20 صفحة فأكثر</option></select></label></div><label className="research-email">المراجع المطلوبة<input placeholder="مثال: مراجع عربية، دراسات حديثة، مصادر رسمية" /></label><label className="research-email">بريد التواصل<input type="email" required placeholder="name@example.com" /></label><button className="primary-button full-button" onClick={() => { setResearchSent(true); toast.success("تم استلام طلب البحث مبدئيًا"); }}>{researchSent ? "تم استلام الطلب" : "إرسال طلب البحث"} <Send size={17} /></button><small className="secure-text">سيتم التواصل لتأكيد النطاق والسعر قبل بدء الإعداد.</small></div></div>}

      {customOpen && <div className="modal-backdrop" onClick={() => setCustomOpen(false)}><div className="checkout-modal" onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setCustomOpen(false)}><X size={20} /></button><div className="checkout-header"><span className="section-kicker">خدمة خاصة</span><h2>اطلب ملفًا مخصصًا</h2><p>صِف الملف الذي تحتاجه وسنتواصل لتأكيد النطاق والسعر قبل التنفيذ.</p></div><form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); try { const cur = JSON.parse(localStorage.getItem("altamayyuz-custom-requests") || "[]"); cur.push(Object.fromEntries(fd.entries())); localStorage.setItem("altamayyuz-custom-requests", JSON.stringify(cur)); } catch {} setCustomOpen(false); toast.success("تم استلام طلب الملف المخصص، سنتواصل معك"); }}><label>الاسم<input name="name" required /></label><label>رقم الجوال<input name="phone" required type="tel" placeholder="05xxxxxxxx" /></label><label>البريد الإلكتروني<input name="email" type="email" /></label><label>المرحلة<select name="stage"><option>ابتدائي</option><option>متوسط</option><option>ثانوي</option><option>كل المراحل</option></select></label><label>وصف الملف المطلوب<textarea name="description" required placeholder="مثال: سجل وعي فكري للمتوسط بخطة فصلية وتقارير" /></label><button className="primary-button full-button" type="submit">إرسال الطلب <Send size={16} /></button></form></div></div>}
      {adminOpen && <div className="modal-backdrop" onClick={() => setAdminOpen(false)}><div className="admin-modal" onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setAdminOpen(false)}><X size={20} /></button><div className="admin-top"><span className="admin-icon"><LayoutDashboard size={22} /></span><div><span className="section-kicker">مساحة المسؤول</span><h2>لوحة تحكم التميز</h2></div></div><p>هذه الواجهة مخصصة لإدارة المنتجات والطلبات الواردة. سجّل الدخول للوصول إلى لوحة الإدارة الكاملة.</p><div className="admin-cards"><div><strong>{catalogProducts.length}</strong><span>منتجات نشطة</span></div><div><strong>0</strong><span>طلبات جديدة</span></div><div><strong>4</strong><span>تصنيفات</span></div></div><button className="primary-button full-button" onClick={() => { window.location.href = "/admin"; }}>تسجيل الدخول للإدارة</button></div></div>}
    </div>
  );
}
