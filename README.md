<p align="center"><img src="public/icon.svg" width="64" height="64" alt=""></p>

# AlexFlow

**All music. One flow.**

AlexFlow is an audio-only music web app. It searches independent and open music catalogs, groups equivalent recordings, and plays available full streams through a persistent player. It requires no account or API key for basic playback.

- Search tracks across catalogs in parallel. Browse Audius artists, albums, playlists, charts, and releases.
- Play, seek, and manage the queue with the keyboard or touch controls. Choose an alternative provider when available.
- Save favorites and playlists, resume previous listening, build an AlexFlow Mix, and view locally measured listening time.
- Use six interface languages, dark and light themes, and an installable app shell with access to the local library offline.

## Screenshots

| Desktop | Mobile |
| --- | --- |
| ![AlexFlow desktop home](docs/screenshots/desktop.webp) | <img src="docs/screenshots/mobile.webp" width="250" alt="AlexFlow phone home"> |

## Run locally

Node.js 24 and npm are required.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. For a production run, use `npm run build` followed by `npm start`.

## Catalogs

| Provider | Integration | Full audio |
| --- | --- | --- |
| Audius | Public search, artist and release views, trending and latest | Verified MP3 playback and byte ranges |
| ccMixter | Search through the fixed gateway | Licensed audio URLs, playback unverified |
| Internet Archive | Licensed music collections and file metadata | Verified MP3 bytes |
| Wikimedia Commons | Audio file search with license metadata | Verified Ogg bytes |
| Openverse | Search adapter, upstream returned HTTP 403 during verification | Depends on the original host |
| Funkwhale | Public instance API, configurable origins | Conditional on public access and explicit license |
| PeerTube | Opt-in adapter for public, licensed audio-only resources | Needs a verified instance |
| YouTube Music | Opens the official search page | External search only |

See [Provider compatibility](docs/PROVIDER-COMPATIBILITY.md) for the distinction between metadata verification and end-to-end playback tests.

## Architecture and development

React, Vite, strict TypeScript, Tailwind CSS, TanStack Query, Zustand, Dexie, Zod, i18next, and a narrow Fastify gateway. The persistent player uses HTML media events and supports optional Web Audio processing. See [Architecture](ARCHITECTURE.md).

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run e2e
npm run smoke:live
```

The [deployment guide](docs/DEPLOYMENT.md) covers Node, Docker, Vercel, Netlify, and an optional GitHub Pages build. See [contribution guidance](CONTRIBUTING.md) and [security reporting](SECURITY.md).

## Rights and attribution

The project owner has yet to select a source-code license. Music and artwork remain subject to their respective rights and provider terms. Track details link to the original source and display license and attribution when supplied. The vinyl illustration is generated artwork for AlexFlow. [Sunmeat](https://sunmeat.dev/) is the project author.

## Entertainment

AlexFlow also includes [music quizzes and Alex FM radio](docs/ENTERTAINMENT.md).

### Open music catalogs

Suno AI Archive, Free Music Archive, Musopen and Classical Essentials are available from the Home and Explore pages, global search and source settings. See [provider compatibility](docs/PROVIDER-COMPATIBILITY.md).

Additional free catalogs: Incompetech, National Jukebox, FMA Hip-Hop Archive, Live Music Archive and Community Music. Browse on Home/Explore or filter search by source.
