import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { citySchema, type City } from "./schemas";

export interface CuratedCityFile {
  cc: string;
  slug: string;
  path: string;
  city: City;
}

export function loadCuratedCityFiles(
  dataRoot = path.join(process.cwd(), "data", "cities"),
): CuratedCityFile[] {
  const out: CuratedCityFile[] = [];
  let countryDirs: string[] = [];
  try {
    countryDirs = readdirSync(dataRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
  } catch {
    return out;
  }
  for (const cc of countryDirs) {
    const dir = path.join(dataRoot, cc);
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      const filePath = path.join(dir, entry.name);
      const slug = entry.name.replace(/\.json$/, "");
      const raw = JSON.parse(readFileSync(filePath, "utf8")) as unknown;
      const city = citySchema.parse(raw);
      out.push({ cc, slug, path: filePath, city });
    }
  }
  return out;
}

export function loadCuratedCities(dataRoot?: string): City[] {
  return loadCuratedCityFiles(dataRoot).map((f) => f.city);
}
