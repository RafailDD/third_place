export const LOCALES = ["en", "fr", "es", "de", "it", "pt", "el"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE = "en" satisfies Locale;
export const LOCALE_STORAGE_KEY = "third-places:locale";

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
  el: "Ελληνικά",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && LOCALES.includes(value as Locale);
}

export function detectLocale(search: string, stored?: string | null, browser?: string): Locale {
  const requested = new URLSearchParams(search).get("lang");
  if (isLocale(requested)) return requested;
  if (isLocale(stored)) return stored;
  const browserCode = browser?.toLowerCase().split("-")[0];
  return isLocale(browserCode) ? browserCode : DEFAULT_LOCALE;
}

export function localizedUrl(url: URL, locale: Locale): string {
  const localized = new URL(url);
  if (locale === DEFAULT_LOCALE) localized.searchParams.delete("lang");
  else localized.searchParams.set("lang", locale);
  return `${localized.pathname}${localized.search}${localized.hash}`;
}
