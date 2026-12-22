# 2026-12-18 — Links: UK, Ireland, Nordics (third_place T8d)

- Added general links (8–10 per city, `places` left empty) for London, Manchester, Edinburgh
  (GB), Dublin (IE), Copenhagen (DK), Stockholm (SE), Oslo (NO), Helsinki (FI) and Reykjavík
  (IS): `data/cities/{gb,ie,dk,se,no,fi,is}/<slug>.json`.
- Every added link was opened in-session on 2026-12-18 and matched its description before being
  added with `"verified": "2026-12-18"`. Covered link types: official city agendas, events
  agendas, Meetup/Luma community platforms, associations directories, library networks, student
  groups, expat/newcomer communities and volunteering platforms.
- Links that could not be opened (Eventbrite city pages, Deichman, Dublin City PPN, Manchester
  Evening News, Action Together, EUSA, Visit Helsinki) went to
  `data/candidates/<cc>-<slug>.md` with one-line notes.
- Decisions: city coordinates rounded to 5 decimals from the standard city-centre coordinates;
  `kk.dk` folkeoplysende-foreninger page used as Copenhagen's associations link (language `da`);
  Frivillighet Norge used for Oslo associations and Frivillig.no for volunteering; the National
  Library of Norway (nb.no) stands in for Oslo libraries since Deichman blocks automated access;
  Helmet finna network used for Helsinki libraries; Moniheli directory for Helsinki
  associations. (third_place T8d)

## R2 resolution (2026-12-22)

- Merged `develop` without rebasing and moved this entry out of shared `PROGRESS.md`.
- Nine confirmed-live pages received narrow, documented lychee exclusions after automated 403/502 responses. A further Stockholm 502 passed on retry and was not excluded.
- `npm run check` and `npm run validate` pass with 70 city files and 21 country files; lychee over all nine T8d city files finishes with zero errors.
- CI run `51042667894` found one additional 403 for `frivilligjob.dk`; the page opened and curl returned 200, so a CI-specific exclusion was documented before rerunning CI.
