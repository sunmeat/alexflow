import { useEffect, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowDown, ArrowUp, AudioLines, ChevronRight, Disc3, Heart, ListEnd, ListPlus, Music2, Play, ExternalLink, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatTime, playable } from './domain';
import type { Track, TrackSource } from './domain';
import { providerRegistry } from './providers';
import { player, usePlayer } from './player';
import { addToPlaylist, toggleFavorite } from './library';
import type { Playlist } from './library';

export function IconButton({ label, children, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" title={label} aria-label={label} className={'icon-button ' + className} {...props}>{children}</button>;
}

export function Brand({ subtitle = false, className = '' }: { subtitle?: boolean; className?: string }) {
  return <Link to="/" className={'brand ' + className} aria-label="AlexFlow — All music. One flow.">
    <AudioLines aria-hidden="true" />
    <span className="brand-copy"><span className="brand-word">AlexFlow</span>{subtitle && <small>All music. One flow.</small>}</span>
  </Link>;
}

export function Cover({ src, className = '', eager = false }: { src?: string; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState<string>();
  return <div className={'cover ' + className}>
    <Disc3 aria-hidden="true" />
    {src && src !== failed && <img alt="" src={src} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(src)} />}
  </div>;
}

export function Empty({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return <div className="empty"><Music2 aria-hidden="true" /><strong>{title}</strong>{description && <p>{description}</p>}{children}</div>;
}

export function Modal({ title, close, children, className = '' }: { title: string; close: () => void; children: ReactNode; className?: string }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog className={'modal ' + className} ref={ref} aria-label={title} onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
    <div className="modal-content"><div className="section-heading"><h2>{title}</h2><IconButton label={t('close')} onClick={close}><X /></IconButton></div>{children}</div>
  </dialog>;
}

export function sourceName(source: TrackSource) {
  return providerRegistry.get(source.provider)?.name ?? source.provider;
}

export function playFrom(tracks: Track[], selected = 0, mix = false) {
  const first = tracks[selected];
  if (!first || !playable(first)) return;
  player.play(first, { queue: tracks.slice(selected + 1).filter(playable), mix });
}

function useWarm() {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = undefined;
  };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return {
    cancel,
    schedule(track: Track) {
      cancel();
      if (!playable(track)) return;
      timer.current = setTimeout(() => { timer.current = undefined; player.warm(track); }, 150);
    },
  };
}

export function TrackCards({ tracks, onDetails, eager = false }: { tracks: Track[]; onDetails: (track: Track) => void; eager?: boolean }) {
  const { t } = useTranslation();
  const playing = usePlayer((state) => state.track?.id);
  const warm = useWarm();
  return <div className="track-cards">{tracks.map((track, index) => (
    <article className="track-card" key={track.id}
      onPointerEnter={() => warm.schedule(track)} onPointerLeave={warm.cancel}
      onFocusCapture={() => warm.schedule(track)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) warm.cancel(); }}>
      <button className="cover-button" aria-label={t(playable(track) ? 'play' : 'details') + ' · ' + track.title}
        onClick={() => playable(track) ? playFrom(tracks, index) : onDetails(track)}>
        <Cover src={track.artwork} eager={eager && index < 5} />
        <span className="card-play"><Play fill="currentColor" size={19} /></span>
      </button>
      <button className={'track-title ' + (playing === track.id ? 'highlight' : '')} onClick={() => onDetails(track)} title={track.title}>{track.title}</button>
      {track.artistId ? <Link className="track-subtitle" to={'/artist/' + encodeURIComponent(track.artistId)}>{track.artist}</Link> : <span className="track-subtitle">{track.artist ?? t('unknown')}</span>}
    </article>
  ))}</div>;
}

