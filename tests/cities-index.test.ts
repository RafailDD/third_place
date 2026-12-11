import { describe, expect, it } from "vitest";
import { parseGeoNamesDump, parseGeoNamesLine } from "../scripts/build-cities-index";

const sampleLine = [
  "2988507", // geonameid
  "Lyon", // name
  "Lyon", // asciiname
  "Lugdunum,Lugdun,Lion", // alternatenames
  "45.76404", // lat
  "4.83566", // lon
  "P", // feature class
  "PPLA", // feature code
  "FR", // country
  "FR", // cc2
  "ARA", // admin1
  "69", // admin2
  "", // admin3
  "", // admin4
  "523228", // population
  "168", // elevation
  "168", // dem
  "Europe/Paris", // timezone
  "2024-01-01", // modification date
].join("\t");

describe("parseGeoNamesLine", () => {
  it("parses a cities15000 line into a compact entry", () => {
    const entry = parseGeoNamesLine(sampleLine);
    expect(entry).toEqual(["Lyon", "Lyon", "FR", "ARA", 45.764, 4.8357, 523228]);
  });

  it("returns null for malformed lines", () => {
    expect(parseGeoNamesLine("too\tshort")).toBeNull();
    expect(parseGeoNamesLine("")).toBeNull();
  });
});

describe("parseGeoNamesDump", () => {
  it("parses multiple lines and sorts by population descending", () => {
    const berlin = sampleLine
      .replace("Lyon", "Berlin")
      .replace("45.76404", "52.52001")
      .replace("4.83566", "13.405")
      .replace("FR", "DE")
      .replace("523228", "3645000");
    const entries = parseGeoNamesDump(`${berlin}\n${sampleLine}\n`);
    expect(entries).toHaveLength(2);
    expect(entries[0][0]).toBe("Berlin");
    expect(entries[1][0]).toBe("Lyon");
  });
});
