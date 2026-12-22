import { describe, expect, it } from "vitest";
import { countryCodeToFlag } from "../src/lib/flags";

describe("countryCodeToFlag", () => {
  it("maps ISO alpha-2 codes to regional indicator emoji", () => {
    expect(countryCodeToFlag("FR")).toBe("🇫🇷");
    expect(countryCodeToFlag("de")).toBe("🇩🇪");
    expect(countryCodeToFlag("JP")).toBe("🇯🇵");
    expect(countryCodeToFlag("US")).toBe("🇺🇸");
  });

  it("returns an empty string for invalid input", () => {
    expect(countryCodeToFlag("")).toBe("");
    expect(countryCodeToFlag("FRA")).toBe("");
    expect(countryCodeToFlag("12")).toBe("");
    expect(countryCodeToFlag("F!")).toBe("");
  });
});
