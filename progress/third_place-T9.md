# 2026-12-18 — Country-level newcomer links (third_place T9)

- New `data/countries/<cc>.json` for each of the 21 countries that have at least one curated
  city (ar, at, au, be, br, ca, de, es, fr, gr, it, jp, ke, kr, mx, nl, pt, sg, th, us, za),
  each with 5–9 national-level links (official portals, national volunteering platforms,
  association registers/directories, national libraries, newcomer/integration portals,
  student unions, nationwide Meetup). Every added link was opened and verified in-session on
  2026-12-18; unverified candidates went to `data/candidates/countries-<cc>.md`.
- Schema in `src/data/country-schema.ts` reuses the city `linkSchema` (same link fields and
  rules) and requires 5–12 links per country. `scripts/validate-countries.ts` checks
  code/filename match, https-only, no `utm_*`, ISO `verified` dates, duplicate URLs/codes,
  5–12 links, and that `data/cities/<cc>/` exists. Run with `npx tsx scripts/validate-countries.ts`
  (package.json wiring of the script into `npm run validate` is out of scope for this wave).
- `npm run validate` passes (30 city files); `validate-countries.ts` passes (21 country files);
  tsc, eslint and prettier clean on the new files. UI display of country links is a later wave.

## R2 resolution (2026-12-22)

- Merged `develop` into the PR without rebasing and moved this entry out of the shared `PROGRESS.md`.
- Registered `scripts/validate-countries.ts` in `npm run validate`, as the original T9 prompt required; the earlier note calling that wiring out of scope was incorrect.
