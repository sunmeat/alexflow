import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Radio as RadioIcon, SkipForward, Volume2 } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { safeUrl } from './domain';
import type { ProviderId, Track, TrackSource } from './domain';
import { discovery, providerRegistry } from './providers';
import { sourceName } from './components';

interface RadioStation {
  id: string;
  kind: 'catalog' | 'live';
  titleKey: string;
  descriptionKey: string;
  stream?: string;
  load?: (signal: AbortSignal) => Promise<Track[]>;
}

function sourceOf(track: Track) {
  return track.sources.find((source) => source.stream && safeUrl.safeParse(source.stream).success);
}

function cleanTracks(tracks: Track[]) {
  return [...new Map(tracks.flatMap((track) => sourceOf(track) ? [[track.id, track] as const] : [])).values()].slice(0, 80);
}

async function searchStation(provider: ProviderId, text: string, signal: AbortSignal) {
  const entry = providerRegistry.get(provider);
  if (!entry?.search) return [];
  try { return (await entry.search({ text, page: 1 }, signal)).tracks; }
  catch { return []; }
}

async function loadTrending(signal: AbortSignal) {
  try {
    const tracks = await discovery('trending', signal);
    if (cleanTracks(tracks).length) return tracks;
  } catch { /* Fall back to the search endpoint. */ }
  return searchStation('audius', 'music', signal);
}

async function loadJazz(signal: AbortSignal) {
  const [audius, incompetech] = await Promise.all([
    searchStation('audius', 'jazz', signal),
    searchStation('incompetech', 'jazz', signal),
  ]);
  return [...audius, ...incompetech];
}

async function loadClassicalCatalog(signal: AbortSignal): Promise<Track[]> {
  const response = await fetch(import.meta.env.BASE_URL + 'quiz-game/classical.json', { signal });
  if (!response.ok) return [];
  const value: unknown = await response.json();
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): Track[] => {
    if (!item || typeof item !== 'object') return [];
    const row = item as Record<string, unknown>;
    if (typeof row.id !== 'string' || typeof row.title !== 'string' || typeof row.composer !== 'string') return [];
    const audio = safeUrl.safeParse(row.audio);
    const page = safeUrl.safeParse(row.sourceUrl);
    if (!audio.success || !page.success) return [];
    const label = typeof row.license === 'string' ? row.license : 'Public Domain Mark 1.0';
    const licenseUrl = label === 'CC0 1.0'
      ? 'https://creativecommons.org/publicdomain/zero/1.0/'
      : 'https://creativecommons.org/publicdomain/mark/1.0/';
    return [{
      id: 'classical:' + row.id, title: row.title, artist: row.composer, genre: 'classical',
      sources: [{
        provider: 'classical', id: row.id, page: page.data, stream: audio.data,
        license: { label, url: licenseUrl, attribution: row.composer }, origin: 'Wikimedia Commons · classical selection',
      }],
    }];
  });
}

async function loadClassical(signal: AbortSignal) {
  const [local, musopen] = await Promise.allSettled([
    loadClassicalCatalog(signal),
    searchStation('musopen', 'classical', signal),
  ]);
  return [
    ...local.status === 'fulfilled' ? local.value : [],
    ...musopen.status === 'fulfilled' ? musopen.value : [],
  ];
}

function createStations(): RadioStation[] {
  const stations: RadioStation[] = [];
  const configured = safeUrl.safeParse(import.meta.env.VITE_ALEXFM_STREAM_URL);
  if (configured.success) stations.push({
    id: 'alexfm-live', kind: 'live', stream: configured.data,
    titleKey: 'radioStationAlexfm', descriptionKey: 'radioStationAlexfmDesc',
  });
  stations.push(
    { id: 'mix', kind: 'catalog', titleKey: 'radioStationMix', descriptionKey: 'radioStationMixDesc', load: loadTrending },
    { id: 'electronic', kind: 'catalog', titleKey: 'radioStationElectronic', descriptionKey: 'radioStationElectronicDesc', load: (signal) => searchStation('audius', 'electronic', signal) },
    { id: 'jazz', kind: 'catalog', titleKey: 'radioStationJazz', descriptionKey: 'radioStationJazzDesc', load: loadJazz },
    { id: 'classical', kind: 'catalog', titleKey: 'radioStationClassical', descriptionKey: 'radioStationClassicalDesc', load: loadClassical },
    { id: 'suno', kind: 'catalog', titleKey: 'radioStationSuno', descriptionKey: 'radioStationSunoDesc', load: (signal) => searchStation('suno', 'music', signal) },
  );
  return stations;
}

function preloadBlocked() {
  if (typeof navigator === 'undefined') return true;
  return ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) === true;
}

