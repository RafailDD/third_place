# Progress log

## 2026-12-18 — Links: France, Benelux, Switzerland (third_place T8a)

- Added `data/cities/` files for 13 cities: FR (Toulouse, Bordeaux, Nantes, Lille, Strasbourg,
  Montpellier, Rennes, Grenoble), CH (Geneva, Zurich), NL (Rotterdam), BE (Antwerp),
  LU (Luxembourg). Each has 9–12 curated general links across events, community, official,
  associations, libraries, students, expats and volunteering; `places` left empty.
- Every link in `data/cities/` was opened and verified in-session on 2026-12-18. Links that
  could not be opened (bot-blocked or network failures) went to `data/candidates/`
  (`fr-toulouse`, `fr-nantes`, `fr-lille`, `fr-strasbourg`, `ch-geneva`, `ch-zurich`,
  `be-antwerp`, `lu-luxembourg`) with one-line notes.
- Decisions: Antwerp city/tourism pages (antwerpen.be, visit.antwerpen.be, inantwerpen.be)
  were verified in-session but WAF-block automated checkers, so they were added to
  `.lycheeignore` per the existing convention; helloasso.com was already listed there.
  `npm run validate` passes (43 city files) and all 66 tests pass; an HTTP status sweep of
  all 142 new links returned 200 except the ignored bot-blocked ones.

## 2026-12-11 — Foundation scaffold

- Scaffolded Astro (static output, base `/third_place`) + TypeScript strict + MapLibre GL with
  OpenFreeMap tiles, zod, Vitest, ESLint, Prettier. Scripts: `dev`, `build`, `validate`,
  `lint`, `typecheck`, `test`, `check`, `fetch-cities`.
- Zod schemas in `src/lib/schemas.ts`; validator in `src/lib/validate.ts` +
  `scripts/validate-data.ts` (duplicate slugs, slug/filename and country/folder match, https-only,
  no `utm_*`, ISO `verified` dates, place coordinates within the city's rough area).
- `scripts/build-cities-index.ts`: downloads GeoNames `cities15000` at build time, writes a
  compact search index to `public/cities-index.json` plus `public/curated-cities.json` and
  `public/data-attribution.txt` (GeoNames CC BY 4.0 attribution).
- Pages: world map home (clustered markers + client-side search + curated-city list),
  `/city/<cc>/<slug>/` (links grouped by type + places map with category filters and list view),
  `/empty-city/` "No links here yet" view for non-curated cities, About with attributions.
- Seeded Lyon (FR) and Berlin (DE). Every seeded link was opened and verified in-session on
  2026-12-11. Links that could not be verified (eventbrite.com, berlin.de/adressen/verein/,
  berlin.de/vereine/) went to `data/candidates/unverified-links.json`.
- GitHub Actions: `ci.yml` (check + lychee over `data/cities` on push/PR), `deploy-pages.yml`
  (build + deploy to GitHub Pages on main).
- Decisions: place `url` is optional in the schema (parks often have no stable page); curated
  detection in search matches on country code + normalized city name; search index entries are
  compact arrays `[name, ascii, cc, admin1, lat, lon, population]` sorted by population.

## 2026-12-18 — OSM places pipeline

- `scripts/fetch-osm.ts` (`npm run fetch-osm`): queries Overpass for each curated city,
  one city at a time with a 6 s pause and a clear User-Agent, endpoint fallback and
  exponential backoff per the usage policy. Categories: amenity library/community_centre/
  arts_centre/social_centre, leisure hackerspace/makerspace, board_games=yes cafes/pubs,
  plus a conservative cafe selection (named + website/opening_hours, capped at 40/city).
  Scoped to the city's administrative boundary with a 15 km radius fallback (local names
  like "Wien" don't match the English exonym). Writes `data/places-osm/<cc>/<slug>.geojson`
  (name, category, coords, website, opening_hours, osmId) and an `osm-places-summary.md`
  with added/removed/changed counts per city.
- City pages merge curated places (highlighted) with deduplicated OSM places (lighter
  style, "OSM" badge, © OpenStreetMap contributors attribution); dedup by osmId or same
  name within 30 m (`src/lib/places.ts`). Map layers, category chips, tag filters and the
  list view stay in sync.
- `.github/workflows/update-osm-places.yml`: monthly (cron) + manual dispatch, opens a PR
  with the geojson changes and the per-city summary.
- Seeded `data/places-osm/` for 21 of 30 cities in-session; the scheduled action completes
  the rest. Tests: category mapping, Overpass parsing, diff counts, dedup (66 total).
