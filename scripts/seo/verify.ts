import { existsSync, readFileSync, readdirSync, statSync } from "fs";
import { join, relative, resolve, sep } from "path";

export interface SeoIssue {
  file: string;
  message: string;
}

const DEFAULT_SITE_URL = "https://shows.wtf";
const FUNCTION_ROUTES = new Set(["/calendar.ics"]);

function walkHtml(root: string, dir = root): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      out.push(...walkHtml(root, path));
    } else if (path.endsWith(".html")) {
      out.push(path);
    }
  }
  return out;
}

function relPath(root: string, path: string): string {
  return relative(root, path).split(sep).join("/");
}

function resolveTarget(root: string, pathname: string): string | null {
  if (FUNCTION_ROUTES.has(pathname)) return null;
  if (pathname.startsWith("//")) return null;

  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    decoded = pathname;
  }

  const rootAbs = resolve(root);
  let target = resolve(rootAbs, "." + decoded);
  if (target !== rootAbs && !target.startsWith(rootAbs + sep)) return null;

  if (decoded === "/") return join(rootAbs, "index.html");
  if (decoded.endsWith("/")) return join(target, "index.html");
  if (existsSync(target) && statSync(target).isDirectory()) {
    return join(target, "index.html");
  }
  return target;
}

function expectedCanonical(siteUrl: string, rel: string): string {
  if (rel === "index.html") return `${siteUrl}/`;
  return `${siteUrl}/${rel.replace(/index\.html$/, "")}`;
}

export function verifySeoOutput(
  outputDir: string,
  siteUrl = DEFAULT_SITE_URL,
): SeoIssue[] {
  const issues: SeoIssue[] = [];

  if (!existsSync(join(outputDir, "404.html"))) {
    issues.push({
      file: "404.html",
      message: "missing top-level 404.html (Cloudflare Pages would soft-404 to index.html)",
    });
  }

  const htmlFiles = walkHtml(outputDir);
  for (const path of htmlFiles) {
    const rel = relPath(outputDir, path);
    const content = readFileSync(path, "utf-8");
    const isNoindex = /<meta\s+name=["']robots["']\s+content=["'][^"']*noindex/i.test(content);

    if (!isNoindex) {
      const canonicals = [
        ...content.matchAll(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/gi),
      ].map((m) => m[1]);
      if (canonicals.length !== 1) {
        issues.push({
          file: rel,
          message: `expected 1 canonical tag, found ${canonicals.length}`,
        });
      } else if (canonicals[0] !== expectedCanonical(siteUrl, rel)) {
        issues.push({
          file: rel,
          message: `canonical "${canonicals[0]}" does not match page URL "${expectedCanonical(siteUrl, rel)}"`,
        });
      }
    }

    for (const match of content.matchAll(/href=["'](\/[^"']*)["']/gi)) {
      const href = match[1].replace(/&amp;/g, "&");
      const pathname = href.split("#")[0].split("?")[0];
      const target = resolveTarget(outputDir, pathname);
      if (target !== null && !existsSync(target)) {
        issues.push({
          file: rel,
          message: `broken internal link "${href}"`,
        });
      }
    }
  }

  const sitemapPath = join(outputDir, "sitemap.xml");
  if (!existsSync(sitemapPath)) {
    issues.push({ file: "sitemap.xml", message: "missing sitemap.xml" });
    return issues;
  }

  const sitemap = readFileSync(sitemapPath, "utf-8");
  for (const match of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const loc = match[1];
    let url: URL;
    try {
      url = new URL(loc);
    } catch {
      issues.push({ file: "sitemap.xml", message: `invalid URL "${loc}"` });
      continue;
    }
    if (url.origin !== siteUrl) {
      issues.push({
        file: "sitemap.xml",
        message: `unexpected origin in "${loc}" (expected ${siteUrl})`,
      });
      continue;
    }
    const target = resolveTarget(outputDir, url.pathname);
    if (target !== null && !existsSync(target)) {
      issues.push({
        file: "sitemap.xml",
        message: `sitemap URL has no target file: ${loc}`,
      });
    }
  }

  return issues;
}
