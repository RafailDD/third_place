import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { countDedupedOsmPlaces, loadCuratedCityFiles } from "../src/lib/cities";
import { computeSiteStats, pickFeaturedCities } from "../src/lib/stats";
import { formatNumber } from "../src/i18n/translate";
import type { City } from "../src/lib/schemas";

function city(over: Partial<City> & { name: string }): City {
  return {
    name: over.name,
    country: over.country ?? "FR",
    slug: over.slug ?? over.name.toLowerCase(),
    lat: over.lat ?? 45.764,
    lon: over.lon ?? 4.8357,
    links: over.links ?? [],
    places: over.places ?? [],
  };
}

const link = (title: string) =>
  ({
    title,
    url: "https://example.org/",
    type: "events" as const,
    language: "en",
    description: "test",
    free: true,
    verified: "2026-12-11",
  }) as City["links"][number];

const place = (name: string) =>
  ({
    name,
    category: "cafe" as const,
    lat: 45.76,
    lon: 4.83,
    tags: [],
    note: "",
    source: "curated" as const,
    verified: "2026-12-11",
  }) as City["places"][number];

describe("computeSiteStats", () => {
  it("sums cities, links and places", () => {
    const stats = computeSiteStats([
      city({ name: "Lyon", links: [link("a"), link("b")], places: [place("p1")] }),
      city({ name: "Paris", links: [link("c")], places: [place("p2"), place("p3")] }),
    ]);
    expect(stats).toEqual({ cities: 2, links: 3, places: 3 });
  });

  it("handles an empty list", () => {
    expect(computeSiteStats([])).toEqual({ cities: 0, links: 0, places: 0 });
  });

  it("adds deduplicated OSM places to the curated count", () => {
    const stats = computeSiteStats([city({ name: "Lyon", places: [place("p1")] })], 7);
    expect(stats.places).toBe(8);
  });
});

describe("countDedupedOsmPlaces", () => {
  const root = mkdtempSync(path.join(tmpdir(), "third-place-stats-"));
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it("counts OSM places without duplicates against curated places and itself", () => {
    const citiesDir = path.join(root, "cities", "fr");
    const osmDir = path.join(root, "places-osm", "fr");
    mkdirSync(citiesDir, { recursive: true });
    mkdirSync(osmDir, { recursive: true });
    writeFileSync(
      path.join(citiesDir, "lyon.json"),
      JSON.stringify({
        name: "Lyon",
        country: "FR",
        slug: "lyon",
        lat: 45.764,
        lon: 4.8357,
        links: [],
        places: [
          {
            name: "Curated Café",
            category: "cafe",
            lat: 45.764,
            lon: 4.8357,
            tags: [],
            note: "",
            source: "curated",
            osmId: "node/1",
            verified: "2026-12-11",
          },
        ],
      }),
    );
    const feature = (name: string, osmId: string, lat = 45.764, lon = 4.8357) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lon, lat] },
      properties: { name, category: "cafe", osmId },
    });
    writeFileSync(
      path.join(osmDir, "lyon.geojson"),
      JSON.stringify({
        type: "FeatureCollection",
        features: [
          feature("Curated Café duplicate", "node/1"),
          feature("OSM Only", "node/2", 45.8, 4.9),
          feature("OSM Only", "node/3", 45.8, 4.9),
          feature("Other OSM", "node/4", 45.7, 4.8),
        ],
      }),
    );
    const files = loadCuratedCityFiles(path.join(root, "cities"));
    expect(countDedupedOsmPlaces(files, path.join(root, "places-osm"))).toBe(2);
  });

  it("returns 0 when no OSM data exists", () => {
    expect(countDedupedOsmPlaces([], path.join(root, "places-osm"))).toBe(0);
  });
});

describe("loadCuratedCityFiles broken links", () => {
  const root = mkdtempSync(path.join(tmpdir(), "third-place-broken-"));
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it("hides links marked status broken and keeps the rest", () => {
    const citiesDir = path.join(root, "cities", "fr");
    mkdirSync(citiesDir, { recursive: true });
    writeFileSync(
      path.join(citiesDir, "lyon.json"),
      JSON.stringify({
        name: "Lyon",
        country: "FR",
        slug: "lyon",
        lat: 45.764,
        lon: 4.8357,
        links: [
          { ...link("visible"), url: "https://example.org/visible" },
          { ...link("hidden"), url: "https://example.org/hidden", status: "broken" },
        ],
        places: [],
      }),
    );
    const files = loadCuratedCityFiles(path.join(root, "cities"));
    expect(files).toHaveLength(1);
    expect(files[0].city.links.map((l) => l.title)).toEqual(["visible"]);
    expect(computeSiteStats(files.map((f) => f.city)).links).toBe(1);
  });
});

describe("formatNumber", () => {
  it("groups large numbers per locale", () => {
    expect(formatNumber(12345, "en")).toBe("12,345");
    expect(formatNumber(12345, "fr").replace(/[\u00a0\u202f]/g, " ")).toBe("12 345");
    expect(formatNumber(12345, "de")).toBe("12.345");
    expect(formatNumber(5, "el")).toBe("5");
  });
});

describe("pickFeaturedCities", () => {
  it("ranks by links + places and respects the limit", () => {
    const cities = [
      city({ name: "Small", links: [], places: [] }),
      city({ name: "Busy", links: [link("a"), link("b")], places: [place("p")] }),
      city({ name: "Mid", links: [link("a")], places: [] }),
    ];
    const featured = pickFeaturedCities(cities, 2);
    expect(featured.map((f) => f.name)).toEqual(["Busy", "Mid"]);
  });

  it("breaks ties by name for stable output", () => {
    const cities = [
      city({ name: "Beta", links: [link("a")] }),
      city({ name: "Alpha", links: [link("a")] }),
    ];
    expect(pickFeaturedCities(cities, 2).map((f) => f.name)).toEqual(["Alpha", "Beta"]);
  });
});
