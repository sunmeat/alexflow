import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, AudioLines, ChevronDown, Disc3, Flame, Heart, History, ListMusic, Music2, Play, Radio, Shuffle, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Cover, Empty, Modal, TrackCards, TrackRows, playFrom } from './components';
import { audiusDetails, audiusEntities, archiveAlbum, discovery, providers, providerRegistry } from './providers';
import { mergeTracks, normal, playable, safeUrl } from './domain';
import type { Album, Artist, ProviderId, Track } from './domain';
import { useDebounce, useFederated } from './search';
import { moveItem, usePreferences } from './preferences';
import { player, usePlayer } from './player';
import type { HistoryEntry, Playlist } from './library';
import { createPlaylist, library, removeFromPlaylist, toggleFavorite } from './library';

type Details = (track: Track) => void;
export const genres = [
  { key: 'electronic', query: 'electronic', color: '#6d32b6', symbol: AudioLines },
  { key: 'jazz', query: 'jazz', color: '#a14a34', symbol: Music2 },
  { key: 'rock', query: 'rock', color: '#93314e', symbol: Flame },
  { key: 'classical', query: 'classical', color: '#375785', symbol: Disc3 },
  { key: 'ambient', query: 'ambient', color: '#286868', symbol: Radio },
  { key: 'hiphop', query: 'hip hop', color: '#83552b', symbol: Disc3 },
  { key: 'instrumental', query: 'instrumental', color: '#62446d', symbol: AudioLines },
  { key: 'indie', query: 'indie', color: '#405d38', symbol: Sparkles },
] as const;

