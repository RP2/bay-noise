import { describe, it, expect } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "fs";
import { join, dirname } from "path";
import { tmpdir } from "os";
import { verifySeoOutput } from "./verify.js";

function write(root: string, rel: string, content: string): void {
  const path = join(root, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function html(canonical: string | null, links: string[] = [], noindex = false): string {
  const canonicalTag = canonical ? `<link rel="canonical" href="${canonical}">` : "";
  const robots = noindex ? `<meta name="robots" content="noindex">` : "";
  return `<!doctype html><html><head>${robots}${canonicalTag}</head><body>${links.map((l) => `<a href="${l}">x</a>`).join("")}</body></html>`;
}

function sitemap(locs: string[]): string {
  return `<?xml version="1.0"?><urlset>${locs.map((l) => `<url><loc>${l}</loc></url>`).join("")}</urlset>`;
}

function goodFixture(root: string): void {
  write(root, "index.html", html("https://shows.wtf/", ["/venue/foo/"]));
  write(root, "404.html", html(null, ["/"], true));
  write(root, "venue/foo/index.html", html("https://shows.wtf/venue/foo/", ["/artist/bar/"]));
  write(root, "artist/bar/index.html", html("https://shows.wtf/artist/bar/"));
  write(
    root,
    "sitemap.xml",
    sitemap([
      "https://shows.wtf/",
      "https://shows.wtf/venue/foo/",
      "https://shows.wtf/artist/bar/",
    ]),
  );
}

function runWithFixture(mutate: (root: string) => void): ReturnType<typeof verifySeoOutput> {
  const root = mkdtempSync(join(tmpdir(), "seo-verify-"));
  try {
    goodFixture(root);
    mutate(root);
    return verifySeoOutput(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("verifySeoOutput", () => {
  it("accepts a valid output tree", () => {
    expect(runWithFixture(() => {})).toEqual([]);
  });

  it("reports a broken internal link", () => {
    const issues = runWithFixture((root) => {
      write(root, "venue/foo/index.html", html("https://shows.wtf/venue/foo/", ["/artist/missing/"]));
    });
    expect(issues.some((i) => i.message.includes("/artist/missing/"))).toBe(true);
  });

  it("reports a missing canonical tag", () => {
    const issues = runWithFixture((root) => {
      write(root, "venue/foo/index.html", html(null));
    });
    expect(issues.some((i) => i.message.includes("canonical"))).toBe(true);
  });

  it("reports a canonical URL that does not match the page path", () => {
    const issues = runWithFixture((root) => {
      write(root, "venue/foo/index.html", html("https://shows.wtf/venue/other/"));
    });
    expect(issues.some((i) => i.message.includes("canonical"))).toBe(true);
  });

  it("reports a sitemap URL with no matching file", () => {
    const issues = runWithFixture((root) => {
      write(
        root,
        "sitemap.xml",
        sitemap(["https://shows.wtf/", "https://shows.wtf/venue/missing/"]),
      );
    });
    expect(issues.some((i) => i.message.includes("/venue/missing/"))).toBe(true);
  });

  it("requires a top-level 404.html", () => {
    const issues = runWithFixture((root) => {
      rmSync(join(root, "404.html"));
    });
    expect(issues.some((i) => i.message.includes("404.html"))).toBe(true);
  });
});
