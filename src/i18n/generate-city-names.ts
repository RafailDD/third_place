import { writeFileSync } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import AdmZip from "adm-zip";
import { loadCuratedCityFiles } from "../lib/cities";
import { distanceKm } from "../lib/geo";
import { normalize } from "../lib/search";
import { LOCALES, isLocale, type Locale } from "./config";
import type { CityNameMap } from "./cityNames";
import type { City } from "../lib/schemas";

interface CityRecord {
  id: string;
  name: string;
  ascii: string;
  country: string;
  lat: number;
  lon: number;
  population: number;
}

interface AlternateCandidate {
  name: string;
  rank: [number, number, number, number];
}

function readCityRecords(zipPath: string): CityRecord[] {
  const zip = new AdmZip(zipPath);
  const entry = zip.getEntries().find((candidate) => candidate.entryName === "cities15000.txt");
  if (!entry) throw new Error("cities15000.txt not found in the GeoNames archive");
  const records: CityRecord[] = [];
  for (const line of entry.getData().toString("utf8").split("\n")) {
    if (!line) continue;
    const fields = line.split("\t");
    if (fields.length < 15) continue;
    records.push({
      id: fields[0],
      name: fields[1],
      ascii: fields[2],
      country: fields[8],
      lat: Number(fields[4]),
      lon: Number(fields[5]),
      population: Number(fields[14] ?? 0),
    });
  }
  return records;
}

export function selectCityRecord(city: City, records: CityRecord[]): CityRecord {
  const name = normalize(city.name);
  const nearby = records.filter(
    (record) =>
      record.country === city.country &&
      Number.isFinite(record.lat) &&
      Number.isFinite(record.lon) &&
      distanceKm(city.lat, city.lon, record.lat, record.lon) <= 80,
  );
  const exact = nearby.filter(
    (record) => normalize(record.name) === name || normalize(record.ascii) === name,
  );
  const candidates =
    exact.length > 0
      ? exact
      : nearby.filter((record) => distanceKm(city.lat, city.lon, record.lat, record.lon) <= 15);
  candidates.sort(
    (a, b) =>
      b.population - a.population ||
      distanceKm(city.lat, city.lon, a.lat, a.lon) - distanceKm(city.lat, city.lon, b.lat, b.lon),
  );
  const selected = candidates[0];
  if (!selected) throw new Error(`No GeoNames record matched ${city.country}/${city.slug}`);
  return selected;
}

export function alternateRank(fields: string[]): [number, number, number, number] {
  return [
    fields[6] === "1" ? 1 : 0,
    fields[4] === "1" ? 0 : 1,
    fields[5] === "1" ? 0 : 1,
    fields[3].length,
  ];
}

function betterCandidate(
  candidate: AlternateCandidate,
  current: AlternateCandidate | undefined,
): boolean {
  if (!current) return true;
  for (let index = 0; index < candidate.rank.length; index += 1) {
    if (candidate.rank[index] !== current.rank[index])
      return candidate.rank[index] < current.rank[index];
  }
  return candidate.name.localeCompare(current.name) < 0;
}

async function main(): Promise<void> {
  const citiesZip = process.env.GEONAMES_CITIES_ZIP;
  const alternatesZip = process.env.GEONAMES_ALTERNATES_ZIP;
  if (!citiesZip || !alternatesZip) {
    throw new Error(
      "Set GEONAMES_CITIES_ZIP and GEONAMES_ALTERNATES_ZIP to downloaded GeoNames archives",
    );
  }
  const records = readCityRecords(citiesZip);
  const curated = loadCuratedCityFiles();
  const targets = new Map<string, { id: string; name: string }>();
  for (const file of curated) {
    const record = selectCityRecord(file.city, records);
    targets.set(record.id, { id: `${file.cc}/${file.slug}`, name: file.city.name });
    console.log(`${file.cc}/${file.slug} → ${record.id} ${record.name}`);
  }

  const selected = new Map<string, AlternateCandidate>();
  const child = spawn("unzip", ["-p", alternatesZip, "alternateNamesV2.txt"], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const closed = new Promise<number>((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) => resolve(code ?? 1));
  });
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
  for await (const line of lines) {
    const fields = line.split("\t");
    const target = targets.get(fields[1]);
    const locale = fields[2];
    if (!target || !isLocale(locale) || locale === "en" || fields[7] === "1") continue;
    const name = fields[3]?.trim();
    if (!name) continue;
    const key = `${target.id}:${locale}`;
    const candidate = { name, rank: alternateRank(fields) };
    if (betterCandidate(candidate, selected.get(key))) selected.set(key, candidate);
  }
  if ((await closed) !== 0) throw new Error("unzip failed while reading alternateNamesV2.txt");

  const output: CityNameMap = {};
  for (const target of [...targets.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const localized: Partial<Record<Locale, string>> = {};
    for (const locale of LOCALES) {
      if (locale === "en") continue;
      const candidate = selected.get(`${target.id}:${locale}`);
      if (candidate) localized[locale] = candidate.name;
    }
    if (Object.keys(localized).length > 0) output[target.id] = localized;
  }
  const destination =
    process.env.GEONAMES_I18N_OUTPUT ?? path.join(process.cwd(), "src", "i18n", "city-names.json");
  writeFileSync(destination, `${JSON.stringify(output, null, 2)}\n`);
  console.log(`Wrote ${Object.keys(output).length} localized curated cities to ${destination}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
