# 2026-12-18 — North America city links (third_place T8f)

- Added curated general link sets for 9 North American cities: Los Angeles, Seattle, Boston,
  Washington, Austin, Denver, Philadelphia, Miami (US) and Vancouver (CA) —
  `data/cities/us/{los-angeles,seattle,boston,washington,austin,denver,philadelphia,miami}.json`
  and `data/cities/ca/vancouver.json`, 8–9 links each across events/community/official/
  associations/libraries/students/expats/volunteering; `places` left empty (out of scope).
- Every listed link was opened in-session on 2026-12-18 and confirmed to load and match before
  being added. Links that could not be opened, or that the lychee link checker rejects
  (WAF 403 / HTTP/2 errors), were recorded in `data/candidates/<cc>-<slug>.md` with a one-line note.
- `npm run validate`: 39 city files valid. lychee (CI flags) over the 9 new files: 74 links, 0 errors.
- Decisions: where a preferred source blocked automated checks (vancouver.ca, miami.gov,
  freelibrary.org, lacountylibrary.org, bostoncares.org, dso.college.harvard.edu, students.gwu.edu,
  303magazine.com, denver.org), a verified equivalent was listed instead (Trumba-hosted City of
  Vancouver calendar, apps.miami.gov calendar, asa.mit.edu, global.georgetown.edu,
  denverlibrary.org events, boston.gov/getting-involved) and the original went to candidates.

## R2 resolution (2026-12-22)

- Merged `develop` without rebasing and moved this entry out of shared `PROGRESS.md`.
- `npm run check` and `npm run validate` pass with 88 city files and 21 country files; all 74 links across the nine T8f city files pass lychee with no additional exclusions.
