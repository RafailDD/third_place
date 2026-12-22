# 2026-12-18 — Links: Iberia and Italy (third_place T8b)

- Added curated general links for 9 cities: Valencia, Seville, Bilbao, Málaga (ES), Porto (PT),
  Naples, Turin, Bologna, Florence (IT). New files `data/cities/es/{valencia,seville,bilbao,malaga}.json`,
  `data/cities/pt/porto.json`, `data/cities/it/{naples,turin,bologna,florence}.json`; 8–9 links each
  across events, official agendas, community platforms, associations, libraries, students, expats and
  volunteering; `places` left empty. Every added link was opened and verified in-session on 2026-12-18.
- Links that could not be verified (site blocks automated access, Cloudflare challenge, network
  unreachable, wrong-city or 404 URLs) went to `data/candidates/<cc>-<slug>.md` with a one-line note.
- Decisions: for ES cities the ESN Spain sections page stands in for a city-specific ESN section
  (accounts.esn.org blocks automated access); Bilbao uses ilovebilbao.com and bilbao.planesyocio.com
  for events and the Euskadi OPAC catalogue for libraries because bilbao.eus / bilbaokultura.eus block
  automated access; Bologna and Bilbao use Idealist for volunteering because the municipal pages
  were unreachable; Couchsurfing place URLs for Porto and Naples needed /places/oporto and
  /places/napoli (the plain slugs resolve to Porto Alegre and Naples, Florida).

## R2 resolution (2026-12-22)

- Merged `develop` without rebasing and moved this entry out of shared `PROGRESS.md`.
- Porto and Seville links passed on retry. Two confirmed-live Málaga pages received narrow lychee exclusions; the agenda and volunteering pages that could not be opened directly moved to `data/candidates/es-malaga.md`.
- `npm run check` and `npm run validate` pass with 61 city files and 21 country files; lychee over all nine T8b city files finishes with zero errors.
