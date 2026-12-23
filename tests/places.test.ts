import { describe, expect, it } from "vitest";
import { DEDUPE_RADIUS_KM, dedupeOsmPlaces, osmFeatureToPlace, samePlace } from "../src/lib/places";
import type { OsmPlace } from "../src/lib/places";
import type { Place } from "../src/lib/schemas";

const curated = (name: string, lat: number, lon: number, osmId?: string): Place => ({
  name,
  category: "cafe",
  lat,
  lon,
  tags: [],
  note: "",
  source: "curated",
  osmId,
  verified: "2026-12-11",
});

const osm = (name: string, lat: number, lon: number, osmId: string): OsmPlace => ({
  name,
  category: "cafe",
  lat,
  lon,
  osmId,
});

describe("samePlace", () => {
  it("matches on identical osmId", () => {
    expect(samePlace(curated("A", 0, 0, "node/1"), osm("Different name", 5, 5, "node/1"))).toBe(
      true,
    );
  });

  it("matches on same normalized name within 30 m", () => {
    // ~11 m apart
    expect(
      samePlace(
        curated("Café Central", 45.764, 4.8357),
        osm("cafe central", 45.7641, 4.8357, "node/2"),
      ),
    ).toBe(true);
  });

  it("does not match when farther than the radius or names differ", () => {
    // ~111 m apart
    expect(
      samePlace(
        curated("Café Central", 45.764, 4.8357),
        osm("Café Central", 45.765, 4.8357, "node/3"),
      ),
    ).toBe(false);
    expect(
      samePlace(
        curated("Café Central", 45.764, 4.8357),
        osm("Other Place", 45.764, 4.8357, "node/4"),
      ),
    ).toBe(false);
    expect(DEDUPE_RADIUS_KM).toBeLessThanOrEqual(0.03);
  });
});

describe("dedupeOsmPlaces", () => {
  it("drops OSM places duplicating a curated place by osmId or by name+distance", () => {
    const cur = [
      curated("Café Central", 45.764, 4.8357, "node/9"),
      curated("Library", 45.765, 4.836),
    ];
    const list = [
      osm("Café Central", 45.764, 4.8357, "node/100"), // same name+loc as curated
      osm("Whatever", 45.764, 4.8357, "node/9"), // same osmId as curated
      osm(" 独自 Place ", 45.77, 4.84, "node/101"), // unique
    ];
    const res = dedupeOsmPlaces(cur, list);
    expect(res.map((p) => p.osmId)).toEqual(["node/101"]);
  });

  it("deduplicates the OSM list itself", () => {
    const res = dedupeOsmPlaces(
      [],
      [
        osm("Spot", 45.764, 4.8357, "node/1"),
        osm("spot", 45.76405, 4.8357, "way/2"), // same venue as node/1
        osm("Far Spot", 45.78, 4.85, "node/3"),
      ],
    );
    expect(res.map((p) => p.osmId)).toEqual(["node/1", "node/3"]);
  });

  it("keeps everything when there is no overlap", () => {
    const res = dedupeOsmPlaces(
      [curated("A", 0, 0)],
      [osm("B", 10, 10, "node/1"), osm("C", 20, 20, "node/2")],
    );
    expect(res).toHaveLength(2);
  });
});

describe("osmFeatureToPlace", () => {
  const feature = {
    type: "Feature" as const,
    geometry: { type: "Point" as const, coordinates: [4.8357, 45.764] as [number, number] },
    properties: {
      name: "Café Central",
      category: "cafe",
      osmId: "node/1",
      tags: ["wheelchair", "outdoor-seating", "laptop-friendly", "unknown"],
    },
  };

  it("keeps supported tags and ignores unknown values", () => {
    expect(osmFeatureToPlace(feature)?.tags).toEqual([
      "wheelchair",
      "outdoor-seating",
      "laptop-friendly",
    ]);
  });

  it("does not invent tags when the source has none", () => {
    expect(
      osmFeatureToPlace({ ...feature, properties: { ...feature.properties, tags: undefined } })
        ?.tags,
    ).toBeUndefined();
  });
});
