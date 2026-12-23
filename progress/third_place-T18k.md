# Data QA: Americas (first batch) (third_place T18k)

## 2026-12-23

Re-verified every published link of the 9 cities (New York, San Francisco, Chicago, Montréal,
Toronto, Mexico City, Buenos Aires, São Paulo) by opening them today (curl with a browser
User-Agent, HTTP/1.1 where HTTP/2 failed, plus full-page opens for bot-blocked pages).
`npm run validate` passes. Committed and pushed after every city.

### Links fixed (real new address opened today)

- New York: nyc.gov/events → canonical /main/events.
- San Francisco: funcheapsf.com → sf.funcheap.com; idealist.org → /en.
- Chicago: chicagoreader.com → no-www; idealist.org → /en.
- Buenos Aires: CIOBA + voluntariado → no-www canonicals; bibliotecas → canonical
  /cultura/bibliotecas-publicas-de-la-ciudad.
- São Paulo: bibliotecas repointed from the 502 www2 variant to the working non-www page
  prefeitura.sp.gov.br/web/cultura/bibliotecas/ (opened today, 200).
- Meetup canonical city pages verified for SF (us--san-francisco), Chicago (us--chicago,
  confirmed Chicago, Illinois), Toronto (ca--toronto, confirmed Toronto, Ontario),
  Mexico City (mx--mexico-city), Buenos Aires (ar--buenos-aires), São Paulo (br--sao-paulo).
- Meetup search URLs KEPT for New York (us--new-york slug maps to NY State — Cold Spring
  events; us--new-york-city/us--ny 404) and Montréal (ca--montreal/ca--montreal-qc 404) —
  same reasoning as T18f kept for Austin/Denver.

### Marked broken

- Montréal: the 211 Grand Montréal directory (211qc.ca/repertoire/montreal) now redirects to
  a "Créez votre répertoire" builder page (confirmed via curl + full-page open) — marked
  "status": "broken", old verified kept. Associations type needs a new source.

### Added (opened today)

- New York: Idealist (volunteering — VolunteerMatch announced its merger into Idealist today).
- Chicago: DCASE official events calendar (official), City of Chicago Volunteers
  (volunteering), Chicago Public Library department page (fills missing libraries type),
  InterNations Chicago (expats) — all promoted from candidates.
- São Paulo: SP Mais Cultura (fills missing official type) + Secretaria de Cultura agenda
  (events) — both promoted from candidates.
- Montréal: Cult MTL link repointed to its events subpage (cultmtl.com/events, opened today).

### Bot-blocked but working (re-verified via full-page open / HTTP/1.1, left as-is)

- New York: nycservice.org (HTTP/2 error to curl, HTTP/1.1 200 with NYC Service content).
- San Francisco: sf.gov/events (curl 202 empty bot-check, reader renders the events calendar).
- Chicago: expat.com Chicago network (curl 403, reader OK).
- São Paulo: atados.com.br/cidade/sao-paulo (curl 429 Vercel checkpoint, reader OK).

### Down / not confirmable today (left unchanged, old verified kept)

- San Francisco: activities.sfsu.edu → sfsu.edu target returns 403/500 today.
- Buenos Aires: uba.ar/comunidaduba (curl 403; reader lands on the UBA portal — the specific
  Comunidad UBA page not confirmable).
- São Paulo: www2.prefeitura.sp.gov.br bibliotecas (502 via curl + reader) — link repointed
  to the working non-www page instead.

### Candidates promoted / dropped

- Promoted (9): Idealist (NYC), DCASE calendar, Chicago Volunteers, CPL department page,
  InterNations Chicago, SP Mais Cultura, Secretaria de Cultura agenda, Cult MTL events page,
  São Paulo non-www bibliotecas (repoint).
- Dropped (6, confirmed dead today): nyc.gov parks events page (404), theskint.com NYC
  events (404), nyccares.org (parked domain), mtlblog.com/events (404), plus the Montréal
  211 directory (marked broken in the city file) and the SP www2 bibliotecas variant
  (repointed, noted in candidates).
- Kept with updated notes: all Eventbrite pages (Human Verification), nyc-arts.org (202 bot
  check), events.columbia.edu + reddit (403), causeiq + 211bayarea + blogto (403), toronto.com
  (429), sf.gov/topics--volunteering (202 empty), chipublib.org (JS bot-check) +
  bibliocommons (202 empty), all cdmx.gob.mx pages (502), buenosaires.gob.ar agenda (redirects
  to linda.buenosaires.gob.ar JS shell), cultura eventos + gcaba_historico +
  participacionciudadana (403 "Acceso denegado"), buscador-de-organizaciones-civiles (JS
  shell), spcultura + www2 turismo eventos (502).

### Still-missing link types (no verifiable source today)

- Montréal: associations (211 directory broken). Mexico City: associations (ROC registry
  502). São Paulo: none missing after today's additions.