export function Radio() {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const stations = useMemo(() => createStations(), []);
  const [stationId, setStationId] = useState(stations[0].id);
  const station = stations.find((entry) => entry.id === stationId) ?? stations[0];
  const [currentTrack, setCurrentTrack] = useState<Track>();
  const [source, setSource] = useState<TrackSource>();
  const [trackNumber, setTrackNumber] = useState(0);
  const [trackCount, setTrackCount] = useState(0);
  const [status, setStatus] = useState<'loading' | 'playing' | 'paused' | 'blocked' | 'error'>('loading');
  const [errorKey, setErrorKey] = useState<'radioNoTracks' | 'radioPlaybackError'>();
  const [volume, setVolume] = useState(0.8);
  const audioRef = useRef<HTMLAudioElement>(null);
  const preloadRef = useRef<HTMLAudioElement | undefined>(undefined);
  const queueRef = useRef<Track[]>([]);
  const indexRef = useRef(0);
  const generationRef = useRef(0);
  const stationRef = useRef(station);
  const failuresRef = useRef(0);
  stationRef.current = station;

  function stopPreload() {
    const element = preloadRef.current;
    preloadRef.current = undefined;
    if (!element) return;
    element.pause();
    element.removeAttribute('src');
    element.load();
  }

  function preloadNext(list: Track[], nextIndex: number, generation: number) {
    stopPreload();
    if (preloadBlocked()) return;
    const next = list[nextIndex % list.length];
    const nextSource = next ? sourceOf(next) : undefined;
    if (!nextSource?.stream || /\.m3u8(?:[?#]|$)/i.test(nextSource.stream)) return;
    const element = new Audio();
    element.preload = 'auto';
    element.muted = true;
    element.src = nextSource.stream;
    element.addEventListener('error', () => {
      if (generation !== generationRef.current || preloadRef.current !== element) return;
      stopPreload();
    }, { once: true });
    preloadRef.current = element;
    element.load();
  }

  function handlePlayError(error: unknown, generation: number) {
    if (generation !== generationRef.current) return;
    const name = (error as DOMException)?.name;
    if (name === 'AbortError') return;
    if (name === 'NotAllowedError') {
      setStatus('blocked');
      setErrorKey(undefined);
      return;
    }
    setStatus('error');
    setErrorKey('radioPlaybackError');
  }

  function playAt(rawIndex: number, generation: number) {
    if (generation !== generationRef.current) return;
    const list = queueRef.current;
    if (!list.length) {
      setStatus('error');
      setErrorKey('radioNoTracks');
      return;
    }
    const index = ((rawIndex % list.length) + list.length) % list.length;
    const nextTrack = list[index];
    const nextSource = sourceOf(nextTrack);
    const audio = audioRef.current;
    if (!nextSource?.stream || !audio) {
      setStatus('error');
      setErrorKey('radioPlaybackError');
      return;
    }
    indexRef.current = index;
    setTrackNumber(index + 1);
    setCurrentTrack(nextTrack);
    setSource(nextSource);
    setErrorKey(undefined);
    setStatus('loading');
    audio.src = nextSource.stream;
    audio.load();
    preloadNext(list, index + 1, generation);
    void audio.play().then(() => {
      if (generation !== generationRef.current) return;
      failuresRef.current = 0;
      setStatus('playing');
    }).catch((error: unknown) => handlePlayError(error, generation));
  }

  function playLive(generation: number) {
    const audio = audioRef.current;
    const stream = stationRef.current.stream;
    if (!audio || !stream) return;
    audio.src = stream;
    audio.load();
    setStatus('loading');
    setErrorKey(undefined);
    void audio.play().then(() => {
      if (generation !== generationRef.current) return;
      setStatus('playing');
    }).catch((error: unknown) => handlePlayError(error, generation));
  }

  function handleAudioError() {
    if (stationRef.current.kind === 'live') {
      setStatus('error');
      setErrorKey('radioPlaybackError');
      return;
    }
    failuresRef.current += 1;
    if (failuresRef.current < queueRef.current.length) playAt(indexRef.current + 1, generationRef.current);
    else {
      setStatus('error');
      setErrorKey('radioPlaybackError');
    }
  }

  function handleEnded() {
    if (stationRef.current.kind === 'catalog') playAt(indexRef.current + 1, generationRef.current);
  }

  function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    if (status === 'playing' || status === 'loading') {
      audio.pause();
      setStatus('paused');
      return;
    }
    if (status === 'error') {
      if (station.kind === 'live') playLive(generationRef.current);
      else if (queueRef.current.length) playAt(indexRef.current, generationRef.current);
      return;
    }
    const generation = generationRef.current;
    setErrorKey(undefined);
    void audio.play().then(() => {
      if (generation !== generationRef.current) return;
      failuresRef.current = 0;
      setStatus('playing');
    }).catch((error: unknown) => handlePlayError(error, generation));
  }

  function skipTrack() {
    if (station.kind !== 'catalog' || queueRef.current.length < 2) return;
    playAt(indexRef.current + 1, generationRef.current);
  }

  useEffect(() => {
    const audio = audioRef.current;
    const generation = ++generationRef.current;
    const controller = new AbortController();
    stopPreload();
    failuresRef.current = 0;
    queueRef.current = [];
    indexRef.current = 0;
    setTrackCount(0);
    setTrackNumber(0);
    setCurrentTrack(undefined);
    setSource(undefined);
    setErrorKey(undefined);
    setStatus('loading');
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    if (station.kind === 'live') {
      playLive(generation);
    } else if (station.load) {
      void station.load(controller.signal).then((tracks) => {
        if (generation !== generationRef.current) return;
        const list = cleanTracks(tracks);
        queueRef.current = list;
        setTrackCount(list.length);
        if (!list.length) {
          setStatus('error');
          setErrorKey('radioNoTracks');
          return;
        }
        playAt(0, generation);
      }).catch(() => {
        if (controller.signal.aborted || generation !== generationRef.current) return;
        setStatus('error');
        setErrorKey('radioNoTracks');
      });
    }
    return () => {
      controller.abort();
      generationRef.current += 1;
      stopPreload();
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
    };
  }, [stationId]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const live = station.kind === 'live';
  const currentTitle = live ? t(station.titleKey) : currentTrack?.title ?? t('loading');
  const currentArtist = live ? t('radioLiveStream') : currentTrack?.artist ?? '';
  const playing = status === 'playing' || status === 'loading';
  const sourcePage = source && safeUrl.safeParse(source.page).success ? source.page : undefined;
  const licenseUrl = source?.license?.url && safeUrl.safeParse(source.license.url).success ? source.license.url : undefined;
  return <section className="radio-console" aria-labelledby="radio-console-title">
    <audio ref={audioRef} className="radio-audio" preload="auto" loop={live} onEnded={handleEnded} onError={handleAudioError}
      onPlaying={() => setStatus('playing')} />
    <div className="radio-player-card">
      <div className="radio-card-top">
        <span className="radio-live-badge"><i aria-hidden="true" />{t('radioLiveBadge')}</span>
        <span className="radio-station-label">{t(station.titleKey)}</span>
        {!live && trackCount > 0 && <span className="radio-track-counter">{trackNumber} / {trackCount}</span>}
      </div>
      <div className="radio-stage">
        <div className={'radio-visualizer' + (playing && !reducedMotion ? ' is-playing' : '')} aria-hidden="true">
          {Array.from({ length: 36 }, (_, index) => <i key={index} style={{ height: `${18 + ((index * 23 + 11) % 68)}%`, animationDelay: `${(index % 9) * -0.11}s` }} />)}
        </div>
        <div className="radio-now" aria-live="polite">
          <small>{t('radioNow')}</small>
          <h2 id="radio-console-title">{currentTitle}</h2>
          {currentArtist && <p className="radio-artist">{currentArtist}</p>}
          {(source || live) && <p className="radio-attribution">
            {source ? <>
              {t('source')}: {sourcePage ? <a href={sourcePage} target="_blank" rel="noreferrer">{sourceName(source)}</a> : sourceName(source)}
              {source.license && <> · {t('license')}: {licenseUrl ? <a href={licenseUrl} target="_blank" rel="noreferrer">{source.license.label}</a> : source.license.label}{source.license.attribution ? ' · ' + source.license.attribution : ''}</>}
            </> : t('alexfm')}
          </p>}
        </div>
        <div className="radio-controls">
          <button type="button" className="icon-button radio-toggle" aria-label={t(playing ? 'pause' : 'play')} onClick={togglePlayback}>
            {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          </button>
          <button type="button" className="icon-button radio-skip" aria-label={t('skipTrack')} disabled={live || trackCount < 2} onClick={skipTrack}>
            <SkipForward fill="currentColor" />
          </button>
          <div className="radio-volume"><Volume2 aria-hidden="true" />
            <input type="range" aria-label={t('volume')} min={0} max={1} step={0.01} value={volume} onChange={(event) => setVolume(event.target.valueAsNumber)} />
          </div>
        </div>
        {status === 'blocked' && <p className="radio-message" role="status">{t('radioAutoplayHint')}</p>}
        {status === 'error' && <p className="radio-message error" role="alert">{t(errorKey ?? 'radioPlaybackError')}</p>}
      </div>
    </div>
    <div className="radio-stations" role="group" aria-label={t('radioStations')}>
      {stations.map((entry) => <button type="button" key={entry.id} className="radio-station" aria-pressed={entry.id === stationId} onClick={() => setStationId(entry.id)}>
        <RadioIcon size={19} aria-hidden="true" />
        <span><strong>{t(entry.titleKey)}</strong><small>{t(entry.descriptionKey)}</small></span>
      </button>)}
    </div>
  </section>;
}
