import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  coordsWithinRoughArea,
  distanceKm,
  findUtmParam,
  isHttpsUrl,
  isIsoDate,
  validateCityCollection,
  validateCityObject,
} from "../src/lib/validate";

const validCity = {
  name: "Lyon",
  country: "FR",
  slug: "lyon",
  lat: 45.764,
  lon: 4.8357,
  links: [
    {
      title: "Agenda",
      url: "https://www.lyon.fr/agenda",
      type: "official",
      language: "fr",
      description: "Official agenda.",
      free: true,
      verified: "2026-12-11",
    },
  ],
  places: [
    {
      name: "Parc",
      category: "park",
      lat: 45.7754,
      lon: 4.8545,
      tags: ["free"],
      note: "",
      source: "curated",
      verified: "2026-12-11",
    },
  ],
};

describe("url helpers", () => {
  it("isHttpsUrl only accepts https", () => {
    expect(isHttpsUrl("https://example.com")).toBe(true);
    expect(isHttpsUrl("http://example.com")).toBe(false);
    expect(isHttpsUrl("not a url")).toBe(false);
  });

  it("findUtmParam detects utm_* parameters case-insensitively", () => {
    expect(findUtmParam("https://example.com/?utm_source=newsletter&id=3")).toBe("utm_source");
    expect(findUtmParam("https://example.com/?UTM_MEDIUM=x")).toBe("UTM_MEDIUM");
    expect(findUtmParam("https://example.com/?id=3&utm_term=abc")).toBe("utm_term");
    expect(findUtmParam("https://example.com/?id=3")).toBeNull();
  });

  it("isIsoDate validates real calendar dates", () => {
    expect(isIsoDate("2026-12-11")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026/12/11")).toBe(false);
  });
});

describe("coordinates", () => {
  it("computes a plausible haversine distance", () => {
    expect(distanceKm(45.764, 4.8357, 48.8566, 2.3522)).toBeGreaterThan(380);
    expect(distanceKm(45.764, 4.8357, 48.8566, 2.3522)).toBeLessThan(410);
  });

  it("keeps places inside the city rough area and rejects far-away ones", () => {
    expect(coordsWithinRoughArea(45.7754, 4.8545, 45.764, 4.8357)).toBe(true);
    expect(coordsWithinRoughArea(48.8566, 2.3522, 45.764, 4.8357)).toBe(false);
  });
});

describe("validateCityObject", () => {
  it("accepts a valid city", () => {
    expect(validateCityObject(validCity, { expectedSlug: "lyon", expectedCc: "fr" })).toEqual([]);
  });

  it("flags slug/filename mismatch", () => {
    const errors = validateCityObject(validCity, { expectedSlug: "ly0n", expectedCc: "fr" });
    expect(errors.some((e) => e.includes("does not match file name"))).toBe(true);
  });

  it("flags country/folder mismatch", () => {
    const errors = validateCityObject(validCity, { expectedSlug: "lyon", expectedCc: "de" });
    expect(errors.some((e) => e.includes("does not match folder"))).toBe(true);
  });

  it("flags utm parameters and non-https URLs", () => {
    const withUtm = structuredClone(validCity);
    withUtm.links[0].url = "https://example.com/?utm_source=x";
    expect(validateCityObject(withUtm).some((e) => e.includes("utm_source"))).toBe(true);
    const withHttp = structuredClone(validCity);
    withHttp.links[0].url = "http://example.com/";
    expect(validateCityObject(withHttp).some((e) => e.includes("https"))).toBe(true);
  });

  it("flags places outside the city rough area", () => {
    const far = structuredClone(validCity);
    far.places[0].lat = 48.8566;
    far.places[0].lon = 2.3522;
    expect(validateCityObject(far).some((e) => e.includes("outside the rough area"))).toBe(true);
  });
});

describe("validateCityCollection", () => {
  it("detects duplicate slugs", () => {
    const issues = validateCityCollection([
      { path: "data/cities/fr/lyon.json", data: validCity },
      { path: "data/cities/fr/lyon.json.bak.json", data: { ...validCity, slug: "lyon" } },
    ]);
    expect(issues.length).toBeGreaterThan(0);
    expect(issues.flatMap((i) => i.errors).some((e) => e.includes("duplicate city slug"))).toBe(
      true,
    );
  });
});

describe("repository data", () => {
  it("all files under data/cities pass validation", () => {
    const root = path.join(process.cwd(), "data", "cities");
    const files = [];
    for (const cc of readdirSync(root)) {
      for (const name of readdirSync(path.join(root, cc))) {
        if (!name.endsWith(".json")) continue;
        const p = path.join(root, cc, name);
        files.push({
          path: path.relative(process.cwd(), p),
          data: JSON.parse(readFileSync(p, "utf8")) as unknown,
        });
      }
    }
    expect(files.length).toBeGreaterThan(0);
    expect(validateCityCollection(files)).toEqual([]);
  });
});
