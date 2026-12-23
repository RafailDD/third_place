# third_place T13

## 2026-12-22 — Interface in 7 languages

Pull request: [#25](https://github.com/RafailDD/third_place/pull/25) — **left open as a draft**.

- Added an internal i18n library with complete English-source catalogues for French, Spanish, German, Italian, Portuguese and Greek; English remains the default.
- Added a language switcher, shareable `?lang=` URLs, safe localStorage persistence, browser-locale fallback, dynamic DOM translation, accessible-label updates and `<html lang>` updates.
- Curated link titles, descriptions, place names and notes are excluded from interface translation.
- Added a streaming GeoNames generator and a compact alternate-name subset for all 115 curated cities. Non-colloquial, preferred and short names are preferred; missing names fall back to the curated name. The subset lazy-loads only for non-English visitors.
- Exported the canonical locale configuration for T15 hreflang integration.
- Verification: `npm run check` passed with 115 city files, 21 country files, 72 existing tests and 118 built pages. Five temporary focused tests passed, as did TypeScript and Astro checks. A jsdom smoke test verified locale switching, dynamic strings, localized titles and unchanged curated descriptions. The generated lazy city-name chunk is about 12 KB.

### Owner decisions / remaining limits

- Non-curated world-search results retain their GeoNames primary names. Localising all 34,304 search entries would require a much larger data subset and a change to the search-index build, which is outside T13's scope.
- The prompt asks for `docs/data-sources.md`, but T13 does not allow that path. Attribution and the regeneration command are documented in `src/i18n/README.md` instead.
- The implementation uses an internal i18n library because `package.json` is outside T13's scope. Using an external library requires a follow-up scope decision.
- T15 depends on this branch's exported `src/i18n/config.ts`; it should start after this PR merges rather than stacking an unreviewed dependency.

The commit is unsigned because Git signing repeatedly failed with HTTP 404; a one-off unsigned commit was used without changing Git configuration.
