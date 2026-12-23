import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  analyzeReport,
  classifyStatus,
  cityFromSource,
  formatSummary,
  isEmptyReport,
  run,
  validateReportShape,
} from "../scripts/link-report.mjs";

// Fixtures model the exact JSON output of lychee v0.24.2
// ("lychee --format json --output <file>", verified against the binary).

function reportWith(
  errorMap: Record<string, unknown[]>,
  timeoutMap: Record<string, unknown[]> = {},
) {
  return {
    total: 3,
    unique: 3,
    successful: 1,
    unknown: 0,
    unsupported: 0,
    timeouts: Object.values(timeoutMap).flat().length,
    redirects: 0,
    remaps: 0,
    excludes: 0,
    errors: Object.values(errorMap).flat().length,
    cached: 0,
    success_map: {},
    error_map: errorMap,
    timeout_map: timeoutMap,
    suggestion_map: {},
    redirect_map: {},
    excluded_map: {},
    duration: { secs: 1, nanos: 0 },
    detailed_stats: false,
  };
}

const deadEntry = {
  url: "https://example.org/gone",
  status: { text: "Rejected status code: 404 Not Found", code: 404 },
  span: { line: 3, column: 1 },
  duration: { secs: 0, nanos: 1000 },
};

const timeoutEntry = {
  url: "https://slow.example.org/agenda",
  status: { text: "Timeout", details: "Request timed out" },
  span: { line: 4, column: 1 },
  duration: { secs: 45, nanos: 0 },
};

const blockedEntry = {
  url: "https://waf.example.org/events",
  status: { text: "Rejected status code: 403 Forbidden", code: 403 },
  span: { line: 5, column: 1 },
  duration: { secs: 1, nanos: 0 },
};

const missingDomainEntry = {
  url: "https://nonexistent-domain-xyz123.example.com/",
  status: {
    text: "Network error: DNS resolution failed. Check hostname and DNS settings (error sending request)",
    details: "error sending request for url (https://nonexistent-domain-xyz123.example.com/)",
  },
  span: { line: 6, column: 1 },
  duration: { secs: 0, nanos: 5000 },
};

describe("classifyStatus", () => {
  it("marks HTTP 404 and 410 as dead", () => {
    expect(classifyStatus({ text: "Rejected status code: 404 Not Found", code: 404 }).level).toBe(
      "dead",
    );
    expect(classifyStatus({ text: "Rejected status code: 410 Gone", code: 410 }).level).toBe(
      "dead",
    );
  });

  it("marks DNS resolution failure as dead (missing domain)", () => {
    expect(classifyStatus(missingDomainEntry.status).level).toBe("dead");
    expect(
      classifyStatus({ text: "Network error: DNS resolution failed - check hostname spelling" })
        .level,
    ).toBe("dead");
  });

  it("marks timeouts as warnings", () => {
    expect(classifyStatus(timeoutEntry.status).level).toBe("warning");
    expect(classifyStatus({ text: "Timeout (503)", code: 503 }).level).toBe("warning");
  });

  it("marks blocked and rate-limited links as warnings", () => {
    for (const code of [401, 403, 429, 500, 502, 503]) {
      expect(classifyStatus({ text: `Rejected status code: ${code}`, code }).level).toBe("warning");
    }
  });

  it("marks connection errors as warnings", () => {
    expect(
      classifyStatus({
        text: "Network error: Connection refused - server may be down or port blocked (error sending request)",
      }).level,
    ).toBe("warning");
  });
});

describe("cityFromSource", () => {
  it("maps city data files to a city label", () => {
    expect(cityFromSource("data/cities/fr/lyon.json")).toBe("lyon (FR)");
    expect(cityFromSource("data/cities/jp/tokyo.json")).toBe("tokyo (JP)");
  });

  it("maps country data files to a country label", () => {
    expect(cityFromSource("data/countries/fr.json")).toBe("country FR");
  });

  it("falls back to the raw source for other paths", () => {
    expect(cityFromSource("other/file.md")).toBe("other/file.md");
  });
});

describe("analyzeReport", () => {
  it("separates dead links from warnings with city and address", () => {
    const report = reportWith(
      {
        "data/cities/fr/lyon.json": [deadEntry, blockedEntry, missingDomainEntry],
      },
      {
        "data/cities/fr/paris.json": [timeoutEntry],
      },
    );
    const { dead, warnings } = analyzeReport(report);
    expect(dead.map((item) => item.url)).toEqual([
      "https://example.org/gone",
      "https://nonexistent-domain-xyz123.example.com/",
    ]);
    expect(dead[0].city).toBe("lyon (FR)");
    expect(warnings.map((item) => item.url)).toEqual([
      "https://waf.example.org/events",
      "https://slow.example.org/agenda",
    ]);
    expect(warnings[1].city).toBe("paris (FR)");
  });
});

