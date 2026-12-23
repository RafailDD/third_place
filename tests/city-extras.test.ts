import { describe, expect, it } from "vitest";
import {
  FAVOURITES_KEY,
  loadFavourites,
  saveFavourites,
  toggleFavourite,
  type FavouriteStorage,
} from "../src/components/city/favourites";
import { nearestCities } from "../src/components/city/nearest";
import { makeCompareCity, normalizeSelection } from "../src/components/city/compare";
import { qrSvg } from "../src/components/city/qr";
import type { City } from "../src/lib/schemas";

const lyon = { cc: "fr", slug: "lyon", name: "Lyon", country: "FR" };
const paris = { cc: "fr", slug: "paris", name: "Paris", country: "FR" };

function memoryStorage(): FavouriteStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

describe("favourites", () => {
  it("adds, removes and persists cities", () => {
    const storage = memoryStorage();
    const added = toggleFavourite(storage, lyon);
    expect(added.added).toBe(true);
    expect(added.saved).toBe(true);
    expect(loadFavourites(storage)).toEqual([lyon]);
    const removed = toggleFavourite(storage, lyon);
    expect(removed.added).toBe(false);
    expect(loadFavourites(storage)).toEqual([]);
  });

  it("filters invalid and duplicate stored entries", () => {
    const storage = memoryStorage();
    storage.setItem(FAVOURITES_KEY, JSON.stringify([lyon, lyon, paris, { cc: "bad" }]));
    expect(loadFavourites(storage)).toEqual([lyon, paris]);
  });

  it("contains storage failures", () => {
    const storage: FavouriteStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(loadFavourites(storage)).toEqual([]);
    expect(saveFavourites(storage, [lyon])).toBe(false);
    expect(toggleFavourite(storage, lyon).saved).toBe(false);
    expect(loadFavourites(undefined)).toEqual([]);
  });
});

describe("city extras", () => {
  it("sorts nearby cities by distance and limits results", () => {
    const cities = [
      { ...lyon, lat: 45.764, lon: 4.8357 },
      { ...paris, lat: 48.8566, lon: 2.3522 },
    ];
    expect(nearestCities(45.76, 4.83, cities, 1)[0].slug).toBe("lyon");
    expect(nearestCities(48.85, 2.35, cities, 1)[0].slug).toBe("paris");
    expect(nearestCities(0, 0, cities, 0)).toEqual([]);
  });

  it("counts link types and curated plus OSM place categories", () => {
    const city: City = {
      name: "Lyon",
      country: "FR",
      slug: "lyon",
      lat: 45.764,
      lon: 4.8357,
      links: [
        {
          title: "Agenda",
          url: "https://example.org/agenda",
          type: "official",
          language: "fr",
          description: "City agenda.",
          free: true,
          verified: "2026-12-22",
        },
      ],
      places: [
        {
          name: "Library",
          category: "library",
          lat: 45.764,
          lon: 4.8357,
          tags: [],
          note: "",
          source: "curated",
          verified: "2026-12-22",
        },
      ],
    };
    const compared = makeCompareCity(city, "fr", "lyon", [
      { name: "Café", category: "cafe", lat: 45.764, lon: 4.8357, osmId: "node/1" },
    ]);
    expect(compared.totalLinks).toBe(1);
    expect(compared.totalPlaces).toBe(2);
    expect(compared.links.official).toBe(1);
    expect(compared.places.library).toBe(1);
    expect(compared.places.cafe).toBe(1);
    expect(
      normalizeSelection(["fr/lyon", "fr/lyon", "fr/paris", "de/berlin", "es/madrid"]),
    ).toEqual(["fr/lyon", "fr/paris", "de/berlin"]);
  });

  it("generates distinct local QR SVGs", () => {
    const first = qrSvg("https://example.org/lyon");
    const second = qrSvg("https://example.org/paris");
    expect(first).toContain("<svg");
    expect(first).toContain("path");
    expect(first).not.toBe(second);
  });
});
