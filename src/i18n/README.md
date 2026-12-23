# Interface translations

Third Places supports English (`en`, the default), French (`fr`), Spanish (`es`), German (`de`), Italian (`it`), Portuguese (`pt`) and Greek (`el`). `config.ts` exports the canonical locale list for the language switcher and for SEO/hreflang integration.

## Visitor experience

- `?lang=<locale>` selects a language and is shareable. English removes the parameter.
- The switcher stores the choice in `localStorage` when storage is available, so navigation between static pages preserves it.
- Browser language is used only when no explicit query or stored choice exists; unsupported locales fall back to English.
- The DOM applier preserves original English source strings, translates dynamically inserted UI text and accessible labels, and updates `<html lang>` and document titles.
- Curated link titles, descriptions, place names and notes are excluded from interface translation. Their original language badges remain visible.

## City names

`city-names.json` contains GeoNames alternate names for all 115 curated cities, keyed by `<cc>/<slug>`. It is generated from:

- GeoNames `cities15000` for stable GeoNames IDs, coordinates and population:
  https://download.geonames.org/export/dump/cities15000.zip
- GeoNames `alternateNamesV2` for language-specific names:
  https://download.geonames.org/export/dump/alternateNamesV2.zip

GeoNames data is licensed CC BY 4.0: https://creativecommons.org/licenses/by/4.0/. The generator matches curated cities by country, normalized name, population and distance; rejects historic records; and prefers non-colloquial, preferred and short names. Missing translations fall back to the curated name. Non-curated world-search results currently keep their GeoNames primary name because the compact subset intentionally covers curated cities only.

The JSON is imported by the site build and lazy-loaded only for non-English visitors. To regenerate after curated cities change, download the two archives and run:

```bash
GEONAMES_CITIES_ZIP=/tmp/cities15000.zip \
GEONAMES_ALTERNATES_ZIP=/tmp/alternateNamesV2.zip \
  npx tsx src/i18n/generate-city-names.ts
```

The alternate-names archive is approximately 205 MB compressed. The generator streams its text entry instead of loading it into memory, so regeneration is intentionally a separate data-maintenance command rather than part of every `npm run build`.
