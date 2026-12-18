import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { loadCuratedCityFiles } from "../src/lib/cities";
import { distanceKm } from "../src/lib/geo";
import { PLACE_CATEGORIES } from "../src/lib/schemas";
import type { OsmPlace } from "../src/lib/places";
import { osmFeatureToPlace } from "../src/lib/places";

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
/** Conservative cap on how many cafes we import per city. */
export const CAFE_LIMIT = 40;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Map OSM tags to one of our place categories. Returns null for anything else. */
export function categoryForTags(
  tags: Record<string, string>,
): (typeof PLACE_CATEGORIES)[number] | null {
  const amenity = tags["amenity"];
  const leisure = tags["leisure"];
  if (amenity === "library") return "library";
  if (amenity === "community_centre" || amenity === "social_centre" || amenity === "arts_centre") {
    return "community-centre";
  }
  if (leisure === "hackerspace" || leisure === "makerspace" || amenity === "makerspace") {
    return "makerspace";
  }
  if ((amenity === "cafe" || amenity === "pub") && tags["board_games"] === "yes")
    return "boardgames";
  if (amenity === "cafe") return "cafe";
  return null;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\"]/g, "\\$&");

const THIRD_PLACE_SELECTORS = `
  node["amenity"~"^(library|community_centre|arts_centre|social_centre)$"];
  way["amenity"~"^(library|community_centre|arts_centre|social_centre)$"];
  node["leisure"~"^(hackerspace|makerspace)$"];
  way["leisure"~"^(hackerspace|makerspace)$"];
  node["amenity"~"^(cafe|pub)$"]["board_games"="yes"];
  way["amenity"~"^(cafe|pub)$"]["board_games"="yes"];
  node["amenity"="cafe"]["name"][~"^(website|contact:website|opening_hours)$"~".+"];
  way["amenity"="cafe"]["name"][~"^(website|contact:website|opening_hours)$"~".+"];
`;

const withScope = (scope: string): string =>
  THIRD_PLACE_SELECTORS.split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.replace(/^(node|way)\[/, `$1(${scope})[`))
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
): OsmPlace[] {
  const places: OsmPlace[] = [];
  const seen = new Set<string>();
  for (const el of elements) {
    const tags = el.tags ?? {};
    const name = tags["name"]?.trim();
    const category = categoryForTags(tags);
    if (!name || !category) continue;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (lat === undefined || lon === undefined) continue;
    if (distanceKm(lat, lon, cityLat, cityLon) > CITY_RADIUS_KM) continue;
    const osmId = `${el.type}/${el.id}`;
    if (seen.has(osmId)) continue;
    seen.add(osmId);
    const rawUrl = tags["website"] ?? tags["contact:website"] ?? tags["url"];
    places.push({
      name,
      category,
      lat: Math.round(lat * 1e5) / 1e5,
      lon: Math.round(lon * 1e5) / 1e5,
      url: rawUrl ? stripUtm(rawUrl) : undefined,
      openingHours: tags["opening_hours"],
      osmId,
    });
  }
  const cafes = places.filter((p) => p.category === "cafe");
  const others = places.filter((p) => p.category !== "cafe");
  cafes.sort(
    (a, b) =>
      Number(b.url !== undefined) - Number(a.url !== undefined) || a.name.localeCompare(b.name),
  );
  return [...others, ...cafes.slice(0, CAFE_LIMIT)].sort(
    (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
  );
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
    throw new Error("non-JSON response (rate limited?)");
  }
}

async function fetchWithFallback(
  cityName: string,
  cityLat: number,
  cityLon: number,
): Promise<OsmPlace[]> {
  const queries = [buildOverpassQuery(cityName), buildOverpassRadiusQuery(cityLat, cityLon)];
  let lastError = "";
  for (const [qi, query] of queries.entries()) {
    const isLastQuery = qi === queries.length - 1;
    for (const endpoint of OVERPASS_ENDPOINTS) {
      let answered = false;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const elements = await runQuery(endpoint, query);
          const places = parseOverpassElements(elements, cityLat, cityLon);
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
}

const placeKey = (p: OsmPlace) =>
  [p.name, p.category, p.url ?? "", p.openingHours ?? "", p.lat, p.lon].join("|");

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
  return (raw.features ?? [])
    .map((f) => osmFeatureToPlace(f as never))
    .filter((p): p is OsmPlace => p !== null);
}

export function renderSummary(diffs: CityDiff[]): string {
  const lines = [
    "## OSM places update",
    "",
    "Automated monthly refresh of `data/places-osm/` from OpenStreetMap via Overpass.",
    "",
    "| City | Added | Removed | Changed |",
    "| --- | ---: | ---: | ---: |",
    ...diffs.map((d) => `| ${d.cc}/${d.slug} | ${d.added} | ${d.removed} | ${d.changed} |`),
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
      const places = await fetchWithFallback(f.city.name, f.city.lat, f.city.lon);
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
      console.error(`✗ ${f.cc}/${f.slug}: ${err instanceof Error ? err.message : err}`);
      diffs.push({ cc: f.cc, slug: f.slug, added: 0, removed: 0, changed: 0 });
    }
  }
  writeFileSync(path.join(process.cwd(), "osm-places-summary.md"), renderSummary(diffs));
  console.log("Wrote osm-places-summary.md");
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