export function TrackRows({ tracks, onDetails, onRemove, onMove }: { tracks: Track[]; onDetails: (track: Track) => void; onRemove?: (track: Track) => void; onMove?: (index: number, offset: number) => void }) {
  const { t } = useTranslation();
  const playing = usePlayer((state) => state.track?.id);
  const warm = useWarm();
  return <ul className="track-rows">{tracks.map((track, index) => (
    <li key={track.id} className="track-row"
      onPointerEnter={() => warm.schedule(track)} onPointerLeave={warm.cancel}
      onFocusCapture={() => warm.schedule(track)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) warm.cancel(); }}>
      <IconButton className={playing === track.id ? 'highlight' : ''} label={t(playable(track) ? 'play' : 'details') + ' · ' + track.title}
        onClick={() => playable(track) ? playFrom(tracks, index) : onDetails(track)}>{playing === track.id ? <AudioLines /> : <Play />}</IconButton>
      <Cover src={track.artwork} />
      <div className="row-info"><button className="track-title" onClick={() => onDetails(track)}>{track.title}</button>
        {track.artistId ? <Link className="track-subtitle" to={'/artist/' + encodeURIComponent(track.artistId)}>{track.artist}</Link> : <span className="track-subtitle">{track.artist ?? t('unknown')}</span>}</div>
      <span className="row-source">{playable(track) ? sourceName(track.sources[0]) : t('metadata')}</span>
      <span className="row-time">{track.duration ? formatTime(track.duration) : '—'}</span>
      <div className="row-actions">
        {onMove && <><IconButton label={t('up')} disabled={index === 0} onClick={() => onMove(index, -1)}><ArrowUp /></IconButton>
        <IconButton label={t('down')} disabled={index === tracks.length - 1} onClick={() => onMove(index, 1)}><ArrowDown /></IconButton></>}
        {onRemove && <IconButton label={t('remove')} onClick={() => onRemove(track)}><X /></IconButton>}
        <IconButton label={t('more')} onClick={() => onDetails(track)}><ChevronRight /></IconButton>
      </div>
    </li>
  ))}</ul>;
}

export function SourceList({ track, start }: { track: Track; start: (source: TrackSource) => void }) {
  const { t } = useTranslation();
  const source = usePlayer((state) => state.source);
  return <ul className="source-list">{track.sources.map((entry) => <li key={entry.provider + ':' + entry.id}>
    <div><a href={entry.page} target="_blank" rel="noreferrer">{sourceName(entry)} <ExternalLink size={13} /></a>
      <small>{source?.id === entry.id && source.provider === entry.provider ? t('nowPlaying') : t(entry.stream ? 'full' : 'metadata')}</small>
      {entry.license && <small>
        {entry.license.url ? <a href={entry.license.url} target="_blank" rel="noreferrer">{entry.license.label}</a> : entry.license.label}
        {entry.license.attribution ? ' · ' + entry.license.attribution : ''}
      </small>}</div>
    {entry.stream && <IconButton label={t('play') + ' · ' + sourceName(entry)} onClick={() => start(entry)}><Play /></IconButton>}
  </li>)}</ul>;
}

export function TrackDetails({ track, favorites, playlists, close, act }: { track: Track; favorites: Track[]; playlists: Playlist[];
  close: () => void; act: (operation: Promise<unknown>) => void }) {
  const { t } = useTranslation();
  const favorite = favorites.some((item) => item.id === track.id);
  const current = usePlayer((state) => state.track?.id === track.id);
  const position = usePlayer((state) => state.position);
  const source = track.sources[0];
  return <Modal title={t('details')} close={close}><div className="detail-head"><Cover src={track.artwork} /><div><h3>{track.title}</h3>
    {track.artistId ? <Link onClick={close} to={'/artist/' + encodeURIComponent(track.artistId)}>{track.artist}</Link> : <p>{track.artist}</p>}
    {track.albumId && <Link onClick={close} to={(['archive', 'fma', 'musopen', 'livemusic', 'communitymusic'].includes(source.provider) ? '/archive/' : '/album/') + encodeURIComponent(track.albumId)}>{track.album ?? t('albums')}</Link>}
    <small>{[track.genre, track.year, track.duration && formatTime(track.duration)].filter(Boolean).join(' · ')}</small></div></div>
    <div className="actions">
      <button className="pill" onClick={() => act(toggleFavorite(track))}><Heart fill={favorite ? 'currentColor' : 'none'} />{t(favorite ? 'unfavorite' : 'favorite')}</button>
      {playable(track) && <><button className="pill" onClick={() => { player.enqueue(track); close(); }}><ListEnd />{t('enqueue')}</button>
      <button className="pill" onClick={() => { player.enqueue(track, true); close(); }}><ListPlus />{t('playNext')}</button></>}
    </div>
    {playlists.length > 0 && <label className="field">{t('addPlaylist')}<select value="" onChange={(event) => act(addToPlaylist(event.target.value, track))}>
      <option value="" disabled>{t('playlists')}</option>{playlists.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
    </select></label>}
    <h3 className="subheading">{t('sources')}</h3>
    <SourceList track={track} start={(entry) => { player.play(track, { source: entry, position: current ? position : 0 }); close(); }} />
  </Modal>;
}
