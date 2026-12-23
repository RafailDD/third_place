import { DEFAULT_LOCALE, type Locale } from "./config";
import { messages } from "./messages";
import { landingSourceKeys } from "./landing";
import { sourceKeys } from "./sourceKeys";

const patterns: { regex: RegExp; key: string }[] = [
  { regex: /^(?<count>\d+) links$/, key: "count.links" },
  { regex: /^(?<count>\d+) places$/, key: "count.places" },
  { regex: /^Links \((?<count>\d+)\)$/, key: "links.heading" },
  { regex: /^(?<shown>\d+) of (?<total>\d+)$/, key: "places.count" },
  { regex: /^(?<count>\d+) places? shown\.$/, key: "places.shown" },
  { regex: /^(?<links>\d+) links · (?<places>\d+) places$/, key: "map.meta" },
  { regex: /^(?<cc>[A-Z]{2}) · (?<km>\d+) km away$/, key: "empty.away" },
  {
    regex:
      /^No places added for (?<city>.+) yet — check the links for event agendas and community platforms\.$/,
    key: "places.emptyCity",
  },
  { regex: /^Mini map showing (?<city>.+)$/, key: "city.miniMap" },
  {
    regex: /^Third places and local event agendas in (?<city>.+)\.$/,
    key: "meta.cityDescription",
  },
  { regex: /^Comparing (?<count>\d+) cities\.$/, key: "compare.status" },
];

export function normalizeSource(source: string): string {
  return source.trim().replace(/\s+/g, " ");
}

function interpolate(template: string, groups: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => groups[key] ?? match);
}

export function translateText(source: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return source;
  const normalized = normalizeSource(source);
  if (!normalized) return source;
  const dictionary = messages[locale] as Record<string, string>;
  const exactKey = sourceKeys[normalized] ?? landingSourceKeys[normalized];
  if (exactKey) return dictionary[exactKey] ?? source;
  for (const { regex, key } of patterns) {
    const match = regex.exec(normalized);
    if (match?.groups) {
      const template = dictionary[key];
      if (template) return interpolate(template, match.groups);
    }
  }
  return source;
}

export function translateWithWhitespace(source: string, locale: Locale): string {
  const leading = source.match(/^\s*/)?.[0] ?? "";
  const trailing = source.match(/\s*$/)?.[0] ?? "";
  return `${leading}${translateText(source, locale)}${trailing}`;
}

/** Format a count with the visitor's locale grouping separators (e.g. 12 345 vs 12,345). */
export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale).format(value);
}
