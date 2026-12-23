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

### Final outcomes (2026-12-23, end of session)

**Part 1 — link checker fix (merged):**
- PR #39 "Link check: fail on dead links, warn on timeouts (third_place T18-2)" merged into develop.
- PR #40 (follow-up bug fix: multiline changed-files list broke the lychee invocation; fixed via
  `CHANGED_FILES` env var + explicit exit-code capture) merged into develop.
- Note: the first attempt, PR #38, was created without `--base develop` and was merged into
  `main` by mistake before it was caught. Disclosed in a comment on PR #39. `main` was not
  force-pushed or reverted; the change there is the same owner-approved rule change.

**Part 2 — open PRs finished:**
- #32 (T18a): develop merged in, checks green, merged into develop.
- #34 (T18c) and #35 (T18d): already merged before this session.
- #37 (T18f): develop merged in, checks green, merged into develop.

**Part 3 — data QA steps (each own branch + PR into develop, log in progress/):**
- T18e (#36): already merged before this session (log: progress/third_place-T18e.md).
- T18f (#37): merged (log: progress/third_place-T18f.md).
- T18g Latin America (#43): merged. 8 cities.
- T18h Asia (#44): merged. 10 cities.
- T18i Oceania + Africa (#45): merged. 9 cities.
- T18j Europe first batch (#46): merged. 14 cities.
- T18k Americas first batch (#47): merged. 9 cities (New York, San Francisco, Chicago,
  Montréal, Toronto, Mexico City, Buenos Aires, São Paulo).
- T18l Asia/Oceania/Africa first batch (#48): 8 cities (Tokyo, Seoul, Singapore, Bangkok,
  Sydney, Melbourne, Cape Town, Nairobi). All 76 links re-verified on 2026-12-23, 12 verified
  links added (filling libraries for Singapore/Bangkok, associations for Cape Town), candidates
  reviewed. Log: progress/third_place-T18l.md.

**Deviation note:** no subagent tool was available in this session, so the steps were executed
sequentially by the main agent (within the "at most 2 steps at a time" limit).

**Known accident disclosure:** PR #38 was merged into `main` (not develop) due to a missing
`--base develop` flag; see Part 1 note above. All other PRs targeted develop.
