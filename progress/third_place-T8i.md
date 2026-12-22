# third_place T8i

## 2026-12-18 — Links: Oceania and Africa

- Added 9 city files (`places` left empty): Auckland (NZ), Brisbane (AU), Perth (AU),
  Lagos (NG), Accra (GH), Casablanca (MA), Cairo (EG), Johannesburg (ZA), Kigali (RW).
  Each has 8–10 curated links across events, community, official, associations, libraries,
  students, expats and volunteering.
- Every link in `data/cities/` was opened in-session on 2026-12-18 and only added with
  `"verified": "2026-12-18"` if it loaded and matched its description. Links that could not
  be opened (Eventbrite pages, aucklandlibraries.govt.nz, ama.gov.gh, cairo.gov.eg, bot-check
  or network-failure sites) went to `data/candidates/<cc>-<slug>.md` with a one-line note.
- Original validation: 39 city files valid. Original link check: 72/77 OK; five reported
  errors were 403/502 bot-block responses from sites verified through page opens.

## 2026-12-22 — R2 repair

- Retargeted PR #9 from `main` to `develop` and merged `develop` without rebasing.
- Moved this session log out of the shared `PROGRESS.md` index to resolve the only conflict.
- `npm run check` passed: 115 city files and 21 country files valid, lint, typecheck,
  72 tests and the production build.
- Changed-link lychee passed: 76 total, 71 OK, 0 errors, 5 excluded, 2 redirects.
- Five confirmed-live pages that repeatedly blocked automated requests received narrow,
  dated `.lycheeignore` entries. `https://kplonline.org/` could not be opened and repeatedly
  returned 502, so it was moved from Kigali's published links to `data/candidates/rw-kigali.md`.
