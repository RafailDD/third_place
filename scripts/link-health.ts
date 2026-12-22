import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * Weekly link-health robot.
 *
 * Checks every published link in data/cities/<cc>/<city>.json (all curated cities, all
 * countries) and updates the data files:
 *   - links that load fine get their "verified" date set to the run date,
 *   - a link that fails BROKEN_AFTER_RUNS runs in a row is marked "status": "broken"
 *     (hidden on the site),
 *   - a broken link that loads again is un-marked and re-verified.
 *
 * Politeness: limited concurrency, a minimum interval between request starts, a clear
 * User-Agent, per-request timeout and retries with backoff (honouring Retry-After).
 *
 * Consecutive-failure counts live in a state file (LINK_HEALTH_STATE, kept outside the
 * repo by the workflow via actions/cache) so they survive across runs. A per-city change
 * summary is written to LINK_HEALTH_SUMMARY for the pull-request body.
 *
 * Never deletes data and never touches data/candidates/.
 */

export const USER_AGENT =
  "third-places-link-health/0.1 (+https://github.com/RafailDD/third_place; weekly link check)";
/** Max simultaneous requests. */
export const MAX_CONCURRENCY = 4;
/** Minimum time between the start of two requests. */
export const MIN_REQUEST_INTERVAL_MS = 500;
/** Attempts per link before it counts as failed for this run. */
export const MAX_ATTEMPTS = 3;
/** Backoff base between attempts: wait RETRY_BASE_WAIT_MS * attempt. */
export const RETRY_BASE_WAIT_MS = 5000;
/** Per-attempt timeout. */
export const REQUEST_TIMEOUT_MS = 30000;
/** A link is marked "status": "broken" after this many consecutive failed runs. */
export const BROKEN_AFTER_RUNS = 3;

interface RawLink {
  title?: string;
  url?: string;
  verified?: string;
  status?: string;
  [key: string]: unknown;
}

interface RawCity {
  name?: string;
  links?: RawLink[];
  [key: string]: unknown;
}

interface FailureEntry {
  count: number;
  lastFailure: string;
}

interface LinkHealthState {
  version: 1;
  failures: Record<string, FailureEntry>;
}

export interface CheckResult {
  ok: boolean;
  status: number | null;
  error?: string;
}

interface LinkTask {
  relPath: string;
  filePath: string;
  cityName: string;
  index: number;
  link: RawLink;
  key: string;
}

interface CityReport {
  relPath: string;
  cityName: string;
  checked: number;
  ok: number;
  failed: number;
  verifiedUpdated: number;
  newlyBroken: string[];
  recovered: string[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let nextRequestStart = 0;

/** Spacing gate: at most one request start per MIN_REQUEST_INTERVAL_MS. */
async function throttle(): Promise<void> {
  const now = Date.now();
  const start = Math.max(now, nextRequestStart);
  nextRequestStart = start + MIN_REQUEST_INTERVAL_MS;
  if (start > now) await sleep(start - now);
}

async function fetchOnce(url: string, method: "HEAD" | "GET"): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      method,
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

/** Check one link, with retries and backoff. HEAD first, GET fallback for servers that reject HEAD. */
export async function checkUrl(url: string): Promise<CheckResult> {
  let lastError = "";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      await throttle();
      let res = await fetchOnce(url, "HEAD");
      if (res.status === 405 || res.status === 501) {
        await throttle();
        res = await fetchOnce(url, "GET");
        await res.body?.cancel().catch(() => undefined);
      }
      if (res.status < 400) return { ok: true, status: res.status };
      if (res.status === 429 && attempt < MAX_ATTEMPTS) {
        const retryAfter = Number(res.headers.get("Retry-After"));
        const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 0;
        await sleep(Math.max(wait, RETRY_BASE_WAIT_MS * attempt));
        continue;
      }
      return { ok: false, status: res.status };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      if (attempt < MAX_ATTEMPTS) await sleep(RETRY_BASE_WAIT_MS * attempt);
    }
  }
  return { ok: false, status: null, error: lastError };
}

/** Run tasks through a pool of MAX_CONCURRENCY workers, preserving order. */
async function runPool<T>(items: T[], worker: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const runners = Array.from({ length: Math.min(MAX_CONCURRENCY, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next];
      next += 1;
      await worker(item);
    }
  });
  await Promise.all(runners);
}

function loadState(statePath: string): LinkHealthState {
  if (!existsSync(statePath)) return { version: 1, failures: {} };
  try {
    const raw = JSON.parse(readFileSync(statePath, "utf8")) as Partial<LinkHealthState>;
    if (raw && typeof raw === "object" && raw.failures && typeof raw.failures === "object") {
      return { version: 1, failures: raw.failures };
    }
  } catch {
    // corrupt state: start fresh rather than failing the run
  }
  return { version: 1, failures: {} };
}