export function GenreGrid({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  return <div className="genres">{genres.slice(0, compact ? 4 : undefined).map(({ key, query, color, symbol: Symbol }) =>
    <Link key={key} to={'/search?q=' + encodeURIComponent(query)} className="genre-card" style={{ backgroundColor: color }}><span>{t(key)}</span><Symbol aria-hidden="true" /></Link>
  )}</div>;
}

export function useDiscovery(mode: 'trending' | 'latest') {
  const enabled = usePreferences((state) => !state.disabled.includes('audius'));
  return useQuery({ queryKey: ['discovery', mode], queryFn: ({ signal }) => discovery(mode, signal), enabled, staleTime: 7 * 60_000 });
}

function Skeleton() {
  const { t } = useTranslation();
  return <div className="track-cards skeleton" aria-label={t('loading')} role="status">
    {Array.from({ length: 6 }, (_, index) => <div key={index}><span /><span /><span /></div>)}
  </div>;
}

function CatalogShelf({ mode, compact, details }: { mode: 'trending' | 'latest'; compact?: boolean; details: Details }) {
  const { t } = useTranslation();
  const query = useDiscovery(mode);
  const disabled = usePreferences((state) => state.disabled.includes('audius'));
  const tracks = query.data ?? [];
  return <section className={compact ? "music-section compact-shelf" : "music-section"}><div className="section-heading"><h2>{t(mode)}</h2>
    {compact && tracks.length > 0 && <Link className="see-all" to={'/explore?section=' + mode}>{t('showAll')} <ArrowUpRight size={15} /></Link>}</div>
    {query.isPending && !disabled ? <Skeleton /> : tracks.length > 0 ? <TrackCards tracks={compact ? tracks.slice(0, 6) : tracks} onDetails={details} eager={mode === 'trending'} /> :
      <Empty title={t(disabled ? 'disabled' : query.isError ? 'searchFailed' : 'noResults')}>
        {query.isError && <button className="pill" onClick={() => void query.refetch()}>{t('retries')}</button>}
      </Empty>}
  </section>;
}

const openCatalogs = [
  { id: 'suno', query: 'suno', icon: Sparkles },
  { id: 'fma', query: 'free music archive', icon: Music2 },
  { id: 'musopen', query: 'musopen', icon: Disc3 },
  { id: 'classical', query: 'classical', icon: AudioLines },
  { id: 'incompetech', query: 'incompetech', icon: Music2 },
  { id: 'jukebox', query: 'national jukebox', icon: Disc3 },
  { id: 'hiphoparchive', query: 'hip hop', icon: AudioLines },
  { id: 'livemusic', query: 'live music archive', icon: Radio },
  { id: 'communitymusic', query: 'community music', icon: Sparkles },
  { id: 'freepd', query: 'freepd', icon: Music2 },
  { id: 'ia_classical', query: 'internet archive classical', icon: AudioLines },
  { id: 'great78', query: 'great 78 project', icon: Disc3 },
] as const;

function OpenCatalogShelf({ details, compact = false }: { details: Details; compact?: boolean }) {
  const { t } = useTranslation();
  const disabled = usePreferences((state) => state.disabled);
  const [selected, setSelected] = useState<ProviderId>('suno');
  const options = openCatalogs.filter((item) => !disabled.includes(item.id));
  const active = options.find((item) => item.id === selected) ?? options[0];
  const provider = active ? providerRegistry.get(active.id) : undefined;
  const query = useQuery({
    queryKey: ['open-catalog', active?.id, active?.query],
    queryFn: ({ signal }) => provider!.search!({ text: active!.query, page: 1 }, signal),
    enabled: Boolean(active && provider?.search), staleTime: 10 * 60_000, retry: 1,
  });
  if (!active) return null;
  const tracks = query.data?.tracks ?? [];
  return <section className="music-section open-catalog-shelf">
    <div className="section-heading"><h2>{t('openCatalogs')}</h2><Link className="see-all" to={'/search?q=' + encodeURIComponent(active.query) + '&source=' + active.id}>{t('showAll')} <ArrowUpRight size={15} /></Link></div>
    <div className="open-catalog-tabs" role="group" aria-label={t('sources')}>{options.map(({ id, icon: Icon }) =>
      <button type="button" className="pill" key={id} aria-pressed={active.id === id} onClick={() => setSelected(id)}><Icon size={16} />{providerRegistry.get(id)?.name}</button>)}</div>
    <p>{t(provider?.note ?? 'sources')}</p>
    {query.isPending ? <Skeleton /> : tracks.length ? <TrackCards tracks={compact ? tracks.slice(0, 6) : tracks} onDetails={details} /> :
      <Empty title={t(query.isError ? 'searchFailed' : 'noResults')}>{query.isError && <button className="pill" onClick={() => void query.refetch()}>{t('retries')}</button>}</Empty>}
  </section>;
}

export function Home({ details, history, mix }: { details: Details; history: HistoryEntry[]; mix: () => void }) {
  const { t } = useTranslation();
  const resume = usePreferences((state) => state.resume);
  const recent = [...new Map([...history].reverse().map(({ track }) => [track.id, track])).values()].reverse().slice(0, 6);
  return <>
    <div className="page-heading home-heading"><h1>{t('home')}</h1></div>
    <section className="hero">
      <div className="hero-content"><div className="hero-caption"><AudioLines size={17} /> AlexFlow Mix</div>
        <h2>{t('heroTitle')}</h2><p>{t('heroText')}</p>
        <div className="actions"><button className="pill primary" onClick={mix}><Play size={17} fill="currentColor" />{t('playMix')}</button>
          <Link to="/explore" className="pill hero-secondary">{t('browse')}<ArrowUpRight size={15} /></Link></div>
      </div>
    </section>
    {resume && <div className="resume-strip"><Cover src={resume.track.artwork} /><div><strong>{t('continue')}</strong><p>{resume.track.title} · {resume.track.artist}</p></div>
      <button className="pill" onClick={() => player.play(resume.track, { position: resume.position })}><Play size={16} />{t('resume')}</button></div>}
    <OpenCatalogShelf compact details={details} />
    <CatalogShelf mode="trending" compact details={details} />
    <section className="music-section"><div className="section-heading"><h2>{t('genres')}</h2><Link to="/explore" className="see-all">{t('showAll')} <ArrowUpRight size={15} /></Link></div><GenreGrid compact /></section>
    {recent.length > 0 && <section className="music-section"><div className="section-heading"><h2>{t('recent')}</h2><Link to="/history" className="see-all">{t('showAll')}</Link></div>
      <TrackCards tracks={recent} onDetails={details} /></section>}
    <CatalogShelf mode="latest" compact details={details} />
  </>;
}

export function Explore({ details }: { details: Details }) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const section = params.get('section');
  return <><div className="page-heading"><h1>{t('explore')}</h1></div>
    <OpenCatalogShelf details={details} />
    {section !== 'latest' && <CatalogShelf mode="trending" details={details} />}
    {section !== 'trending' && <CatalogShelf mode="latest" details={details} />}
    <section className="music-section"><h2>{t('genres')}</h2><GenreGrid /></section></>;
}

