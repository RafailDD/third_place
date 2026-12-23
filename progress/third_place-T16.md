# Landing page with real screenshots

Status: [PR #31](https://github.com/RafailDD/third_place/pull/31), draft with CI and real-capture workflow pending.

## Implemented

- Added a localized landing hero, responsive device frames, subtle reduced-motion-aware parallax, a three-step guide, build-time city/link/place/country stats, contribution and privacy sections, FAQ, WebM demo and credits.
- Added the landing to the home page before the map and to About. Returning visitors skip the welcome using `third-places:welcome-seen` in localStorage inside try/catch.
- Added all new interface copy to `src/i18n/landing.ts` in English, French, Spanish, German, Italian, Portuguese and Greek, and connected it to the existing translator.
- Added `scripts/screenshots.ts` with Chromium captures for home light/dark, Tokyo, places filters, search, desktop/mobile and a search/fly-to/city WebM. It requires successful OpenFreeMap vector-tile responses and stages outputs so failures cannot replace existing images.
- Added AVIF, WebP and JPEG output, `npm run preview` / `npm run screenshots`, and `.github/workflows/screenshots.yml`. Pull requests upload an artifact; manual/release runs open an image-update PR into `develop`.
- Updated README with the header image, gallery, features, contribution instructions, capture commands and data licences.

## Verification

- Focused TypeScript, Astro diagnostics and ESLint passed.
- Four new tests passed for landing stats, seven-locale completeness, translation lookup and the vector-tile guard.
- `npm run build` passed with 119 pages and 116 social images.
- Two Playwright tests passed: built-site map/asset health and returning-visitor/localized landing behaviour.
- Built HTML checks passed for landing content, one About `h1`, the returning-visitor flag and every screenshot reference.
- Temporary visual review found no clipping or overlap; the final mobile gallery item was centred. No temporary sandbox image was committed.
- Full regressions and real captures are left to GitHub Actions as requested.

## Neutral placeholders and exact owner handoff

The sandbox cannot reach OpenFreeMap. Only neutral generated placeholders are committed; no sandbox screenshots or site captures are included. The real capture script was not run locally because it must fail when vector tiles cannot load.

The owner must do the following:

1. Open the **Screenshots** workflow run for PR #31 and download the `third-place-screenshots` artifact to review the real GitHub Actions captures when that run completes.
2. After PR #31 merges and `.github/workflows/screenshots.yml` is on the default branch, open **Actions → Screenshots → Run workflow** and start a manual run.
3. Review and merge the automated **Update real landing screenshots** pull request into `develop`. Until that happens, the neutral placeholders are intentional and must not be replaced with sandbox captures.

(third_place T16)
