# Data QA: Latin America (third_place T18g)

## 2026-12-23

Re-verified every published link of the 8 cities by opening them today (curl with a
browser User-Agent, HTTP/1.1 where HTTP/2 failed, plus full-page opens for anything
bot-blocked, redirected or suspicious). `npm run validate` passes. Committed and pushed
after every city.

### Links fixed (URL updated to the real new address, opened today)

- Bogotá: `visitbogota.co/en/event-agenda` redirected to the Spanish homepage; replaced with
  the real agenda `https://visitbogota.co/es/conecta/agenda` (language en → es).
- Guadalajara: the whole tourism site moved — `turismo.guadalajara.gob.mx` now redirects to
  `tequiero.guadalajara.gob.mx`; the link now points to its events page
  `https://tequiero.guadalajara.gob.mx/eventos` (opened today; the listing currently shows
  0 events, noted). `visitagdl.com/que-hacer/` → canonical `/guias/que-hacer-en-guadalajara`.
- Meetup canonical city pages (each opened today and confirmed to show the correct city;
  Guadalajara verified as Guadalajara, Jalisco, MX — not Spain): Bogotá `find/co--bogota/`,
  Medellín `find/co--medellin/`, Lima `find/pe--lima/`, Santiago `find/cl--santiago/`,
  Montevideo `find/uy--montevideo/`, Rio `find/br--rio-de-janeiro/`,
  Guadalajara `find/mx--guadalajara/`, Quito `find/ec--quito/`.

### Marked broken

- Lima: the published associations dataset
  `www.datosabiertos.gob.pe/dataset/reconocimiento-y-registro-de-organizaciones-sociales-cercado-de-lima-2024`
  now redirects to the generic dataset search page (confirmed twice today) — marked
  `"status": "broken"`, old `verified` kept. The non-www variant exists per the search index
  but was unreachable from this session, so it was NOT substituted; it is noted in
  `data/candidates/pe-lima.md`.

### Duplicates removed

- Montevideo: `montevideo.gub.uy/ciudad-y-cultura/agenda-cultural` now redirects to the same
  events portal as `eventos.montevideo.gub.uy` (confirmed today) — duplicate removed; the
  portal content was re-verified today via full-page open.

### Language flags fixed

- Bogotá: `quehacer.enbogota.app/en/agenda` is in English (es → en).
- Quito: `usfq.edu.ec/en/calendars` is in English (es → en).

### Added (opened today)

- Medellín: Fundación Ximena Rico volunteering (promoted from candidates; curl 403 but
  full-page open shows the page) and an associations directory (Empresite non-profits
  listing, curl 200 + full-page open) — fills the missing associations type.
- Montevideo: Vamos Eventos agenda (promoted from candidates; curl Cloudflare challenge but
  full-page open shows the agenda).

### Bot-blocked but working (left as-is, noted here per task rule 2)

- Montevideo: `eventos.montevideo.gub.uy` and `montevideo.gub.uy` pages (Cloudflare 403 to
  curl; portal content verified today via full-page open; both already in `.lycheeignore`).
- Rio: `riotur.rio/agenda/` (Cloudflare 403 to curl; full-page open shows "Rio O Ano Inteiro —
  Calendário Oficial de Eventos") and `atados.com.br` (429 Vercel checkpoint to curl;
  full-page open shows the Rio volunteering page). Both re-verified today via full-page open.
- Medellín: `ximenarico.org` (403 to curl, full-page open OK — promoted).
- Montevideo: `vamoseventos.com` (Cloudflare challenge to curl, full-page open OK — promoted).

### Down today (left unchanged, old `verified` kept)

- Bogotá: `bibliotecas.unal.edu.co` (HTTP 500 on the page and the whole domain) and
  `datosabiertos.bogota.gov.co` (HTTP 502 on the page and the whole domain). DNS resolves;
  not certainly dead.
- Candidates still unreachable/blocked today: medellin.gov.co (502), agenda.comfama.com
  (502), munilima.gob.pe / bnp.gob.pe / ruos.gpvlima.com (502), cultura.quito.gob.ec,
  redbibliotecas.quito.gob.ec, teatrosucre.com (403/bot-block), fundacionmuseosquito.gob.ec
  (unreachable), cultura.prefeitura.rio library pages ("Requisição Negada" WAF block even
  via full-page open), all Eventbrite city pages ("Human Verification").

### Candidates promoted / dropped

- Promoted: ximenarico.org (Medellín volunteering), vamoseventos.com (Montevideo events).
- Dropped: `timeout.com/lima` (redirects to an unrelated London venue page — Time Out has no
  Lima city page; confirmed today).
- All other candidates re-checked today and kept with updated notes (still blocked or down).

### Still-missing link types (could not verify a source today)

- Guadalajara: libraries (no municipal page found; state network not city-level).
- Quito: libraries, associations (all candidate sources bot-blocked or unreachable).
- Rio de Janeiro: libraries (cultura.prefeitura.rio library pages WAF-blocked).
- Medellín: official (medellin.gov.co down today).
