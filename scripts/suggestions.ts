import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { countrySchema, type Country } from "../src/data/country-schema";
import {
  citySchema,
  linkSchema,
  placeSchema,
  type City,
  type Link,
  type Place,
} from "../src/lib/schemas";
import { findUtmParam, isHttpsUrl, validateCityObject } from "../src/lib/validate";

export type SuggestionKind = "link" | "place" | "report" | "city";

export interface LinkSubmission {
  cc: string;
  slug: string | null;
  link: Link;
}

export interface PlaceSubmission {
  cc: string;
  slug: string;
  place: Place;
}

export interface CitySubmission {
  city: City;
}

export interface ReportSubmission {
  cc: string;
  slug: string | null;
  url: string;
  reportType: "broken" | "wrong";
  correctUrl: string | null;
}

export class SubmissionError extends Error {}

const CITY_SLUG_LABEL = "City slug (optional for country-level links)";

function required(body: string, label: string): string {
  const value = readField(body, label);
  if (!value) throw new SubmissionError(`**${label}** is required.`);
  return value;
}

export function readField(body: string, label: string): string {
  const lines = body.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `### ${label}`);
  if (start < 0) return "";
  const value: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith("### ")) break;
    value.push(line);
  }
  const result = value.join("\n").trim();
  return result === "_No response_" ? "" : result;
}

export function detectKind(title: string): SuggestionKind {
  const normalized = title.toLowerCase();
  if (normalized.includes("suggest a place")) return "place";
  if (normalized.includes("report a broken")) return "report";
  if (normalized.includes("request a city")) return "city";
  if (normalized.includes("suggest a link")) return "link";
  throw new SubmissionError("The issue title does not match a supported suggestion form.");
}

function parseCc(body: string): string {
  const cc = required(body, "Country code").toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) {
    throw new SubmissionError("**Country code** must be a two-letter ISO country code.");
  }
  return cc;
}

function parseSlug(value: string): string {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)) {
    throw new SubmissionError("**City slug** must be lowercase kebab-case.");
  }
  return value;
}

function parseCitySlug(body: string): string {
  return parseSlug(required(body, "City slug"));
}

function parseOptionalCitySlug(body: string): string | null {
  const value = readField(body, CITY_SLUG_LABEL);
  return value ? parseSlug(value) : null;
}

function assertCleanUrl(url: string): void {
  if (!isHttpsUrl(url)) throw new SubmissionError("URLs must be valid and use `https://`.");
  const tracking = findUtmParam(url);
  if (tracking) {
    throw new SubmissionError(`Tracking parameter **${tracking}** is not allowed.`);
  }
}

