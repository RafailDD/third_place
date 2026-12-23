import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadCuratedCityFiles } from "../src/lib/cities";
import { distanceKm } from "../src/lib/geo";
import { PLACE_CATEGORIES, PLACE_TAGS } from "../src/lib/schemas";
import type { OsmPlace } from "../src/lib/places";
import { osmFeatureToPlace, samePlace } from "../src/lib/places";

/**
 * Fetches third places from OpenStreetMap via the Overpass API, one curated city at a
 * time, and writes data/places-osm/<cc>/<slug>.geojson. Never hand-edit those files.
 *
 * Overpass usage policy respected: one city per request, a pause between requests,
 * a clear User-Agent, endpoint fallback and exponential backoff on 429/5xx.
 */

export const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

export const USER_AGENT = "third-places-osm-fetch/0.1 (+https://github.com/RafailDD/third_place)";

/** Pause between city requests, per the Overpass usage policy. */
export const REQUEST_PAUSE_MS = 6000;
/** Max distance from the curated city centre for a result to count as "in the city". */
export const CITY_RADIUS_KM = 15;
export const CATEGORY_LIMITS: Record<(typeof PLACE_CATEGORIES)[number], number> = {
  cafe: 40,
  library: 60,
  "community-centre": 40,
  makerspace: 25,
  boardgames: 30,
  park: 40,
  club: 40,
  coworking: 20,
  other: 20,
};
export const CAFE_LIMIT = CATEGORY_LIMITS.cafe;
export const CHAIN_BRANDS = [
  "Starbucks",
  "McDonald's",
  "McCafé",
  "Costa Coffee",
  "Caffè Nero",
  "Pret A Manger",
  "Dunkin'",
  "Tim Hortons",
  "Second Cup",
  "Coffee Island",
];
export const OSM_EXTRA_TAGS = ["wheelchair", "outdoor-seating"] as const;
export const OSM_TAG_ORDER = [...PLACE_TAGS, ...OSM_EXTRA_TAGS] as const;

