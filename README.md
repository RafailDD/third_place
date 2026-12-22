# Third Places

A free, global, map-based website for finding **third places** — cafés, libraries, community
centres, makerspaces, board-game cafés, parks, clubs and associations — plus the websites where
each city's local events are listed.

Fully static (Astro, static output): no server, no database, no API keys, no running costs.

## Quick start

```bash
npm ci
npm run fetch-cities   # one-time: build the world-cities search index into public/
npm run dev           # local dev server
npm run check         # validate + lint + typecheck + test + build
```

## Scripts

| Script                 | What it does                                                                    |
| ---------------------- | ------------------------------------------------------------------------------- |
| `npm run dev`          | Start the Astro dev server                                                      |
| `npm run build`        | Download the GeoNames cities index, then build the static site to `dist/`       |
| `npm run validate`     | Validate every file in `data/cities/` against the zod schemas and quality rules |
| `npm run fetch-cities` | Rebuild `public/cities-index.json` from GeoNames `cities15000` (CC BY 4.0)      |
| `npm run fetch-osm`    | Refresh `data/places-osm/` from OpenStreetMap via Overpass (one city at a time) |
| `npm run lint`         | ESLint                                                                          |
| `npm run typecheck`    | `astro check` (strict TypeScript)                                               |
| `npm run test`         | Vitest unit tests                                                               |
| `npm run check`        | All of the above plus the production build                                      |

## How it works

- **Home page**: a world map (MapLibre GL + OpenFreeMap vector tiles, no key) with clustered
  markers for curated cities, a client-side search over a pre-built world-cities index, and a
  text list of curated cities.
- **City page** (`/city/<cc>/<slug>/`): curated links grouped by type, and a places map
  (curated places highlighted, OSM places lighter, deduplicated by osmId or name within
  30 m) filterable by category and tags, with a list alternative.
- **Empty cities**: searching for a city without curated data opens a friendly "No links here
  yet" view.
- **Search index**: `scripts/build-cities-index.ts` downloads GeoNames `cities15000` at build time
  and writes a compact index to `public/cities-index.json`. Searched entirely client-side; no
  geocoding API at runtime.

## Data format

One file per curated city: `data/cities/<country-code>/<city-slug>.json`

```json
{
  "name": "Lyon",
  "country": "FR",
  "slug": "lyon",
  "lat": 45.764,
  "lon": 4.8357,
  "links": [
    {
      "title": "Agenda — Ville de Lyon",
      "url": "https://www.lyon.fr/agenda",
      "type": "official",
      "language": "fr",
      "description": "One line describing the link.",
      "free": true,
      "verified": "2026-12-11"
    }
  ],
  "places": [
    {
      "name": "Parc de la Tête d'Or",
      "category": "park",
      "lat": 45.7754,
      "lon": 4.8545,
      "url": "https://…",
      "tags": ["free", "family"],
      "note": "One line.",
      "source": "curated",
      "osmId": "node/123",
      "verified": "2026-12-11"
    }
  ]
}
```

- Link `type`: `events | community | official | associations | libraries | students | expats | volunteering | other`
- Place `category`: `cafe | library | community-centre | makerspace | boardgames | park | club | coworking | other`
- Place `tags`: `free | quiet | laptop-friendly | open-late | family`
- `source`: `curated` (hand-picked) or `osm` (requires `osmId`)

## How to add a city

1. **Verify every link by actually opening it.** Never invent a URL. Links you could not verify
   go to `data/candidates/` with a note — they are never shown on the site.
2. Create `data/cities/<cc>/<city-slug>.json` following the schema above. Rules enforced by
   `npm run validate`:
   - slug must match the file name; country must match the folder;
   - no duplicate city slugs;
   - all URLs must be `https://` and contain **no `utm_*` parameters**;
   - place coordinates must lie inside the city's rough area (≈ 80 km around the city centre);
   - `verified` dates must be real ISO dates (`YYYY-MM-DD`).
3. Strip any `utm_*` tracking parameters from URLs. Prefer stable, official sources.
4. Run `npm run check` and open a pull request.

## Attributions

- Map tiles © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), hosted by
  [OpenFreeMap](https://openfreemap.org) — free, no API key.
- City search data: [GeoNames](https://www.geonames.org) `cities15000`, licensed
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- OSM-derived place data (when present) is © OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/).

## Deployment

GitHub Actions (`.github/workflows/`): on every push and PR, `npm run check` plus a lychee link
check over changed city and country data files. A monthly advisory workflow uploads a full-link
report without blocking merges, and the weekly link-health robot opens data-update PRs. On `main`,
the site is built and deployed to GitHub Pages.
