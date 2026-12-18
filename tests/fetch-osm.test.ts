import { describe, expect, it } from "vitest";
import {
  buildOverpassQuery,
  buildOverpassRadiusQuery,
  CAFE_LIMIT,
  categoryForTags,
  countDiff,
  parseOverpassElements,
  stripUtm,
} from "../scripts/fetch-osm";

describe("categoryForTags", () => {
  it("maps libraries and community venues", () => {
    expect(categoryForTags({ amenity: "library" })).toBe("library");
    expect(categoryForTags({ amenity: "community_centre" })).toBe("community-centre");
    expect(categoryForTags({ amenity: "social_centre" })).toBe("community-centre");
    expect(categoryForTags({ amenity: "arts_centre" })).toBe("community-centre");
  });

  it("maps hackerspaces and makerspaces", () => {
    expect(categoryForTags({ leisure: "hackerspace" })).toBe("makerspace");
    expect(categoryForTags({ leisure: "makerspace" })).toBe("makerspace");
    expect(categoryForTags({ amenity: "makerspace" })).toBe("makerspace");
  });

  it("maps board-game cafes and pubs to boardgames, ahead of plain cafe", () => {
    expect(categoryForTags({ amenity: "cafe", board_games: "yes" })).toBe("boardgames");
    expect(categoryForTags({ amenity: "pub", board_games: "yes" })).toBe("boardgames");
    expect(categoryForTags({ amenity: "cafe" })).toBe("cafe");
  });

  it("returns null for unrelated tags", () => {
    expect(categoryForTags({ amenity: "restaurant" })).toBeNull();
    expect(categoryForTags({ shop: "books" })).toBeNull();
    expect(categoryForTags({})).toBeNull();
  });
});

describe("buildOverpassQuery", () => {
  it("scopes to the city administrative area and the third-place tags", () => {
    const q = buildOverpassQuery("Lyon");
    expect(q).toContain('rel["boundary"="administrative"]["name"~"^Lyon$",i]');
    expect(q).toContain("map_to_area");
    expect(q).toContain('["amenity"~"^(library|community_centre|arts_centre|social_centre)$"]');
    expect(q).toContain('["leisure"~"^(hackerspace|makerspace)$"]');
    expect(q).toContain('["board_games"="yes"]');
    expect(q).toContain('["amenity"="cafe"]');
    expect(q).toContain("out center;");
  });

  it("escapes regex special characters in the city name", () => {
    const q = buildOverpassQuery("Aix-en-Provence (test)");
    expect(q).toContain("Aix-en-Provence \\(test\\)");
    expect(q).not.toContain("(test)$");
  });
});

describe("buildOverpassRadiusQuery", () => {
  it("scopes to a radius around the city centre", () => {
    const q = buildOverpassRadiusQuery(45.764, 4.8357);
    expect(q).toContain("node(around:15000,45.764,4.8357)");
    expect(q).toContain('["amenity"~"^(library|community_centre|arts_centre|social_centre)$"]');
    expect(q).toContain("out center;");
  });
});

describe("stripUtm", () => {
  it("removes utm_* params and keeps the rest", () => {
    expect(stripUtm("https://example.com/cafe?utm_source=x&id=3")).toBe(
      "https://example.com/cafe?id=3",
    );
    expect(stripUtm("https://example.com/")).toBe("https://example.com/");
  });
});

describe("parseOverpassElements", () => {
  const cityLat = 45.764;
  const cityLon = 4.8357;

  it("maps nodes and ways to places with osmId, coords and website", () => {
    const places = parseOverpassElements(
      [
        {
          type: "node",
          id: 1,
          lat: 45.764,
          lon: 4.8357,
          tags: {
            name: "Bibliothèque",
            amenity: "library",
            website: "https://example.com/?utm_source=x",
          },
        },
        {
          type: "way",
          id: 2,
          center: { lat: 45.765, lon: 4.836 },
          tags: {
            name: "Café Ludique",
            amenity: "cafe",
            board_games: "yes",
            "contact:website": "https://cafe.example.com",
          },
        },
      ],
      cityLat,
      cityLon,
    );
    expect(places).toHaveLength(2);
    const lib = places.find((p) => p.name === "Bibliothèque");
    expect(lib).toMatchObject({
      category: "library",
      osmId: "node/1",
      url: "https://example.com/",
    });
    const cafe = places.find((p) => p.name === "Café Ludique");
    expect(cafe).toMatchObject({
      category: "boardgames",
      osmId: "way/2",
      url: "https://cafe.example.com/",
    });
  });

  it("skips unnamed, uncategorised, duplicate and far-away elements", () => {
    const places = parseOverpassElements(
      [
        { type: "node", id: 1, lat: 45.764, lon: 4.8357, tags: { amenity: "library" } }, // no name
        { type: "node", id: 2, lat: 45.764, lon: 4.8357, tags: { name: "X", shop: "books" } }, // no category
        {
          type: "node",
          id: 3,
          lat: 45.764,
          lon: 4.8357,
          tags: { name: "Lib", amenity: "library" },
        },
        {
          type: "node",
          id: 3,
          lat: 45.764,
          lon: 4.8357,
          tags: { name: "Lib", amenity: "library" },
        }, // duplicate id
        {
          type: "node",
          id: 4,
          lat: 48.8566,
          lon: 2.3522,
          tags: { name: "Paris Lib", amenity: "library" },
        }, // too far
      ],
      cityLat,
      cityLon,
    );
    expect(places).toHaveLength(1);
    expect(places[0].name).toBe("Lib");
  });

  it("caps the number of cafes per city", () => {
    const elements = Array.from({ length: CAFE_LIMIT + 20 }, (_, i) => ({
      type: "node" as const,
      id: i + 1,
      lat: cityLat + i * 0.0001,
      lon: cityLon,
      tags: { name: `Cafe ${i}`, amenity: "cafe", opening_hours: "Mo-Fr 08:00-18:00" },
    }));
    const places = parseOverpassElements(elements, cityLat, cityLon);
    expect(places.filter((p) => p.category === "cafe")).toHaveLength(CAFE_LIMIT);
  });
});

describe("countDiff", () => {
  const base = { name: "A", category: "cafe" as const, lat: 1, lon: 1, osmId: "node/1" };
  it("counts added, removed and changed by osmId", () => {
    const oldP = [base, { ...base, osmId: "node/2", name: "B" }];
    const newP = [
      base,
      { ...base, osmId: "node/2", name: "B2" },
      { ...base, osmId: "node/3", name: "C" },
    ];
    expect(countDiff(oldP, newP)).toEqual({ added: 1, removed: 0, changed: 1 });
    expect(countDiff(newP, oldP)).toEqual({ added: 0, removed: 1, changed: 1 });
  });
});