function validationMessage(error: { issues: { path: PropertyKey[]; message: string }[] }): string {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "submission"}: ${issue.message}`)
    .join("; ");
}

export function parseLinkSubmission(body: string, today: string): LinkSubmission {
  const freeValue = required(body, "Free to access");
  if (freeValue !== "Yes" && freeValue !== "No") {
    throw new SubmissionError("**Free to access** must be Yes or No.");
  }
  const candidate = {
    title: required(body, "Link title"),
    url: required(body, "URL"),
    type: required(body, "Link type"),
    language: required(body, "Language code").toLowerCase(),
    description: required(body, "Description"),
    free: freeValue === "Yes",
    verified: today,
  };
  assertCleanUrl(candidate.url);
  const parsed = linkSchema.safeParse(candidate);
  if (!parsed.success) throw new SubmissionError(validationMessage(parsed.error));
  return { cc: parseCc(body), slug: parseOptionalCitySlug(body), link: parsed.data };
}

export function parsePlaceSubmission(body: string, today: string): PlaceSubmission {
  const website = readField(body, "Website (optional)");
  if (website) assertCleanUrl(website);
  const tags = readField(body, "Tags (optional)")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const candidate = {
    name: required(body, "Place name"),
    category: required(body, "Category"),
    lat: Number(required(body, "Latitude")),
    lon: Number(required(body, "Longitude")),
    ...(website ? { url: website } : {}),
    tags,
    note: readField(body, "Note (optional)"),
    source: "curated",
    verified: today,
  };
  const parsed = placeSchema.safeParse(candidate);
  if (!parsed.success) throw new SubmissionError(validationMessage(parsed.error));
  return { cc: parseCc(body), slug: parseCitySlug(body), place: parsed.data };
}

export function parseCitySubmission(body: string): CitySubmission {
  const candidate = {
    name: required(body, "City name"),
    country: parseCc(body),
    slug: parseCitySlug(body),
    lat: Number(required(body, "Latitude")),
    lon: Number(required(body, "Longitude")),
    links: [],
    places: [],
  };
  const parsed = citySchema.safeParse(candidate);
  if (!parsed.success) throw new SubmissionError(validationMessage(parsed.error));
  return { city: parsed.data };
}

export function parseReportSubmission(body: string): ReportSubmission {
  const url = required(body, "URL");
  assertCleanUrl(url);
  const reportValue = required(body, "Report type");
  if (reportValue !== "Broken link" && reportValue !== "Wrong or outdated link") {
    throw new SubmissionError("**Report type** is invalid.");
  }
  const correctUrl = readField(body, "Correct URL (optional)");
  if (correctUrl) assertCleanUrl(correctUrl);
  return {
    cc: parseCc(body),
    slug: parseOptionalCitySlug(body),
    url,
    reportType: reportValue === "Broken link" ? "broken" : "wrong",
    correctUrl: correctUrl || null,
  };
}

export async function checkSuggestionUrl(url: string): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "third-places-suggestions/1.0 (+https://github.com/RafailDD/third_place)",
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
      },
    });
    await response.body?.cancel().catch(() => undefined);
    if (response.status < 200 || response.status >= 300) {
      throw new SubmissionError(
        `The URL returned HTTP ${response.status}; it could not be verified.`,
      );
    }
  } catch (error) {
    if (error instanceof SubmissionError) throw error;
    throw new SubmissionError("The URL could not be opened for verification.");
  } finally {
    clearTimeout(timer);
  }
}

function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, "utf8")) as T;
}

function writeJson(filePath: string, data: unknown): void {
  writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

function cityFile(root: string, cc: string, slug: string): { filePath: string; city: City } {
  const filePath = path.join(root, "data", "cities", cc.toLowerCase(), `${slug}.json`);
  if (!existsSync(filePath)) {
    throw new SubmissionError(
      `No curated city exists at \`data/cities/${cc.toLowerCase()}/${slug}.json\`.`,
    );
  }
  return { filePath, city: readJson<City>(filePath) };
}

function countryFile(root: string, cc: string): { filePath: string; country: Country } {
  const filePath = path.join(root, "data", "countries", `${cc.toLowerCase()}.json`);
  if (!existsSync(filePath)) {
    throw new SubmissionError(
      `No curated country exists at \`data/countries/${cc.toLowerCase()}.json\`.`,
    );
  }
  return { filePath, country: readJson<Country>(filePath) };
}

function assertCityValid(city: City, cc: string, slug: string): void {
  const errors = validateCityObject(city, { expectedCc: cc.toLowerCase(), expectedSlug: slug });
  if (errors.length > 0) throw new SubmissionError(errors.join("; "));
}

function assertCountryValid(country: Country, cc: string): void {
  const parsed = countrySchema.safeParse(country);
  if (!parsed.success) throw new SubmissionError(validationMessage(parsed.error));
  if (country.code !== cc)
    throw new SubmissionError("The country code does not match its data file.");
  const urls = new Set<string>();
  for (const link of country.links) {
    assertCleanUrl(link.url);
    if (urls.has(link.url)) throw new SubmissionError(`Duplicate URL: ${link.url}`);
    urls.add(link.url);
  }
}

async function applyLink(
  root: string,
  submission: LinkSubmission,
): Promise<{ file: string; summary: string }> {
  await checkSuggestionUrl(submission.link.url);
  if (submission.slug) {
    const { filePath, city } = cityFile(root, submission.cc, submission.slug);
    if (city.links.some((link) => link.url === submission.link.url)) {
      throw new SubmissionError("This URL is already published for the city.");
    }
    city.links.push(submission.link);
    assertCityValid(city, submission.cc, submission.slug);
    writeJson(filePath, city);
    return {
      file: path.relative(root, filePath),
      summary: `Added **${submission.link.title}** to **${city.name}**.`,
    };
  }
  const { filePath, country } = countryFile(root, submission.cc);
  if (country.links.some((link) => link.url === submission.link.url)) {
    throw new SubmissionError("This URL is already published for the country.");
  }
  country.links.push(submission.link);
  assertCountryValid(country, submission.cc);
  writeJson(filePath, country);
  return {
    file: path.relative(root, filePath),
    summary: `Added **${submission.link.title}** to **${country.name}** country links.`,
  };
}

