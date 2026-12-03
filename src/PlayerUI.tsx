import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowUp, AudioLines, GripVertical, Heart, ListMusic, Maximize2, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Cover, Empty, IconButton, Modal, SourceList } from './components';
import { player, usePlayer } from './player';
import { usePreferences } from './preferences';
import { formatTime } from './domain';
import type { Track } from './domain';

export function cycleRepeat() {
  const { repeat } = usePlayer.getState();
  usePlayer.setState({ repeat: repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off' });
}

function Transport() {
  const { t } = useTranslation();
  const { status, shuffle, repeat, track, queue, previous, seekable } = usePlayer();
  const resume = usePreferences((state) => state.resume);
  const active = status === 'playing' || status === 'loading';
  return <div className="transport">
    <IconButton label={t('shuffle')} aria-pressed={shuffle} onClick={() => usePlayer.setState({ shuffle: !shuffle })}><Shuffle /></IconButton>
    <IconButton label={t('prev')} disabled={!previous.length && !seekable} onClick={player.back}><SkipBack fill="currentColor" /></IconButton>
    <IconButton className="play-control" label={t(active ? 'pause' : 'play')} disabled={!track && !resume} onClick={player.toggle}>
      {active ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
    </IconButton>
    <IconButton label={t('next')} disabled={!queue.length && repeat !== 'all'} onClick={player.next}><SkipForward fill="currentColor" /></IconButton>
    <IconButton label={t(repeat === 'off' ? 'repeatAll' : repeat === 'all' ? 'repeatOne' : 'repeatOff')} aria-pressed={repeat !== 'off'} onClick={cycleRepeat}>{repeat === 'one' ? <Repeat1 /> : <Repeat />}</IconButton>
  </div>;
}

function Timeline() {
  const { t } = useTranslation();
  const { position, duration, seekable, buffered } = usePlayer();
  return <div className="timeline"><span>{formatTime(position)}</span><div className="timeline-track"><progress aria-hidden="true" value={Math.min(buffered, duration || 1)} max={duration || 1} /><input type="range" aria-label={t('seek')} min={0} max={duration || 1} step={0.25}
    value={Math.min(position, duration || 0)} disabled={!seekable} onChange={(event) => player.seek(event.target.valueAsNumber)} /></div>
    <span>{formatTime(duration)}</span></div>;
}

function Volume() {
  const { t } = useTranslation();
  const { muted, volume } = usePreferences();
  return <div className="volume"><IconButton label={t(muted ? 'unmute' : 'mute')} onClick={() => usePreferences.setState({ muted: !muted })}>{muted || !volume ? <VolumeX /> : <Volume2 />}</IconButton>
    <input type="range" aria-label={t('volume')} min={0} max={1} step={0.01} value={muted ? 0 : volume} onChange={(event) => usePreferences.setState({ volume: event.target.valueAsNumber, muted: false })} /></div>;
}

export function PlayerBar({ favorite, onFavorite, queue, onQueue, onNow }: { favorite: boolean; onFavorite: (track: Track) => void; queue: boolean; onQueue: () => void; onNow: () => void }) {
  const { t } = useTranslation();
  const { track, status, error } = usePlayer();
  const resume = usePreferences((state) => state.resume);
  const shown = track ?? resume?.track;
  return <footer className="player-bar" aria-label={t('playback')}>
    {error && <div className="player-alert" role="status">{t(error === 'sources' ? 'failedAudio' : 'gesture')}</div>}
    <div className="playing">
      <button className="playing-cover" aria-label={t('nowPlaying')} disabled={!track} onClick={onNow}><Cover src={shown?.artwork} /></button>
      <div className="playing-meta"><button className="track-title" disabled={!track} onClick={onNow}>{shown?.title ?? t('idle')}</button>
        <span className="track-subtitle">{status === 'loading' ? t('loading') : shown?.artist ?? t('idleHint')}</span></div>
      {shown && <IconButton className="player-heart" label={t(favorite ? 'unfavorite' : 'favorite')} aria-pressed={favorite} onClick={() => onFavorite(shown)}><Heart fill={favorite ? 'currentColor' : 'none'} /></IconButton>}
    </div>
    <div className="play-center"><Transport /><Timeline /></div>
    <div className="player-extras"><Volume />
      <IconButton label={t('queue')} aria-expanded={queue} onClick={onQueue}><ListMusic /></IconButton>
      <IconButton label={t('nowPlaying')} className="expand-player" disabled={!track} onClick={onNow}><Maximize2 /></IconButton>
    </div>
  </footer>;
}

export function Queue({ close, save }: { close: () => void; save: (tracks: Track[]) => void }) {
  const { t } = useTranslation();
  const { track, queue, position, source } = usePlayer();
  const dragging = useRef<number>(null);
  return <aside className="queue-panel" aria-label={t('queue')}>
    <div className="section-heading"><h2>{t('queue')}</h2><IconButton label={t('close')} onClick={close}><X /></IconButton></div>
    {track && <><h3 className="subheading">{t('nowPlaying')}</h3><div className="queue-current"><Cover src={track.artwork} /><div><strong>{track.title}</strong><p>{track.artist}</p></div></div>
      <SourceList track={track} start={(entry) => { if (source !== entry) player.play(track, { source: entry, position }); }} /></>}
    <div className="section-heading"><h3 className="subheading">{t('upNext')}</h3>
      {queue.length > 0 && <div className="actions"><button className="text-button" onClick={() => save(queue.map((item) => item.track))}>{t('newPlaylist')}</button><button className="text-button" onClick={player.clear}>{t('clear')}</button></div>}</div>
    {queue.length === 0 ? <Empty title={t('emptyQueue')} /> : <ol className="queue-list">{queue.map(({ key, track }, index) =>
      <li key={key} draggable onDragStart={(event) => { dragging.current = index; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', key); }}
        onDragOver={(event) => { if (dragging.current !== null) event.preventDefault(); }}
        onDrop={(event) => { event.preventDefault(); if (dragging.current !== null) player.reorder(dragging.current, index - dragging.current); dragging.current = null; }}
        onDragEnd={() => { dragging.current = null; }}>
        <GripVertical className="grip" size={15} aria-hidden="true" /><Cover src={track.artwork} />
        <button className="queue-title" title={track.title} onClick={() => player.jump(key)}><strong>{track.title}</strong><small>{track.artist}</small></button>
        <div className="queue-actions">
          <IconButton label={t('up')} disabled={index === 0} onClick={() => player.reorder(index, -1)}><ArrowUp /></IconButton>
          <IconButton label={t('down')} disabled={index === queue.length - 1} onClick={() => player.reorder(index, 1)}><ArrowDown /></IconButton>
          <IconButton label={t('remove')} onClick={() => player.remove(key)}><X /></IconButton>
        </div>
      </li>)}</ol>}
  </aside>;
}

function Visualizer() {
  const { t } = useTranslation();
  const analyser = usePlayer((state) => state.analyser);
  const playing = usePlayer((state) => state.status === 'playing');
  const { visualizer } = usePreferences();
  const canvas = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context || !analyser || !playing || reducedMotion) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    const waveform = new Uint8Array(analyser.fftSize);
    let frame = 0;
    let previous = 0;
    const { width, height } = surface;
    const gradient = context.createLinearGradient(0, height, width, 0);
    gradient.addColorStop(0, '#ab64ff');
    gradient.addColorStop(1, '#ff64be');
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (document.hidden || time - previous < 33) return;
      previous = time;
      context.clearRect(0, 0, width, height);
      context.strokeStyle = context.fillStyle = gradient;
      context.lineWidth = 2;
      if (visualizer === 'wave') {
        analyser.getByteTimeDomainData(waveform);
        context.beginPath();
        waveform.forEach((value, index) => {
          const x = index * width / (waveform.length - 1), y = value * height / 256;
          if (index === 0) context.moveTo(x, y); else context.lineTo(x, y);
        });
        context.stroke();
        return;
      }
      analyser.getByteFrequencyData(data);
      if (visualizer === 'pulse') {
        const peak = data.slice(0, 28).reduce((sum, value) => sum + value, 0) / 28 / 255;
        context.beginPath();
        context.globalAlpha = 0.4 + peak * 0.6;
        context.ellipse(width / 2, height / 2, 32 + peak * 150, 12 + peak * 28, 0, 0, Math.PI * 2);
        context.fill();
        context.globalAlpha = 1;
        return;
      }
      if (visualizer === 'circle') {
        for (let i = 0; i < 64; i += 1) {
          const angle = i * Math.PI / 32;
          const inner = 22, outer = inner + data[i] / 9;
          context.beginPath();
          context.moveTo(width / 2 + Math.cos(angle) * inner, height / 2 + Math.sin(angle) * inner);
          context.lineTo(width / 2 + Math.cos(angle) * outer, height / 2 + Math.sin(angle) * outer);
          context.stroke();
        }
        return;
      }
      for (let i = 0; i < 56; i += 1) {
        const amplitude = data[i * 2] / 255 * height;
        context.fillRect(i * width / 56, height - amplitude, width / 56 - 3, amplitude);
      }
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); context.clearRect(0, 0, width, height); };
  }, [analyser, playing, visualizer, reducedMotion]);
  return <div className="visualizer">
    <label>{t('visualizer')} <select value={visualizer} onChange={(event) => usePreferences.setState({ visualizer: event.target.value as typeof visualizer })}>
      {(['bars', 'wave', 'circle', 'pulse'] as const).map((mode) => <option key={mode} value={mode}>{t(mode)}</option>)}</select></label>
    {analyser ? <canvas ref={canvas} width={610} height={112} aria-hidden="true" /> : <p>{t('effectsUnavailable')}</p>}
  </div>;
}

