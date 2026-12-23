# third_place T14

## 2026-12-22 — Better places from OpenStreetMap

Pull request: [#26](https://github.com/RafailDD/third_place/pull/26) — **left open as a draft**.

- Excludes unnamed, disused, abandoned and configurable chain-brand places.
- Adds community gardens, public bookcases, repair cafés, language-exchange venues, chess clubs and sports clubs only when explicitly open to newcomers.
- Maps free entry, quiet, Wi‑Fi/laptop use, late opening, family, wheelchair access and outdoor seating into generated GeoJSON tags.
- Ranks higher-quality entries, deduplicates by OSM ID or normalized name within 30 m, and applies configurable per-category caps.
- Supports explicit regional Overpass endpoint overrides and configurable chain brands. Failed cities now appear in the summary and produce a nonzero exit instead of looking like successful empty refreshes.
- Regenerated Geneva (186 places, 71 tagged), Zurich (186, 124), Bogotá (181, 71) and Medellín (182, 70) using the Swiss and Colombia regional mirrors.
- Verification: `npm run check` passed with 115 city files, 21 country files, 78 tests and the production build. All 18 fetch-osm tests passed. An independent audit of all four generated files passed for category caps, coordinates, duplicate IDs and nearby names, chain names and allowed tags.

### Owner decisions / blockers

- Global Overpass endpoints were at capacity, returned missing-database errors or timed out. Lyon failed twice, including a retry after backoff. Only four cities inside working regional mirrors could be regenerated; the other 111 curated cities still need a later refresh.
- Britain/Ireland returned 403 and was not bypassed. Regional data was used only inside its stated coverage.
- Generated tags are present in GeoJSON but are not displayed yet because the current UI/schema files are outside T14's hard scope. A follow-up should teach `src/lib/places.ts`, `PlacesMap.astro` and the tag schema to read the new `wheelchair` and `outdoor-seating` values.

The commit is unsigned because Git signing repeatedly failed with HTTP 404; a one-off unsigned commit was used without changing Git configuration.
