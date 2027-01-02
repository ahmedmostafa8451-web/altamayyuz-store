import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { createOrder, getOrderItems, listOrders, listCustomerPurchases, getCustomerDownload, getProductFile, listProductFiles, upsertProductFile, listProductTitles, renameProduct, listProductOverrides, updateProductOverride, deleteProductFiles, createProduct } from "./db";
import { storageDelete, storageGetSignedUrl, storagePut } from "./storage";
import { MAX_UPLOAD_BYTES, toProtectedPreview, validateWordUpload } from "./productFilesValidation";
import { invokeLLM } from "./_core/llm";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import * as mammoth from "mammoth";
import { createStcPayPayment, paymentConfigured } from "./commerce";
import { convertWordToPdf, pdfNameFor } from "./convertWord";
import { listAnnouncements, saveAnnouncements } from "./announcements";
import { PDFDocument } from "pdf-lib";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  orders: router({
    mine: protectedProcedure.query(({ ctx }) => listCustomerPurchases(ctx.user.email ?? "")),
    create: publicProcedure
      .input(z.object({
        customerName: z.string().min(2).max(160),
        customerPhone: z.string().min(8).max(32),
        customerEmail: z.string().email(),
        totalAmount: z.number().int().positive(),
        items: z.array(z.object({ productId: z.number().int(), productTitle: z.string().min(1).max(255), unitAmount: z.number().int().positive(), quantity: z.number().int().positive() })).min(1),
      }))
      .mutation(async ({ input }) => {
        const { orderId } = await createOrder({ customerName: input.customerName, customerPhone: input.customerPhone, customerEmail: input.customerEmail, totalAmount: input.totalAmount, status: "pending", paymentProvider: "stcpay" }, input.items.map((item) => ({ ...item, orderId: 0 })));
        const payment = await createStcPayPayment({ orderId, amountHalalas: input.totalAmount, customerPhone: input.customerPhone, description: `متجر التميز - طلب ${orderId}` });
        return { orderId, payment };
      }),
    list: protectedProcedure.query(({ ctx }) => {
      if (ctx.user.role !== "admin") throw new Error("Admin access required");
      return listOrders();
    }),
    items: protectedProcedure.input(z.object({ orderId: z.number().int().positive() })).query(({ ctx, input }) => {
      if (ctx.user.role !== "admin") throw new Error("Admin access required");
      return getOrderItems(input.orderId);
    }),
  }),

  products: router({
    overrides: publicProcedure.query(() => listProductOverrides()),
    update: adminProcedure
      .input(z.object({
        productId: z.number().int().positive(),
        title: z.string().trim().min(2).max(255).optional(),
        price: z.number().positive().max(100000).optional(),
        compareAtPrice: z.number().positive().max(100000).nullable().optional(),
        description: z.string().trim().min(2).max(2000).optional(),
        category: z.string().trim().min(2).max(120).optional(),
        visible: z.boolean().optional(),
        discountEndsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
      }))
      .mutation(({ input }) => {
        if (input.price !== undefined && input.compareAtPrice != null && input.compareAtPrice <= input.price) throw new Error("السعر قبل الخصم يجب أن يكون أكبر من سعر البيع");
        const { productId, ...patch } = input;
        return updateProductOverride(productId, patch);
      }),
    create: adminProcedure
      .input(z.object({
        title: z.string().trim().min(2).max(255),
        section: z.enum(["بنين", "بنات"]),
        role: z.string().trim().min(2).max(120),
        price: z.number().positive().max(100000),
        compareAtPrice: z.number().positive().max(100000).nullable().optional(),
        description: z.string().trim().min(2).max(2000),
        visible: z.boolean().optional(),
        discountEndsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
      }))
      .mutation(({ input }) => {
        if (input.compareAtPrice != null && input.compareAtPrice <= input.price) throw new Error("السعر قبل الخصم يجب أن يكون أكبر من سعر البيع");
        return createProduct(input);
      }),
    titles: publicProcedure.query(() => listProductTitles()),
    rename: adminProcedure
      .input(z.object({ productId: z.number().int().positive(), title: z.string().trim().min(2).max(255) }))
      .mutation(({ input }) => renameProduct(input.productId, input.title)),
  }),

  files: router({
    upload: adminProcedure
      .input(z.object({
        productId: z.number().int().positive(),
        fileName: z.string().regex(/^[^/\\\\]+\.(docx?|pdf)$/i),
        mimeType: z.enum(["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/msword", "application/pdf"]),
        base64: z.string().min(100).max(56_000_000),
        previewText: z.string().max(4000).optional(),
        replace: z.boolean().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const raw = input.base64.replace(/^data:[^;]+;base64,/, "");
        const data = Buffer.from(raw, "base64");
        const kind = input.mimeType === "application/pdf" ? "pdf" as const : "word" as const;
        if (kind === "word") validateWordUpload(input.fileName, input.mimeType, data.length);
        else if (!input.fileName.toLowerCase().endsWith(".pdf") || data.length <= 0 || data.length > MAX_UPLOAD_BYTES || data.subarray(0, 4).toString() !== "%PDF") throw new Error("ملف PDF غير صالح أو أكبر من 40 ميجابايت");
        let derivedPreview = input.previewText?.trim() || "";
        if (!derivedPreview && input.fileName.toLowerCase().endsWith(".docx")) {
          try {
            const extracted = await mammoth.extractRawText({ buffer: data });
            derivedPreview = extracted.value.replace(/\\s+/g, " ").trim().slice(0, 1200);
          } catch {
            derivedPreview = "";
          }
        }
        // One upload only: a Word file is converted to PDF automatically on
        // the server, so the preview shows the document in its own layout
        // and the buyer receives Word + PDF without a second upload.
        let convertedPdf: Buffer | null = null;
        if (kind === "word") convertedPdf = await convertWordToPdf(input.fileName, data);
        // The page count shown on the cover/product page is the uploaded
        // file's real count, read from the converted (or uploaded) PDF.
        const pdfBytes = convertedPdf ?? data;
        const pageCount = (await PDFDocument.load(pdfBytes, { ignoreEncryption: true })).getPageCount();
        if (!pageCount) throw new Error("تعذر قراءة صفحات الملف بعد التحويل");
        const existingFiles = input.replace ? await listProductFiles().then((rows) => rows.filter((row: any) => row.productId === input.productId)) : [];
        const stored = await storagePut(`product-files/${input.productId}/${input.fileName}`, data, input.mimeType);
        const file = await upsertProductFile({
          productId: input.productId,
          kind,
          fileName: input.fileName,
          fileKey: stored.key,
          mimeType: input.mimeType,
          fileSize: data.length,
          status: "ready",
          previewText: derivedPreview || `معاينة محمية لملف ${input.fileName.replace(/\\.docx?$/i, "")}.`,
        });
        let pdfFileName: string | undefined;
        if (convertedPdf) {
          pdfFileName = pdfNameFor(input.fileName);
          const storedPdf = await storagePut(`product-files/${input.productId}/${pdfFileName}`, convertedPdf, "application/pdf");
          await upsertProductFile({
            productId: input.productId,
            kind: "pdf",
            fileName: pdfFileName,
            fileKey: storedPdf.key,
            mimeType: "application/pdf",
            fileSize: convertedPdf.length,
            status: "ready",
            previewText: derivedPreview || `معاينة محمية لملف ${input.fileName.replace(/\.docx?$/i, "")}.`,
          });
        }
        if (input.replace) {
          const keepKinds = new Set([kind, ...(convertedPdf ? ["pdf" as const] : [])]);
          for (const old of existingFiles) {
            if (!keepKinds.has(old.kind)) await deleteProductFiles(input.productId, old.kind);
            if (old.fileKey && old.fileKey !== stored.key) await storageDelete(old.fileKey).catch(() => undefined);
          }
        }
        await updateProductOverride(input.productId, { pages: pageCount });
        return { id: file?.id, productId: input.productId, fileName: input.fileName, fileSize: data.length, convertedToPdf: Boolean(convertedPdf), pdfFileName, pageCount, uploadedBy: ctx.user.id };
      }),
    list: adminProcedure.query(() => listProductFiles()),
    delete: adminProcedure
      .input(z.object({ productId: z.number().int().positive(), kind: z.enum(["word", "pdf"]).optional() }))
      .mutation(async ({ input }) => {
        const deleted = await deleteProductFiles(input.productId, input.kind);
        if (!input.kind) await updateProductOverride(input.productId, { pages: null });
        await Promise.all(deleted.map((row: any) => row.fileKey ? storageDelete(row.fileKey).catch(() => undefined) : undefined));
        return { productId: input.productId, deleted: deleted.length };
      }),
    preview: publicProcedure
      .input(z.object({ productId: z.number().int().positive() }))
      .query(async ({ input }) => {
        const [word, pdf] = await Promise.all([getProductFile(input.productId, "word"), getProductFile(input.productId, "pdf")]);
        const file = word ?? pdf;
        if (!file) return null;
        // Version the page URLs by the stored PDF so re-uploading a file
        // never serves stale cached preview pages in the buyer's browser.
        const version = pdf ? encodeURIComponent(`${pdf.fileSize ?? ""}-${pdf.updatedAt ?? ""}`) : "";
        const override = (await listProductOverrides()).find((row) => row.productId === input.productId);
        return { ...toProtectedPreview(file), pageCount: override?.pages ?? null, hasPdfPreview: Boolean(pdf), previewPageUrls: pdf ? [1, 2, 3].map((page) => `/api/preview/${input.productId}/page/${page}.png?v=${version}`) : [] };
      }),
    download: protectedProcedure
      .input(z.object({ orderId: z.number().int().positive(), productId: z.number().int().positive(), kind: z.enum(["word", "pdf"]).default("word") }))
      .query(async ({ ctx, input }) => {
        const file = await getCustomerDownload(ctx.user.email ?? "", input.orderId, input.productId, input.kind);
        if (!file) throw new TRPCError({ code: "FORBIDDEN", message: "الملف متاح فقط بعد تأكيد الدفع" });
        const url = await storageGetSignedUrl(file.fileKey);
        return { url, fileName: file.fileName, mimeType: file.mimeType };
      }),
  }),

  announcements: router({
    list: publicProcedure.query(() => listAnnouncements()),
    save: adminProcedure.input(z.array(z.object({ id: z.string().min(1).max(80), title: z.string().trim().min(2).max(160), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), kind: z.string().trim().min(2).max(60), note: z.string().trim().max(160).optional() })).max(60)).mutation(({ input }) => saveAnnouncements(input)),
  }),

  payments: router({
    status: publicProcedure.query(() => ({ provider: "stcpay", configured: paymentConfigured() })),
  }),

  research: router({
    chat: publicProcedure
      .input(z.object({
        messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(6000) })).min(1).max(20),
        stage: z.string().max(80).optional(),
        pages: z.string().max(40).optional(),
        references: z.string().max(500).optional(),
      }))
      .mutation(async ({ input }) => {
        const context = [
          input.stage ? `المرحلة الدراسية: ${input.stage}` : "",
          input.pages ? `عدد الصفحات: ${input.pages}` : "",
          input.references ? `المراجع المطلوبة: ${input.references}` : "",
        ].filter(Boolean).join("\n");
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: "أنت مساعد التميز لإعداد الأبحاث التربوية باللغة العربية. ساعد المستخدم على تحديد عنوان البحث، الأهداف، المحاور، المنهج المقترح، والمراجع المناسبة. لا تدّعِ تنفيذ بحث نهائي أو توثيق مراجع لم تتحقق منها. اسأل سؤالًا توضيحيًا واحدًا عند نقص المعلومات، واكتب بإيجاز مهني. هذه المحادثة طلب أولي وليست اعتمادًا أكاديميًا نهائيًا.",
            },
            ...(context ? [{ role: "system" as const, content: context }] : []),
            ...input.messages,
          ],
        });
        const content = response.choices?.[0]?.message?.content;
        return { content: typeof content === "string" ? content : "أحتاج إلى تفاصيل إضافية عن موضوع البحث لأساعدك بصورة أدق." };
      }),
  }),
});

export type AppRouter = typeof appRouter;