async function applyPlace(
  root: string,
  submission: PlaceSubmission,
): Promise<{ file: string; summary: string }> {
  if (submission.place.url) await checkSuggestionUrl(submission.place.url);
  const { filePath, city } = cityFile(root, submission.cc, submission.slug);
  if (city.places.some((place) => place.name === submission.place.name)) {
    throw new SubmissionError("A place with this name is already published for the city.");
  }
  city.places.push(submission.place);
  assertCityValid(city, submission.cc, submission.slug);
  writeJson(filePath, city);
  return {
    file: path.relative(root, filePath),
    summary: `Added **${submission.place.name}** to **${city.name}** places.`,
  };
}

function applyCity(root: string, submission: CitySubmission): { file: string; summary: string } {
  const { city } = submission;
  const filePath = path.join(
    root,
    "data",
    "cities",
    city.country.toLowerCase(),
    `${city.slug}.json`,
  );
  if (existsSync(filePath)) throw new SubmissionError("This city already has a data file.");
  assertCityValid(city, city.country, city.slug);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeJson(filePath, city);
  return {
    file: path.relative(root, filePath),
    summary: `Created an empty curated city file for **${city.name}**.`,
  };
}

async function applyReport(
  root: string,
  submission: ReportSubmission,
  today: string,
): Promise<{ file: string; summary: string }> {
  const target = submission.slug
    ? cityFile(root, submission.cc, submission.slug)
    : countryFile(root, submission.cc);
  const collection = "city" in target ? target.city : target.country;
  const link = collection.links.find((candidate) => candidate.url === submission.url) as
    (Link & { status?: string }) | undefined;
  if (!link)
    throw new SubmissionError(
      "The reported URL is not published at that city or country location.",
    );
  if (submission.reportType === "broken") {
    if (link.status === "broken")
      throw new SubmissionError("This link is already marked as broken.");
    link.status = "broken";
  } else {
    if (!submission.correctUrl) {
      throw new SubmissionError(
        "**Correct URL (optional)** is required for a wrong or outdated link.",
      );
    }
    await checkSuggestionUrl(submission.correctUrl);
    if (collection.links.some((candidate) => candidate.url === submission.correctUrl)) {
      throw new SubmissionError("The correct URL is already published at this location.");
    }
    link.url = submission.correctUrl;
    link.verified = today;
    delete link.status;
  }
  if ("city" in target) assertCityValid(target.city, submission.cc, submission.slug as string);
  else assertCountryValid(target.country, submission.cc);
  writeJson(target.filePath, collection);
  return {
    file: path.relative(root, target.filePath),
    summary:
      submission.reportType === "broken"
        ? `Marked **${submission.url}** as broken.`
        : `Replaced **${submission.url}** with **${submission.correctUrl}**.`,
  };
}

export async function runSuggestion(
  root: string,
  title: string,
  body: string,
  issueNumber: number,
  today: string,
): Promise<string> {
  const kind = detectKind(title);
  let result: { file: string; summary: string };
  if (kind === "link") result = await applyLink(root, parseLinkSubmission(body, today));
  else if (kind === "place") result = await applyPlace(root, parsePlaceSubmission(body, today));
  else if (kind === "city") result = applyCity(root, parseCitySubmission(body));
  else result = await applyReport(root, parseReportSubmission(body), today);
  return [
    `## Approved suggestion from issue #${issueNumber}`,
    "",
    result.summary,
    "",
    `- Changed file: \`${result.file}\``,
    `- Source issue: #${issueNumber}`,
    "- Schema and URL checks passed. Nothing is published until the owner merges this pull request.",
    "",
  ].join("\n");
}

async function main(): Promise<void> {
  const summaryPath = process.env.SUGGESTION_SUMMARY;
  const errorPath = process.env.SUGGESTION_ERROR;
  try {
    const title = process.env.ISSUE_TITLE ?? "";
    const body = process.env.ISSUE_BODY ?? "";
    const issueNumber = Number(process.env.ISSUE_NUMBER);
    if (!Number.isInteger(issueNumber) || issueNumber <= 0) {
      throw new SubmissionError("The source issue number is missing.");
    }
    const today = process.env.SUGGESTION_TODAY ?? new Date().toISOString().slice(0, 10);
    const summary = await runSuggestion(process.cwd(), title, body, issueNumber, today);
    if (summaryPath) writeFileSync(summaryPath, summary);
    console.log(summary);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const comment = [
      "Thanks for your submission. It could not be processed automatically:",
      "",
      `> ${message}`,
      "",
      "No data was changed. Please update the issue with valid, verifiable information; the owner can then review it again.",
      "",
    ].join("\n");
    if (errorPath) writeFileSync(errorPath, comment);
    console.error(message);
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) await main();
