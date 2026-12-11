import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { validateCityCollection, type CityFileInput } from "../src/lib/validate";

function collectFiles(dataRoot: string): CityFileInput[] {
  const files: CityFileInput[] = [];
  let countryDirs: string[] = [];
  try {
    countryDirs = readdirSync(dataRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
  } catch {
    console.error(`data directory not found: ${dataRoot}`);
    process.exit(1);
  }
  for (const cc of countryDirs.sort()) {
    const dir = path.join(dataRoot, cc);
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      const filePath = path.join(dir, entry.name);
      const rel = path.relative(process.cwd(), filePath);
      try {
        files.push({ path: rel, data: JSON.parse(readFileSync(filePath, "utf8")) as unknown });
      } catch (err) {
        files.push({ path: rel, data: { __parseError: String(err) } });
      }
    }
  }
  return files;
}

function main(): void {
  const dataRoot = path.join(process.cwd(), "data", "cities");
  const files = collectFiles(dataRoot);
  if (files.length === 0) {
    console.error("no city files found under data/cities");
    process.exit(1);
  }
  const issues = validateCityCollection(files);
  if (issues.length > 0) {
    for (const issue of issues) {
      console.error(`✗ ${issue.path}`);
      for (const e of issue.errors) console.error(`    - ${e}`);
    }
    console.error(`\n${issues.length} file(s) failed validation`);
    process.exit(1);
  }
  console.log(`✓ ${files.length} city file(s) valid`);
}

main();
