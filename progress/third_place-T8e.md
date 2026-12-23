# 2026-12-18 — Links: South-East Europe and Middle East (third_place T8e)

- Added curated general links for 9 cities: Istanbul (TR), Sofia (BG), Belgrade (RS), Zagreb (HR),
  Ljubljana (SI), Nicosia (CY), Tel Aviv (IL), Amman (JO), Dubai (AE). Each city got 9–11 links
  across events agendas, community/meetup platforms, official city agendas, associations
  directories, library networks, student groups, expat communities and volunteering
  (`data/cities/<cc>/<slug>.json`, `places` left empty).
- Every added link was opened and verified in-session on 2026-12-18. Links that could not be
  opened (municipal portals blocking automated access, Cloudflare challenges, HTTP 500/502/404)
  went to `data/candidates/<cc>-<slug>.md` with a one-line note — 22 candidates in total.
- Ran `npm run validate` (39 city files valid) and a lychee link check over `data/cities`.

## R2 resolution (2026-12-22)

- Merged `develop` without rebasing and moved this entry out of shared `PROGRESS.md`.
- Nine confirmed-live pages received narrow, documented lychee exclusions after automated 403 responses; no city data was removed.
- `npm run check` and `npm run validate` pass with 79 city files and 21 country files; lychee over all nine T8e city files finishes with zero errors.
