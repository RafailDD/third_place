import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { countrySchema, type Country } from "../src/data/country-schema";
import { findUtmParam, isHttpsUrl } from "../src/lib/validate";

interface CountryFileInput {
  path: string;
  data: unknown;
}

interface CountryIssue {
  path: string;
  errors: string[];
}

function collectFiles(dataRoot: string): CountryFileInput[] {
  const files: CountryFileInput[] = [];
  let entries: string[] = [];
  try {
    entries = readdirSync(dataRoot, { withFileTypes: true })
      .filter((d) => d.isFile() && d.name.endsWith(".json"))
      .map((d) => d.name)
      .sort();
  } catch {
    console.error(`data directory not found: ${dataRoot}`);
    process.exit(1);
  }
  for (const name of entries) {
    const filePath = path.join(dataRoot, name);
    const rel = path.relative(process.cwd(), filePath);
    try {
      files.push({ path: rel, data: JSON.parse(readFileSync(filePath, "utf8")) as unknown });
    } catch (err) {
      files.push({ path: rel, data: { __parseError: String(err) } });
    }
  }
  return files;
}

function validateCountryObject(data: unknown, opts: { expectedCc?: string } = {}): string[] {
  const errors: string[] = [];
  const parsed = countrySchema.safeParse(data);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors.push(`${issue.path.join(".") || "(root)"}: ${issue.message}`);
    }
    return errors;
  }
  const country: Country = parsed.data;

  if (opts.expectedCc !== undefined && country.code.toLowerCase() !== opts.expectedCc) {
    errors.push(`code "${country.code}" does not match file name "${opts.expectedCc}.json"`);
  }

  const citiesDir = path.join(process.cwd(), "data", "cities", country.code.toLowerCase());
  if (!existsSync(citiesDir)) {
    errors.push(`no curated cities under data/cities/${country.code.toLowerCase()}`);
  }

  const seenUrls = new Map<string, string>();
  for (const link of country.links) {
    const where = `links[${link.title}]`;
    if (!isHttpsUrl(link.url)) errors.push(`${where}: URL is not https: ${link.url}`);
    const utm = findUtmParam(link.url);
    if (utm !== null)
      errors.push(`${where}: tracking parameter "${utm}" is not allowed: ${link.url}`);
    const prev = seenUrls.get(link.url);
    if (prev !== undefined) {
      errors.push(`${where}: duplicate URL (also in links[${prev}])`);
    } else {
      seenUrls.set(link.url, link.title);
    }
  }

  return errors;
}

function main(): void {
  const dataRoot = path.join(process.cwd(), "data", "countries");
  const files = collectFiles(dataRoot);
  if (files.length === 0) {
    console.error("no country files found under data/countries");
    process.exit(1);
  }
  const issues: CountryIssue[] = [];
  const seenCodes = new Map<string, string>();
  for (const file of files) {
    const base = file.path.split("/").pop() ?? file.path;
    const expectedCc = base.replace(/\.json$/, "");
    const errors = validateCountryObject(file.data, { expectedCc });
    const parsed = countrySchema.safeParse(file.data);
    if (parsed.success) {
      const key = parsed.data.code.toLowerCase();
      const prev = seenCodes.get(key);
      if (prev !== undefined) {
        errors.push(`duplicate country code "${parsed.data.code}" (also in ${prev})`);
      } else {
        seenCodes.set(key, file.path);
      }
    }
    if (errors.length > 0) issues.push({ path: file.path, errors });
  }
  if (issues.length > 0) {
    for (const issue of issues) {
      console.error(`✗ ${issue.path}`);
      for (const e of issue.errors) console.error(`    - ${e}`);
    }
    console.error(`\n${issues.length} file(s) failed validation`);
    process.exit(1);
  }
  console.log(`✓ ${files.length} country file(s) valid`);
}

main();
