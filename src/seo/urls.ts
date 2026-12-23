import { LOCALES, type Locale } from "../i18n/config";

export interface AlternateLink {
  hreflang: string;
  href: string;
}

export function normalizeBase(base: string): string {
  const segments = base.split("/").filter(Boolean);
  return segments.length > 0 ? `/${segments.join("/")}/` : "/";
}

export function sitePathname(base: string, pathname: string): string {
  const normalizedBase = normalizeBase(base);
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (normalizedBase === "/" || path.startsWith(normalizedBase)) return path;
  if (path === normalizedBase.slice(0, -1)) return normalizedBase;
  return `${normalizedBase}${path.replace(/^\/+/, "")}`;
}

export function absoluteUrl(
  site: URL | string,
  base: string,
  pathname: string,
  locale?: Locale,
): string {
  const url = new URL(sitePathname(base, pathname), site);
  url.hash = "";
  if (locale && locale !== "en") url.searchParams.set("lang", locale);
  else url.search = "";
  return url.href;
}

export function alternateLinks(
  site: URL | string,
  base: string,
  pathname: string,
): AlternateLink[] {
  return [
    ...LOCALES.map((locale) => ({
      hreflang: locale,
      href: absoluteUrl(site, base, pathname, locale),
    })),
    { hreflang: "x-default", href: absoluteUrl(site, base, pathname) },
  ];
}

export function socialImagePath(cityId?: string): string {
  if (!cityId) return "og/default.png";
  const cityPath = cityId.split("/").map(encodeURIComponent).join("/");
  return `og/city/${cityPath}.png`;
}

export function robotsForPath(base: string, pathname: string): string {
  const path = sitePathname(base, pathname);
  const emptyCity = `${normalizeBase(base)}empty-city/`;
  return path.startsWith(emptyCity) ? "noindex, follow" : "index, follow";
}
