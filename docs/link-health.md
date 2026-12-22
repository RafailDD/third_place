# Link health robot

A weekly GitHub Action keeps the curated links in `data/cities/` honest. It checks every
published link (every curated city, in every country folder) and opens **one pull request
per run** with the results.

## CI and advisory reports

- `.github/workflows/ci.yml` checks only added or changed files under `data/cities/` and
  `data/countries/` on pushes and pull requests. If no data file changed, the link job skips
  successfully. This keeps unrelated external-site failures from blocking unrelated work.
- `.github/workflows/full-link-health.yml` runs on the first day of each month at 06:00 UTC and
  on manual dispatch. It checks every city and country link, uploads the lychee report as an
  artifact and writes a job summary. The job is advisory (`continue-on-error`) and never blocks
  a merge.
- The weekly robot below is separate: it updates verification data and opens a pull request
  for owner review rather than serving as a required CI check.

## What it does

- `.github/workflows/link-health.yml` runs `scripts/link-health.ts` weekly (Mondays 07:00
  UTC, cron `0 7 * * 1`) and on manual dispatch (`workflow_dispatch`).
- The script requests every link URL in `data/cities/<cc>/<city>.json` and then:
  - links that load fine get their `"verified"` date set to the run date;
  - a link that fails **three runs in a row** is marked `"status": "broken"` (broken links
    are hidden on the site);
  - a broken link that loads again is un-marked and re-verified.
- The workflow opens a single pull request per run on the fixed branch `chore/link-health`
  (title: "Weekly link-health robot"), with a per-city summary of the changes in the body.
  If a run produces no changes, no pull request is opened; if a pull request is already open
  for the branch, the run updates it instead of stacking a new one.

## Politeness

The checks are deliberately gentle on the sites we link to:

- at most 4 concurrent requests, with at least 500 ms between request starts;
- up to 3 attempts per link with exponential backoff, honouring `Retry-After` on 429;
- a 30 s timeout per attempt;
- a descriptive User-Agent:
  `third-places-link-health/0.1 (+https://github.com/RafailDD/third_place; weekly link check)`;
- HEAD first, GET only for servers that reject HEAD (405/501).

## Failure tracking across runs

Consecutive-failure counts are kept in a state file (`LINK_HEALTH_STATE`) that lives outside
the repository (`${{ runner.temp }}`) and is persisted between runs with the GitHub Actions
cache (`actions/cache`, key prefix `link-health-state-v1-`). That is what makes "three runs
in a row" possible without committing state to the repo. If the state is ever lost, the
counter simply restarts at zero.

## Safety rules

- **Never deletes data.** The only writes to `data/cities/` are `"verified"` dates and the
  `"status": "broken"` marker; links themselves are never removed.
- **Never touches `data/candidates/`** — unverified candidates stay exactly as the owner
  left them.
- Only `data/cities/**.json` is read; place URLs from OSM are not checked by this robot.

## Running locally

```sh
npx tsx scripts/link-health.ts                 # check everything (writes ./link-health-* files)
LINK_HEALTH_STATE=/tmp/lh-state.json LINK_HEALTH_SUMMARY=/tmp/lh-summary.md \
  npx tsx scripts/link-health.ts               # custom state/summary locations
npx tsx scripts/link-health.ts lyon berlin    # only some cities (by slug)
```

Environment variables: `LINK_HEALTH_STATE` (state file, default `link-health-state.json`),
`LINK_HEALTH_SUMMARY` (PR-body summary, default `link-health-summary.md`),
`LINK_HEALTH_TODAY` (override the run date, `YYYY-MM-DD`, mainly for testing).

Keep these files out of commits when running locally; in CI they point at
`${{ runner.temp }}` so nothing extra lands in the pull request.