function collectCityFiles(dataRoot: string): { relPath: string; filePath: string; raw: RawCity }[] {
  const out: { relPath: string; filePath: string; raw: RawCity }[] = [];
  let countryDirs: string[] = [];
  try {
    countryDirs = readdirSync(dataRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
  } catch {
    return out;
  }
  for (const cc of countryDirs) {
    for (const entry of readdirSync(path.join(dataRoot, cc), { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      const filePath = path.join(dataRoot, cc, entry.name);
      const relPath = path.join(cc, entry.name);
      const raw = JSON.parse(readFileSync(filePath, "utf8")) as RawCity;
      out.push({ relPath, filePath, raw });
    }
  }
  return out;
}

export function renderSummary(
  runDate: string,
  reports: CityReport[],
  totalLinks: number,
  state: LinkHealthState,
): string {
  const lines = [
    `## Link health — ${runDate}`,
    "",
    `Automated weekly check of all ${totalLinks} published links in \`data/cities/\` (every curated city, every country).`,
    `Polite checking: max ${MAX_CONCURRENCY} concurrent requests, at least ${MIN_REQUEST_INTERVAL_MS} ms between request starts, up to ${MAX_ATTEMPTS} attempts with backoff, descriptive User-Agent.`,
    `A link is marked \`"status": "broken"\` after ${BROKEN_AFTER_RUNS} failed runs in a row and is hidden on the site. No data is ever deleted and \`data/candidates/\` is never touched.`,
    "",
  ];
  const changed = reports.filter(
    (r) => r.verifiedUpdated > 0 || r.newlyBroken.length > 0 || r.recovered.length > 0,
  );
  if (changed.length === 0) {
    lines.push(
      "No changes this run: no link reached three consecutive failures and no `verified` dates needed updating.",
      "",
    );
    return lines.join("\n");
  }
  for (const r of reports) {
    lines.push(`### ${r.relPath} — ${r.cityName}`);
    lines.push("");
    lines.push(`- ${r.checked} links checked: ${r.ok} ok, ${r.failed} failed`);
    if (r.verifiedUpdated > 0) lines.push(`- verified dates updated: ${r.verifiedUpdated}`);
    for (const b of r.newlyBroken) lines.push(`- newly marked broken: ${b}`);
    for (const rec of r.recovered) lines.push(`- broken link loads again, un-marked: ${rec}`);
    lines.push("");
  }
  const tracked = Object.keys(state.failures).length;
  if (tracked > 0) {
    lines.push(
      `_ ${tracked} link(s) currently have at least one consecutive failure on record. _`,
      "",
    );
  }
  return lines.join("\n");
}

async function main(): Promise<void> {
  const dataRoot = path.join(process.cwd(), "data", "cities");
  const statePath = process.env.LINK_HEALTH_STATE ?? "link-health-state.json";
  const summaryPath = process.env.LINK_HEALTH_SUMMARY ?? "link-health-summary.md";
  const today = process.env.LINK_HEALTH_TODAY ?? new Date().toISOString().slice(0, 10);
  const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));

  const files = collectCityFiles(dataRoot).filter(
    (f) => only.length === 0 || only.includes(path.basename(f.relPath, ".json")),
  );
  const tasks: LinkTask[] = [];
  for (const f of files) {
    for (const [index, link] of (f.raw.links ?? []).entries()) {
      if (typeof link.url !== "string" || link.url.length === 0) continue;
      tasks.push({
        relPath: f.relPath.replace(/\\/g, "/"),
        filePath: f.filePath,
        cityName: f.raw.name ?? f.relPath,
        index,
        link,
        key: `${f.relPath.replace(/\\/g, "/")}::${link.url}`,
      });
    }
  }
  console.log(`Checking ${tasks.length} links in ${files.length} cities (run date ${today})…`);

  const state = loadState(statePath);
  const seenKeys = new Set<string>();
  const reports = new Map<string, CityReport>();
  const dirtyFiles = new Set<string>();

  for (const f of files) {
    reports.set(f.relPath, {
      relPath: f.relPath,
      cityName: f.raw.name ?? f.relPath,
      checked: 0,
      ok: 0,
      failed: 0,
      verifiedUpdated: 0,
      newlyBroken: [],
      recovered: [],
    });
  }

  await runPool(tasks, async (task) => {
    const report = reports.get(task.relPath);
    if (!report) return;
    seenKeys.add(task.key);
    report.checked += 1;
    const result = await checkUrl(task.link.url as string);
    if (result.ok) {
      report.ok += 1;
      delete state.failures[task.key];
      if (task.link.verified !== today) {
        task.link.verified = today;
        report.verifiedUpdated += 1;
        dirtyFiles.add(task.filePath);
      }
      if (task.link.status === "broken") {
        delete task.link.status;
        report.recovered.push(task.link.title ?? (task.link.url as string));
        dirtyFiles.add(task.filePath);
      }
      console.log(`✓ ${task.key} (HTTP ${result.status})`);
    } else {
      report.failed += 1;
      const prev = state.failures[task.key];
      const count = (prev?.count ?? 0) + 1;
      state.failures[task.key] = { count, lastFailure: today };
      if (count >= BROKEN_AFTER_RUNS && task.link.status !== "broken") {
        task.link.status = "broken";
        report.newlyBroken.push(task.link.title ?? (task.link.url as string));
        dirtyFiles.add(task.filePath);
      }
      console.log(
        `✗ ${task.key} (${result.status ?? "error"}${result.error ? `: ${result.error}` : ""}) — failure ${count}/${BROKEN_AFTER_RUNS}`,
      );
    }
  });

  // Drop state entries for links that no longer exist in the data.
  for (const key of Object.keys(state.failures)) {
    if (!seenKeys.has(key)) delete state.failures[key];
  }

  for (const f of files) {
    if (!dirtyFiles.has(f.filePath)) continue;
    writeFileSync(f.filePath, JSON.stringify(f.raw, null, 2) + "\n");
    console.log(`updated ${f.relPath}`);
  }
  writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n");
  const summary = renderSummary(
    today,
    [...reports.values()].sort((a, b) => a.relPath.localeCompare(b.relPath)),
    tasks.length,
    state,
  );
  writeFileSync(summaryPath, summary);
  console.log(`Wrote ${summaryPath} and ${statePath}`);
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
