# Testing

- `npm test` runs normalization, deduplication, provider registry, and gateway validation tests.
- `npm run e2e` runs Chromium tests for search, playback, queue, navigation, preferences, favorites, playlist creation, responsive layouts and axe. The test media is a generated PCM fixture scoped to tests.
- `npm run smoke:live` independently checks live Audius audio bytes and byte ranges, ccMixter gateway results, Archive item metadata, and Commons audio metadata.
- `npm run lint`, `npm run typecheck`, and `npm run build` validate the code and production build.

Set `CHROMIUM_PATH` to use an installed Chromium binary. Otherwise run `npx playwright install chromium`. Live endpoints are checked by an explicitly triggered GitHub workflow because external provider availability fluctuates.

Chromium responsive checks use viewports of 390 × 844, 820 × 1180, and 1440 × 960. Native iOS and Android installation behavior and physical-device audio output require separate verification.
