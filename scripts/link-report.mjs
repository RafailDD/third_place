#!/usr/bin/env node
/**
 * Evaluate a lychee v0.24.2 JSON report ("lychee --format json --output <file>").
 *
 * Usage: node scripts/link-report.mjs <report.json>
 *
 * Exit code 0: no dead links. Exit code 1: dead links found, the lychee run
 * itself failed (LYCHEE_EXIT_CODE other than 0 or 2), or the report is
 * missing, broken or empty (the checker crashed or gave no result).
 *
 * Failing (certainly dead): HTTP 404 or 410, and DNS resolution failures
 * (domain does not exist). Everything else is a warning listed in the job
 * summary with city and address: timeouts, connection errors, HTTP
 * 401/403/429/5xx and any other non-dead error.
 *
 * Report format (lychee v0.24.2): top-level counts plus maps keyed by input
 * source (the data file path). error_map and timeout_map entries look like
 * { "url": "...", "status": { "text": "...", "code": 404 } } or
 * { "url": "...", "status": { "text": "...", "details": "..." } }.
 */

import { appendFileSync, readFileSync } from "node:fs";
import console from "node:console";
import process from "node:process";
import { pathToFileURL } from "node:url";

const DEAD_STATUS_CODES = new Set([404, 410]);

const DNS_FAILURE_PATTERNS = [
  /dns resolution failed/i,
  /dns temporarily unavailable/i,
  /failed to lookup address/i,
  /nodename nor servname/i,
  /temporary failure in name resolution/i,
  /name or service not known/i,
  /no such host/i,
];

/**
 * Classify one lychee status object.
 * Returns { level: "dead" | "warning", reason: string }.
 */
export function classifyStatus(status) {
  const text = typeof status?.text === "string" ? status.text : "";
  const code = typeof status?.code === "number" ? status.code : null;
  if (code !== null && DEAD_STATUS_CODES.has(code)) {
    return { level: "dead", reason: text || `HTTP ${code}` };
  }
  if (DNS_FAILURE_PATTERNS.some((pattern) => pattern.test(text))) {
    return { level: "dead", reason: text || "DNS resolution failed" };
  }
  return {
    level: "warning",
    reason: text || (code !== null ? `HTTP ${code}` : "Unknown error"),
  };
}

/**
 * Map a report source (input file path) to a human-readable city label.
 * "data/cities/fr/lyon.json" -> "lyon (FR)",
 * "data/countries/fr.json" -> "country FR".
 */
export function cityFromSource(source) {
  const cityMatch = /^data\/cities\/([a-z]{2})\/([^/]+)\.json$/.exec(source);
  if (cityMatch) {
    return `${cityMatch[2]} (${cityMatch[1].toUpperCase()})`;
  }
  const countryMatch = /^data\/countries\/([a-z]{2})\.json$/.exec(source);
  if (countryMatch) {
    return `country ${countryMatch[1].toUpperCase()}`;
  }
  return source;
}

/**
 * Collect dead links and warnings from a parsed lychee report.
 * Returns { dead: Item[], warnings: Item[] } with Item = { city, url, reason }.
 */
export function analyzeReport(report) {
  const dead = [];
  const warnings = [];
  for (const mapName of ["error_map", "timeout_map"]) {
    const map = report?.[mapName];
    if (!map || typeof map !== "object" || Array.isArray(map)) continue;
    for (const [source, entries] of Object.entries(map)) {
      if (!Array.isArray(entries)) continue;
      for (const entry of entries) {
        const { level, reason } = classifyStatus(entry?.status);
        const item = {
          city: cityFromSource(String(source)),
          url: typeof entry?.url === "string" ? entry.url : "(unknown URL)",
          reason,
        };
        if (level === "dead") dead.push(item);
        else warnings.push(item);
      }
    }
  }
  return { dead, warnings };
}

/**
 * Return an error message if the parsed report has an unexpected shape,
 * or null when it looks like a real lychee v0.24.2 report.
 */
export function validateReportShape(report) {
  if (!report || typeof report !== "object" || Array.isArray(report)) {
    return "report is not a JSON object";
  }
  if (typeof report.total !== "number") {
    return "report has no numeric 'total'";
  }
  for (const key of ["error_map", "timeout_map"]) {
    const map = report[key];
    if (!map || typeof map !== "object" || Array.isArray(map)) {
      return `report has no valid '${key}'`;
    }
  }
  return null;
}

/**
 * True when the report contains no check result at all (lychee gave no result).
 */
