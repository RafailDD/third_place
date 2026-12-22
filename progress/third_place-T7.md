# 2026-12-18 — Design overhaul (third_place T7)

- Design system in `src/styles/`: `tokens.css` (warm light/dark palette, spacing, radius, elevation,
  motion, type and z-index tokens, per-category colors) + rewritten `global.css`, documented in
  `src/styles/README.md`. Self-hosted fonts in `public/fonts/` (Fraunces display + Inter text, woff2,
  preloaded, `font-display: swap`), declared in `BaseLayout.astro`.
- Icon set in `src/lib/icons.ts`: one inline SVG per link type and per place category, plus shared UI
  icons; used by link cards, filter chips, list rows and the header.
- Custom MapLibre styles `public/styles/map-light.json` / `map-dark.json` on top of OpenFreeMap
  vector tiles (soft land, calm water, readable labels, brand colors), switched live with the theme.
- Home: full-screen map with floating search card (typo-tolerant, keyboard-first, recent searches
  in localStorage, skeleton while the index loads), featured-city chips and a stats strip
  (cities/links/places via `src/lib/stats.ts`). City markers are clustered and grow with the city's
  link count (grow-in animation, `prefers-reduced-motion` respected); picking a city flies the map
  to it before navigating (`tp:flyto-city`).
- City page: hero with flag emoji (`src/lib/flags.ts`), name, fact chips (country, links, places,
  verified date), animated mini-map and a Web-Share/copy-link share button; links panel as a sticky
  sidebar (desktop) / bottom sheet (mobile) with grouped icon cards, language, "free" and verified
  badges; places map with category chips (icons + category colors) and tag filters synced with the
  list view; skeleton on the map while tiles load; friendlier empty states.
- `npm run check` passes (validate, lint, typecheck, 72 tests incl. new flags/stats tests, build).
