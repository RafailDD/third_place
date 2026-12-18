# Progress log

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

## 2026-12-18 — City links: Germany, Czechia, Poland, Hungary, Romania (third_place T8c)

- Added `data/cities/` files with curated general links (8–9 per city, `places: []`) for Munich,
  Hamburg, Cologne, Frankfurt (DE), Prague (CZ), Warsaw, Kraków (PL), Budapest (HU) and
  Bucharest (RO). Every added link was opened and verified in-session on 2026-12-18; all pass
  `npm run validate` (39 files) and the lychee link check over `data/cities/**/*.json`.
- Links that could not be opened or that fail automated link checks (WAF/anti-bot 403, 502,
  human-verification pages) went to `data/candidates/<cc>-<slug>.md` with one-line notes:
  rausgegangen.de and eventbrite city pages (all four German cities), frankfurt.de (Cloudflare),
  um.warszawa.pl/kalendarz, bibliotekiwarszawy.pl, go2warsaw.pl, karnet.krakowculture.pl,
  www.biblioteka.krakow.pl, ESN Kraków section sites, fovarosi-konyvtar.hu, onkentes.hu,
  budapest.hu, bibliotecametropolitana.ro, primariabucuresti.ro, goout.net city pages.
- Decisions: for city-run portals that block bots (frankfurt.de, um.warszawa.pl) used the
  lychee-friendly official alternatives instead (visitfrankfurt.travel, waw4free.pl); for Kraków
  libraries used the non-www https domain, which passes the link checker.
- (third_place T8c)
