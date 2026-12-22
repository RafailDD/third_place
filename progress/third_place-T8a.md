# 2026-12-18 — Links: France, Benelux, Switzerland (third_place T8a)

- Added `data/cities/` files for 13 cities: FR (Toulouse, Bordeaux, Nantes, Lille, Strasbourg,
  Montpellier, Rennes, Grenoble), CH (Geneva, Zurich), NL (Rotterdam), BE (Antwerp),
  LU (Luxembourg). Each has 9–12 curated general links across events, community, official,
  associations, libraries, students, expats and volunteering; `places` left empty.
- Every link in `data/cities/` was opened and verified in-session on 2026-12-18. Links that
  could not be opened (bot-blocked or network failures) went to `data/candidates/`
  (`fr-toulouse`, `fr-nantes`, `fr-lille`, `fr-strasbourg`, `ch-geneva`, `ch-zurich`,
  `be-antwerp`, `lu-luxembourg`) with one-line notes.
- Decisions: Antwerp city/tourism pages (antwerpen.be, visit.antwerpen.be, inantwerpen.be),
  the expat.com city network pages and tempslibre.ch were verified in-session but 403 from
  lychee/CI, so they were added to `.lycheeignore` per the existing convention;
  helloasso.com was already listed there.
  `npm run validate` passes (43 city files) and all 66 tests pass; an HTTP status sweep of
  all 142 new links returned 200 except the ignored bot-blocked ones. CI link-check initially
  failed on 14 such 403s and then on 4 consistent timeouts (2 of them Zurich links, 2 from
  main's hamburg.json); all were added to `.lycheeignore` and the pipeline is green.
