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
