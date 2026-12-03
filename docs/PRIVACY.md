# Privacy

AlexFlow keeps favorites, playlists, and eligible listening history in browser IndexedDB. Preferences, queue, search history, and resume state use local storage. The application does not require a user account and has no analytics endpoint.

Search and playback contact active provider hosts. Artwork can also contact the original catalog host. The ccMixter gateway receives search text and keeps a bounded in-memory catalog cache. Its production request serializer emits the HTTP method without the search text.

Use Settings to export or import a validated JSON backup, clear history, clear search cache, or delete library and playback data stored in the browser. The service worker stores application assets. Audio files are not cached for offline use.
