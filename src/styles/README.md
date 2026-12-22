# Third Places — design system

All visual decisions live in two CSS files: [`tokens.css`](./tokens.css) (the design tokens) and
[`global.css`](./global.css) (base styles + components, which `@import`s the tokens). Components
consume tokens only — never hard-coded colors, radii or durations.

## Palette

Warm paper-and-ink palette. Light theme is the default; dark theme overrides the same custom
properties under `[data-theme="dark"]` (set on `<html>` before first paint by an inline script in
`BaseLayout.astro`, persisted in `localStorage`).

| Token            | Light   | Dark    | Use                                  |
| ---------------- | ------- | ------- | ------------------------------------ |
| `--bg`           | #f6efe3 | #161210 | page background                      |
| `--bg-sunken`    | #efe5d3 | #100d0b | map skeletons, wells                 |
| `--bg-raised`    | #fffdf8 | #211a15 | cards, header, popups                |
| `--text`         | #2e2419 | #f1e8dc | primary text                         |
| `--text-muted`   | #6f6152 | #b3a496 | secondary text                       |
| `--accent`       | #c14e24 | #e8794f | brand, links, active chips, map pins |
| `--accent-hover` | #9c3c17 | #f2946b | hover state                          |
| `--accent-soft`  | #f6ddcd | #3a2a20 | selected/hover wash                  |
| `--on-accent`    | #fff8f2 | #2a1408 | text on accent fills                 |
| `--green`        | #2f7d4f | #6fbf8f | "free" badge                         |
| `--border`       | #e5d9c4 | #3a3026 | hairlines                            |
| `--chip`         | #f0e6d2 | #2b231c | neutral chips/badges                 |

Accent on `--bg-raised` and `--bg` passes WCAG AA for normal text (≥ 4.5:1) in both themes.
Place-category colors (`--cat-cafe` … `--cat-other`) are shared by the map pins, filter chips and
list rows, and are brightened in dark mode for contrast on the dark map.

## Typography

Self-hosted woff2 files in `public/fonts/` (latin subset, `font-display: swap`, declared in
`BaseLayout.astro` so they can use the site base path; the two most-used faces are preloaded):

- **Display:** Fraunces (500/600/700) — characterful serif for headings, the brand and stat numbers.
- **Text:** Inter (400/500/600/700 + 400 italic) — highly readable UI text.

Both are licensed under the SIL Open Font License 1.1. Stacks: `--font-display` falls back to
Georgia/serif, `--font-text` to the system-ui stack.

## Spacing, radius, elevation, motion

- Spacing scale `--s-1` (4px) … `--s-8` (64px).
- Radius `--r-sm` 8px, `--r-md` 14px, `--r-lg` 20px, `--r-xl` 28px, `--r-pill` 999px.
- Elevation `--shadow-sm` / `--shadow-md` / `--shadow-lg` (softer and warmer in light mode, deeper
  in dark mode).
- Motion `--dur-fast` 120ms, `--dur-med` 220ms, `--dur-slow` 450ms with `--ease-out` and
  `--ease-spring` curves. A global `prefers-reduced-motion: reduce` block collapses all
  transitions/animations, and map animations check the same media query in JS.
- Z-index scale `--z-overlay` 10, `--z-header` 20, `--z-sheet` 30, `--z-toast` 40.

## Icons

Inline SVG icon set in `src/lib/icons.ts` (24×24, `fill="currentColor"`), one icon per link type
(`LINK_TYPE_ICONS`), one per place category (`PLACE_CATEGORY_ICONS`), plus shared UI icons
(`UI_ICONS`: search, share, external link, arrows, pin, globe, clock, link, sun, moon, sparkles,
chevron, list). No icon font, no extra requests.

## Map styles

Custom MapLibre styles in `public/styles/map-light.json` and `map-dark.json`, built on the
OpenFreeMap planet vector tiles (`https://tiles.openfreemap.org/planet`, sprite + glyphs from
OpenFreeMap). Soft land, calm water and readable labels recolored to the palette above; heavy
layers (3D buildings, one-way arrows, road shields, POI icons) are dropped for mobile performance.
Maps load the style matching the current theme and switch live on the `tp:theme` event. City
markers on the home map are clustered and their radius grows with the number of links a city has.

## Layout & interaction patterns

- Home: full-screen map with a floating search card (top-left), actions (top-right), featured-city
  chips and a stats strip (bottom). Selecting a city flies the map to it before navigating.
- City page: hero (flag, name, fact chips, mini-map that flies in, share button), links in a sticky
  sidebar on desktop and a bottom sheet on mobile, places map with category chips + tag filters and
  a synced list view.
- Micro-interactions are pure CSS (hover lift, chip press, pop-in/fade-up entrances, shimmer
  skeletons, floating empty-state art) and all respect `prefers-reduced-motion`.
- Accessibility: skip link, focus-visible rings, ARIA roles for combobox/listbox and map regions, a
  list alternative for every map, AA contrast, keyboard-first search.
