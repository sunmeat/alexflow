# Architecture

The application has three runtime boundaries.

- The React client owns routes, UI, TanStack Query request state, and local preferences.
- The registry in `src/providers.ts` translates independent catalogs into shared domain types. Search observes a separate query for each provider and page. Results are merged and ranked as they arrive.
- Fastify serves the built SPA and the fixed ccMixter search endpoint. The Vercel and Netlify functions reuse the same request validation, upstream allowlist, concurrency limit, and cache.

The player in `src/player.ts` stays above route changes. It owns media sessions, source order, timeout and failover behavior, and queue state. The browser stores favorites, playlists, and history in Dexie. Zustand persists preferences and the pending queue locally.

## Add a catalog

Implement a registry entry using the existing search contract. Validate response fields as they cross the provider boundary. Return the canonical page, source identifier, playback capability, license and attribution if supplied. Use a stable playback endpoint for expiring streams. Start with truthful capabilities and record a live probe before advertising playability.

## Delivery

Production builds include the SPA, service worker, manifest, and artwork. Music streams come directly from their providers. The search gateway does not send audio through the server.
