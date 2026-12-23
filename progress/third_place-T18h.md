# Data QA: Asia (third_place T18h)

## 2026-12-23

Re-verified every published link of the 10 cities (Osaka, Taipei, Hong Kong, Kuala Lumpur,
Jakarta, Ho Chi Minh City, Manila, Mumbai, Bengaluru, Delhi) by opening them today (curl with
a browser User-Agent, HTTP/1.1 where HTTP/2 failed, plus full-page opens for anything
bot-blocked, redirected or suspicious). `npm run validate` passes. Committed and pushed after
every city.

### Links fixed (URL updated to the real new address, opened today)

- Osaka: `www.ofix.or.jp/english/links/` now redirects to the Japanese link collection —
  repointed to `https://ofix.or.jp/links/` with language en → ja and an honest description.
- Hong Kong: both LCSD venue calendars moved to the LCSD performing-arts e-calendar; the bare
  URL is "page not found" but the venue-selector URLs work (verified via full-page open):
  `performing-arts.gov.hk/en/e-calendar.html?subscribe_code=STTH` (Sha Tin Town Hall) and
  `?subscribe_code=HKCC` (Hong Kong Cultural Centre).
- Jakarta: `expat.or.id/orgs/listorg.html` → canonical `/directory_cat/social-clubs-orgs/`.
- Ho Chi Minh City: `visithcmc.vn/en/events` → canonical `/festivals-events/`.
- Mumbai: `ircc.iitb.ac.in` now serves internship-award content; the real international
  relations office is `https://www.ir.iitb.ac.in/` (opened today, 200) — repointed.

### Marked broken

- Manila: the Manila City Library Google Site (`sites.google.com/view/manilacitylibrary/home`)
  now forces a Google sign-in for anonymous visitors (confirmed via curl redirect and
  full-page open) — marked `"status": "broken"`, old `verified` kept. Libraries type is now
  missing for Manila (NLP candidates still bot-blocked).

### Language flags fixed

- Kuala Lumpur: DBKL `/en/` portal flagged ms → en (page is in English).

### Added (opened today)

- Osaka: International Student Associations at UOsaka (promoted from candidates; associations).
- Taipei: Taipei Travel 2026 Event Calendar (promoted; events).
- Hong Kong: GovHK Major Events & Activities (promoted; events) + HKU Worldwide Student
  Exchange (promoted; students).
- Kuala Lumpur: What's on KL (promoted; events — content verified via curl, the full-page
  reader could not parse the site).
- Bengaluru: Bangalore International Centre event calendar + Time Out Bengaluru (both
  promoted; events).
- Delhi: Delhi Tourism official website (promoted; fills the missing official type) +
  InterNations New Delhi (promoted; expats).

### Bot-blocked but working (left as-is, re-verified via full-page open where possible)

- Jakarta: DISPUSIP library locations (curl 502, full-page open OK — re-verified today);
  enjoy.jakarta.go.id events timed out today (left unchanged, old verified kept).
- HCMC: cityguide.vn (Cloudflare 403 to curl, full-page open OK) and bluedragon.org
  (curl 502, full-page open OK) — both re-verified today.
- Manila: tourism.gov.ph/events (Cloudflare 403 to curl, full-page open OK) and
  amchamphilippines.com (curl 502, full-page open OK) — re-verified today.
- Mumbai: britishcouncil.in Mumbai (curl 502, full-page open OK) and ivolunteer.in
  (HTTP/2 error to curl, HTTP/1.1 200 OK) — re-verified today.
- Bengaluru: BookMyShow (Cloudflare 403 to curl, full-page open OK) and britishcouncil.in
  library (curl 502, full-page open OK) — re-verified today.
- Delhi: BookMyShow Delhi + British Council New Delhi library (same pattern) — re-verified
  today via full-page open.
- Taipei: communitycenter.org.tw (The Center) — whole domain HTTP 502 today, left unchanged
  with old verified date.

### Candidates promoted / dropped

- Promoted (9): UOsaka associations, Taipei Travel calendar, GovHK events, HKU exchange,
  What's on KL, BIC calendar, Time Out Bengaluru, Delhi Tourism, InterNations New Delhi.
- Dropped (2): `gov.hk/en/events/` (confirmed 404) and `english.tpml.edu.tw` (old TPML domain,
  unreachable, superseded by the published english.tpml.gov.taipei).
- Kept with updated notes (still blocked/down today): kansaifinder (opens but Kansai-regional,
  left for owner review), ciee.osaka-u.ac.jp (502), connpass (202 bot wall), kktix (403),
  pnm.gov.my / u-pustaka / perpustakaankualalumpur.dbkl.gov.my (403/502 — KL libraries type
  still missing), kleventscalendar.my (connection failure), stayhappening (403),
  jakarta-tourism.go.id / perpustakaan.jakarta.go.id / smartcity.jakarta.go.id (unreachable),
  hochiminhcity.gov.vn (WAF "Request Rejected"), saigonzilla (blocked), web.nlp.gov.ph +
  manila.gov.ph (403), mcgm.gov.in (portal shell with expired cache content — not promoted;
  Mumbai official type still missing), library.britishcouncil.org.in (502), bbmpgov.in +
  ccl/dpl.karnataka.gov.in (502), dpl.gov.in + fsr.du.ac.in (502).

### Still-missing link types (no verifiable source today)

- Kuala Lumpur: libraries. Manila: libraries. Mumbai: official, associations.
