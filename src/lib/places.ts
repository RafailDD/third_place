import type { Place } from "./schemas";
import { ALL_PLACE_TAGS } from "./constants";
import { distanceKm } from "./geo";
import { normalize } from "./search";

export type OsmPlaceTag = (typeof ALL_PLACE_TAGS)[number];

/** A place imported from OpenStreetMap (stored in data/places-osm/<cc>/<slug>.geojson). */
export interface OsmPlace {
  name: string;
  category: Place["category"];
  lat: number;
  lon: number;
  url?: string;
  openingHours?: string;
  osmId: string;
  tags?: OsmPlaceTag[];
}

/** Two places are the same venue when they share an osmId, or share a name within this distance (km). */
export const DEDUPE_RADIUS_KM = 0.03; // 30 m

export function samePlace(
  a: { name: string; lat: number; lon: number; osmId?: string },
  b: { name: string; lat: number; lon: number; osmId?: string },
): boolean {
  if (a.osmId && b.osmId && a.osmId === b.osmId) return true;
  return (
    normalize(a.name) === normalize(b.name) &&
    distanceKm(a.lat, a.lon, b.lat, b.lon) < DEDUPE_RADIUS_KM
  );
}

/**
 * Drop OSM places that duplicate a curated place (same osmId, or same name within
 * 30 m). Also deduplicates the OSM list itself (a node and a way for the same venue).
 * Curated places always win and stay highlighted.
 */
export function dedupeOsmPlaces(curated: Place[], osm: OsmPlace[]): OsmPlace[] {
  const kept: OsmPlace[] = [];
  for (const o of osm) {
    const dupCurated = curated.some((c) => samePlace(c, o));
    const dupOsm = kept.some((k) => samePlace(k, o));
    if (!dupCurated && !dupOsm) kept.push(o);
  }
  return kept;
}

/** One GeoJSON feature from data/places-osm, validated loosely at load time. */
export interface OsmGeojsonFeature {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: {
    name: string;
    category: string;
    url?: string;
    opening_hours?: string;
    osmId: string;
    tags?: unknown;
  };
}

export function osmFeatureToPlace(f: OsmGeojsonFeature): OsmPlace | null {
  const p = f.properties;
  const [lon, lat] = f.geometry.coordinates;
  if (
    typeof p.name !== "string" ||
    p.name.length === 0 ||
    typeof p.category !== "string" ||
    typeof p.osmId !== "string" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon)
  ) {
    return null;
  }
  const tags = Array.isArray(p.tags)
    ? p.tags.filter(
        (tag): tag is OsmPlaceTag =>
          typeof tag === "string" && (ALL_PLACE_TAGS as readonly string[]).includes(tag),
      )
    : [];
  return {
    name: p.name,
    category: p.category as Place["category"],
    lat,
    lon,
    url: p.url,
    openingHours: p.opening_hours,
    osmId: p.osmId,
    ...(tags.length > 0 ? { tags } : {}),
  };
}
