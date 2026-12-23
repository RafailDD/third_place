# Suggest, near me and place details (third_place T19)

## 2026-12-23

- Verified that T16b (#41) and T17 (#42) are merged into `develop`; branched from the latest `develop`.
- Mounted the existing suggestion component on curated city pages for link, place and report forms, and replaced the empty-city disabled button.
- Empty-city suggestions prefill the existing `country-code` and `city-slug` issue-form fields; accented and multi-word names are converted to valid slugs.
- Added the new suggestion labels to all seven interface locales.
- Verification for this step: `npx vitest run tests/search.test.ts`, `npm run lint`, `npm run typecheck` and `git diff --check` passed.
- Mounted the existing Near me component on the home page. Geolocation is requested only after a click; coordinates are used locally for a 100 km nearby check and are never stored or added to requests.
- Added distinct, localized statuses for refused permission, unavailable location, unavailable city data and no nearby curated city.
- Verification for this step: `npm run lint`, `npm run typecheck` and `git diff --check` passed.
- OSM GeoJSON tags are now retained by the loader, shown as localized badges on place cards, and applied to list and map filters for both curated and OSM places. Unknown or missing tags are ignored rather than inferred.
- Added unit coverage for tag parsing/filtering and Playwright coverage for suggestion prefills, Near me permission/privacy states, keyboard tag filters, missing-tag behavior, and 360/390 px layouts in all seven locales.
- Verification for this step: focused Vitest tests, `npm run lint`, `npm run typecheck`, `npm run build`, and `npx playwright test tests/playwright/t19-features.spec.ts` (20 passed) passed.
- Added explicit rendered-translation assertions for suggestion labels, Near me statuses and OSM badges. The expanded focused spec passes 21 tests; the complete Playwright suite passed 57 tests before those additional assertions.
- `npm run check` passed validation, lint, typecheck, all 132 Vitest tests and the 120-page production build. No files under `data/`, `.lycheeignore` or `.github/workflows/` were changed.
