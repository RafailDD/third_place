# Data QA: Iberia and Italy (third_place T18b)

## 2026-12-23

Re-verified every published link of the 9 cities by opening them today (curl with a browser
User-Agent plus full-page opens for redirects and anything suspicious). All published links
returned HTTP 200 today; none was marked broken. `npm run validate` passes.

### Links fixed (URL updated to the real canonical target, opened today)

- Meetup: replaced the generic `meetup.com/find/?location=...` search URLs with Meetup's
  canonical city pages, each opened today and confirmed to show the correct city:
  `find/es--valencia/`, `find/es--sevilla/`, `find/es--bilbao/`, `find/es--malaga/`,
  `find/pt--porto/`, `find/it--napoli/`, `find/it--torino/`, `find/it--bologna/`,
  `find/it--firenze/`. (English-slug variants such as `es--seville` or `it--naples` 404; the
  local-language slugs are the correct ones.)
- Couchsurfing: replaced `/places/<city>` with the canonical `/c/locations/<city>-<region>-<country>`
  redirect targets for all 9 cities (each opened today). This also avoids the known wrong-city
  traps (`/places/porto` → Porto Alegre, BR; `/places/naples` → Naples, FL, US).
- Turin associations: `comune.torino.it/registroassociazioni/` now redirects to
  `https://www.comune.torino.it/servizi/domanda-iscrizione-al-registro-delle-associazioni`
  (opened today); URL and description updated — the page is now the enrolment/info page for the
  register rather than the register list itself.

### Candidates promoted (verified today, added to city data)

- Málaga: official agenda `https://www.malaga.eu/la-ciudad/agenda/` (fills the missing official
  type; had failed in R2 on 2026-12-22) and volunteering portal
  `https://participa.malaga.eu/participacion-ciudadana/voluntariado/` (fills the missing
  volunteering type).
- Seville: official volunteering page `sevilla.org/.../programas/voluntariado` (fills the missing
  volunteering type) and local events agenda `https://www.agendadesevilla.com/`.
- Valencia: official volunteering hub `https://www.valencia.es/-/casa-del-voluntariado`.
- Porto: official culture agenda `https://cultura.cm-porto.pt/agenda`.

### Candidates dropped (with note in the candidates file)

- Valencia: `visitvalencia.com/en/agenda/` (404 again — guessed URL).
- Seville: `sevilla.org/servicios/participacion-ciudadana/voluntariado` (404 again — guessed URL).
- Porto: `bmp.cm-porto.pt` (HTTP 500 today, redundant with verified bibliotecasdoporto.pt),
  `voluntariado.cm-porto.pt` (HTTP 500 today, redundant with bolsadovoluntariado.pt),
  `iporto.amp.pt` (HTTP 502 today, redundant with agenda-porto.pt).
- Bologna: http-only comune.bologna.it URL (fails the https-only rule).
- Florence: old `comune.fi.it` volunteering URL (HTTP 421 today).

### Candidates kept (still not verifiable today, notes updated)

- Valencia: eventbrite.com Valencia (405 bot-block).
- Seville: rmbs.es and voluntarios evilla.org (Cloudflare challenges).
- Bilbao: bilbaokultura.eus and all bilbao.eus pages (403 bot-block) — Bilbao still has no
  verified official-city link.
- Málaga, Turin, Florence: accounts.esn.org section pages (403 bot-block).
- Porto: cm-porto.pt/agenda-municipal (opened today but redundant with porto.pt/pt/eventos),
  portaldomunicipe citizenship page (opened today but a services page, not an associations
  directory), esn.org sections directory (bot-block).
- Naples: all comune.napoli.it pages (403 bot-block) — Naples still has no verified official,
  libraries or associations link.
- Bologna: partecipa.comune.bologna.it LFA list (unreadable to automated fetches) and the
  opendata associations dataset (network failure).

### Other notes

- `platavoluntariado.org` (Valencia volunteering) was checked against the similar
  `plataformavoluntariado.org`: they are two different real organisations. platavoluntariado.org
  is the Plataforma del Voluntariat de la Comunitat Valenciana (founded in Valencia in 1989), so
  the existing description and `ca` language flag are accurate; no change made.
- Bilbao and Bologna use the generic idealist.org volunteering link; left as-is (verified today).
- All remaining links opened successfully today and had `verified` set to 2026-12-23.
