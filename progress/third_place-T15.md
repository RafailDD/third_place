# third_place T15

## 2026-12-23 — SEO and social sharing

Pull request: [#28](https://github.com/RafailDD/third_place/pull/28) — **merged** at `7c2fd82`; CI run `51314722285` passed.

- Added canonical URLs, robots directives, hreflang alternates, Open Graph and Twitter card metadata, and JSON-LD to `BaseLayout.astro`.
- Structured data links a `WebSite` to each `WebPage`; curated city pages use `CollectionPage` and link a `City` entity. The dynamic empty-city page is `noindex, follow` and is excluded from the sitemap.
- Added a build-only Satori/Resvg generator using the existing local Inter and Fraunces WOFF2 fonts. It creates a default image and one image per curated city at 1200×630, with dimension and PNG-signature checks.
- Added `sitemap.xml` with home, about, compare and all curated-city URLs, plus seven locale alternates and `x-default` from the merged T13 config. Added `robots.txt` with the empty-city exclusion and absolute sitemap URL.
- Corrected `astro.config.mjs` to use a trailing slash in `base`; the previous value emitted malformed asset and internal URLs such as `/third_placefavicon.svg`.
- Generated files remain in `dist/` and are not committed. Build and regeneration instructions are in `src/seo/README.md`.

### Verification

- `npm run check` and `npm run validate` passed: 115 city files, 21 country files, 84 existing tests, lint, typecheck and 119 built pages.
- Six temporary focused SEO tests passed and were removed after verification.
- All 116 social images were generated successfully. Visual inspection of the default card and Ho Chi Minh City card found no clipping, overlap or legibility problems.
- The emitted-site audit passed for all 119 HTML files: 119 existing social-image references, 1,687 existing local `href`/`src` targets, 118 sitemap URLs, 944 sitemap hreflang alternates and 116 PNGs at 1200×630. Every JSON-LD block parsed successfully.

### Follow-up

- Locale alternates use T13's client-side `?lang=` mechanism. Crawlers that do not execute JavaScript still receive the default English static HTML. Fully static localized pages and localized static metadata remain future work.
- `npm audit` reports existing Astro/Vitest/Zod/adm-zip dependency-chain findings; the new Satori/Resvg packages did not add a new direct finding. No forced audit fix was attempted.

The commit is unsigned because Git signing repeatedly failed with HTTP 404; a one-off unsigned commit was used without changing Git configuration.
