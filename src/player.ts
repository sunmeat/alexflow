import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Track, TrackSource } from './domain';
import { playable } from './domain';
import { library } from './library';
import { moveItem, usePreferences } from './preferences';

interface QueueItem { key: string; track: Track }
interface PlayerState {
  track?: Track;
  source?: TrackSource;
  status: 'idle' | 'loading' | 'playing' | 'paused' | 'error';
  error?: 'sources' | 'gesture';
  position: number;
  duration: number;
  buffered: number;
  rate: number;
  seekable: boolean;
  queue: QueueItem[];
  previous: Track[];
  repeat: 'off' | 'all' | 'one';
  shuffle: boolean;
  mix: boolean;
  analyser?: AnalyserNode;
}
export const usePlayer = create<PlayerState>()(persist((): PlayerState => ({
  status: 'idle', position: 0, duration: 0, buffered: 0, rate: 1, seekable: false, queue: [], previous: [], repeat: 'off', shuffle: false, mix: false,
}), {
  name: 'alexflow-player',
  version: 1,
  partialize: ({ queue, previous, repeat, shuffle, rate }) => ({ queue, previous, repeat, shuffle, rate }),
  storage: createJSONStorage(() => ({
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => { if (localStorage.getItem(key) !== value) localStorage.setItem(key, value); },
    removeItem: (key) => localStorage.removeItem(key),
  })),
}));

const frequencies = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
let audio: HTMLAudioElement | undefined;
let nativeAudio: HTMLAudioElement | undefined;
let effectsAudio: HTMLAudioElement | undefined;
let effectsAnalyser: AnalyserNode | undefined;
let activeAttempt = 0;
let context: AudioContext | undefined;
let graph: { filters: BiquadFilterNode[]; gain: GainNode } | undefined;
let version = 0;
let startedAt = 0;
let heard = 0;
let completed = false;
let segmentStarted = 0;
let savePositionAt = 0;
let startupTimer: ReturnType<typeof setTimeout> | undefined;
let removeListeners: (() => void) | undefined;
let destroyHls: (() => void) | undefined;

function applyPreferences() {
  const { volume, muted, equalizer, preamp } = usePreferences.getState();
  if (audio) {
    audio.volume = volume;
    audio.muted = muted;
  }
  if (graph && context) {
    graph.filters.forEach((filter, index) => filter.gain.setTargetAtTime(equalizer[index] ?? 0, context!.currentTime, 0.04));
    graph.gain.gain.setTargetAtTime(10 ** (preamp / 20), context.currentTime, 0.04);
  }
}
usePreferences.subscribe(applyPreferences);

function accumulate() {
  if (segmentStarted) heard += Math.max(0, (performance.now() - segmentStarted) / 1000);
  segmentStarted = 0;
}

function saveResume() {
  const { track, position } = usePlayer.getState();
  if (track) usePreferences.setState({ resume: { track, position } });
}

function finishHistory(complete = false) {
  accumulate();
  completed ||= complete;
  const { track, duration } = usePlayer.getState();
  if (track && heard >= 5) {
    void library.history.put({
      id: track.id + ':' + startedAt, track, seconds: heard, at: startedAt,
      complete: completed && heard >= Math.max(5, duration * 0.8),
    }).catch(() => window.dispatchEvent(new Event('alexflow-storage-error')));
  }
}

function teardown() {
  clearTimeout(startupTimer);
  removeListeners?.();
  destroyHls?.();
  removeListeners = undefined;
  destroyHls = undefined;
  if (audio) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }
  audio = undefined;
  usePlayer.setState({ analyser: undefined });
}

function makeGraph(element: HTMLAudioElement) {
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  const input = context.createMediaElementSource(element);
  const filters = frequencies.map((frequency, index) => {
    const filter = context!.createBiquadFilter();
    filter.type = index === 0 ? 'lowshelf' : index === frequencies.length - 1 ? 'highshelf' : 'peaking';
    filter.frequency.value = frequency;
    filter.Q.value = 1.2;
    return filter;
  });
  const gain = context.createGain(), limiter = context.createDynamicsCompressor(), analyser = context.createAnalyser();
  analyser.fftSize = 512;
  const nodes = [input, gain, ...filters, limiter, analyser];
  nodes.forEach((node, index) => node.connect(nodes[index + 1] ?? context!.destination));
  graph = { filters, gain };
  effectsAnalyser = analyser;
  void context.resume().catch(() => {});
  usePlayer.setState({ analyser });
}

function attachMetadata(track: Track) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title, artist: track.artist, album: track.album, artwork: track.artwork ? [{ src: track.artwork }] : [],
  });
  const actions: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
    play: () => player.toggle(), pause: () => audio?.pause(), nexttrack: () => player.next(),
    previoustrack: () => player.back(), seekto: (details) => player.seek(details.seekTime ?? 0),
    seekbackward: (details) => player.seek(usePlayer.getState().position - (details.seekOffset ?? 10)),
    seekforward: (details) => player.seek(usePlayer.getState().position + (details.seekOffset ?? 10)),
  };
  for (const [action, handler] of Object.entries(actions)) {
    try { navigator.mediaSession.setActionHandler(action as MediaSessionAction, handler); } catch { /* Optional platform action. */ }
  }
}