export function isEmptyReport(report) {
  if (report.total !== 0) return false;
  for (const key of ["success_map", "error_map", "timeout_map", "excluded_map"]) {
    const map = report[key];
    if (map && typeof map === "object" && !Array.isArray(map)) {
      for (const entries of Object.values(map)) {
        if (Array.isArray(entries) && entries.length > 0) return false;
      }
    }
  }
  return true;
}

/**
 * Build the Markdown job summary for a report analysis.
 */
export function formatSummary(report, dead, warnings) {
  const lines = [
    "## Link check",
    "",
    `Checked **${report.total}** links: **${dead.length}** dead, **${warnings.length}** warning(s).`,
    "",
    "### Dead links (failing the check)",
    "",
  ];
  if (dead.length === 0) {
    lines.push("None.");
  } else {
    for (const item of dead) {
      lines.push(`- **${item.city}** — ${item.url} — ${item.reason}`);
    }
  }
  lines.push("", "### Warnings (not failing)", "");
  if (warnings.length === 0) {
    lines.push("None.");
  } else {
    for (const item of warnings) {
      lines.push(`- **${item.city}** — ${item.url} — ${item.reason}`);
    }
  }
  lines.push(
    "",
    "Warnings are timeouts, connection errors, HTTP 401/403/429/5xx and other",
    "non-dead errors; they do not fail the job. Dead links are HTTP 404/410 or",
    "domains that do not exist.",
    "",
  );
  return lines.join("\n");
}

function writeSummary(markdown, summaryPath) {
  if (summaryPath) {
    appendFileSync(summaryPath, markdown);
  }
  console.log(markdown);
}

/**
 * Run the report evaluation. Returns the process exit code (0 or 1).
 * Options:
 * - summaryPath — where to append the job summary (defaults to the
 *   GITHUB_STEP_SUMMARY environment variable; null disables the file).
 * - lycheeExitCode — exit code of the lychee run (defaults to the
 *   LYCHEE_EXIT_CODE environment variable). lychee v0.24.2 exits 0 when all
 *   links are fine and 2 when it found link errors; any other code means the
 *   checker itself failed, so the job fails even if a report file exists.
 */
export function run(
  reportPath,
  {
    summaryPath = process.env.GITHUB_STEP_SUMMARY ?? null,
    lycheeExitCode = process.env.LYCHEE_EXIT_CODE ?? null,
  } = {},
) {
  if (!reportPath) {
    console.error("Usage: node scripts/link-report.mjs <report.json>");
    return 1;
  }
  if (lycheeExitCode !== null && lycheeExitCode !== "") {
    const code = Number(lycheeExitCode);
    if (!Number.isInteger(code) || (code !== 0 && code !== 2)) {
      const message = `Lychee exited with code ${lycheeExitCode}: the checker itself failed (only exit codes 0 and 2 produce a trustworthy report).`;
      writeSummary(`## Link check\n\n${message}\n`, summaryPath);
      console.error(message);
      return 1;
    }
  }
  let raw;
  try {
    raw = readFileSync(reportPath, "utf8");
  } catch {
    const message = `Lychee report not found at ${reportPath}: the checker crashed or gave no result.`;
    writeSummary(`## Link check\n\n${message}\n`, summaryPath);
    console.error(message);
    return 1;
  }
  let report;
  try {
    report = JSON.parse(raw);
  } catch {
    const message = "Lychee report is not valid JSON: the checker crashed or gave no result.";
    writeSummary(`## Link check\n\n${message}\n`, summaryPath);
    console.error(message);
    return 1;
  }
  const shapeError = validateReportShape(report);
  if (shapeError) {
    const message = `Lychee report is broken: ${shapeError}.`;
    writeSummary(`## Link check\n\n${message}\n`, summaryPath);
    console.error(message);
    return 1;
  }
  if (isEmptyReport(report)) {
    const message = "Lychee report is empty: the checker gave no result.";
    writeSummary(`## Link check\n\n${message}\n`, summaryPath);
    console.error(message);
    return 1;
  }
  const { dead, warnings } = analyzeReport(report);
  writeSummary(formatSummary(report, dead, warnings), summaryPath);
  if (dead.length > 0) {
    console.error(`${dead.length} dead link(s) found; failing the link check.`);
    return 1;
  }
  return 0;
}

function isMainModule() {
  const entry = process.argv[1];
  return Boolean(entry) && import.meta.url === pathToFileURL(entry).href;
}

if (isMainModule()) {
  process.exitCode = run(process.argv[2]);
}
