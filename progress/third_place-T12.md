# third_place T12

## 2026-12-22 — City page extras

Pull request: [#24](https://github.com/RafailDD/third_place/pull/24) — **left open as a draft**.

- Added national newcomer links below city links using the existing country schema and link panel.
- Added favourites with a My cities panel. Storage access and writes are wrapped in try/catch, malformed entries are filtered, and duplicate city IDs are removed.
- Added `/city/compare/` with two or three distinct city selectors and accessible side-by-side tables for link types and place categories, including deduplicated OSM places.
- Added printable city cards with the city URL and every curated link represented by a local QR code. Vendored MIT-licensed `qrcode-generator` 1.4.4 under the allowed component directory; no package or runtime API dependency was added.
- Added a reusable Near me component using browser geolocation only, with no location storage or location-bearing requests.
- Verification: `npm run check` passed with 115 city files, 21 country files, 78 tests and 119 built pages. Six new focused tests passed. A generated QR SVG was rendered with Sharp and independently decoded with jsQR to the exact expected Lyon URL.

### Owner decision / blocker

The prompt requests Near me on the home page, but T12 only allows `src/components/city/`, `src/pages/city/` and their tests. Mounting it requires editing `src/pages/index.astro`, so the component is implemented but not mounted and the PR is not self-merged. The owner can approve a small home-integration follow-up or expand T12's scope.

Commits on this branch are unsigned because Git signing repeatedly failed with HTTP 404; one-off unsigned commits were used without changing Git configuration.
