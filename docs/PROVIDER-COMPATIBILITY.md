# Provider compatibility

Live probes ran on 3 December 2026. Results represent the observed environment and can change as catalogs or access policies change.

| Provider | Verified behavior | Limits |
| --- | --- | --- |
| Audius | Anonymous search, trending, and latest returned 200. A full MP3 endpoint returned 206 with a Content-Range and decoded in Chromium. | Gated tracks are metadata only. Artwork host availability varies. |
| ccMixter | Search through the running gateway returned licensed file metadata. Live results appeared in Chromium. | Search needs the gateway because the catalog lacks a browser CORS header. One sampled MP3 URL returned 403 from this environment, so playback remains unverified. |
| Internet Archive | Advanced search and item metadata returned 200. A public netlabel release returned 206 with MP3 audio bytes. | Only selected music collections and records with an explicit compatible license are used. |
| Wikimedia Commons | Search and image metadata returned 200. A jazz recording exposed a Creative Commons license and returned 206 with Ogg audio bytes. Results appeared in Chromium. | Format support varies by browser. Some music recordings lack searchable metadata. |
| Openverse | Application adapter exists. API probes from this environment returned a 403 challenge. | Playback depends on the original host. |
| Funkwhale | An anonymous `open.audio` v2 tracks request returned 200 and included music entries. | The public catalog includes non-music entries, which are excluded. Full browser playback remains unverified. |
| PeerTube | A sample public instance returned search metadata. | No default origin is configured because a suitable licensed audio-only library was not verified. |
| YouTube Music | The external URL is encoded and tested. | Results and playback remain on YouTube Music. |

The live Chromium run used responses fetched through a TLS-verifying Node client because the test browser rejected the environment's proxy certificate. This verified decoding, progress, pause, and seek with actual Audius bytes and catalog results. It did not establish direct cross-origin browser behavior outside the environment.
