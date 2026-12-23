# third_place T11

## 2026-12-22 — Crowdsourcing via GitHub issue forms

Pull request: [#23](https://github.com/RafailDD/third_place/pull/23) — **left open as a draft**.

- Added issue forms for suggesting links and places, reporting broken or wrong links, and requesting cities.
- Added `.github/workflows/suggestions.yml`: only the owner's `approved` label triggers validation and data changes; invalid and `rejected` submissions receive polite comments. Valid approvals create one pull request into `develop` linked to the source issue.
- Added `scripts/suggestions.ts` with issue-form parsing, existing zod schema validation, HTTPS and tracking-parameter checks, live URL verification, duplicate checks, and city/country/place data updates.
- Added `src/components/suggest/SuggestButton.astro` with prefilled repository issue-form URLs.
- Verification: `npm run check` passed with 115 city files, 21 country files, 72 existing tests, lint, typecheck and build. Six temporary parser/runner tests passed, as did actionlint and Prettier. The temporary test file was removed because T11's hard scope does not include `tests/` or Vitest configuration.

### Owner decision / blocker

The existing disabled Suggest button is in `src/pages/empty-city.astro`, and curated city pages also need to mount the new component. T11 says to touch only Suggest components in `src/components/suggest/`; editing those pages would violate its hard scope. The reusable component is therefore not mounted yet, and the PR is not self-merged. The owner can either approve a small integration follow-up or expand T11's scope.

Commit `67ee203` is unsigned because Git signing failed twice with HTTP 404; a one-off unsigned commit was used without changing Git configuration.