function EntityCards({ items, kind }: { items: Array<Artist | Album>; kind: 'artist' | 'album' }) {
  return <div className="track-cards">{items.map((item) => <Link className={'entity ' + kind} key={item.id} to={'/' + kind + '/' + encodeURIComponent(item.id)}>
    <Cover src={item.artwork} /><strong>{'name' in item ? item.name : item.title}</strong>{'artist' in item && <small>{item.artist}</small>}
  </Link>)}</div>;
}

const statusLabels = { loading: 'loading', ready: 'ready', authentication: 'auth', 'rate-limited': 'rateLimited', unavailable: 'unavailable', disabled: 'disabled', external: 'externalOnly' };
const emptyDepths: Partial<Record<ProviderId, number>> = {};

export function SearchPage({ details }: { details: Details }) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const term = useDebounce((params.get('q') ?? '').slice(0, 120));
  const [pagination, setPagination] = useState<{ term: string; depths: Partial<Record<ProviderId, number>> }>({ term: '', depths: {} });
  const [tab, setTab] = useState<'all' | 'tracks' | 'artists' | 'albums' | 'playlists'>('all');
  const requestedProvider = params.get('source') as ProviderId;
  const provider: ProviderId | '' = providerRegistry.get(requestedProvider)?.capabilities.search ? requestedProvider : '';
  const setProvider = (value: string) => setParams((old) => { const next = new URLSearchParams(old); if (value) next.set('source', value); else next.delete('source'); return next; });
  const [onlyFull, setOnlyFull] = useState(false);
  const loadMoreButton = useRef<HTMLButtonElement>(null);
  const [filters, setFilters] = useState({ genre: '', year: '', license: '', min: '', max: '' });
  const disabled = usePreferences((state) => state.disabled);
  const searches = usePreferences((state) => state.searches);
  const depths = pagination.term === term ? pagination.depths : emptyDepths;
  const federated = useFederated(term, depths, tab === 'all' || tab === 'tracks', provider || undefined);
  const enabled = Boolean(term) && !disabled.includes('audius');
  const artists = useQuery({ queryKey: ['entities', 'artist', term], queryFn: ({ signal }) => audiusEntities('artist', term, signal), enabled: enabled && (tab === 'all' || tab === 'artists') });
  const albums = useQuery({ queryKey: ['entities', 'album', term], queryFn: ({ signal }) => audiusEntities('album', term, signal), enabled: enabled && (tab === 'all' || tab === 'albums') });
  const playlists = useQuery({ queryKey: ['entities', 'playlist', term], queryFn: ({ signal }) => audiusEntities('playlist', term, signal), enabled: enabled && tab === 'playlists' });
  const merged = mergeTracks(federated.tracks, term);
  const tracks = merged.filter((track) => (!provider || track.sources.some((source) => source.provider === provider)) &&
    (!onlyFull || playable(track)) && (!filters.genre || normal(track.genre).includes(normal(filters.genre))) &&
    (!filters.year || track.year === Number(filters.year)) &&
    (!filters.license || track.sources.some((source) => normal(source.license?.label).includes(normal(filters.license)))) &&
    (!filters.min || (track.duration !== undefined && track.duration >= Number(filters.min) * 60)) &&
    (!filters.max || (track.duration !== undefined && track.duration <= Number(filters.max) * 60)));
  const paginatable = federated.more.filter((id) => (depths[id] ?? 1) < (['suno','incompetech','hiphoparchive','jukebox'].includes(id) ? 50 : 20));
  const pageKey = paginatable.join('|');
  const more = () => setPagination({
    term, depths: { ...depths, ...Object.fromEntries(paginatable.map((id) => [id, (depths[id] ?? 1) + 1])) },
  });
  useEffect(() => {
    const button = loadMoreButton.current;
    if (!button || !pageKey || tracks.length < 18 || federated.pending) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setPagination({
        term, depths: { ...depths, ...Object.fromEntries(pageKey.split('|').map((provider) => {
          const id = provider as ProviderId;
          return [id, (depths[id] ?? 1) + 1];
        })) },
      });
    });
    observer.observe(button);
    return () => observer.disconnect();
  }, [term, depths, pageKey, tracks.length, federated.pending]);
  const external = providers.find((item) => item.id === 'youtube')?.externalUrl?.(term);
  return <><div className="page-heading"><h1>{t('search')}</h1>{term && <p>{term}</p>}</div>
    {!term ? <><Empty title={t('emptySearch')} description={t('searchHint')} />
      {searches.length > 0 && <section className="music-section"><h2>{t('searchRecent')}</h2><div className="actions">{searches.map((query) =>
        <Link className="pill" to={'/search?q=' + encodeURIComponent(query)} key={query}><History size={15} />{query}</Link>)}</div></section>}</> :
      <>
        <div className="search-tabs" role="group" aria-label={t('search')}>{(['all', 'tracks', 'artists', 'albums', 'playlists'] as const).map((item) =>
          <button className="pill" aria-pressed={item === tab} key={item} onClick={() => setTab(item)}>{t(item)}</button>)}</div>
        {(tab === 'all' || tab === 'tracks') && <>
          <details className="search-filters"><summary><SlidersHorizontal size={16} />{t('filters')}<ChevronDown size={15} /></summary>
            <div className="filter-grid"><label className="field">{t('source')}<select value={provider} onChange={(event) => setProvider(event.target.value as typeof provider)}>
              <option value="">{t('all')}</option>{providers.filter((item) => item.capabilities.search).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></label>
            {(['genre', 'year', 'license', 'min', 'max'] as const).map((key) => <label className="field" key={key}>{t(key === 'min' ? 'minDuration' : key === 'max' ? 'maxDuration' : key)}<input type={key === 'year' || key === 'min' || key === 'max' ? 'number' : 'text'} min={0} value={filters[key]} onChange={(event) => setFilters({ ...filters, [key]: event.target.value })} /></label>)}
            <label className="toggle-row"><input type="checkbox" checked={onlyFull} onChange={(event) => setOnlyFull(event.target.checked)} />{t('onlyAudio')}</label></div>
          </details>
          <section className="music-section"><div className="section-heading"><h2>{t('results', { count: tracks.length })}</h2><span role="status">{federated.pending ? t('loading') : ''}</span></div>
            {tracks.length ? <TrackRows tracks={tracks} onDetails={details} /> : federated.pending ? <Skeleton /> : <Empty title={t('noResults')} />}
            {paginatable.length > 0 && <button ref={loadMoreButton} className="pill more-results" onClick={more}>{t('loadMore')}</button>}
          </section>
          <details className="catalog-status"><summary>{t('status')}</summary><ul>{providers.flatMap((item) => {
            const state = disabled.includes(item.id) ? 'disabled' : item.capabilities.external ? 'external' : federated.status(item.id);
            return state ? [<li key={item.id}><span>{item.name}</span><span>{t(statusLabels[state])}</span></li>] : [];
          })}</ul>{federated.failures && <button className="pill" onClick={federated.retry}>{t('retries')}</button>}</details>
        </>}
        {([['artists', artists, 'artist'], ['albums', albums, 'album'], ['playlists', playlists, 'album']] as const).map(([name, query, kind]) =>
          (tab === name || (tab === 'all' && name !== 'playlists' && Boolean(query.data?.length))) && <section className="music-section" key={name}><h2>{t(name)}</h2>
            {query.data?.length ? <EntityCards items={tab === 'all' ? query.data.slice(0, 6) : query.data} kind={kind} /> :
              query.isFetching ? <Skeleton /> : <Empty title={t(query.isError ? 'searchFailed' : 'noResults')} />}</section>
        )}
        {external && !disabled.includes('youtube') && <a className="pill external-search" href={external} target="_blank" rel="noreferrer">{t('external')}<ArrowUpRight size={15} /></a>}
      </>}
  </>;
}

