import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import AdmZip from "adm-zip";
import { loadCuratedCityFiles } from "../src/lib/cities";

export const GEONAMES_URL = "https://download.geonames.org/export/dump/cities15000.zip";
export const GEONAMES_ATTRIBUTION =
  "City search data from GeoNames (https://www.geonames.org), licensed CC BY 4.0.";

/**
 * One compact search-index entry:
 * [name, asciiName, countryCode, adminRegion, lat, lon, population]
 */
export type CityIndexEntry = [string, string, string, string, number, number, number];

export function parseGeoNamesLine(line: string): CityIndexEntry | null {
  const f = line.split("\t");
  if (f.length < 15) return null;
  const name = f[1]?.trim();
  const ascii = f[2]?.trim();
  const country = f[8]?.trim();
  const admin1 = f[10]?.trim() ?? "";
  const lat = Number(f[4]);
  const lon = Number(f[5]);
  const population = Number(f[14] ?? "0");
  if (!name || !ascii || !country || Number.isNaN(lat) || Number.isNaN(lon)) return null;
  const round4 = (n: number) => Math.round(n * 10000) / 10000;
  return [name, ascii, country, admin1, round4(lat), round4(lon), population];
}

export function parseGeoNamesDump(text: string): CityIndexEntry[] {
  const entries: CityIndexEntry[] = [];
  for (const line of text.split("\n")) {
    if (!line) continue;
    const entry = parseGeoNamesLine(line);
    if (entry !== null) entries.push(entry);
  }
  entries.sort((a, b) => b[6] - a[6]);
  return entries;
}

export async function downloadGeoNamesZip(url: string = GEONAMES_URL): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GeoNames download failed: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export function extractCitiesText(zipBuffer: Buffer): string {
  const zip = new AdmZip(zipBuffer);
  const entry = zip.getEntries().find((e) => e.entryName === "cities15000.txt");
  if (!entry) throw new Error("cities15000.txt not found inside the GeoNames zip");
  return entry.getData().toString("utf8");
}

export function buildIndexFiles(publicDir: string, entries: CityIndexEntry[]): void {
  mkdirSync(publicDir, { recursive: true });
  writeFileSync(path.join(publicDir, "cities-index.json"), JSON.stringify(entries));
  const curated = loadCuratedCityFiles().map((f) => ({
    cc: f.cc,
    slug: f.slug,
    name: f.city.name,
    lat: f.city.lat,
    lon: f.city.lon,
  }));
  writeFileSync(path.join(publicDir, "curated-cities.json"), JSON.stringify(curated));
  writeFileSync(
    path.join(publicDir, "data-attribution.txt"),
    `${GEONAMES_ATTRIBUTION}\nMap tiles © OpenStreetMap contributors, hosted by OpenFreeMap (https://openfreemap.org).\n`,
  );
}

async function main(): Promise<void> {
  console.log("Downloading GeoNames cities15000…");
  const zip = await downloadGeoNamesZip();
  const text = extractCitiesText(zip);
  const entries = parseGeoNamesDump(text);
  const publicDir = path.join(process.cwd(), "public");
  buildIndexFiles(publicDir, entries);
  console.log(`✓ wrote ${entries.length} cities to public/cities-index.json`);
  console.log(`  ${GEONAMES_ATTRIBUTION}`);
}

const isMain =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
