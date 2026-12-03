# Playback engine

One reusable native media element handles standard streams. The optional Web Audio path reuses a separate media element because Web Audio permanently binds its source node to an element. Playback continues across navigation in both modes.

Media events drive controls, progress, duration, buffered range, seek availability, and listening time. The engine orders sources by user preference, retries an effects stream on the native player when processing fails, and tries alternate sources at the current position. Timeouts bound failed connections. HLS support loads on demand. Media Session actions integrate with compatible platform controls.

The optional Web Audio path uses ten filters, preamp, compressor, and analyser. Individual effects require compatible CORS behavior. Visualizations draw from analyser data and stop updating when playback is paused or the view is closed.

Queue, shuffle, repeat and speed persist locally. A saved track and position can resume after reload on user action. Listening history includes only sessions of at least five seconds and records actual elapsed playback time.
