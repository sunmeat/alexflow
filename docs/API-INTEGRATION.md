# API integration

- Audius uses the documented anonymous discovery and stream endpoints with an `app_name` parameter. Gated tracks remain metadata entries. [Audius API](https://docs.audius.co/api/)
- ccMixter uses the public Query API and a same-origin server adapter. The public audio files stay on ccMixter. [Query API](https://ccmixter.org/query-api)
- Internet Archive expands items from music collections through metadata API calls. It filters on explicit Creative Commons licenses and prefers MP3 when duplicate renditions share a name. [Developer docs](https://archive.org/developers/)
- Openverse queries the audio endpoint with the music category and preserves source and attribution information. [API docs](https://api.openverse.org/v1/)
- Wikimedia Commons queries namespace 6 with generator search and image metadata. Audio MIME, music evidence, and a supported license are required. [MediaWiki API](https://www.mediawiki.org/wiki/API:Main_page)
- Funkwhale uses the v2 tracks endpoint at configured origins. Public playback requires a playable music record with supported MIME and license. [Funkwhale docs](https://docs.funkwhale.audio/)
- PeerTube uses search and individual media metadata at a configured origin. It accepts only public music-category entries with explicit compatible audio-only files. [PeerTube API](https://docs.joinpeertube.org/api-rest-reference/api.html)
- YouTube Music is an encoded external link, independent of the audio queue. [YouTube Music](https://music.youtube.com/)

`GET /api/ccmixter?q=jazz&page=1` accepts a search string up to 120 characters and page numbers 1–20. Providers can throttle anonymous access. Search retries transient failures with backoff and observes rate-limit cooldowns as available.
