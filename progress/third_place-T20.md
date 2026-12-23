# First publication on GitHub Pages (third_place T20)

## 2026-12-23

- Verified no other open pull requests target `develop`; branched from the latest `develop`
  (T19 merge `4c214f8`) as `vibe/t20-pages-release-e7f792`.
- Baseline: `npm run build` clean; 132 Vitest tests and 58 Playwright tests passed before changes.
- **Fixed: links marked `"status": "broken"` were shown on the site.** The link-health robot
  marks dead links, but `linkSchema` had no `status` field (zod stripped it) and nothing filtered
  them, so 4 broken links (Montréal, Lagos, Lima, Manila) rendered and were counted. Added the
  optional field to the schema and filtered broken links in `loadCuratedCityFiles` and
  `loadCountry`; site link count is now 1100 (was 1104). Unit + Playwright coverage added.
- **Added a friendly 404 page** (`src/pages/404.astro`): noindex, city search, link back to the
  world map, translated in all seven locales. The Playwright test server now mirrors GitHub Pages
  by serving `404.html` with a 404 status for unknown paths.
- **Fixed: the offline page was untranslated.** Added the missing source keys, translations and
  `data-i18n-source` attributes; per-locale Playwright coverage.
- **Fixed: place category labels stayed English in every locale.** The label shared a skipped
  `.place-note` text node with the free-text note; it is now its own element with
  `data-i18n-source` (place names stay protected as data). Map popups and the screen-reader place
  status use the same mechanism; added the missing keys, a `places.shown` pattern and translations.
- **Fixed: doubled labels.** The mobile links bottom-sheet toggle stayed visible on desktop (CSS
  source-order bug: the base `.links-toggle` rule followed the desktop `display:none` override);
  desktop now shows a single Links heading. The phone-framed hero screenshot got its own caption
  instead of repeating the desktop one. Regression coverage added.
- Verified site numbers against the data: 115 cities, 1100 visible links, 11144 places
  (5 curated + 11139 deduplicated OSM) — home and about pages match the data exactly.
- Checked the built site under `/third_place/` as first-time and returning visitor, at 390x844 and
  1440x900, in English, Greek and French: welcome, search, city pages, filters, favourites,
  compare, print card, share, language switch, dark mode, offline after one visit (service worker
  active, visited pages load offline), browser back, unknown address, suggest/near me/place
  details (T19). No missing internal files (1491 references across 121 pages), no console errors,
  no sideways scrolling, no placeholder screenshots (full-size and 720 px contact sheets
  inspected), canonical/OG/Twitter URLs correct, sitemap lists exactly the 118 indexable pages,
  robots.txt correct.
- Reviewed `.github/workflows/deploy-pages.yml`: builds with `npm ci && npm run build` on Node 22
  and publishes `dist/` via `actions/deploy-pages@v4`; verified with a fresh-clone simulation of
  the exact CI steps. Pages source must be set to GitHub Actions by the owner (their step).
- Privacy scan: no keys, tokens, local paths or personal emails in tracked files. One public
  Google Calendar ID appears inside an OSM-sourced URL in `data/places-osm/at/vienna.geojson`
  (public calendar embed address, not a personal account); noted for the owner.
- Final state: 135 Vitest tests, 81 Playwright tests, lint, typecheck and build all green.
- Merged the fixes into `develop` (`7837035`) and opened PR #50 "First release (third_place T20)"
  from `develop` to `main` with summary, known limits and owner steps.
- PR #50 was merged by the owner (`d2de039`). CI on `main` passed; the Deploy to GitHub Pages
  run failed at `actions/configure-pages@v5` with "Get Pages site failed ... Not Found" because
  GitHub Pages is not enabled on the repository yet (verified: the Pages API returns 404 and
  https://rafaildd.github.io/third_place/ returns 404). Remaining step is the owner's: set
  Settings → Pages → Source to GitHub Actions, then re-run the deploy workflow (or push to
  `main`); no code change is needed.
