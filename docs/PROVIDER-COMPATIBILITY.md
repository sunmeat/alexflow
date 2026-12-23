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

## Open catalog expansion (23 December 2026)

| Catalog | Access | Rights and limitations |
| --- | --- | --- |
| Suno AI Archive | https://huggingface.co/datasets/Kukedlc/suno-ai-music-dataset — dynamic CSV, paginated metadata, full MP3 URL from published archive | Uploader declares CC BY 4.0; attribution and AI label retained. Not the official Suno catalog. No account or paid API. |
| Free Music Archive | https://archive.org/details/freemusicarchive — collection-scoped advanced search | Requires an explicit Creative Commons license on each Archive item; playback depends on the source. |
| Musopen | https://archive.org/details/musopen — scoped search for open classical recordings | Requires explicit CC or public-domain mark; source links retained. |
| Classical Essentials | Existing local quiz catalog of 15 public-domain/CC0 recordings, now also available as full music tracks | Wikimedia Commons source links retained; quiz excerpt duration is not used as full track duration. |

New catalogs are available on Home, Explore and in federated search and Settings. External playback availability is not guaranteed; no audio archive is copied into the project. No scraped all-rights-reserved or credential-required catalogs are enabled. Live smoke verification remains separate from fixture-based CI.
