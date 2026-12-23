# third_place map-fixes

## 2026-12-23

- Confirmed `astro.config.mjs` already uses `base: "/third_place/"` on `develop`; retained it and added regression coverage for own-file 404s and double slashes.
- Added `.map.maplibregl-map` to the absolute-positioned map rule so MapLibre cannot override the world map back to `position: relative`.
- Replaced the invalid world-map `step` radius expression with `["step", ["get", "nLinks"], 9, 2, 12, 6, 16, 12, 20, 18, 24]`.
- Built the places-map `match` colour expression from unique categories using `new Set`.
- Returned early for whitespace-only text nodes in `translateTextNode`, preventing duplicated labels.
- Added a loopback-only Playwright regression that serves `dist/` at `/third_place/` and checks own-file 404s, double slashes, world-map height above 300 px, local MapLibre style/expression errors on home and Tokyo, and exactly one “Back to the world map” label.
- Wired `npm run test:playwright` into CI after the existing build. Generated Playwright output is ignored.

### Verification

- Focused Prettier, ESLint and `tsc --noEmit` checks passed.
- `npm run build` passed with 119 pages and 116 social images.
- `npm run test:playwright` passed: 1 test covering the home and Tokyo pages.
- The first browser run could not start because `libglib-2.0.so.0` was missing; Playwright's Linux dependencies were installed under `nohup` before rerunning.
- External OpenFreeMap `AJAXError: Failed to fetch` messages are excluded narrowly because the sandbox cannot reach the tile service. Local style, sprite, glyph and expression errors still fail the test.
- Full regressions are left to CI as requested.
