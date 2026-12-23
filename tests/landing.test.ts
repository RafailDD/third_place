import { describe, expect, it } from "vitest";
import { computeLandingStats } from "../src/components/landing/stats";
import { landingMessages, landingSourceKeys } from "../src/i18n/landing";
import { translateText } from "../src/i18n/translate";
import { isMapTileResponse } from "../scripts/screenshots";
import type { City } from "../src/lib/schemas";
import type { Locale } from "../src/i18n/config";

function city(country: string, links: number, places: number): City {
  return {
    country,
    links: Array.from({ length: links }, () => ({})),
    places: Array.from({ length: places }, () => ({})),
  } as unknown as City;
}

describe("landing statistics", () => {
  it("counts cities, links, places and distinct countries at build time", () => {
    expect(computeLandingStats([city("FR", 2, 3), city("FR", 1, 1), city("JP", 4, 2)])).toEqual({
      cities: 3,
      links: 7,
      places: 6,
      countries: 2,
    });
  });
});

describe("landing translations", () => {
  it("has every new source string in all six non-English catalogues", () => {
    expect(Object.keys(landingMessages)).toEqual(["fr", "es", "de", "it", "pt", "el"]);
    for (const key of Object.values(landingSourceKeys)) {
      for (const messages of Object.values(landingMessages)) {
        expect(messages[key as keyof typeof landingMessages.fr]).toBeTruthy();
      }
    }
  });

  it("uses the landing catalogue in the existing translator", () => {
    for (const locale of Object.keys(landingMessages) as Exclude<Locale, "en">[]) {
      expect(translateText("Find your third place, anywhere", locale)).toBe(
        landingMessages[locale].heroTitle,
      );
      expect(translateText("Open the map", locale)).toBe(landingMessages[locale].openMap);
    }
  });
});

describe("screenshot tile guard", () => {
  it("accepts only successful OpenFreeMap vector tiles", () => {
    expect(isMapTileResponse("https://tiles.openfreemap.org/planet/1/2/3.pbf", 200)).toBe(true);
    expect(isMapTileResponse("https://tiles.openfreemap.org/planet/1/2/3", 200)).toBe(true);
    expect(isMapTileResponse("https://tiles.openfreemap.org/planet", 200)).toBe(false);
    expect(isMapTileResponse("https://tiles.openfreemap.org/sprites/ofm/ofm.png", 200)).toBe(false);
    expect(isMapTileResponse("https://tiles.openfreemap.org/planet/1/2/3.pbf", 404)).toBe(false);
    expect(isMapTileResponse("https://example.org/planet/1/2/3.pbf", 200)).toBe(false);
  });
});
