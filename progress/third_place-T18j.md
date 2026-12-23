# Data QA: Europe (first batch) (third_place T18j)

## 2026-12-23

Re-verified every published link of the 14 cities (Lyon, Paris, Marseille, Berlin, Barcelona,
Madrid, Lisbon, Amsterdam, Brussels, Rome, Milan, Athens, Thessaloniki, Vienna) by opening them
today (curl with a browser User-Agent, plus full-page opens for bot-blocked/redirected pages).
`npm run validate` passes. Committed and pushed after every city.

### Links fixed (real new address opened today)

- Paris + Marseille: Time Out moved to the French domain — `timeout.com/paris` →
  `timeout.fr/paris`, `timeout.com/marseille` → `timeout.fr/marseille` (language en → fr).
- Madrid: `esmadrid.com` moved to `madridcitytourism.com/agenda-de-eventos/eventos`;
  bibliotecas.madrid.es → `/portal/site/bibliotecas`; plataformavoluntariado.org → no-www.
- Barcelona: guia.barcelona.cat `/en/agenda` → `/en` (English root works); associations URL
  stray trailing `*` removed; couchsurfing → canonical `/c/locations/barcelona-catalonia-spain`;
  ESN Barcelona language en → es (site is Spanish).
- Brussels: timeout.com/brussels now redirects to a things-to-do guide — repointed to
  `timeout.com/belgium/things-to-do/best-things-to-do-in-brussels` with matching description.
- Rome: Meetup slug is `it--roma` (`it--rome` 404s); csvnet.it → no-www canonical.
- Milan: Meetup slug is `it--milano` (`it--milan` 404s); couchsurfing + csvnet canonicals.
- Berlin: betterplace.org → `/de` canonical.
- Amsterdam: access-nl.org → no-www canonical.
- Meetup canonical city pages verified for all 14 cities (each opened and confirmed to show
  the correct city; Rome/Milan need the Italian names, Athens `gr--athens`, Thessaloniki
  `gr--thessaloniki`, Vienna `at--vienna`).

### Added (opened today)

- Lyon: none (no candidates file existed; francebenevolat.org down today — left unchanged).
- Paris: Paris Asso official associations directory (promoted).
- Berlin: visitBerlin event calendar (events) + ESN Berlin (students) — fills missing types.
- Barcelona: barcelona.cat libraries page (fills missing libraries type) + get involved
  city volunteering page (promoted).
- Rome: Roma Capitale official events (official) + albo cittadinanza attiva register
  (associations) + National Central Library BNCRM (fills missing libraries type).
- Milan: Yes Milano what's-on (events) + Comune di Milano portal (fills missing official
  type) + Comune online library catalogues page (fills missing libraries type).
- Athens: ESN Athens (students) + Municipality of Athens volunteer program (volunteering).
- Lisbon, Thessaloniki, Vienna, Brussels, Amsterdam, Madrid: no additions (coverage
  complete or no verifiable source today).

### Bot-blocked but working (re-verified via full-page open, left as-is)

- Lyon: helloasso.com (curl 403, reader OK). Marseille: bmvr.marseille.fr (JS shell to curl,
  reader renders the library homepage). Lisbon: lisboa.pt schedule + blx.cm-lisboa.pt
  (Cloudflare 403 to curl, reader OK). Amsterdam: esn-amsterdam.nl (curl 520, reader OK).
- Rome + Milan: italianonprofit.it (curl 403, reader OK). Thessaloniki: thessaloniki.travel
  events (12 events listed via reader) + vrisko.gr directory (reader OK).

### Down / unreachable today (left unchanged, old verified kept, noted in log)

- francebenevolat.org (Lyon, Paris, Marseille): intermittent 502/timeout all day.
- brussels.be/agenda + bruxelles.be/associations: curl 502 + reader network failure.

### Candidates promoted / dropped

- Promoted (12): Paris Asso, visitBerlin calendar, ESN Berlin, barcelona.cat libraries,
  barcelona.cat get involved, Roma Capitale eventi, Roma Capitale albo, BNCRM, Yes Milano,
  Comune di Milano portal, Comune library catalogues, ESN Athens, Athens volunteer program.
- Dropped (7, all confirmed dead/unrelated today): expatica.com/spain/barcelona (404),
  elperiodico.com agenda-barcelona (404), shbarcelona.es (now a flat-rental site),
  visitlisboa.com/en/whats-on (404), lisboa.pt/recuperarmais/associacoes (404),
  joburg.org.za library page was T18i; here: none other.
- Kept with updated notes: all Eventbrite city pages (Human Verification), library portals
  that block bots (bibliotechediroma.it, biblioteche.comune.milano.it "Checking…" page,
  oba.nl 429, muntpunt.be 502, brusselsebibliotheken 502/403, buechereien.wien 302 loop,
  lib.thessaloniki.gr Anubis bot-check, bibliotheques.paris.fr 403, madrid.es 403,
  timeout.com/.fr barcelona + madrid "Access Denied", agenda.brussels empty JS table,
  voluntaris.cat no readable title, amsterdam.nl volunteer page blocked).

### Still-missing link types (no verifiable source today)

- Lisbon: associations. Brussels: city libraries (KBR national library published instead).