export function Equalizer() {
  const { t } = useTranslation();
  const { equalizer, preamp, analysis } = usePreferences();
  const presets = {
    flat: Array<number>(10).fill(0), bass: [5, 5, 4, 2, 0, 0, 0, 0, 0, 0], vocals: [-2, -2, 0, 1, 3, 4, 3, 1, 0, -1],
    treble: [0, 0, 0, 0, 0, 1, 2, 3, 5, 5], pop: [-1, 2, 3, 4, 1, -1, -2, -1, 2, 3],
    rock: [4, 3, 2, 0, -1, 0, 2, 3, 3, 2], classical: [4, 3, 2, 1, 0, 0, 0, 2, 3, 4],
    jazz: [3, 2, 1, 1, -1, -1, 0, 1, 2, 3], electronic: [4, 3, 2, 0, -1, 0, 1, 2, 3, 4],
  };
  return <div className="equalizer">
    <label className="toggle-row"><input type="checkbox" checked={analysis} onChange={(event) => usePreferences.setState({ analysis: event.target.checked })} />{t('audioEffects')}</label>
    <p>{t('audioEffectsHint')}</p>
    <div className="actions">{Object.entries(presets).map(([key, values]) => <button key={key} className="pill" onClick={() => usePreferences.setState({ equalizer: values, preamp: 0 })}>{t(key)}</button>)}</div>
    <label className="eq-preamp">{t('preamp')} ({preamp} dB)<input aria-label={t('preamp')} type="range" min={-12} max={6} value={preamp} onChange={(event) => usePreferences.setState({ preamp: event.target.valueAsNumber })} /></label>
    <div className="bands">{['31', '62', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'].map((label, index) =>
      <label key={label}><small>{equalizer[index] ?? 0}</small><input aria-label={label + ' Hz'} type="range" min={-12} max={12} value={equalizer[index] ?? 0}
        onChange={(event) => usePreferences.setState({ equalizer: equalizer.map((value, i) => i === index ? event.target.valueAsNumber : value) })} /><span>{label}</span></label>
    )}</div>
  </div>;
}

