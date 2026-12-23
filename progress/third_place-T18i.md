# Data QA: Oceania and Africa (third_place T18i)

## 2026-12-23

Re-verified every published link of the 9 cities (Auckland, Brisbane, Perth, Lagos, Accra,
Casablanca, Cairo, Johannesburg, Kigali) by opening them today (curl with a browser
User-Agent, plus full-page opens for anything bot-blocked or suspicious).
`npm run validate` passes. Committed and pushed after every city.

### Marked broken

- Lagos: `lagosstate.gov.ng/events/` returns HTTP 200 but renders no events content (JS
  shell) via both curl and full-page open today — marked `"status": "broken"`, old
  `verified` kept. Noted for owner re-check in a real browser (the route may render
  client-side only).

### Links fixed (canonical target opened today)

- Cairo: `library.aucegypt.edu/` → canonical `/auc-libraries-and-learning-technologies`.

### Added (opened today)

- Auckland: Explore Auckland what's-on calendar (Auckland Unlimited; events) + Neighbourly
  community platform (community) — both promoted from candidates.
- Lagos: Lagos Food Bank volunteering + Teach For Nigeria (both promoted; volunteering).
- Accra: Ministry of Tourism, Culture & Creative Arts events calendar (promoted; fills the
  missing official type) + NGObase Ghana NGO directory (promoted; associations).
- Casablanca: Casa Events & Animation agenda (promoted; events) + Institut français de
  Casablanca médiathèque (promoted; libraries).
- Cairo: NGObase Egypt NGO directory (promoted; associations).
- Johannesburg: Cojelearning (City of Johannesburg Library e-learning portal) + CoJ Library
  Services OverDrive (both promoted; fill the missing libraries type).

### Bot-blocked but working (re-verified via full-page open, left as-is)

- Auckland: ourauckland.aucklandcouncil.gov.nz/events + charities.govt.nz register
  (Cloudflare 403 to curl, full-page open OK).
- Lagos: britishcouncil.org.ng (curl 502) + undp.org UN Volunteers Nigeria (curl 403) —
  full-page open OK.
- Johannesburg: joburg.co.za/events (curl shows a "Checking your browser" interstitial,
  full-page open shows the real what's-on page).
- Kigali: kigalicity.gov.rw (Cloudflare 403), ur.ac.rw Students (curl 502) and
  undp.org Rwanda UN Volunteer (curl 403) — all full-page open OK.

### Candidates promoted / dropped

- Promoted (11): Explore Auckland, Neighbourly, Lagos Food Bank, Teach For Nigeria, MOTCCA
  calendar, NGObase Ghana, Casa Events, Institut français médiathèque, NGObase Egypt,
  Cojelearning, CoJ OverDrive.
- Dropped (2): discoverlagos.ng/events (404 Wix "ConnectYourDomain Error" — domain
  disconnected) and the joburg.org.za Library and Information Services page (confirmed 404).
- Kept with updated notes (still blocked/down today): aucklandlibraries.govt.nz,
  eventfinda, discover.aucklandlibraries.govt.nz (JS shell only), all Eventbrite pages,
  mycommunitydirectory (Brisbane + Perth), qcoss.org.au, qld.gov.au groups page (opens but
  state-level, left for owner review), libraryboard.lagosstate.gov.ng, lagossdg.com (ALTCHA),
  ama.gov.gh (502), stayhappening (403), croixrouge.org.ma (502), cairo.gov.eg (403),
  darelkotob.gov.eg (502), arab.org + globalgiving (403), nlsa.ac.za + joburglibraries.co.za
  (network failure), giftofthegivers.org (verification challenge), redcross.org.rw +
  kplonline.org (network failure).

### Still-missing link types (no verifiable source today)

- Brisbane: associations. Perth: associations. Casablanca: volunteering. Cairo: official.
  Kigali: libraries. Lagos: libraries (Library Board unreachable).
