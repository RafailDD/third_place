# Data QA: Asia, Oceania and Africa (first batch) (third_place T18l)

## 2026-12-23

Cities: Tokyo (JP), Seoul (KR), Singapore (SG), Bangkok (TH), Sydney (AU), Melbourne (AU), Cape Town (ZA), Nairobi (KE).

Re-verified every published link of all 8 cities (76 links) by opening them today — curl with a
browser User-Agent, plus full-page reader opens for anything bot-blocked, redirected or
suspicious. `npm run validate` passes (115 city files, 21 country files).

### Re-verification results

- All 76 published links re-opened today; `"verified": "2026-12-23"` applied to every link in all
  8 city files.
- 5 links are bot-blocked for automated visitors but were re-verified via the full-page reader
  with matching page titles, so they stay unchanged (also listed in `.lycheeignore`):
  - expatguidekorea.com Seoul volunteer opportunities
  - official.bangkok.go.th/?lang=en (Bangkok Metropolitan Administration)
  - visit.bangkok.go.th/festival-calendar/
  - expat.com Bangkok associations directory
  - makeadifference.volunteering.nsw.gov.au Sydney volunteering
- No published link was dead (no 404/410, no missing domain); none marked "broken".
- No outdated addresses found; no URL changes needed. All 8 cities already use canonical Meetup
  city slugs (jp--tokyo, kr--seoul, sg--singapore, th--bangkok, au--sydney, au--melbourne,
  za--cape-town, ke--nairobi), each opened today and confirmed to show the correct city.
- Descriptions, languages and "free" flags reviewed: all accurate, no duplicates found.

### Links added (all opened today, 2026-12-23)

- Tokyo: TVAC "How to find Volunteer Opportunities in Tokyo" (volunteering) — tvac.or.jp/english/getinvolved.html
- Seoul: Seoul Metropolitan Government monthly cultural event calendar (events) — english.seoul.go.kr; Seoul Global Center monthly event calendar for the international community (expats) — world.seoul.go.kr/monthly-event-calendar/; NGO Base directory of NGOs/charities/nonprofits in Seoul (associations) — ngobase.org/st/KR.SE/seoul-ngos-charities
- Singapore: NUS Libraries portal (libraries) — nus.edu.sg/nuslibraries — fills the previously missing "libraries" type
- Bangkok: Neilson Hays Library, Bangkok's historic English-language library (libraries) — neilsonhayslibrary.org — fills the previously missing "libraries" type; NGO Base directory of NGOs/charities/nonprofits in Bangkok (associations) — ngobase.org/ci/TH.BA.BA/bangkok-ngos-charities
- Sydney: State Library of New South Wales (libraries) — sl.nsw.gov.au; Broadsheet Sydney things-to-do guide (events) — broadsheet.com.au/sydney
- Melbourne: Monash Student Association international students page (students) — msa.monash.edu/support/support-for-specific-communities/international-students/; Residents 3000 community directory (community) — residents3000.org.au/community-directory/
- Cape Town: Department of Social Development NPO search (associations) — dsd.gov.za/index.php/npo/search — fills the previously missing "associations" type
- Nairobi: none added (see gaps below)

### Candidates reviewed

Promoted (moved into the city files, listed above): 12 links.
Dropped with notes in the candidate files (full reasons in data/candidates/*.md):

- Tokyo: connpass calendar (bot-blocked, HTTP 202 empty), Eventbrite (HTTP 405 Human Verification), TVAC English homepage (redundant with the promoted getinvolved page)
- Seoul: 10mag listicle (HTTP 403 Cloudflare), Eventbrite (405)
- Singapore: Eventbrite (405), giving.sg organisations + volunteer (JavaScript-only shell, no readable content), NLB homepage + library locations (bot protection, HTTP 202 empty), timeout.com/singapore (redirects to timeout.sg, 405)
- Bangkok: bangkoklibrary.go.th portal + homepage (unreachable via both curl and reader), Eventbrite (405)
- Sydney: City of Sydney library catalogue (HTTP 403), Eventbrite AU (405), My Community Directory (403 Cloudflare)
- Melbourne: ACNC charity register (unreachable/timeout), Eventbrite AU (405), melbourne.vic.gov.au libraries + volunteer-with-us (bot protection, 202 empty), Monash student associations (403 Cloudflare), My Community Directory (403), onlymelbourne.com.au whatson (opened but low-quality aggregator page)
- Cape Town: web1.capetown.gov.za community directory (unreachable/timeout), Eventbrite (405)
- Nairobi: nairobi.go.ke news-events + archive (unreachable via both methods; search index shows the site live but the pages could not be opened, so not published), nairobicity.co.ke (403), posttraining.go.ke volunteerships (unreachable), uonbi.ac.ke student pages x2 (unreachable), Eventbrite (405)

### Remaining gaps

- Nairobi still has no "official" link type: the only official source (nairobi.go.ke) could not be
  opened from this environment on 2026-12-23 (network failure via curl and reader). Not published
  per the "only links you actually opened" rule; noted in data/candidates/ke-nairobi.md.
- Singapore/Bangkok "libraries" gaps were filled with NUS Libraries and Neilson Hays Library
  after the first-choice official sites (NLB, bangkoklibrary.go.th) proved unverifiable.
