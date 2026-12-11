import { citySchema, type City } from "./schemas";

export const ROUGH_AREA_RADIUS_KM = 80;

export function isHttpsUrl(url: string): boolean {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

export function findUtmParam(url: string): string | null {
  try {
    const parsed = new URL(url);
    for (const key of parsed.searchParams.keys()) {
      if (key.toLowerCase().startsWith("utm_")) return key;
    }
    return null;
  } catch {
    return null;
  }
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function coordsWithinRoughArea(
  lat: number,
  lon: number,
  cityLat: number,
  cityLon: number,
  radiusKm: number = ROUGH_AREA_RADIUS_KM,
): boolean {
  return distanceKm(lat, lon, cityLat, cityLon) <= radiusKm;
}

export interface CityFileInput {
  path: string;
  data: unknown;
}

export interface CityIssue {
  path: string;
  errors: string[];
}

export function validateCityObject(
  data: unknown,
  opts: { expectedSlug?: string; expectedCc?: string } = {},
): string[] {
  const errors: string[] = [];
  const parsed = citySchema.safeParse(data);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`${issue.path.join(".") || "(root)"}: ${issue.message}`);
    }
    return errors;
  }
  const city: City = parsed.data;

  if (opts.expectedSlug !== undefined && city.slug !== opts.expectedSlug) {
    errors.push(`slug "${city.slug}" does not match file name "${opts.expectedSlug}.json"`);
  }
  if (opts.expectedCc !== undefined && city.country.toLowerCase() !== opts.expectedCc) {
    errors.push(`country "${city.country}" does not match folder "${opts.expectedCc}"`);
  }
  if (!coordsWithinRoughArea(city.lat, city.lon, city.lat, city.lon)) {
    errors.push("city coordinates are invalid");
  }

  const urls: Array<{ where: string; url: string }> = city.links.map((l) => ({
    where: `links[${l.title}]`,
    url: l.url,
  }));
  for (const p of city.places) {
    if (p.url !== undefined) urls.push({ where: `places[${p.name}].url`, url: p.url });
  }
  for (const { where, url } of urls) {
    if (!isHttpsUrl(url)) errors.push(`${where}: URL is not https: ${url}`);
    const utm = findUtmParam(url);
    if (utm !== null) errors.push(`${where}: tracking parameter "${utm}" is not allowed: ${url}`);
  }

  for (const place of city.places) {
    if (!coordsWithinRoughArea(place.lat, place.lon, city.lat, city.lon)) {
      errors.push(
        `places[${place.name}]: coordinates (${place.lat}, ${place.lon}) are outside the rough area of ${city.name}`,
      );
    }
  }

  return errors;
}

export function validateCityCollection(files: CityFileInput[]): CityIssue[] {
  const issues: CityIssue[] = [];
  const seenSlugs = new Map<string, string>();

  for (const file of files) {
    const base = file.path.split("/").pop() ?? file.path;
    const expectedSlug = base.replace(/\.json$/, "");
    const parts = file.path.split("/");
    const expectedCc = parts.length >= 2 ? parts[parts.length - 2] : undefined;
    const errors = validateCityObject(file.data, { expectedSlug, expectedCc });
    const parsed = citySchema.safeParse(file.data);
    if (parsed.success) {
      const key = `${parsed.data.country.toLowerCase()}/${parsed.data.slug}`;
      const prev = seenSlugs.get(key);
      if (prev !== undefined) {
        errors.push(`duplicate city slug "${key}" (also in ${prev})`);
      } else {
        seenSlugs.set(key, file.path);
      }
    }
    if (errors.length > 0) issues.push({ path: file.path, errors });
  }

  return issues;
}
