# Data QA: South-East Europe and Middle East (third_place T18e)

## 2026-12-23

Re-verified every published link of the 9 cities by opening them today (curl with a browser
User-Agent plus full-page opens for anything bot-blocked, redirected or suspicious).
`npm run validate` passes.

### Links fixed (URL updated to the real canonical target, opened today)

- Meetup: replaced generic `find/?location=...` search URLs with canonical city pages, each
  opened today and confirmed to show the correct city: `find/tr--istanbul/`, `find/bg--sofia/`,
  `find/rs--belgrade/`, `find/hr--zagreb/`, `find/si--ljubljana/`, `find/cy--nicosia/`,
  `find/il--tel-aviv-yafo/` (not `il--tel-aviv`, which 404s), `find/jo--amman/`, `find/ae--dubai/`.
- Istanbul libraries: `saltonline.org/` → `https://saltonline.org/tr`.
- Belgrade official: `beograd.rs/en/` → `https://www.beograd.rs/en/home-page`.
- Belgrade events: `timeout.com/belgrade` → `https://www.timeout.com/europe/things-to-do/essential-belgrade`.
- Zagreb libraries: `kgz.hr/en/` → `https://www.kgz.hr/en/about-us/zagreb-city-libraries-today/523`.
- Tel Aviv events: `timeout.com/tel-aviv` → `https://www.timeout.com/israel/tel-aviv`.
- Ljubljana associations: `www.cnvos.si/en/` → `https://cnvos.si/en/`.
- Nicosia students: `www.esncy.org/` → `https://esncy.org/`.

### Degraded links fixed

- Zagreb associations: `zagreb.hr/en/centri-udruge-i-klubovi/628` now redirects to the zagreb.hr
  homepage (the association-centres listing was removed). Replaced with the city's verified
  associations-and-foundations page `https://zagreb.hr/en/udruge-i-zaklade/180246` (opened today,
  200); title/description updated to match.
- Ljubljana official: the English portal `ljubljana.si/en/` now redirects to the Slovenian
  homepage (English section removed). Updated to `https://www.ljubljana.si/sl` and corrected the
  language flag `en` → `sl` and the description (the English tourism site visitljubljana.com
  remains as the events link).

### Re-verified via full-page open (bot-blocked to curl)

These returned 403/502 to curl but opened with the correct content via full-page open today, so
their `verified` date was updated to 2026-12-23: goturkiye.com/istanbul-events, estk.org/en,
afisha.rs/en, worldpackers.com (Belgrade), sofiaexpats.com/meetups, oazis.app (Amman),
goethe.de/ins/jo, findglocal.com (Amman NGOs), visitdubai.com events calendar, dubai.ae
volunteering, dubaiculture.gov.ae libraries. Most are already in `.lycheeignore`; the rest
(sofiaexpats.com, dubai.ae, dubaiculture.gov.ae) pass the local lychee run.

### Candidates

- No promotions today. Several gap-filling candidates returned HTTP 200 to curl but their content
  is a bot-challenge page (confirmed via full-page open), so they were NOT promoted: sofia.bg
  (JavaScript security check), visitsofia.bg (no readable content), filantropija.org,
  nicosia.org.cy, esnzagreb.hr (all Cloudflare "One moment, please...").
- Still failing: ibb.istanbul pages (502), dernekler.gov.tr (504), visit.istanbul (502),
  timeheroes.org (403), beograd.rs cultural events (500), budivolonter.gov.rs (502),
  ammancity.gov.jo calendar/library (502), dpl.dubaiculture.gov.ae (502), timeoutdubai.com (405),
  ngobase.org directories (bot-block).
- Dropped (confirmed dead again today): timeout.com/sofia (404), ljubljana.si "its-happening" (404).

### Other notes

- No link marked broken. Still missing verified types (official sources bot-blocked): Sofia
  official, Ljubljana volunteering, Nicosia official + libraries, Amman official + students.
- All remaining links opened successfully today and had `verified` set to 2026-12-23.
