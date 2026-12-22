# 2026-12-18 — Latin America links (third_place T8g)

- Added curated general links for 8 cities: Bogotá and Medellín (CO), Lima (PE), Santiago (CL),
  Montevideo (UY), Rio de Janeiro (BR), Guadalajara (MX), Quito (EC). New files
  `data/cities/<cc>/<slug>.json` (8–12 links each, `places: []`) plus a
  `data/candidates/<cc>-<slug>.md` per city for links that could not be opened/verified from the
  session (gov portals returning 502/403 bot blocks, Eventbrite human-verification, etc.).
- Every added link was opened in-session (curl and/or web open) and matched its description before
  being marked `"verified": "2026-12-18"`.
- `npm run validate`: 38 city files valid. Lychee over `data/cities/**/*.json`: all 76 links in the
  8 new files OK (the only repo-wide error is the pre-existing Tokyo `english.metro.tokyo.lg.jp` 403).
