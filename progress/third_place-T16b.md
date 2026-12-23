# 2026-12-23 — Real screenshots, correct statistics, phone header (third_place T16b)

Branch `vibe/t16b-cc84e0` from latest `develop` (f2db04a). One PR into `develop`.

## 1. Real screenshots

- Downloaded the `third-place-screenshots` artifact from the latest successful Screenshots run on
  `vibe/landing-t16-d8e7ba` (run 51333634057) and replaced all 22 files in `public/screenshots/`
  (avif/jpg/webp + the search-demo.webm). Verified via a single contact sheet: all real map captures.
- Committing CI-produced artifacts is allowed per the session prompt; no sandbox-taken screenshots.

## 2. Statistics count OSM places too

- `countDedupedOsmPlaces()` in `src/lib/cities.ts` sums `dedupeOsmPlaces(curated, osm)` per curated
  city over `data/places-osm/` (same dedupe rules as the city pages: same osmId or same normalized
  name within 30 m; curated wins). `computeSiteStats`/`computeLandingStats` take an `osmPlaces`
  argument; `index.astro` and `about.astro` pass the count, so the landing stats and the home strip
  show the same number: 5 curated + 11 139 OSM = 11 144 places (was "5").
- Numbers are formatted for the visitor's language at runtime: new `data-i18n-number` attribute
  handled in `src/i18n/index.ts` via `formatNumber()` (`Intl.NumberFormat`), e.g. 11,144 (en),
  11 144 (fr), 11.144 (de). Verified in the built site for en/fr/de.

## 3. Phone header no longer scrolls sideways

- Reproduced: at 360/390 px the header was 417–483 px wide in all 7 languages (worst: Italian).
- Fix in `src/styles/global.css`: header wraps (`flex-wrap: wrap`, `row-gap`), nav keeps
  `margin-left: auto; max-width: 100%`, and a `max-width: 700px` media query tightens gaps,
  paddings, brand and nav-link sizes. Verified 360/390/768 px × 7 locales: no horizontal scroll.
- New Playwright check `tests/playwright/header-overflow.spec.ts` (21 cases) with a shared static
  server helper `tests/playwright/server.ts`; waits for the locale's skip-link translation and
  `document.fonts.ready` before asserting `scrollWidth <= innerWidth`.

## 4. Plain-language copy, all 7 locales

- Landing: "Search the built-in GeoNames index." → "Type any city in the world"; "Open curated
  links…" → "See links, places and event agendas for each city."; "Search, fly-to and city" →
  "Search for a city and open its page"; contribute/privacy/FAQ answers no longer say "issue",
  "pull request", "API keys", "static" or "paid APIs".
- Also rewrote the empty-city paragraph, the about "fully static" sentence, the city-page
  "No places curated for …" sentence (regex pattern in `translate.ts` updated in sync) and the
  links-panel "No links curated…" message, in en + fr/es/de/it/pt/el. UI labels ("Curated cities")
  and contributor docs (file paths, `npm run validate`) intentionally left unchanged.
- Verified in the built site: fr/de landing copy, fr empty-city and about paragraphs translate.

## Checks

- `npm run check` (validate, lint, typecheck, 99 vitest tests, build) passes locally.
- `npm run test:playwright`: 23 passed (21 new header cases + 2 existing map-fixes).
- prettier clean on all changed TS files.
