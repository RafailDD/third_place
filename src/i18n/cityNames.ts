import type { Locale } from "./config";

export type CityNameMap = Record<string, Partial<Record<Locale, string>>>;

let names: CityNameMap = {};
let loading: Promise<void> | undefined;

export async function loadCityNames(locale: Locale): Promise<void> {
  if (locale === "en") return;
  if (!loading) {
    loading = import("./city-names.json").then((module) => {
      names = module.default as CityNameMap;
    });
  }
  await loading;
}

export function localizedCityName(id: string, fallback: string, locale: Locale): string {
  if (locale === "en") return fallback;
  return names[id]?.[locale] ?? fallback;
}

export function setCityNames(value: CityNameMap): void {
  names = value;
}
