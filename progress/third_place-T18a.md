# Data QA: France, Benelux, Switzerland (third_place T18a)

## 2026-12-23

Re-verified every published link of the 13 cities by opening them today (curl with a browser
User-Agent plus full-page opens for anything that failed, redirected or looked suspicious).
`npm run validate` passes (115 city files, 21 country files).

### Links fixed (URL updated to the real new URL, opened today)

- Meetup city pages moved to Meetup's canonical `/find/<cc>--<city>/` scheme (the old
  `/cities/...` URLs now redirect): Toulouse, Bordeaux, Nantes, Lille, Strasbourg, Montpellier,
  Rennes, Grenoble, Rotterdam. Each new URL opened and confirmed today.
- Geneva Meetup: the old `/cities/ch/genève/` URL now redirects to the Switzerland-wide page;
  replaced with `https://www.meetup.com/find/ch--geneve/` (opened today, "Events in Genève").
  Note: `/find/ch--geneva/` (with an "a") incorrectly shows Zürich content — do not use it.
- Antwerp official agenda: `antwerpen.be/nl/info/5a00b529b85c8dbbb22c73f6/agenda-en-tips` now
  renders an unrelated swimming-pool page (city CMS reshuffle; `antwerpen.be/agenda` and
  `antwerpen.be/nl/info/evenementen` are 404). Replaced with the city's current official events
  agenda `https://www.beleefantwerpen.be/evenementen` (opened today).
- Lille tourism agenda: `lilletourism.com/explore/...` → `https://www.lilletourism.com/explorer/hello-culture/agenda/`
  (redirect target opened today); language flag corrected `en` → `fr` (page is French).
- Montpellier libraries: `mediatheques.montpellier3m.fr` → `https://mediatheques.montpellier.fr/` (redirect target opened today).
- Geneva students: `hesge.ch/geneve/student-affairs` → `https://www.hesge.ch/en/student-life` (redirect target opened today).
- Zurich associations: `www.vereinsverzeichnis.ch` → `https://vereinsverzeichnis.ch/vereine-kanton/category/zuerichstadtzuerichzuerich` (canonical host opened today).
- Rotterdam events: `uitagendarotterdam.nl/en/agenda/` → `https://www.uitagendarotterdam.nl/en/things-to-do/` (redirect target opened today).
- Rennes associations: `annuaire.mda-rennes.org` now redirects to the regional platform
  `https://annuaire.360.bzh/` (opened today); URL and description updated to match.

### Duplicates removed

- Nantes: `https://www.nantes-tourisme.com/` removed — it redirects to `levoyageanantes.fr`,
  which is already linked (tourism agenda). 

### Marked broken

- None. No published link was confirmed dead today.

### Left as-is (site works but blocks automated visitors — noted, not marked broken)

- Swiss sites `geneve.ch` (agenda, associations), `stadt-zuerich.ch/agenda`,
  `zuerich.ch/zh/en/index/events.html`, `students.uzh.ch`: the entire domains return 502 to this
  sandbox (datacenter IP block; even root pages). Search indexes confirm the pages are live.
  Their `verified` dates were left at 2026-12-18 because they could not be opened today.
- `helloasso.com`, all `expat.com` city pages, `bm-grenoble.fr`, `antwerpen.be` pages,
  `visit.antwerpen.be`, `benevol-jobs.ch`: 403/bot-check to curl but opened fine as full pages
  today, so their `verified` date was updated to 2026-12-23. They remain in `.lycheeignore`.
- `francebenevolat.org` (Toulouse): flaky today — alternating 200/502/timeout across ~8 attempts;
  one full open succeeded with the expected homepage content. Kept, `verified` updated, flakiness
  noted here.

### Candidates promoted (verified today, added to city data)

- Toulouse: associations `metropole.toulouse.fr/associations/annuaire`; students `crous-toulouse.fr`.
- Bordeaux, Nantes, Lille, Strasbourg, Montpellier, Rennes, Grenoble: students `crous-<city>.fr`
  (all eight Crous sites had failed with 502 on 2026-12-22; all open correctly today).

### Candidates dropped (with note in the candidates file)

- Toulouse: `metropole.toulouse.fr/` homepage (reachable but redundant with the verified agenda page).
- Lille: `lille.evous.fr/agenda/` (unreachable again today, second session in a row).
- Zurich: old Meetup `/cities/ch/zürich` URL (superseded by the verified `/find/ch--zurich/`).

### Candidates kept (still not verifiable today, notes updated)

- Toulouse: `bibliotheque.toulouse.fr`, `mabm.toulouse-metropole.fr` (403 bot-block).
- Nantes: `bibliotheque.nantes.fr`, `bm.nantes.fr` (502/network failure again).
- Lille: `bm-lille.fr` (403 bot-block). Strasbourg: `mediatheques.strasbourg.eu` (403).
- Geneva: `unige.ch` (security check), `vie-de-campus.unige.ch` (bot-block);
  `benevol.ch/fr` opened today but is national, left for owner review for country-level data.
- Antwerp: `antwerpen.bibliotheek.be` (403). Luxembourg: `uni.lu` pages (JS anti-robot check).

### Other quality fixes

- Lille tourism agenda language flag corrected to `fr`.
- Bordeaux student URL `u-bordeaux.fr/campus/vie-quotidiennne` looks like a typo but is the real
  URL (the correctly-spelled variant returns 404); left unchanged and re-verified today.
- All remaining links across the 13 cities opened successfully today and had `verified` set to
  2026-12-23; descriptions, languages and `free` flags reviewed, no other changes needed.

### CI outcome (2026-12-23)

- `check` job passes. `link-check` fails on 3 pre-existing Swiss links that consistently time
  out from CI runners across 2 runs: `geneve.ch/agenda`, `geneve.ch/public/associations`
  (geneva.json) and `students.uzh.ch/en/studentlife.html` (zurich.json). These domains block
  datacenter IPs (502 from this sandbox even on root pages; timeouts from CI) while remaining
  live in browsers, so per the task rules they were left as-is and not marked broken.
- `francebenevolat.org` (toulouse.json) timed out on CI run 1 but passed on run 2 — flaky, not
  dead. All other changed links pass, including the new Meetup `/find/` URLs, the 8 Crous sites
  and the replacement Antwerp agenda URL.
- Per the "fails twice for the same reason" rule this PR is left open; unblocking needs the
  owner to add the 3 Swiss URLs to `.lycheeignore` (out of scope here) or to move them to
  `data/candidates/`.
