# Data QA: North America (third_place T18f)

## 2026-12-23

Re-verified every published link of the 9 cities by opening them today (curl with a browser
User-Agent plus full-page opens / body inspection for anything bot-blocked, redirected or
suspicious). `npm run validate` passes.

### Meetup canonicalization — verified per city (wrong-city trap avoided)

Meetup's `/find/<cc>--<city>/` slugs are ambiguous for common US names. Each candidate slug was
opened and its content checked before use:

- Canonicalized (slug confirmed to show the correct city): Los Angeles → `find/us--los-angeles/`
  ("Los Angeles, California"), Seattle → `find/us--seattle/` ("Seattle, Washington"), Boston →
  `find/us--boston/` ("Boston, Massachusetts"), Washington → `find/us--washington-dc/`
  ("Washington, District of Columbia"), Vancouver → `find/ca--vancouver/` ("Vancouver, British Columbia").
- Kept the generic `find/?location=City, ST` search URL because the naive canonical slug shows the
  WRONG city: Austin (`us--austin` → "Austin, Pennsylvania"), Denver (`us--denver` → "Denver, New
  York"), Philadelphia (`us--philadelphia` → "Philadelphia, New York"), Miami (`us--miami` →
  "Miami, West Virginia"). State-suffixed slugs (`us--austin-tx` etc.) do not exist (404).

### Links fixed (URL updated to the real canonical target, opened today)

- Seattle: `www.crisisconnections.org` → `https://crisisconnections.org/`; `www.servewashington.wa.gov` → `https://servewashington.wa.gov/`.
- Boston: `www.bostonchamber.com` → `https://bostonchamber.com/`.
- Washington: `serve.dc.gov` → `https://communityaffairs.dc.gov/servedc`.
- Denver events: `denverlibrary.org/events/` → `https://denverlibrary.libcal.com/calendar`.
- Philadelphia associations: `unitedforimpact.org/growing-the-movement/community-partners` → `https://www.unitedforimpact.org/grants/community-partners/`.
- Miami: `miamiandbeaches.com/events/` → `https://www.miamiandbeaches.com/events`; `www.unitedwaymiami.org` → `https://unitedwaymiami.org/`; `unitedwaymiami.org/volunteer/` → `https://unitedwaymiami.org/volunteermiami/`.
- Vancouver: `www.issbc.org` → `https://issbc.org/`.

### Duplicates removed

- Denver: removed the Volunteers for Outdoor Colorado homepage (`voc.org`) — same organisation as
  the kept, more specific volunteer-opportunities page (`voc.org/volunteer`).

### Link type coverage added (verified today)

- Denver: added official `https://www.denvergov.org/Events-directory` ("Upcoming Events — City and
  County of Denver"; opened today) — fills the missing official type.
- Los Angeles: added official `https://lacity.gov/calendar` ("Calendar — City of Los Angeles"
  government calendar; opened today). The pre-existing "official" link is the Discover Los Angeles
  tourism bureau; this adds the actual city-government calendar.

### Re-verified via full-page open / body inspection (bot-blocked to curl)

- Los Angeles official `discoverlosangeles.com/events/` returns 403 "old-browser" to curl but
  opened today via full-page open ("Events — The Best Things to Do in Los Angeles"); it also passes
  the local lychee run, so `verified` was updated.

### Candidates

- Promoted: lacity.gov/calendar (LA), denvergov.org/Events-directory (Denver) — both verified today.
- calendar.lacity.org opened today but left as redundant with lacity.gov/calendar.
- Dropped: denver.org/things-to-do/events (404 again).
- Still blocked (no promotions): lapl.org (403), bpl.org (JS check), freelibrary.org (403),
  vpl.ca (403), lacountylibrary.org (HTTP/2), and the various Eventbrite/magazine/nonprofit pages.
- Still missing verified types (sources bot-blocked): LA libraries, Boston libraries, Philadelphia
  libraries, Vancouver libraries.

### Other notes

- No link marked broken. Austin's two austintexas.gov links (city events calendar + Austin Center
  for Events arts calendar) are different content and were kept. All remaining links opened
  successfully today and had `verified` set to 2026-12-23.
