# Link check: fail on dead links, warn on timeouts (third_place T18-2)

## 2026-12-23

### Part 1: link checker fix (this branch)

The `link-check` job in `.github/workflows/ci.yml` failed the whole job when a site timed
out or bot-blocked the CI runners, although the link works. The job now fails only for
links that are certainly dead.

- The job still checks only changed `data/cities/**/*.json` and `data/countries/*.json`
  files (selection step unchanged) and `.lycheeignore` is untouched.
- lychee is pinned to v0.24.2 (the version lychee-action@v2 used by default) and runs with
  `--format json --output /tmp/lychee-report.json`; 429 was removed from `--accept` so
  rate-limited links show up as warnings. The lychee step has `continue-on-error: true`.
- New `scripts/link-report.mjs` reads the JSON report and decides the outcome:
  - **Fail**: HTTP 404/410, DNS resolution failure (domain does not exist), or a missing,
    broken or empty report (checker crashed or gave no result).
  - **Warn** (listed with city and address in the job summary via `GITHUB_STEP_SUMMARY`):
    timeouts, connection errors, HTTP 401/403/429/5xx and any other non-dead error.
- The exact lychee v0.24.2 JSON format was verified against the real binary (downloaded
from the lychee-v0.24.2 release) and its source, not guessed: top-level counts plus
  `success_map`/`error_map`/`timeout_map`/`excluded_map` keyed by input file path; entries
  are `{url, status: {text, code} | {text, details}, span, duration}`. `success_map` is only
  populated with `--verbose`. Exit codes: 0 ok, 1 crash, 2 link errors, 3 config error.
- New `tests/link-report.test.ts` (21 tests): dead link (404/410), timeout, blocked link
  (401/403/429/5xx), missing domain (DNS), empty report, broken report (invalid JSON, wrong
  shape, missing file), city label mapping, summary content.
- Verified end-to-end locally with the real lychee v0.24.2 binary on `data/cities/fr/lyon.json`
  (warning path, exit 0) and on a synthetic file with a real 404 (dead path, exit 1).
- `npm run validate`, `npm run lint`, `npm run typecheck`, `npm run test` (113 tests) all pass.

### State found on restart (2026-12-23 ~13:15 UTC)

- T18b (#33), T18c (#34), T18d (#35), T18e (#36) already merged into develop.
- #32 (T18a) still open, `check` green, `link-check` failing on timeouts (the bug fixed here).
- #37 (T18f) open, work complete per its log; to be merged after this fix lands.
- T18g–T18l not started.
