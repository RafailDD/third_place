# 2026-12-18 — Weekly link-health robot (third_place T10)

- `scripts/link-health.ts`: checks every published link in `data/cities/<cc>/<city>.json`
  (all 30 cities, all countries) politely — max 4 concurrent requests, ≥500 ms between
  request starts, 3 attempts with backoff honouring Retry-After, 30 s timeout, descriptive
  User-Agent, HEAD with GET fallback. Links that load get their `verified` date set to the
  run date; a link failing 3 runs in a row is marked `"status": "broken"` (hidden on the
  site); a broken link that loads again is un-marked. Never deletes data, never touches
  `data/candidates/`. Consecutive-failure counts live in a state file outside the repo.
- `.github/workflows/link-health.yml`: weekly (Mon 07:00 UTC) + manual dispatch; persists
  the state file between runs via actions/cache and opens ONE PR per run on the fixed
  branch `chore/link-health` (title "Weekly link-health robot (third_place T10)") with a
  per-city change summary in the body. No changes → no PR; an open PR is updated in place.
- Documented in `docs/link-health.md` (schedule, politeness parameters, state, safety
  rules, local usage).
- Decisions: raw JSON round-trip (not the zod schema) so the `status` field survives;
  state/summary default to repo-root files locally but `${{ runner.temp }}` in CI so nothing
  extra is committed; only link URLs are checked, not OSM place URLs.
