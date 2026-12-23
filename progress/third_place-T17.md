# third_place T17

- Verified PR #31 is merged and `develop` is at merge commit `8f5391f`.
- Branched from latest `develop` as `vibe/performance-a11y-offline-f234af`.
- Auditing performance, offline behavior, accessibility, and CI without changing features or curated data.
- Baseline `npm run check`: passed with zero errors.
- Performance: MapLibre JS and CSS now load through a shared on-demand loader; map CSS is no longer render-blocking.
- Performance: search code and the 2 MB city index load only for a query or selection, not on mere focus.
- Performance: all screenshots are lazy with responsive 720 px variants; video poster/source load within 300 px of the viewport.
- Verification: lint, typecheck, 92 unit tests, and production build passed; built HTML has no MapLibre stylesheet link.
- PWA: added a relative-URL installable manifest, generated PNG/maskable icons, and post-load service-worker registration.
- PWA: every build emits a unique worker version; activation replaces superseded shell/asset caches while preserving visited pages.
- PWA: added an offline shell, network-first visited-page caching, versioned static caches, stale-while-revalidate assets, and a 240-entry OpenFreeMap tile cache.
- Verification: production build emitted all PWA files under `/third_place/`; 97 unit tests and 2 production Playwright PWA tests passed, including offline navigation and version replacement.
- Accessibility: search now has polite loading/result/empty/error announcements, click-compatible options, and correct active-descendant handling for recent searches.
- Accessibility: mobile links sheet has modal semantics, Tab containment, Escape close, and focus restoration; desktop remains a sidebar.
- Accessibility: interactive map canvases have keyboard instructions and text alternatives; mini maps are images; place filters work before map load and place details are announced.
- Accessibility: home city list supports Escape; reduced-motion mode disables CSS animation/transition and map movement checks the current preference.
- Verification: `npm run check` passed; 3 focused production Playwright accessibility tests passed.
