# 2026-12-18 — City links: Germany, Czechia, Poland, Hungary, Romania (third_place T8c)

- Added `data/cities/` files with curated general links (8–9 per city, `places: []`) for Munich,
  Hamburg, Cologne, Frankfurt (DE), Prague (CZ), Warsaw, Kraków (PL), Budapest (HU) and
  Bucharest (RO). Every added link was opened and verified in-session on 2026-12-18; all pass
  `npm run validate` (39 files) and the lychee link check over `data/cities/**/*.json`.
- Links that could not be opened or that fail automated link checks (WAF/anti-bot 403, 502,
  human-verification pages) went to `data/candidates/<cc>-<slug>.md` with one-line notes:
  rausgegangen.de and eventbrite city pages (all four German cities), frankfurt.de (Cloudflare),
  um.warszawa.pl/kalendarz, bibliotekiwarszawy.pl, go2warsaw.pl, karnet.krakowculture.pl,
  www.biblioteka.krakow.pl, ESN Kraków section sites, fovarosi-konyvtar.hu, onkentes.hu,
  budapest.hu, bibliotecametropolitana.ro, primariabucuresti.ro, goout.net city pages.
- Decisions: for city-run portals that block bots (frankfurt.de, um.warszawa.pl) used the
  lychee-friendly official alternatives instead (visitfrankfurt.travel, waw4free.pl); for Kraków
  libraries used the non-www https domain, which passes the link checker.
- (third_place T8c)
