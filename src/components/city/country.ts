import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { countrySchema, type Country } from "../../data/country-schema";
import { isLinkVisible } from "../../lib/schemas";

export function loadCountry(
  cc: string,
  dataRoot = path.join(process.cwd(), "data", "countries"),
): Country | null {
  const filePath = path.join(dataRoot, `${cc.toLowerCase()}.json`);
  if (!existsSync(filePath)) return null;
  const parsed = countrySchema.safeParse(JSON.parse(readFileSync(filePath, "utf8")) as unknown);
  if (!parsed.success) return null;
  parsed.data.links = parsed.data.links.filter(isLinkVisible);
  return parsed.data;
}
