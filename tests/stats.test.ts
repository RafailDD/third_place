import { describe, expect, it } from "vitest";
import { computeSiteStats, pickFeaturedCities } from "../src/lib/stats";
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