export function EntityPage({ kind, details }: { kind: 'artist' | 'album' | 'archive'; details: Details }) {
  const { t } = useTranslation();
  const { id = '' } = useParams();
  const preferences = usePreferences();
  const disabled = preferences.disabled.includes(kind === 'archive' ? 'archive' : 'audius');
  const query = useQuery({
    queryKey: ['entity', kind, id],
    queryFn: async ({ signal }) => kind === 'archive' ? { album: await archiveAlbum(id, signal), tracks: [], albums: [], artist: undefined } :
      audiusDetails(kind === 'artist' ? 'artist' : 'release', id, signal),
    enabled: Boolean(id) && !disabled,
  });
  const entity = query.data?.artist ?? query.data?.album;
  const tracks = query.data?.album?.tracks ?? query.data?.tracks ?? [];
  const favoriteKey = kind === 'artist' ? 'artists' : 'albums';
  const savedId = kind + ':' + id;
  const saved = preferences[favoriteKey].includes(savedId);
  if (disabled) return <Empty title={t('disabled')} />;
  if (query.isPending) return <Skeleton />;
  if (!entity) return <Empty title={t(query.isError ? 'searchFailed' : 'notFound')} />;
  const title = 'name' in entity ? entity.name : entity.title;
  const playableTracks = tracks.filter(playable);
  return <>
    <div className={'entity-hero ' + kind}><Cover src={entity.artwork} eager /><div><p>{t(kind === 'artist' ? 'artists' : 'albums')}</p><h1>{title}</h1>
      {'artist' in entity && <p>{entity.artist}</p>}{entity.description && <p>{entity.description}</p>}
      <div className="actions">{playableTracks.length > 0 && <><button className="pill primary" onClick={() => playFrom(playableTracks)}><Play fill="currentColor" size={16} />{t('playAll')}</button>
        <button className="pill" onClick={() => playFrom(shuffleTracks(playableTracks))}><Shuffle size={16} />{t('shuffle')}</button></>}
        <button className="pill" aria-pressed={saved} onClick={() => usePreferences.setState({ [favoriteKey]: saved ? preferences[favoriteKey].filter((item) => item !== savedId) : [...preferences[favoriteKey], savedId] })}><Heart size={16} />{t(kind === 'artist' ? (saved ? 'unfollow' : 'follow') : (saved ? 'removeAlbum' : 'addAlbum'))}</button>
        {entity.page && <a className="pill" href={entity.page} target="_blank" rel="noreferrer">{t('openOriginal')} <ArrowUpRight size={15} /></a>}
      </div></div></div>
    <section className="music-section"><h2>{t('tracks')}</h2>{tracks.length ? <TrackRows tracks={tracks} onDetails={details} /> : <Empty title={t('noResults')} />}</section>
    {query.data?.albums.length ? <section className="music-section"><h2>{t('discography')}</h2><EntityCards items={query.data.albums} kind="album" /></section> : null}
  </>;
}

