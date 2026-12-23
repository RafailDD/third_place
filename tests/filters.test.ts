import { describe, expect, it } from "vitest";
import { filterPlaces, placeCategories, placeTags } from "../src/lib/filters";
import type { Place } from "../src/lib/schemas";
import type { OsmPlace } from "../src/lib/places";

const place = (name: string, category: Place["category"], tags: Place["tags"]): Place => ({
  name,
  category,
  lat: 0,
  lon: 0,
  tags,
  note: "",
  source: "curated",
  verified: "2026-12-11",
});

const PLACES: Place[] = [
  place("Café A", "cafe", ["laptop-friendly", "open-late"]),
  place("Café B", "cafe", ["free"]),
  place("Library L", "library", ["quiet", "free"]),
  place("Park P", "park", ["free", "family"]),
  place("Makerspace M", "makerspace", []),
];

describe("filterPlaces", () => {
  it("returns everything for the 'all' category with no tags", () => {
    expect(filterPlaces(PLACES, { category: "all", tags: [] })).toHaveLength(5);
  });

  it("filters by category", () => {
    const res = filterPlaces(PLACES, { category: "cafe", tags: [] });
    expect(res.map((p) => p.name)).toEqual(["Café A", "Café B"]);
  });

  it("filters by a single tag", () => {
    const res = filterPlaces(PLACES, { category: "all", tags: ["free"] });
    expect(res.map((p) => p.name)).toEqual(["Café B", "Library L", "Park P"]);
  });

  it("requires every selected tag (AND semantics)", () => {
    const res = filterPlaces(PLACES, { category: "all", tags: ["free", "quiet"] });
    expect(res.map((p) => p.name)).toEqual(["Library L"]);
  });

  it("combines category and tags", () => {
    const res = filterPlaces(PLACES, { category: "cafe", tags: ["free"] });
    expect(res.map((p) => p.name)).toEqual(["Café B"]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(filterPlaces(PLACES, { category: "club", tags: [] })).toEqual([]);
  });
});

describe("OSM place details", () => {
  const osmPlaces: OsmPlace[] = [
    {
      name: "Accessible café",
      category: "cafe",
      lat: 0,
      lon: 0,
      osmId: "node/1",
      tags: ["wheelchair", "laptop-friendly"],
    },
    {
      name: "Terrace café",
      category: "cafe",
      lat: 0,
      lon: 0,
      osmId: "node/2",
      tags: ["outdoor-seating"],
    },
    {
      name: "Unlabelled café",
      category: "cafe",
      lat: 0,
      lon: 0,
      osmId: "node/3",
    },
  ];

  it("filters OSM places by their actual tags", () => {
    expect(
      filterPlaces(osmPlaces, { category: "all", tags: ["wheelchair"] }).map((p) => p.name),
    ).toEqual(["Accessible café"]);
    expect(
      filterPlaces(osmPlaces, { category: "all", tags: ["outdoor-seating"] }).map((p) => p.name),
    ).toEqual(["Terrace café"]);
  });

  it("lists only tags present in the data", () => {
    expect(placeTags(osmPlaces)).toEqual(["laptop-friendly", "wheelchair", "outdoor-seating"]);
    expect(placeTags([osmPlaces[2]])).toEqual([]);
  });
});

describe("placeCategories / placeTags", () => {
  it("lists present categories in canonical order", () => {
    expect(placeCategories(PLACES)).toEqual(["cafe", "library", "makerspace", "park"]);
  });

  it("lists present tags in canonical order", () => {
    expect(placeTags(PLACES)).toEqual(["free", "quiet", "laptop-friendly", "open-late", "family"]);
  });

  it("handles an empty list", () => {
    expect(placeCategories([])).toEqual([]);
    expect(placeTags([])).toEqual([]);
  });
});
