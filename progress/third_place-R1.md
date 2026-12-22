# Fix CI and stop PROGRESS.md conflicts (third_place R1)

## Summary

- Moved the existing shared `PROGRESS.md` entries into `progress/third_place-S1.md`, `progress/third_place-S6.md`, `progress/third_place-T7.md`, `progress/third_place-T8a.md` and `progress/third_place-T8c.md`.
- Turned `PROGRESS.md` into a short index and added the per-session logging rule to `AGENTS.md`; the autopilot log now lives in `progress/autopilot.md`.
- Rechecked failing links with lychee, browser-style HTTP requests and the web page opener. Eight Crous links could not be opened directly and were moved to city candidate files with dated notes rather than published as verified.
- Added narrow `.lycheeignore` entries for confirmed-live pages with repeated local checker failures and for the 11 failures in main CI run `51033946316`. Every excluded URL was opened and matched its description; browser-style requests returned 200, and each entry records the checker error.

## Verification

- `npm run check` passed: validation, lint, strict typecheck, 72 tests and the production build.
- `npm run validate` passed independently: 52 city files valid.
- Full CI-equivalent lychee command passed with lychee v0.24.2: 468 total, 449 unique, 396 OK, 0 errors, 72 excluded and 52 redirects.
- Single-occurrence sandbox failures were not excluded; only repeated local failures and the independently observed CI failures were added.

## Owner review

- Review the eight Crous links in `data/candidates/fr-*.md`; current search results still identify the official pages, but direct opening failed during R1.