export function LibraryPage({ mode, favorites, history, playlists, details, create, act }: {
  mode: 'library' | 'favorites' | 'recent' | 'playlists' | 'playlist';
  favorites: Track[]; history: HistoryEntry[]; playlists: Playlist[]; details: Details;
  create: () => void; act: (operation: Promise<unknown>) => void;
}) {
  const { t } = useTranslation();
  const { id } = useParams();
  const playlist = playlists.find((item) => item.id === id);
  const [edit, setEdit] = useState(false);
  const [sort, setSort] = useState(false);
  const title = mode === 'playlist' ? playlist?.title ?? t('notFound') : t(mode);
  const recent = [...new Map([...history].reverse().map(({ track }) => [track.id, track])).values()].reverse();
  const tracks = mode === 'favorites' ? favorites : mode === 'recent' ? recent : playlist?.tracks ?? [];
  const saved = usePreferences((state) => [...state.artists, ...state.albums].join('|'));
  const showTracks = mode === 'favorites' || mode === 'recent' || mode === 'playlist';
  return <><div className="page-heading"><h1>{title}</h1></div>
    {mode === 'library' && <><div className="library-links">{[['/favorites', 'favorites', Heart, favorites.length], ['/history', 'recent', History, recent.length], ['/playlists', 'playlists', ListMusic, playlists.length]].map(([path, label, Icon, count]) => {
      const LinkIcon = Icon as typeof Heart;
      return <Link className="library-tile" key={String(path)} to={String(path)}><LinkIcon /><strong>{t(String(label))}</strong><span>{String(count)}</span></Link>;
    })}</div>{saved && <section className="music-section"><h2>{t('artists')} / {t('albums')}</h2><SavedEntities value={saved} /></section>}</>}
    {mode === 'playlists' && <><button className="pill primary" onClick={create}><ListMusic size={16} />{t('newPlaylist')}</button>
      <section className="music-section">{playlists.length ? <div className="track-cards">{playlists.map((item) => <Link className="entity" key={item.id} to={'/playlist/' + item.id}>
        <PlaylistArt playlist={item} /><strong>{item.title}</strong><small>{t('results', { count: item.tracks.length })}</small>
      </Link>)}</div> : <Empty title={t('emptyPlaylists')} />}</section></>}
    {showTracks && <section className="music-section">
      {tracks.some(playable) && <button className="pill primary" onClick={() => playFrom(tracks.filter(playable))}><Play size={16} fill="currentColor" />{t('playAll')}</button>}
      {playlist && <>
        {playlist.description && <p className="playlist-description">{playlist.description}</p>}
        <div className="actions playlist-actions">
          {tracks.some(playable) && <><button className="pill" onClick={() => {
            const shuffled = shuffleTracks(tracks.filter(playable));
            playFrom(shuffled);
          }}><Shuffle size={16} />{t('shuffle')}</button>
          <button className="pill" onClick={() => { tracks.forEach((track) => player.enqueue(track)); }}>{t('enqueue')}</button></>}
          <button className="pill" onClick={() => setEdit(true)}>{t('editPlaylist')}</button>
          <button className="pill" aria-pressed={sort} onClick={() => setSort(!sort)}>{t('sort')}</button>
          <button className="pill" onClick={() => act(createPlaylist(playlist.title, playlist.tracks).then((id) =>
            library.playlists.update(id, { description: playlist.description, artwork: playlist.artwork })))}>{t('duplicate')}</button>
          <button className="pill" onClick={() => { if (window.confirm(t('confirmDelete'))) act(library.playlists.delete(playlist.id)); }}>{t('deletePlaylist')}</button>
        </div>
        {edit && <EditPlaylist playlist={playlist} save={(changes) => { act(library.playlists.update(playlist.id, changes)); setEdit(false); }} close={() => setEdit(false)} />}
      </>}
      {tracks.length ? <TrackRows tracks={sort ? [...tracks].sort((a, b) => a.title.localeCompare(b.title)) : tracks} onDetails={details}
        onRemove={mode === 'favorites' ? (track) => act(toggleFavorite(track)) : playlist ? (track) => act(removeFromPlaylist(playlist.id, track.id)) : undefined}
        removeLabel={mode === 'favorites' ? t('unfavorite') : t('remove')}
        onMove={playlist && !sort ? (index, offset) => act(library.transaction('rw', library.playlists, async () => {
          const latest = await library.playlists.get(playlist.id);
          if (latest?.tracks[index]?.id === tracks[index]?.id) await library.playlists.put({ ...latest, tracks: moveItem(latest.tracks, index, offset) });
        })) : undefined} /> :
        <Empty title={t(mode === 'favorites' ? 'emptyFavorites' : mode === 'recent' ? 'emptyHistory' : playlist ? 'emptyPlaylist' : 'notFound')} />}
    </section>}
  </>;
}

