/**
 * Client-side world-city search over the pre-built GeoNames index.
 * Pure functions so they can be unit-tested and shared by components.
 */

/** Compact search-index entry: [name, asciiName, countryCode, adminRegion, lat, lon, population] */
export type CityIndexEntry = [string, string, string, string, number, number, number];

export interface CuratedCityRef {
  cc: string;
  slug: string;
  name: string;
  lat?: number;
  lon?: number;
}

export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function slugifyCityName(name: string): string {
  return normalize(name)
    .replace(/[łđ]/g, (character) => (character === "ł" ? "l" : "d"))
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Levenshtein distance, early-exiting with `max + 1` when the distance exceeds `max`. */
export function levenshteinWithin(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    const cur = new Array<number>(b.length + 1);
    cur[0] = i;
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length] <= max ? prev[b.length] : max + 1;
}

/** How many typos a query of this length may contain and still fuzzy-match. */
export function maxTypoDistance(queryLength: number): number {
  if (queryLength <= 4) return 1;
  if (queryLength <= 8) return 2;
  return 3;
}

const SCORE_EXACT = 1000;
const SCORE_PREFIX = 500;
const SCORE_TOKEN = 400;
const SCORE_SUBSTRING = 200;
const SCORE_FUZZY_BASE = 100;
const FUZZY_PENALTY = 20;

/** Cheap exact/prefix/substring score against the entry's name and ascii name. 0 = no match. */
export function scoreEntry(query: string, e: CityIndexEntry): number {
  let best = 0;
  for (const raw of [e[0], e[1]]) {
    const n = normalize(raw);
    if (n === query) best = Math.max(best, SCORE_EXACT);
    else if (n.startsWith(query)) best = Math.max(best, SCORE_PREFIX);
    else if (n.includes(` ${query}`) || n.includes(`-${query}`)) best = Math.max(best, SCORE_TOKEN);
    else if (n.includes(query)) best = Math.max(best, SCORE_SUBSTRING);
  }
  return best;
}

/** Typo-tolerant score: edit distance between the query and a prefix of the name. 0 = no match. */
export function fuzzyScore(query: string, e: CityIndexEntry, maxDist: number): number {
  const cap = query.length + maxDist;
  let best = maxDist + 1;
  for (const raw of [e[0], e[1]]) {
    const n = normalize(raw);
    const d = levenshteinWithin(query, n.slice(0, cap), maxDist);
    if (d <= maxDist && d < best) best = d;
  }
  return best <= maxDist ? SCORE_FUZZY_BASE - best * FUZZY_PENALTY : 0;
}

/**
 * Rank index entries for a query. Supports a "city, region/country" form, tolerates
 * typos via edit distance, and breaks ties by population. Returns at most `limit` entries.
 */
export function rankCities(query: string, index: CityIndexEntry[], limit = 8): CityIndexEntry[] {
  const nq = normalize(query);
  if (nq.length < 2) return [];
  let nameQuery = nq;
  let regionQuery = "";
  const comma = nq.indexOf(",");
  if (comma >= 0) {
    nameQuery = nq.slice(0, comma).trim();
    regionQuery = nq.slice(comma + 1).trim();
  }
  if (nameQuery.length < 2) return [];

  const matchesRegion = (e: CityIndexEntry): boolean => {
    if (!regionQuery) return true;
    return (
      e[2].toLowerCase() === regionQuery ||
      e[2].toLowerCase().includes(regionQuery) ||
      normalize(e[3]).includes(regionQuery)
    );
  };

  interface Scored {
    e: CityIndexEntry;
    s: number;
  }
  const scored: Scored[] = [];
  const seen = new Set<CityIndexEntry>();
  for (const e of index) {
    if (!matchesRegion(e)) continue;
    const s = scoreEntry(nameQuery, e);
    if (s > 0) {
      scored.push({ e, s });
      seen.add(e);
    }
  }

  if (scored.length < limit) {
    const maxDist = maxTypoDistance(nameQuery.length);
    for (const e of index) {
      if (seen.has(e) || !matchesRegion(e)) continue;
      const s = fuzzyScore(nameQuery, e, maxDist);
      if (s > 0) scored.push({ e, s });
    }
  }

  scored.sort((a, b) => b.s - a.s || b.e[6] - a.e[6]);
  return scored.slice(0, limit).map((x) => x.e);
}

/** Find the curated city matching a GeoNames entry (country code + normalized name). */
export function findCurated(
  cc: string,
  name: string,
  curated: CuratedCityRef[],
): CuratedCityRef | undefined {
  const n = normalize(name);
  return curated.find((c) => c.cc.toLowerCase() === cc.toLowerCase() && normalize(c.name) === n);
}

/** "Region, CC · pop. N" subtitle shown under a result's name. */
export function describeEntry(e: CityIndexEntry): string {
  const region = [e[3], e[2].toUpperCase()].filter(Boolean).join(", ");
  return `${region} · pop. ${e[6].toLocaleString("en-US")}`;
}
