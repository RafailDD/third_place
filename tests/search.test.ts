import { describe, expect, it } from "vitest";
import {
  describeEntry,
  findCurated,
  fuzzyScore,
  levenshteinWithin,
  maxTypoDistance,
  normalize,
  rankCities,
  scoreEntry,
  slugifyCityName,
  type CityIndexEntry,
} from "../src/lib/search";

const entry = (
  name: string,
  ascii: string,
  cc: string,
  admin: string,
  lat: number,
  lon: number,
  pop: number,
): CityIndexEntry => [name, ascii, cc, admin, lat, lon, pop];

const INDEX: CityIndexEntry[] = [
  entry("Paris", "Paris", "FR", "IDF", 48.8566, 2.3522, 2165423),
  entry("Paris", "Paris", "US", "TX", 33.6617, -95.5555, 25171),
  entry("München", "Munchen", "DE", "BY", 48.1351, 11.582, 1471508),
  entry("New York City", "New York City", "US", "NY", 40.7128, -74.006, 8804190),
  entry("York", "York", "GB", "ENG", 53.9591, -1.0873, 208400),
  entry("Saint-Étienne", "Saint-Etienne", "FR", "ARA", 45.4397, 4.3872, 170718),
  entry("Lyon", "Lyon", "FR", "ARA", 45.764, 4.8357, 522228),
  entry("Los Angeles", "Los Angeles", "US", "CA", 34.0522, -118.2437, 3898747),
];

describe("normalize", () => {
  it("strips diacritics and lowercases", () => {
    expect(normalize("  Saint-Étienne ")).toBe("saint-etienne");
    expect(normalize("MÜNCHEN")).toBe("munchen");
  });
});

describe("slugifyCityName", () => {
  it("creates valid slugs from accented and multi-word city names", () => {
    expect(slugifyCityName("São Paulo")).toBe("sao-paulo");
    expect(slugifyCityName("Saint-Étienne")).toBe("saint-etienne");
    expect(slugifyCityName("  Kraków  ")).toBe("krakow");
  });
});

describe("levenshteinWithin", () => {
  it("computes small distances and early-exits beyond max", () => {
    expect(levenshteinWithin("paris", "paris", 2)).toBe(0);
    expect(levenshteinWithin("pariss", "paris", 2)).toBe(1);
    expect(levenshteinWithin("pariz", "paris", 2)).toBe(1);
    expect(levenshteinWithin("london", "paris", 2)).toBe(3);
    expect(levenshteinWithin("london", "paris", 6)).toBe(6);
    expect(levenshteinWithin("london", "paris", 5)).toBe(6); // early-exit: > max
  });
});

describe("maxTypoDistance", () => {
  it("allows more typos for longer queries", () => {
    expect(maxTypoDistance(3)).toBe(1);
    expect(maxTypoDistance(6)).toBe(2);
    expect(maxTypoDistance(12)).toBe(3);
  });
});

describe("scoreEntry", () => {
  it("ranks exact above prefix above token above substring", () => {
    const e = entry("Lyon", "Lyon", "FR", "ARA", 0, 0, 1);
    expect(scoreEntry("lyon", e)).toBeGreaterThan(scoreEntry("ly", e));
    expect(scoreEntry("ly", e)).toBeGreaterThan(0);
    const ny = entry("New York City", "New York City", "US", "NY", 0, 0, 1);
    expect(scoreEntry("york", ny)).toBeGreaterThan(scoreEntry("ork", ny));
    expect(scoreEntry("zzz", e)).toBe(0);
  });
});

describe("fuzzyScore", () => {
  it("matches near-miss spellings within the allowed distance", () => {
    const paris = entry("Paris", "Paris", "FR", "IDF", 0, 0, 1);
    expect(fuzzyScore("paris", paris, 2)).toBeGreaterThan(0);
    expect(fuzzyScore("pariss", paris, 1)).toBeGreaterThan(0);
    expect(fuzzyScore("pariss", paris, 0)).toBe(0);
    expect(fuzzyScore("london", paris, 2)).toBe(0);
  });
});

describe("rankCities", () => {
  it("returns nothing for queries shorter than 2 chars", () => {
    expect(rankCities("l", INDEX)).toEqual([]);
    expect(rankCities("", INDEX)).toEqual([]);
  });

  it("ranks prefix matches first and breaks ties by population", () => {
    const res = rankCities("paris", INDEX);
    expect(res[0][2]).toBe("FR");
    expect(res[0][6]).toBe(2165423);
    expect(res.some((e) => e[2] === "US" && e[3] === "TX")).toBe(true);
  });

  it("is typo-tolerant", () => {
    const res = rankCities("pariss", INDEX);
    expect(res[0][0]).toBe("Paris");
    const res2 = rankCities("lyo", INDEX);
    expect(res2.some((e) => e[0] === "Lyon")).toBe(true);
  });

  it("is diacritic-insensitive", () => {
    const res = rankCities("munchen", INDEX);
    expect(res[0][0]).toBe("München");
  });

  it("matches the second word of multi-word names", () => {
    const res = rankCities("york", INDEX);
    const names = res.map((e) => e[0]);
    expect(names).toContain("New York City");
    expect(names).toContain("York");
    expect(res[0][0]).toBe("York"); // prefix match on the full name outranks a second-word match
  });

  it("supports a 'city, country' form to disambiguate", () => {
    const res = rankCities("paris, us", INDEX);
    expect(res.length).toBeGreaterThan(0);
    expect(res.every((e) => e[2] === "US")).toBe(true);
  });

  it("respects the result limit", () => {
    const big: CityIndexEntry[] = [];
    for (let i = 0; i < 50; i++)
      big.push(entry(`Testville${i}`, `Testville${i}`, "DE", "BE", 0, 0, i));
    expect(rankCities("testville", big, 8)).toHaveLength(8);
    expect(rankCities("testville", big, 8)[0][6]).toBe(49); // highest population first
  });
});

describe("findCurated", () => {
  const curated = [
    { cc: "fr", slug: "lyon", name: "Lyon" },
    { cc: "fr", slug: "saint-etienne", name: "Saint-Étienne" },
  ];
  it("matches on country code and normalized name", () => {
    expect(findCurated("FR", "Lyon", curated)?.slug).toBe("lyon");
    expect(findCurated("fr", "Saint-Etienne", curated)?.slug).toBe("saint-etienne");
    expect(findCurated("de", "Lyon", curated)).toBeUndefined();
  });
});

describe("describeEntry", () => {
  it("shows admin region, country code and population", () => {
    expect(describeEntry(entry("Lyon", "Lyon", "FR", "ARA", 0, 0, 522228))).toBe(
      "ARA, FR · pop. 522,228",
    );
  });
});