function PlaylistArt({ playlist }: { playlist: Playlist }) {
  const artwork = [...new Set(playlist.tracks.flatMap((item) => item.artwork ? [item.artwork] : []))].slice(0, 4);
  if (playlist.artwork || artwork.length !== 4) return <Cover src={playlist.artwork ?? artwork[0]} />;
  return <div className="playlist-art">{artwork.map((src) => <Cover key={src} src={src} />)}</div>;
}

function EditPlaylist({ playlist, save, close }: { playlist: Playlist; save: (changes: Pick<Playlist, 'title' | 'description' | 'artwork'>) => void; close: () => void }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(playlist.title);
  const [description, setDescription] = useState(playlist.description ?? '');
  const [artwork, setArtwork] = useState(playlist.artwork ?? '');
  const validArtwork = artwork === '' || safeUrl.safeParse(artwork).success;
  return <Modal title={t('editPlaylist')} close={close}><form onSubmit={(event) => {
    event.preventDefault();
    if (title.trim() && validArtwork) save({ title: title.trim(), description: description.trim(), artwork: artwork || undefined });
  }}>
    <label className="field">{t('playlistName')}<input value={title} maxLength={80} required onChange={(event) => setTitle(event.target.value)} /></label>
    <label className="field">{t('description')}<textarea value={description} maxLength={500} rows={4} onChange={(event) => setDescription(event.target.value)} /></label>
    <label className="field">{t('artworkUrl')}<input type="url" value={artwork} onChange={(event) => setArtwork(event.target.value)} /></label>
    <button type="submit" disabled={!title.trim() || !validArtwork} className="pill primary">{t('save')}</button>
  </form></Modal>;
}

