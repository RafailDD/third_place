import { absoluteUrl, alternateLinks, normalizeBase } from "./urls";

export interface SitemapEntry {
  pathname: string;
}

export function sitemapXml(site: URL | string, base: string, entries: SitemapEntry[]): string {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ];
  for (const entry of entries) {
    lines.push("  <url>");
    lines.push(`    <loc>${escapeXml(absoluteUrl(site, base, entry.pathname))}</loc>`);
    for (const alternate of alternateLinks(site, base, entry.pathname)) {
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="${alternate.hreflang}" href="${escapeXml(alternate.href)}" />`,
      );
    }
    lines.push("  </url>");
  }
  lines.push("</urlset>", "");
  return lines.join("\n");
}

export function robotsTxt(site: URL | string, base: string): string {
  const normalizedBase = normalizeBase(base);
  return [
    "User-agent: *",
    `Allow: ${normalizedBase}`,
    `Disallow: ${normalizedBase}empty-city/`,
    "",
    `Sitemap: ${absoluteUrl(site, base, "sitemap.xml")}`,
    "",
  ].join("\n");
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
