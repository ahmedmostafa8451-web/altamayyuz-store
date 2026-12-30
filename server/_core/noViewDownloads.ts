import type { Express, NextFunction, Request, Response } from "express";

/**
 * View links must never turn into file downloads.
 *
 * Product previews are watermarked page images shown inside the page, and
 * every public link is a page/anchor link. Direct storage links and direct
 * document/archive links are therefore closed: opening or sharing such a
 * link returns 404 instead of downloading a file. The only downloads left
 * are explicit actions the user deliberately presses (a paid buyer's
 * delivery and the analysis report-export buttons), never a view link.
 */
const BLOCKED_PREFIXES = ["/manus-storage", "/api/local-storage"];
const BLOCKED_EXTENSIONS =
  /\.(?:pdf|docx?|xlsx?|pptx?|odt|ods|odp|rtf|csv|txt|json|zip|rar|7z|tar|gz)$/i;

export function isBlockedViewDownloadPath(pathname: string): boolean {
  let path = pathname;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    // Keep the raw path; the checks below still apply.
  }
  path = path.toLowerCase();
  if (BLOCKED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return true;
  }
  return BLOCKED_EXTENSIONS.test(path);
}

export function registerNoViewDownloadGuard(app: Express) {
  app.use((req: Request, res: Response, next: NextFunction) => {
    if ((req.method === "GET" || req.method === "HEAD") && isBlockedViewDownloadPath(req.path)) {
      res.setHeader("Content-Disposition", "inline");
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.status(404).json({ error: "لا تتوفر ملفات للتنزيل من روابط العرض" });
    }
    return next();
  });
}
