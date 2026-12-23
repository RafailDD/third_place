import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { computeLandingStats } from "../src/components/landing/stats";
import { landingMessages, landingSourceKeys } from "../src/i18n/landing";
import { translateText } from "../src/i18n/translate";
import { hasRenderedMapTiles, isMapTileResponse, measureMapRender } from "../scripts/screenshots";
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

  it("includes deduplicated OSM places in the places count", () => {
    expect(computeLandingStats([city("FR", 2, 3)], 10).places).toBe(13);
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

  it("translates the plain-language rewrite in every locale", () => {
    for (const locale of Object.keys(landingMessages) as Exclude<Locale, "en">[]) {
      expect(translateText("Type any city in the world", locale)).toBe(
        landingMessages[locale].stepOneBody,
      );
      expect(translateText("Missing a place or agenda? Suggest it on GitHub.", locale)).toBe(
        landingMessages[locale].contributeBody,
      );
      expect(
        translateText("No tracking, no accounts. Your searches stay in your browser.", locale),
      ).toBe(landingMessages[locale].privacyBody);
      expect(translateText("Suggest links and places on GitHub.", locale)).toBe(
        landingMessages[locale].faqAddAnswer,
      );
    }
  });

  it("translates the rewritten empty-places sentence with the city name", () => {
    const fr = translateText(
      "No places added for Lyon yet — check the links for event agendas and community platforms.",
      "fr",
    );
    expect(fr).toContain("Lyon");
    expect(fr).not.toContain("No places added");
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

  it("rejects a blank map and accepts varied rendered pixels", async () => {
    const blank = await sharp({
      create: {
        width: 358,
        height: 180,
        channels: 3,
        background: { r: 238, g: 231, b: 217 },
      },
    })
      .png()
      .toBuffer();
    expect(hasRenderedMapTiles(await measureMapRender(blank))).toBe(false);

    const width = 358;
    const height = 180;
    const pixels = Buffer.alloc(width * height * 3);
    const colours = [
      [238, 231, 217],
      [221, 214, 195],
      [190, 216, 230],
      [213, 229, 207],
      [245, 239, 223],
      [182, 174, 158],
      [230, 205, 172],
      [201, 190, 215],
    ];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const offset = (y * width + x) * 3;
        const colour = colours[(Math.floor(x / 17) + Math.floor(y / 13) * 3) % colours.length];
        pixels.set(colour, offset);
      }
    }
    const rendered = await sharp(pixels, { raw: { width, height, channels: 3 } })
      .png()
      .toBuffer();
    expect(hasRenderedMapTiles(await measureMapRender(rendered))).toBe(true);
  });

  it("accepts a rendered two-tone map without relying on entropy", async () => {
    const width = 358;
    const height = 180;
    const pixels = Buffer.alloc(width * height * 3);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const offset = (y * width + x) * 3;
        pixels.set(x < width * 0.64 ? [35, 39, 42] : [92, 116, 128], offset);
      }
    }
    const rendered = await sharp(pixels, { raw: { width, height, channels: 3 } })
      .png()
      .toBuffer();
    const stats = await measureMapRender(rendered);
    expect(stats.entropy).toBeLessThan(1.5);
    expect(hasRenderedMapTiles(stats)).toBe(true);
  });

  it("excludes world-map overlays from the rendered-pixel measurement", async () => {
    const width = 390;
    const height = 734;
    const pixels = Buffer.alloc(width * height * 3);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const offset = (y * width + x) * 3;
        const overlay = y < 180 || y >= 600;
        pixels.set(
          overlay ? [(x * 17) % 256, (y * 29) % 256, (x + y) % 256] : [238, 231, 217],
          offset,
        );
      }
    }
    const capture = await sharp(pixels, { raw: { width, height, channels: 3 } })
      .png()
      .toBuffer();
    expect(hasRenderedMapTiles(await measureMapRender(capture, "world"))).toBe(false);
  });

  it("rejects captures too small to contain a readable map", async () => {
    const tiny = await sharp({
      create: { width: 2, height: 200, channels: 3, background: "#ffffff" },
    })
      .png()
      .toBuffer();
    await expect(measureMapRender(tiny)).rejects.toThrow("too small");
  });
});