function orderedSources(track: Track, selected?: TrackSource) {
  const { priority, disabled } = usePreferences.getState();
  const sources = track.sources.filter((source) => source.stream && (!disabled.includes(source.provider) || source === selected));
  const rank = (source: TrackSource) => source === selected ? -1 : (priority.includes(source.provider) ? priority.indexOf(source.provider) : priority.length);
  return sources.sort((a, b) => rank(a) - rank(b));
}

function load(track: Track, position: number, selected?: TrackSource) {
  const sources = orderedSources(track, selected);
  const generation = ++version;
  const attempt = (index: number, offset: number, forceNative = false) => {
    if (generation !== version) return;
    accumulate();
    teardown();
    const attemptId = ++activeAttempt;
    const source = sources[index];
    if (!source?.stream) {
      usePlayer.setState({ status: 'error', error: 'sources', source: undefined, seekable: false });
      finishHistory();
      return;
    }

    let processed = !forceNative && Boolean(source.webAudio && usePreferences.getState().analysis && window.AudioContext);
    if (processed && !effectsAudio) {
      const candidate = new Audio();
      candidate.crossOrigin = 'anonymous';
      try { makeGraph(candidate); effectsAudio = candidate; }
      catch { processed = false; }
    }
    const element = processed && effectsAudio ? effectsAudio : (nativeAudio ??= new Audio());
    element.preload = 'metadata';
    element.playbackRate = usePlayer.getState().rate;
    audio = element;
    if (processed) void context?.resume().catch(() => {});
    applyPreferences();
    usePlayer.setState({ status: 'loading', source, error: undefined, position: offset, buffered: 0, seekable: false, analyser: processed ? effectsAnalyser : undefined });
    const events = new Map<string, EventListener>();
    const on = (event: string, listener: EventListener) => {
      events.set(event, listener);
      element.addEventListener(event, listener);
    };
    removeListeners = () => events.forEach((listener, event) => element.removeEventListener(event, listener));

    const fail = () => {
      if (audio !== element || generation !== version || attemptId !== activeAttempt) return;
      const resume = element.currentTime || offset;
      if (processed) attempt(index, resume, true);
      else attempt(index + 1, resume);
    };
    const armTimeout = () => {
      clearTimeout(startupTimer);
      startupTimer = setTimeout(fail, 14_000);
    };
    on('error', fail);
    on('loadedmetadata', () => {
      const duration = Number.isFinite(element.duration) ? element.duration : 0;
      if (offset && duration) element.currentTime = Math.min(offset, Math.max(0, duration - 0.1));
      usePlayer.setState({ duration, seekable: element.seekable.length > 0 && duration > 0 });
    });
    on('progress', () => {
      const { buffered, seekable, duration, currentTime } = element;
      let end = 0;
      for (let i = 0; i < buffered.length; i += 1) {
        if (buffered.start(i) <= currentTime && buffered.end(i) >= currentTime) end = buffered.end(i);
      }
      usePlayer.setState({ seekable: seekable.length > 0 && Number.isFinite(duration), buffered: end });
    });
    on('playing', () => {
      clearTimeout(startupTimer);
      if (!segmentStarted) segmentStarted = performance.now();
      usePlayer.setState({ status: 'playing', error: undefined, seekable: element.seekable.length > 0 && Number.isFinite(element.duration) });
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
    });
    on('waiting', () => { accumulate(); usePlayer.setState({ status: 'loading' }); armTimeout(); });
    on('pause', () => {
      finishHistory();
      clearTimeout(startupTimer);
      if (!element.ended) usePlayer.setState({ status: 'paused' });
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
      saveResume();
    });
    on('timeupdate', () => {
      usePlayer.setState({ position: element.currentTime });
      if (performance.now() - savePositionAt > 5000) {
        savePositionAt = performance.now();
        saveResume();
      }
    });
    on('ended', () => { finishHistory(true); player.advance(true); });

    const start = () => {
      armTimeout();
      void element.play().catch((error: DOMException) => {
        if (audio !== element || generation !== version || attemptId !== activeAttempt) return;
        if (error.name === 'NotAllowedError') {
          clearTimeout(startupTimer);
          usePlayer.setState({ status: 'paused', error: 'gesture' });
        } else if (error.name !== 'AbortError') fail();
      });
    };
    if (/\.m3u8(?:[?#]|$)/i.test(source.stream) && !element.canPlayType('application/vnd.apple.mpegurl')) {
      const stream = source.stream;
      armTimeout();
      void import('hls.js/light').then(({ default: Hls }) => {
        if (audio !== element || attemptId !== activeAttempt || generation !== version) return;
        if (!Hls.isSupported()) return fail();
        const hls = new Hls({ enableWorker: true });
        destroyHls = () => hls.destroy();
        hls.on(Hls.Events.ERROR, (_event, data) => { if (data.fatal) fail(); });
        hls.on(Hls.Events.MANIFEST_PARSED, start);
        hls.loadSource(stream);
        hls.attachMedia(element);
      }).catch(fail);
    } else {
      element.src = source.stream;
      start();
    }
  };
  attempt(0, position);
}

const wrap = (track: Track): QueueItem => ({ key: crypto.randomUUID(), track });
export const player = {
  play(track: Track, options: { queue?: Track[]; position?: number; source?: TrackSource; mix?: boolean } = {}) {
    const state = usePlayer.getState();
    finishHistory();
    startedAt = Date.now();
    heard = 0;
    completed = false;
    const position = options.position ?? 0;
    usePlayer.setState({
      track, position, duration: track.duration ?? 0,
      queue: options.queue ? options.queue.filter(playable).map(wrap) : state.queue,
      previous: state.track && state.track.id !== track.id ? [...state.previous, state.track].slice(-100) : state.previous,
      mix: options.mix ?? (options.queue ? false : state.mix),
    });
    attachMetadata(track);
    load(track, position, options.source);
  },
  pause() {
    const state = usePlayer.getState();
    if (state.status === 'loading') {
      version += 1;
      teardown();
      usePlayer.setState({ status: 'paused' });
    } else if (audio) audio.pause();
  },
  toggle() {
    const state = usePlayer.getState();
    if (state.status === 'playing' || state.status === 'loading') { audio?.pause(); return; }
    if ((state.status === 'error' || (state.status === 'paused' && !audio)) && state.track) { load(state.track, state.position); return; }
    if (audio) {
      const element = audio;
      void context?.resume().catch(() => {});
      void element.play().catch(() => {
        if (audio === element) usePlayer.setState({ error: 'gesture' });
      });
      return;
    }
    const resume = usePreferences.getState().resume;
    if (resume) player.play(resume.track, { position: resume.position });
  },
  seek(seconds: number) {
    if (audio && usePlayer.getState().seekable && Number.isFinite(seconds)) {
      audio.currentTime = Math.min(audio.duration, Math.max(0, seconds));
      usePlayer.setState({ position: audio.currentTime });
      saveResume();
    }
  },
  setRate(rate: number) {
    if (![0.75, 1, 1.25, 1.5, 2].includes(rate)) return;
    if (audio) audio.playbackRate = rate;
    usePlayer.setState({ rate });
  },
  enqueue(track: Track, next = false) {
    if (playable(track)) usePlayer.setState(({ queue }) => ({ queue: next ? [wrap(track), ...queue] : [...queue, wrap(track)] }));
  },
  remove(key: string) { usePlayer.setState(({ queue }) => ({ queue: queue.filter((item) => item.key !== key) })); },
  reorder(index: number, offset: number) { usePlayer.setState(({ queue }) => ({ queue: moveItem(queue, index, offset) })); },
  jump(key: string) {
    const { queue } = usePlayer.getState();
    const item = queue.find((entry) => entry.key === key);
    if (item) { player.remove(key); player.play(item.track); }
  },
  next() { player.advance(false); },
  advance(ended: boolean) {
    const state = usePlayer.getState();
    if (ended && !usePreferences.getState().autoplay && state.repeat === 'off') { usePlayer.setState({ status: 'paused' }); return; }
    if (ended && state.repeat === 'one' && state.track) { player.play(state.track); return; }
    const index = state.shuffle ? Math.floor(Math.random() * state.queue.length) : 0;
    const item = state.queue[index];
    if (!item) {
      if (state.repeat === 'all' && state.track) {
        const [first, ...queue] = [...state.previous, state.track];
        usePlayer.setState({ previous: [] });
        player.play(first, { queue });
        usePlayer.setState({ previous: [] });
      } else if (ended) usePlayer.setState({ status: 'paused' });
      return;
    }
    player.jump(item.key);
  },
  back() {
    const { previous, track, position } = usePlayer.getState();
    const last = previous.at(-1);
    if (position > 3 || !last) { player.seek(0); return; }
    if (track) player.enqueue(track, true);
    player.play(last);
    usePlayer.setState({ previous: previous.slice(0, -1) });
  },
  reset() {
    version += 1;
    teardown();
    segmentStarted = 0;
    heard = 0;
    completed = false;
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
    usePlayer.setState({ track: undefined, source: undefined, error: undefined, status: 'idle', position: 0, duration: 0, buffered: 0, rate: 1, seekable: false, queue: [], previous: [], mix: false });
  },
  clear() { usePlayer.setState({ queue: [], mix: false }); },
};

window.addEventListener('pagehide', () => { finishHistory(); saveResume(); });