describe("validateReportShape and isEmptyReport", () => {
  it("accepts a well-formed report", () => {
    expect(validateReportShape(reportWith({}))).toBeNull();
  });

  it("rejects broken shapes", () => {
    expect(validateReportShape(null)).toBeTruthy();
    expect(validateReportShape([])).toBeTruthy();
    expect(validateReportShape({ total: "3" })).toBeTruthy();
    expect(validateReportShape({ total: 3 })).toBeTruthy();
    expect(validateReportShape({ total: 3, error_map: [], timeout_map: {} })).toBeTruthy();
  });

  it("detects an empty report (no result)", () => {
    const empty = reportWith({});
    empty.total = 0;
    empty.successful = 0;
    expect(isEmptyReport(empty)).toBe(true);
    expect(isEmptyReport(reportWith({}))).toBe(false);
  });
});

describe("run", () => {
  let dir: string;
  let summaryPath: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "link-report-"));
    summaryPath = path.join(dir, "summary.md");
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  function writeReport(name: string, content: string): string {
    const file = path.join(dir, name);
    writeFileSync(file, content);
    return file;
  }

  it("fails on a dead link and lists it in the summary", () => {
    const file = writeReport(
      "report.json",
      JSON.stringify(reportWith({ "data/cities/fr/lyon.json": [deadEntry] })),
    );
    expect(run(file, { summaryPath })).toBe(1);
    const summary = readFileSync(summaryPath, "utf8");
    expect(summary).toContain("lyon (FR)");
    expect(summary).toContain("https://example.org/gone");
    expect(summary).toContain("404");
  });

  it("passes with only warnings (timeout, blocked) and lists them", () => {
    const file = writeReport(
      "report.json",
      JSON.stringify(
        reportWith(
          { "data/cities/fr/lyon.json": [blockedEntry] },
          { "data/cities/fr/paris.json": [timeoutEntry] },
        ),
      ),
    );
    expect(run(file, { summaryPath })).toBe(0);
    const summary = readFileSync(summaryPath, "utf8");
    expect(summary).toContain("https://slow.example.org/agenda");
    expect(summary).toContain("https://waf.example.org/events");
    expect(summary).toContain("paris (FR)");
  });

  it("fails on a missing domain", () => {
    const file = writeReport(
      "report.json",
      JSON.stringify(reportWith({ "data/cities/de/berlin.json": [missingDomainEntry] })),
    );
    expect(run(file, { summaryPath })).toBe(1);
    expect(readFileSync(summaryPath, "utf8")).toContain("berlin (DE)");
  });

  it("fails on an empty report", () => {
    const empty = reportWith({});
    empty.total = 0;
    empty.successful = 0;
    const file = writeReport("report.json", JSON.stringify(empty));
    expect(run(file, { summaryPath })).toBe(1);
    expect(readFileSync(summaryPath, "utf8")).toContain("empty");
  });

  it("fails on a broken report (invalid JSON)", () => {
    const file = writeReport("report.json", "{ not json");
    expect(run(file, { summaryPath })).toBe(1);
    expect(readFileSync(summaryPath, "utf8")).toContain("not valid JSON");
  });

  it("fails on a broken report (wrong shape)", () => {
    const file = writeReport("report.json", JSON.stringify({ hello: "world" }));
    expect(run(file, { summaryPath })).toBe(1);
    expect(readFileSync(summaryPath, "utf8")).toContain("broken");
  });

  it("fails when the report file is missing (checker crashed)", () => {
    expect(run(path.join(dir, "missing.json"), { summaryPath })).toBe(1);
    expect(readFileSync(summaryPath, "utf8")).toContain("crashed or gave no result");
  });

  it("fails when lychee itself crashed, even with a valid-looking report", () => {
    const file = writeReport("report.json", JSON.stringify(reportWith({})));
    for (const code of ["1", "3", "126", "127"]) {
      expect(run(file, { summaryPath, lycheeExitCode: code })).toBe(1);
    }
    expect(readFileSync(summaryPath, "utf8")).toContain("checker itself failed");
  });

  it("accepts lychee exit codes 0 and 2 (report content decides)", () => {
    const okFile = writeReport("ok.json", JSON.stringify(reportWith({})));
    expect(run(okFile, { summaryPath, lycheeExitCode: "0" })).toBe(0);
    const deadFile = writeReport(
      "dead.json",
      JSON.stringify(reportWith({ "data/cities/fr/lyon.json": [deadEntry] })),
    );
    expect(run(deadFile, { summaryPath, lycheeExitCode: "2" })).toBe(1);
  });

  it("passes when all links are fine", () => {
    const ok = reportWith({});
    const file = writeReport("report.json", JSON.stringify(ok));
    expect(run(file, { summaryPath })).toBe(0);
    expect(readFileSync(summaryPath, "utf8")).toContain("None.");
  });
});

describe("formatSummary", () => {
  it("lists city and address for dead links and warnings", () => {
    const markdown = formatSummary(
      reportWith({}),
      [{ city: "lyon (FR)", url: "https://example.org/gone", reason: "404 Not Found" }],
      [{ city: "paris (FR)", url: "https://slow.example.org", reason: "Timeout" }],
    );
    expect(markdown).toContain("- **lyon (FR)** — https://example.org/gone — 404 Not Found");
    expect(markdown).toContain("- **paris (FR)** — https://slow.example.org — Timeout");
  });
});
