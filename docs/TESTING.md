# Testing

- `npm test` runs normalization, deduplication, provider registry, and gateway validation tests.
- `npm run e2e` runs Chromium tests for search, playback, queue, navigation, preferences, favorites, playlist creation, responsive layouts and axe. The test media is a generated PCM fixture scoped to tests.
- `npm run smoke:live` independently checks live Audius audio bytes and byte ranges, ccMixter gateway results, Archive item metadata, and Commons audio metadata.
- `npm run lint`, `npm run typecheck`, and `npm run build` validate the code and production build.

Set `CHROMIUM_PATH` to use an installed Chromium binary. Otherwise run `npx playwright install chromium`. Set `ALEXFLOW_E2E_URL` to run fixture-driven scenarios against an already running instance. Live endpoints are checked by an explicitly triggered GitHub workflow because external provider availability fluctuates.

Chromium responsive checks use viewports of 390 × 844, 820 × 1180, and 1440 × 960. Native iOS and Android installation behavior and physical-device audio output require separate verification.

## Production browser measurements

A cold Chromium session loaded the production Fastify server on loopback. Catalog responses were intercepted to isolate app-shell performance. One measurement per viewport was collected during other local checks.

| Viewport | First contentful paint | Largest contentful paint | Cumulative layout shift |
| --- | ---: | ---: | ---: |
| 390 × 844 | 1.66 s | 1.91 s | 0.010 |
| 820 × 1180 | 1.38 s | 1.67 s | 0.001 |
| 1440 × 960 | 1.28 s | 1.48 s | <0.001 |

The production service worker served the favorites route with browser networking disabled. The pre-cache contains roughly 817 KiB of app assets. Catalog latency, network latency, and mobile device performance vary.