function shuffleTracks(tracks: Track[]) {
  const shuffled = [...tracks];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

function SavedEntities({ value }: { value: string }) {
  const { t } = useTranslation();
  return <div className="actions">{value.split('|').map((item) => {
    const [kind, id] = item.split(':');
    return <Link className="pill" key={item} to={'/' + kind + '/' + encodeURIComponent(id)}>{t(kind === 'artist' ? 'artists' : 'albums')} · {id}</Link>;
  })}</div>;
}

export function mixTracks(candidates: Track[], favorites: Track[], history: HistoryEntry[], excluded: string[], feedback: Record<string, number>, blocked: string[]) {
  const affinities = new Map<string, number>();
  for (const [track, weight] of [...favorites.map((track) => [track, 5] as const), ...history.slice(0, 120).map(({ track, complete }) => [track, complete ? 3 : 1] as const)]) {
    for (const key of [normal(track.genre), normal(track.artist)].filter(Boolean)) affinities.set(key, (affinities.get(key) ?? 0) + weight);
  }
  const recent = new Set([...excluded, ...history.slice(0, 20).map(({ track }) => track.id)]);
  const seenArtists = new Set<string>();
  const pool = candidates.filter((track) => playable(track) && !recent.has(track.id) && !blocked.includes(normal(track.artist)));
  const scored = pool.map((track) => {
    const artist = normal(track.artist), genre = normal(track.genre);
    const score = (affinities.get(artist) ?? 0) + (affinities.get(genre) ?? 0) + (feedback[artist] ?? 0) + (feedback[genre] ?? 0) + (feedback[track.id] ?? 0);
    return { track, score, artist };
  }).sort((a, b) => b.score - a.score);
  const primary: Track[] = [], secondary: Track[] = [];
  for (const item of scored) {
    (seenArtists.has(item.artist) ? secondary : primary).push(item.track);
    seenArtists.add(item.artist);
  }
  return [...primary, ...secondary];
}

export function MixPage({ favorites, history, details }: { favorites: Track[]; history: HistoryEntry[]; details: Details }) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const genre = params.get('genre') ?? '';
  const genreEntry = genres.find((item) => item.key === genre);
  const { feedback, blockedArtists } = usePreferences();
  const chart = useDiscovery('trending');
  const { tracks: matches, pending } = useFederated(genreEntry?.query ?? '', emptyDepths);
  const options = mergeTracks(genreEntry ? matches : chart.data ?? []);
  const tracks = mixTracks(options, favorites, history, [], feedback, blockedArtists);
  const { track, mix } = usePlayer();
  const first = tracks[0];
  function react(weight: number, skip = false) {
    if (!track) return;
    const artist = normal(track.artist);
    usePreferences.setState({ feedback: { ...feedback, [track.id]: (feedback[track.id] ?? 0) + weight, ...(artist ? { [artist]: (feedback[artist] ?? 0) + weight } : {}) } });
    if (skip) player.next();
  }
  return <><div className="page-heading"><h1>{t('mix')}</h1><p>{t('mixText')}</p></div>
    <div className="actions"><button className="pill primary" disabled={!first} onClick={() => playFrom(tracks, 0, true)}><Play size={16} fill="currentColor" />{t('playMix')}</button>
      <select aria-label={t('genre')} value={genre} onChange={(event) => setParams(event.target.value ? { genre: event.target.value } : {})}><option value="">{t('trending')}</option>
        {genres.map((item) => <option key={item.key} value={item.key}>{t(item.key)}</option>)}</select>
    </div>
    {track && mix && <div className="actions mix-feedback">
      <button className="pill" onClick={() => react(3)}>{t('moreLike')}</button><button className="pill" onClick={() => react(-3, true)}>{t('lessLike')}</button>
      {track.artist && <button className="pill" onClick={() => { const artist = normal(track.artist); usePreferences.setState({ blockedArtists: [...new Set([...blockedArtists, artist])] }); for (const item of usePlayer.getState().queue) if (normal(item.track.artist) === artist) player.remove(item.key); player.next(); }}>{t('blockArtist')}</button>}
      <button className="pill" onClick={() => react(-1, true)}>{t('skipTrack')}</button>
    </div>}
    <section className="music-section">{tracks.length ? <TrackRows tracks={tracks} onDetails={details} /> : pending || chart.isFetching ? <Skeleton /> : <Empty title={t('mixEmpty')} />}</section>
  </>;
}

