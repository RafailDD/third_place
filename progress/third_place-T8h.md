# 2026-12-18 — Asia links: 10 new cities (third_place T8h)

- Added curated general links for 10 Asia-Pacific cities: Osaka (JP), Taipei (TW), Hong Kong (HK),
  Kuala Lumpur (MY), Jakarta (ID), Ho Chi Minh City (VN), Manila (PH), Mumbai (IN), Bengaluru (IN),
  Delhi (IN) as `data/cities/<cc>/<slug>.json` with `"places": []` (8–12 links each across events,
  community, official, associations, libraries, students, expats, volunteering).
- Every added link was opened and verified in-session on 2026-12-18 (verified date set accordingly);
  links that could not be opened (blocked automated access, network failure, Cloudflare, not found)
  went to `data/candidates/<cc>-<slug>.md` with a one-line note.
- No place data, no country-level links, no UI changes. `npm run validate` passes. (third_place T8h)

## R2 resolution (2026-12-22)

- Merged `develop` without rebasing and moved this entry out of shared `PROGRESS.md`.
- Ten confirmed-live pages received narrow, documented lychee exclusions after automated 403/502 or HTTP/2 failures; no city data was removed.
- `npm run check` and `npm run validate` pass with 106 city files and 21 country files; lychee over all ten T8h city files finishes with zero errors.
- CI run `51066163582` found three more issues: two IISc pages received HTTP/2-specific exclusions after HTTP/1.1 returned 200, and `thuvientphcm.gov.vn` was replaced with the canonical `https://thuvientphcm.org.vn/`, which opened and matched on 2026-12-22. CI run `51066576184` also reset the canonical connection, so that verified URL received a CI-specific exclusion. CI run `51066851866` timed out on Oh BLR and University of Malaya International Relations; both opened and returned 200 locally and received CI-specific exclusions.
