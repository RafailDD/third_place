import { describe, expect, it } from "vitest";
import { citySchema, linkSchema, placeSchema } from "../src/lib/schemas";

const validLink = {
  title: "Agenda",
  url: "https://www.lyon.fr/agenda",
  type: "official",
  language: "fr",
  description: "Official city agenda.",
  free: true,
  verified: "2026-12-11",
};

const validPlace = {
  name: "Parc de la Tête d'Or",
  category: "park",
  lat: 45.7754,
  lon: 4.8545,
  tags: ["free", "family"],
  note: "Big park.",
  source: "curated",
  verified: "2026-12-11",
};

const validCity = {
  name: "Lyon",
  country: "FR",
  slug: "lyon",
  lat: 45.764,
  lon: 4.8357,
  links: [validLink],
  places: [validPlace],
};

describe("linkSchema", () => {
  it("accepts a valid link", () => {
    expect(linkSchema.safeParse(validLink).success).toBe(true);
  });

  it("rejects non-https URLs", () => {
    expect(linkSchema.safeParse({ ...validLink, url: "http://example.com" }).success).toBe(false);
  });

  it("rejects unknown link types", () => {
    expect(linkSchema.safeParse({ ...validLink, type: "news" }).success).toBe(false);
  });

  it("rejects malformed ISO dates", () => {
    expect(linkSchema.safeParse({ ...validLink, verified: "11-12-2026" }).success).toBe(false);
    expect(linkSchema.safeParse({ ...validLink, verified: "2026-13-40" }).success).toBe(false);
  });

  it("accepts the broken status and keeps it on the parsed link", () => {
    const parsed = linkSchema.safeParse({ ...validLink, status: "broken" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.status).toBe("broken");
  });

  it("rejects unknown status values", () => {
    expect(linkSchema.safeParse({ ...validLink, status: "hidden" }).success).toBe(false);
  });
});

describe("placeSchema", () => {
  it("accepts a valid curated place", () => {
    expect(placeSchema.safeParse(validPlace).success).toBe(true);
  });

  it("rejects unknown categories and tags", () => {
    expect(placeSchema.safeParse({ ...validPlace, category: "bar" }).success).toBe(false);
    expect(placeSchema.safeParse({ ...validPlace, tags: ["vip"] }).success).toBe(false);
  });

  it("requires osmId for osm-sourced places", () => {
    expect(placeSchema.safeParse({ ...validPlace, source: "osm" }).success).toBe(false);
    expect(placeSchema.safeParse({ ...validPlace, source: "osm", osmId: "node/123" }).success).toBe(
      true,
    );
  });
});

describe("citySchema", () => {
  it("accepts a valid city", () => {
    expect(citySchema.safeParse(validCity).success).toBe(true);
  });

  it("rejects bad country codes and slugs", () => {
    expect(citySchema.safeParse({ ...validCity, country: "FRA" }).success).toBe(false);
    expect(citySchema.safeParse({ ...validCity, slug: "New York" }).success).toBe(false);
  });

  it("rejects out-of-range coordinates", () => {
    expect(citySchema.safeParse({ ...validCity, lat: 123 }).success).toBe(false);
  });
});