export function Insights({ history }: { history: HistoryEntry[] }) {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'lifetime'>('week');
  const data = useMemo(() => {
    const threshold = period === 'lifetime' ? 0 : Date.now() - ({ day: 1, week: 7, month: 30 })[period] * 86_400_000;
    const rows = history.filter((item) => item.at >= threshold);
    const artists = new Map<string, number>();
    rows.forEach(({ track, seconds }) => { if (track.artist) artists.set(track.artist, (artists.get(track.artist) ?? 0) + seconds); });
    return { rows, artists: [...artists].sort((a, b) => b[1] - a[1]).slice(0, 7), time: rows.reduce((sum, item) => sum + item.seconds, 0) };
  }, [period, history]);
  return <><div className="page-heading"><h1>AlexFlow Insights</h1></div>
    <div className="actions">{(['day', 'week', 'month', 'lifetime'] as const).map((item) => <button className="pill" aria-pressed={period === item} key={item} onClick={() => setPeriod(item)}>{t(item)}</button>)}</div>
    <div className="stats">{[[t('listenTime'), Math.round(data.time / 60)], [t('listenedTracks'), new Set(data.rows.map(({ track }) => track.id)).size], [t('completed'), data.rows.filter((item) => item.complete).length]].map(([label, value]) =>
      <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
    <section className="music-section"><h2>{t('topArtists')}</h2>{data.artists.length ? <ol className="artists-chart">{data.artists.map(([name, seconds]) =>
      <li key={name}><span>{name}</span><progress aria-label={name} value={seconds} max={data.artists[0][1]} /><strong>{Math.round(seconds / 60)} min</strong></li>)}</ol> : <Empty title={t('emptyHistory')} />}</section>
  </>;
}
