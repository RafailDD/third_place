import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { citySchema, isLinkVisible, type City } from "./schemas";
import {
  dedupeOsmPlaces,
  osmFeatureToPlace,
  type OsmGeojsonFeature,
  type OsmPlace,
} from "./places";

export interface CuratedCityFile {
  cc: string;
  slug: string;
  path: string;
  city: City;
}

export function loadCuratedCityFiles(
  dataRoot = path.join(process.cwd(), "data", "cities"),
): CuratedCityFile[] {
  const out: CuratedCityFile[] = [];
  let countryDirs: string[] = [];
  try {
    countryDirs = readdirSync(dataRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
  } catch {
    return out;
  }
  for (const cc of countryDirs) {
    const dir = path.join(dataRoot, cc);
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      const filePath = path.join(dir, entry.name);
      const slug = entry.name.replace(/\.json$/, "");
      const raw = JSON.parse(readFileSync(filePath, "utf8")) as unknown;
      const city = citySchema.parse(raw);
      city.links = city.links.filter(isLinkVisible);
      out.push({ cc, slug, path: filePath, city });
    }
  }
  return out;
}

export function loadCuratedCities(dataRoot?: string): City[] {
  return loadCuratedCityFiles(dataRoot).map((f) => f.city);
}

/**
 * Total OSM places across all curated cities, deduplicated against the curated
 * places and within each city's OSM list (same rules as the city pages).
 */
export function countDedupedOsmPlaces(
  files: CuratedCityFile[],
  dataRoot = path.join(process.cwd(), "data", "places-osm"),
): number {
  return files.reduce(
    (n, f) => n + dedupeOsmPlaces(f.city.places, loadOsmPlaces(f.cc, f.slug, dataRoot)).length,
    0,
  );
}

/**
 * Load the generated OSM places for a curated city from
 * data/places-osm/<cc>/<slug>.geojson. Returns [] when the file does not exist.
 */
export function loadOsmPlaces(
  cc: string,
  slug: string,
  dataRoot = path.join(process.cwd(), "data", "places-osm"),
): OsmPlace[] {
  const file = path.join(dataRoot, cc, `${slug}.geojson`);
  if (!existsSync(file)) return [];
  try {
    const raw = JSON.parse(readFileSync(file, "utf8")) as unknown;
    if (
      typeof raw !== "object" ||
      raw === null ||
      !Array.isArray((raw as { features?: unknown }).features)
    ) {
      return [];
    }
    const out: OsmPlace[] = [];
    for (const f of (raw as { features: OsmGeojsonFeature[] }).features) {
      const p = osmFeatureToPlace(f);
      if (p) out.push(p);
    }
    return out;
  } catch {
    return [];
  }
}