export function NowPlaying({ close, favorite, onFavorite, openQueue }: { close: () => void; favorite: boolean; onFavorite: (track: Track) => void; openQueue: () => void }) {
  const { t } = useTranslation();
  const { track, position, source, rate } = usePlayer();
  if (!track) return null;
  return <Modal className="now-dialog" title={t('nowPlaying')} close={close}>
    <div className="now-grid"><Cover src={track.artwork} eager /><div className="now-info">
      <p className="highlight"><AudioLines size={16} /> AlexFlow</p><h3>{track.title}</h3><p>{track.artist}</p>{track.album && <p>{track.album}</p>}
      <div className="actions"><IconButton label={t(favorite ? 'unfavorite' : 'favorite')} aria-pressed={favorite} onClick={() => onFavorite(track)}><Heart fill={favorite ? 'currentColor' : 'none'} /></IconButton>
      <IconButton label={t('queue')} onClick={openQueue}><ListMusic /></IconButton><Volume /></div>
      <Timeline /><Transport /><label className="field">{t('rate')}<select value={rate} onChange={(event) => player.setRate(Number(event.target.value))}>{[0.75, 1, 1.25, 1.5, 2].map((speed) => <option key={speed} value={speed}>{speed}×</option>)}</select></label>
    </div></div>
    <Visualizer />
    <details><summary>{t('eq')}</summary><Equalizer /></details>
    <details><summary>{t('sources')}</summary><SourceList track={track} start={(entry) => { if (source !== entry) player.play(track, { source: entry, position }); }} /></details>
  </Modal>;
}
