# Data QA: UK, Ireland, Nordics (third_place T18d)

## 2026-12-23

Re-verified every published link of the 9 cities by opening them today (curl with a browser
User-Agent plus full-page opens for anything bot-blocked, redirected or suspicious).
`npm run validate` passes.

### Links fixed (URL updated to the real canonical target, opened today)

- Meetup: replaced generic `find/?location=...` search URLs with canonical city pages, each
  opened today and confirmed to show the correct city: `find/gb--london/`, `find/gb--manchester/`,
  `find/gb--edinburgh/`, `find/ie--dublin/`, `find/dk--copenhagen/` (not `dk--kobenhavn`, which
  404s), `find/se--stockholm/`, `find/no--oslo/`, `find/fi--helsinki/`, `find/is--reykjavik/`.
- Copenhagen associations: `kk.dk/artikel/folkeoplysende-foreninger-0` →
  `https://www.kk.dk/brug-byen/foreninger-og-fritidsliv/folkeoplysende-forening` (redirect target opened today).
- Helsinki events: `myhelsinki.fi/en/events` → `https://www.myhelsinki.fi/helsinki-event-calendar/`
  (redirect target opened today).

### Re-verified via full-page open (bot-blocked to curl, already in .lycheeignore)

The following returned 403/502/454 to curl but opened with the correct content via full-page
open today, so their `verified` date was updated to 2026-12-23 (all are already excluded from
the CI link check via `.lycheeignore`, added by R2 T8d on 2026-12-22):

- London: visitlondon.com whats-on ("What's on in London 2026"), nus.org.uk ("NUS UK").
- Manchester: manchester.gov.uk/events, manchester.gov.uk/libraries.
- Dublin: dublincity.ie/events, dublin.ie/whats-on, dublincity.ie/dublin-city-libraries.
- Stockholm: kultur.stockholm/kalendarium (502 to curl; "Kalendarium - Stockholms stad" via open).
- Helsinki: helmet.finna.fi ("Helmet-verkkokirjasto"), tapahtumat.hel.fi/en/search ("Find events").
- Copenhagen: esn-cph.dk (HTTP 454 "Checking your browser" to curl; "Homepage | ESN Copenhagen" via open).

### Candidates

- No promotions today. Several candidates returned HTTP 200 to curl but their content is a
  bot-verification/Cloudflare challenge page (confirmed via full-page open), so they were NOT
  promoted: dublincityppn.ie/members, actiontogether.org.uk/volunteering, eusa.ed.ac.uk,
  manchestereveningnews.co.uk/whats-on, deichman.no/in-english.
- Still failing: visithelsinki.fi/en/whats-on (502), stockholm.se/evenemang (502; guessed URL).
- All Eventbrite city listings still block automated access.

### Other notes

- No link marked broken; no duplicates found. All remaining links opened successfully today and
  had `verified` set to 2026-12-23.
