# Data QA: Germany, Central and Eastern Europe (third_place T18c)

## 2026-12-23

Re-verified every published link of the 9 cities by opening them today (curl with a browser
User-Agent plus full-page opens for redirects and anything suspicious). All published links
returned HTTP 200 today. `npm run validate` passes.

### Broken link fixed (soft-404)

- Munich volunteering: `stadt.muenchen.de/infos/buergerschaftlichesengagement` returned HTTP 200
  but rendered a "Seite nicht gefunden / 404" page (soft-404 — effectively dead). Replaced with
  the city's real Ehrenamt finder `https://stadt.muenchen.de/service/info/ehrenamt/1071/n0/`
  (opened today: volunteering opportunities filterable by location and topic; returns 200 to
  curl so it passes the link checker).

### Links fixed (URL updated to the real canonical target, opened today)

- Meetup: replaced generic `find/?location=...` search URLs with canonical city pages, each
  opened today and confirmed to show the correct city: `find/de--munchen/` (note: neither
  `de--munich` nor `de--muenchen` exists), `find/de--hamburg/`, `find/de--cologne/`,
  `find/de--frankfurt/`, `find/cz--prague/`, `find/pl--warsaw/`, `find/pl--krakow/`,
  `find/hu--budapest/`, `find/ro--bucharest/`.
- `www.nebenan.de` → `https://nebenan.de/` (Munich, Hamburg, Cologne, Frankfurt).
- `www.betterplace.org` → `https://www.betterplace.org/de` (Munich, Hamburg, Cologne, Frankfurt, Budapest).
- Munich official: `muenchen.de/veranstaltungen/` → `https://www.muenchen.de/veranstaltungen`.
- Prague volunteering: `www.dobrovolnik.cz` → `https://dobrovolnik.cz/`.
- Warsaw volunteering: `ochotnicy.waw.pl` → `https://ochotnicy.waw.pl/pl/`.
- Budapest events: `www.welovebudapest.com/en` → `https://welovebudapest.com/en`.
- Bucharest associations: `fdsc.ro/en/` → `https://www.fdsc.ro/en/home/`.

### Link type coverage added

- Cologne: added the official associations directory `https://www.koeln.de/branchen/vereine/v/1826`
  (Stadtbranchenbuch "Vereine Köln", 544 entries; opened today, 200) — fills the missing
  associations type and matches the pattern used by Munich and Hamburg.

### Description fixes

- Budapest volunteering (betterplace.org): the description implied Budapest-local projects, but
  betterplace.org is a German-language platform; corrected to describe it accurately. Kept
  because no Hungarian alternative (onkentes.hu) could be verified today — noted in candidates.

### Candidates

- No promotions today: every gap-filling candidate still fails (502/503/403) — um.warszawa.pl,
  bibliotekiwarszawy.pl, go2warsaw.pl (Warsaw); fovarosi-konyvtar.hu, onkentes.hu, budapest.hu
  (Budapest); bibliotecametropolitana.ro, primariabucuresti.ro (Bucharest); frankfurt.de
  (Frankfurt); stadtbibliothek-koeln.de, tatendrang-muenchen.de, rausgegangen.de (DE); ESN and
  ngo.pl pages (PL).
- frankfurt.de/veranstaltungen opened successfully via full-page open today, but Cloudflare
  returns 403 to curl/lychee, so it cannot pass the CI link check and was NOT added (`.lycheeignore`
  is out of scope for this step).
- krakow.travel (official Kraków tourism) is flaky today (200 once, bad gateway/timeout on
  other attempts) — left in candidates.
- Dropped (confirmed dead/redundant again today): prague.eu/en/events (404), goout.net Prague/
  Warsaw/Bucharest (generic redirect or 404), hamburg.de/ehrenamt (404), krakow.pl events path
  (404).

### Other notes

- All remaining links opened successfully today and had `verified` set to 2026-12-23.
- Still missing verified types (official sources bot-blocked): Frankfurt official, Warsaw
  official + libraries, Budapest libraries, Bucharest libraries.
