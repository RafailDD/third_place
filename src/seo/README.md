# SEO and social sharing

`npm run build` runs Astro first and then `npm run og-images`. The build-only `satori` and `@resvg/resvg-js` dependencies use the existing local Inter and Fraunces WOFF2 fonts; no runtime image service or API key is required.

## Generated output

- `dist/og/default.png` is the 1200×630 default Open Graph image.
- `dist/og/city/<cc>/<slug>.png` is generated for every curated city, with its name, country, link count and place count.
- `dist/sitemap.xml` contains the home, about, compare and curated-city URLs. Every entry includes English, French, Spanish, German, Italian, Portuguese, Greek and `x-default` alternates from `src/i18n/config.ts`.
- `dist/robots.txt` allows the site, disallows the dynamic empty-city page and points to the absolute sitemap URL.

Generated files stay in `dist/` and are not committed. To regenerate them after an Astro build, run `npm run og-images`. `SEO_DIST_DIR`, `SEO_SITE` and `SEO_BASE` can override the output directory, origin and base path for verification.

## HTML metadata

`BaseLayout.astro` emits canonical URLs, robots directives, hreflang alternates, Open Graph and Twitter card tags, and JSON-LD. Structured data links a `WebSite` to each `WebPage`; curated city pages use `CollectionPage` and link a `City` entity. The dynamic empty-city page is `noindex, follow` and is excluded from the sitemap.

`astro.config.mjs` uses a trailing slash in `base` because components join paths as `${base}...`. This keeps assets, internal links, canonical URLs and social images under `/third_place/`.

Locale alternates use T13's existing `?lang=` URLs. Non-English interface translation is applied in the browser, so crawlers that do not execute JavaScript still receive the default English static HTML. Fully static localized pages and localized static metadata remain a follow-up.