export type PlaceCategory = (typeof PLACE_CATEGORIES)[number];
export type OsmPlaceTag = (typeof OSM_TAG_ORDER)[number];
export interface QualityOsmPlace extends OsmPlace {
  tags: OsmPlaceTag[];
}
export interface ParseOptions {
  chainBrands?: string[];
  categoryLimits?: Partial<Record<PlaceCategory, number>>;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const normalized = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

export function isActivePlace(tags: Record<string, string>): boolean {
  if (tags["disused"] && tags["disused"] !== "no") return false;
  if (tags["abandoned"] && tags["abandoned"] !== "no") return false;
  return !Object.keys(tags).some((key) => /^(disused|abandoned):/.test(key));
}

export function isChain(tags: Record<string, string>, brands: string[] = CHAIN_BRANDS): boolean {
  const blocked = new Set(brands.map(normalized));
  return [tags["brand"], tags["operator"], tags["name"]].some(
    (value) => value && blocked.has(normalized(value)),
  );
}

export function isOpenToNewcomers(tags: Record<string, string>): boolean {
  const yes = new Set(["yes", "open", "public", "visitors", "newcomers", "designated"]);
  return ["newcomers", "open_to", "visitors", "guests", "membership"].some((key) =>
    yes.has((tags[key] ?? "").toLowerCase()),
  );
}

export function isOpenLate(openingHours: string | undefined): boolean {
  return Boolean(
    openingHours && /(24\/7|(?<!\d)(?:2[2-3]:[0-5]\d|00:00)(?!\d))/.test(openingHours),
  );
}

export function tagsForOsm(tags: Record<string, string>): OsmPlaceTag[] {
  const selected = new Set<OsmPlaceTag>();
  if (
    ["no", "free"].includes(tags["fee"]) ||
    ["no", "free"].includes(tags["charge"]) ||
    tags["entry"] === "free" ||
    tags["entry:fee"] === "no"
  )
    selected.add("free");
  if (tags["quiet"] === "yes") selected.add("quiet");
  if (["wlan", "yes", "free"].includes(tags["internet_access"])) selected.add("laptop-friendly");
  if (isOpenLate(tags["opening_hours"])) selected.add("open-late");
  if (["yes", "designated"].includes(tags["family"]) || tags["children"] === "yes")
    selected.add("family");
  if (["yes", "designated"].includes(tags["wheelchair"])) selected.add("wheelchair");
  if (["yes", "designated"].includes(tags["outdoor_seating"])) selected.add("outdoor-seating");
  return OSM_TAG_ORDER.filter((tag) => selected.has(tag));
}

export function categoryForTags(tags: Record<string, string>): PlaceCategory | null {
  if (!isActivePlace(tags)) return null;
  const amenity = tags["amenity"];
  const leisure = tags["leisure"];
  const club = tags["club"];
  const boardGames = ["yes", "true", "only", "designated"].includes(tags["board_games"] ?? "");
  if (
    amenity === "library" ||
    amenity === "public_bookcase" ||
    (tags["shop"] === "books" && tags["bookcase"] === "public")
  )
    return "library";
  if (
    leisure === "park" ||
    leisure === "community_garden" ||
    tags["landuse"] === "community_garden"
  )
    return "park";
  if (amenity === "community_centre" || amenity === "social_centre" || amenity === "arts_centre")
    return "community-centre";
  if (
    leisure === "hackerspace" ||
    leisure === "makerspace" ||
    amenity === "makerspace" ||
    amenity === "repair_cafe" ||
    tags["shop"] === "repair_cafe"
  )
    return "makerspace";
  if (
    amenity === "board_game_cafe" ||
    leisure === "board_games" ||
    ((amenity === "cafe" || amenity === "pub") && boardGames)
  )
    return "boardgames";
  if (
    tags["language_exchange"] === "yes" ||
    tags["event"] === "language_exchange" ||
    tags["activity"] === "language_exchange"
  )
    return "club";
  if (amenity === "chess_club" || club === "chess" || tags["sport"] === "chess") return "club";
  if (
    (club === "sport" || amenity === "sports_centre" || leisure === "sports_centre") &&
    isOpenToNewcomers(tags)
  )
    return "club";
  if (amenity === "cafe") return "cafe";
  return null;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\"]/g, "\\$&");

const THIRD_PLACE_SELECTORS = `
  node["amenity"~"^(library|public_bookcase|community_centre|arts_centre|social_centre|repair_cafe|board_game_cafe|chess_club)$"];
  way["amenity"~"^(library|public_bookcase|community_centre|arts_centre|social_centre|repair_cafe|board_game_cafe|chess_club)$"];
  relation["amenity"~"^(library|public_bookcase|community_centre|arts_centre|social_centre|repair_cafe|board_game_cafe|chess_club)$"];
  node["shop"="repair_cafe"];
  way["shop"="repair_cafe"];
  node["shop"="books"]["bookcase"="public"];
  way["shop"="books"]["bookcase"="public"];
  node["amenity"="sports_centre"];
  way["amenity"="sports_centre"];
  node["leisure"~"^(hackerspace|makerspace|park|community_garden|board_games|sports_centre)$"];
  way["leisure"~"^(hackerspace|makerspace|park|community_garden|board_games|sports_centre)$"];
  relation["leisure"~"^(park|community_garden|board_games|sports_centre)$"];
  node["landuse"="community_garden"];
  way["landuse"="community_garden"];
  relation["landuse"="community_garden"];
  node["amenity"~"^(cafe|pub)$"]["board_games"~"^(yes|true|only|designated)$"];
  way["amenity"~"^(cafe|pub)$"]["board_games"~"^(yes|true|only|designated)$"];
  node["amenity"~"^(cafe|pub|community_centre)$"]["language_exchange"="yes"];
  way["amenity"~"^(cafe|pub|community_centre)$"]["language_exchange"="yes"];
  node["club"~"^(chess|sport)$"];
  way["club"~"^(chess|sport)$"];
  node["sport"="chess"];
  way["sport"="chess"];
  node["amenity"="cafe"]["name"][~"^(website|contact:website|opening_hours|internet_access|outdoor_seating)$"~".+"];
  way["amenity"="cafe"]["name"][~"^(website|contact:website|opening_hours|internet_access|outdoor_seating)$"~".+"];
`;

const withScope = (scope: string): string =>
  THIRD_PLACE_SELECTORS.split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.replace(/^(node|way|relation)\[/, `$1(${scope})[`))
    .join("\n  ");

/** Overpass QL: third places within the city's administrative boundary. */
export function buildOverpassQuery(cityName: string): string {
  const name = escapeRegex(cityName.trim());
  return `[out:json][timeout:120];
rel["boundary"="administrative"]["name"~"^${name}$",i]["admin_level"~"^(6|7|8|9|10)$"];
map_to_area -> .city;
(
  ${withScope("area.city")}
);
out center;`;
}

/**
 * Fallback when the boundary lookup finds nothing (local-language names like "Wien"):
 * the same selectors within CITY_RADIUS_KM of the curated city centre.
 */
export function buildOverpassRadiusQuery(cityLat: number, cityLon: number): string {
  const radiusM = Math.round(CITY_RADIUS_KM * 1000);
  return `[out:json][timeout:120];
(
  ${withScope(`around:${radiusM},${cityLat},${cityLon}`)}
);
out center;`;
}

/** Strip utm_* tracking parameters from a URL (repo rule). */
export function stripUtm(url: string): string {
  try {
    const u = new URL(url);
    for (const key of [...u.searchParams.keys()]) {
      if (key.toLowerCase().startsWith("utm_")) u.searchParams.delete(key);
    }
    return u.toString();
  } catch {
    return url;
  }
}

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

/**
 * Convert Overpass elements to OsmPlaces: keep named, categorised results inside the
 * city radius; apply the conservative cafe cap; deduplicate by osmId / name+distance.
 */
export function parseOverpassElements(
  elements: OverpassElement[],
  cityLat: number,
  cityLon: number,
  options: ParseOptions = {},
): QualityOsmPlace[] {
  const candidates: QualityOsmPlace[] = [];
  for (const el of elements) {
    const tags = el.tags ?? {};
    if (!isActivePlace(tags) || isChain(tags, options.chainBrands)) continue;
    const name = tags["name"]?.trim();
    const category = categoryForTags(tags);
    if (!name || !category) continue;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (lat === undefined || lon === undefined) continue;
    if (distanceKm(lat, lon, cityLat, cityLon) > CITY_RADIUS_KM) continue;
    const rawUrl = tags["website"] ?? tags["contact:website"] ?? tags["url"];
    candidates.push({
      name,
      category,
      lat: Math.round(lat * 1e5) / 1e5,
      lon: Math.round(lon * 1e5) / 1e5,
      url: rawUrl ? stripUtm(rawUrl) : undefined,
      openingHours: tags["opening_hours"],
      osmId: `${el.type}/${el.id}`,
      tags: tagsForOsm(tags),
    });
  }
  const quality = (place: QualityOsmPlace) =>
    Number(place.url !== undefined) * 2 +
    Number(place.openingHours !== undefined) +
    place.tags.length;
  candidates.sort(
    (a, b) =>
      quality(b) - quality(a) ||
      a.category.localeCompare(b.category) ||
      a.name.localeCompare(b.name),
  );
  const kept: QualityOsmPlace[] = [];
  for (const candidate of candidates) {
    if (!kept.some((place) => samePlace(place, candidate))) kept.push(candidate);
  }
  const limits = { ...CATEGORY_LIMITS, ...options.categoryLimits };
  const counts = new Map<PlaceCategory, number>();
  return kept
    .filter((place) => {
      const count = counts.get(place.category) ?? 0;
      if (count >= limits[place.category]) return false;
      counts.set(place.category, count + 1);
      return true;
    })
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}

async function runQuery(endpoint: string, query: string): Promise<OverpassElement[]> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": USER_AGENT,
    },
    body: new URLSearchParams({ data: query }).toString(),
  });
  if (res.status === 429 || res.status >= 500) throw new Error(`HTTP ${res.status}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  try {
    const json = JSON.parse(text) as { elements?: OverpassElement[] };
    return json.elements ?? [];
  } catch {
    const snippet = text.replace(/\s+/g, " ").slice(0, 160);
    throw new Error(`non-JSON response: ${snippet}`);
  }
}

async function fetchWithFallback(
  cityName: string,
  cityLat: number,
  cityLon: number,
  options: ParseOptions = {},
): Promise<QualityOsmPlace[]> {
  const queries = [buildOverpassQuery(cityName), buildOverpassRadiusQuery(cityLat, cityLon)];
  const endpoints =
    process.env.OSM_OVERPASS_ENDPOINTS?.split(",")
      .map((endpoint) => endpoint.trim())
      .filter(Boolean) ?? OVERPASS_ENDPOINTS;
  let lastError = "";
  for (const [qi, query] of queries.entries()) {
    const isLastQuery = qi === queries.length - 1;
    for (const endpoint of endpoints) {
      let answered = false;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const elements = await runQuery(endpoint, query);
          const places = parseOverpassElements(elements, cityLat, cityLon, options);
          if (places.length > 0 || isLastQuery) return places;
          answered = true; // valid but empty boundary answer → try radius fallback
          break;
        } catch (err) {
          lastError = err instanceof Error ? err.message : String(err);
          await sleep(5000 * attempt);
        }
      }
      if (answered) break;
    }
  }
  throw new Error(`Overpass failed for ${cityName}: ${lastError}`);
}

export function toGeojson(places: OsmPlace[]) {
  return {
    type: "FeatureCollection" as const,
    features: places.map((p) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [p.lon, p.lat] as [number, number] },
      properties: {
        name: p.name,
        category: p.category,
        ...(p.url ? { url: p.url } : {}),
        ...(p.openingHours ? { opening_hours: p.openingHours } : {}),
        ...((p as QualityOsmPlace).tags?.length ? { tags: (p as QualityOsmPlace).tags } : {}),
        osmId: p.osmId,
      },
    })),
  };
}

export interface CityDiff {
  cc: string;
  slug: string;
  added: number;
  removed: number;
  changed: number;
  error?: string;
}

const placeKey = (p: OsmPlace) =>
  [
    p.name,
    p.category,
    p.url ?? "",
    p.openingHours ?? "",
    (p as QualityOsmPlace).tags?.join(",") ?? "",
    p.lat,
    p.lon,
  ].join("|");

/** Diff old vs new OSM places for one city, matched by osmId. */
export function diffCity(oldPlaces: OsmPlace[], newPlaces: OsmPlace[]): CityDiff {
  return { cc: "", slug: "", ...countDiff(oldPlaces, newPlaces) };
}

export function countDiff(
  oldPlaces: OsmPlace[],
  newPlaces: OsmPlace[],
): { added: number; removed: number; changed: number } {
  const oldById = new Map(oldPlaces.map((p) => [p.osmId, p]));
  const newById = new Map(newPlaces.map((p) => [p.osmId, p]));
  let added = 0;
  let changed = 0;
  for (const [id, p] of newById) {
    const old = oldById.get(id);
    if (!old) added++;
    else if (placeKey(old) !== placeKey(p)) changed++;
  }
  const removed = [...oldById.keys()].filter((id) => !newById.has(id)).length;
  return { added, removed, changed };
}

function loadExisting(dataRoot: string, cc: string, slug: string): OsmPlace[] {
  const file = path.join(dataRoot, cc, `${slug}.geojson`);
  if (!existsSync(file)) return [];
  const raw = JSON.parse(readFileSync(file, "utf8")) as { features?: unknown[] };
  return (raw.features ?? []).flatMap((feature) => {
    const place = osmFeatureToPlace(feature as never);
    if (!place) return [];
    const tags = (feature as { properties?: { tags?: unknown } }).properties?.tags;
    const validTags = Array.isArray(tags)
      ? tags.filter(
          (tag): tag is OsmPlaceTag =>
            typeof tag === "string" && (OSM_TAG_ORDER as readonly string[]).includes(tag),
        )
      : [];
    return [{ ...place, tags: validTags }];
  });
}

export function renderSummary(diffs: CityDiff[]): string {
  const lines = [
    "## OSM places update",
    "",
    "Automated monthly refresh of `data/places-osm/` from OpenStreetMap via Overpass.",
    "",
    "| City | Added | Removed | Changed | Notes |",
    "| --- | ---: | ---: | ---: | --- |",
    ...diffs.map(
      (d) => `| ${d.cc}/${d.slug} | ${d.added} | ${d.removed} | ${d.changed} | ${d.error ?? ""} |`,
    ),
    "",
    "Places data © OpenStreetMap contributors (ODbL).",
    "",
  ];
  return lines.join("\n");
}

async function main(): Promise<void> {
  const dataRoot = path.join(process.cwd(), "data", "places-osm");
  const args = process.argv.slice(2);
  const only = args.filter((a) => !a.startsWith("-"));
  const skipExisting = args.includes("--skip-existing");
  const options: ParseOptions = {
    chainBrands: process.env.OSM_CHAIN_BRANDS?.split(",")
      .map((brand) => brand.trim())
      .filter(Boolean),
  };
  const cities = loadCuratedCityFiles().filter(
    (f) =>
      (only.length === 0 || only.includes(f.slug)) &&
      !(skipExisting && existsSync(path.join(dataRoot, f.cc, `${f.slug}.geojson`))),
  );
  console.log(`Fetching OSM places for ${cities.length} cit${cities.length === 1 ? "y" : "ies"}…`);
  const diffs: CityDiff[] = [];
  for (const [i, f] of cities.entries()) {
    if (i > 0) await sleep(REQUEST_PAUSE_MS); // usage policy: pause between requests
    try {
      const places = await fetchWithFallback(f.city.name, f.city.lat, f.city.lon, options);
      const old = loadExisting(dataRoot, f.cc, f.slug);
      const diff = { cc: f.cc, slug: f.slug, ...countDiff(old, places) };
      diffs.push(diff);
      const dir = path.join(dataRoot, f.cc);
      mkdirSync(dir, { recursive: true });
      writeFileSync(
        path.join(dir, `${f.slug}.geojson`),
        JSON.stringify(toGeojson(places), null, 2) + "\n",
      );
      console.log(
        `✓ ${f.cc}/${f.slug}: ${places.length} places (${diff.added}+ ${diff.removed}- ${diff.changed}~)`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`✗ ${f.cc}/${f.slug}: ${message}`);
      diffs.push({ cc: f.cc, slug: f.slug, added: 0, removed: 0, changed: 0, error: message });
    }
  }
  writeFileSync(path.join(process.cwd(), "osm-places-summary.md"), renderSummary(diffs));
  console.log("Wrote osm-places-summary.md");
  if (diffs.some((diff) => diff.error)) process.exitCode = 1;
}

const isMain =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
