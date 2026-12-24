import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, Heart, History, LibraryBig, ListMusic, LogIn, Plus, Search, Settings as SettingsIcon, Sparkles, X, ChartNoAxesColumn, WifiOff, Gamepad2, Radio } from 'lucide-react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Brand, Empty, IconButton, Modal, TrackDetails, playFrom } from './components';
import { EntityPage, Explore, Home, Insights, LibraryPage, MixPage, SearchPage, genres, mixTracks, useDiscovery } from './Pages';
import { NowPlaying, PlayerBar, Queue, cycleRepeat } from './PlayerUI';
import { Settings } from './Settings';
import { Entertainment } from './Entertainment';
import { Login } from './Login';
import { useAuth } from './auth';
import { createPlaylist, toggleFavorite, useLibrary } from './library';
import { saveSearch, usePreferences } from './preferences';
import { player, usePlayer } from './player';
import { useFederated } from './search';
import { mergeTracks, normal, safeUrl } from './domain';
import type { Track } from './domain';

const firstNav = [['/explore', 'explore', Compass], ['/mix', 'mix', Sparkles]] as const;
const entertainmentNav = [['/quizzes', 'quizzes', Gamepad2], ['/radio', 'alexfm', Radio]] as const;
const libraryNav = [['/library', 'library', LibraryBig], ['/favorites', 'favorites', Heart], ['/history', 'recent', History], ['/playlists', 'playlists', ListMusic], ['/insights', 'insights', ChartNoAxesColumn]] as const;
const mobileNav = [firstNav[0], firstNav[1], libraryNav[0], ...entertainmentNav] as const;

function TopBar({ searchRef }: { searchRef: React.RefObject<HTMLInputElement | null> }) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const current = location.pathname === '/search' ? params.get('q') ?? '' : '';
  const [input, setInput] = useState(current);
  const [suggestions, setSuggestions] = useState(false);
  const { searches } = usePreferences();
  const user = useAuth((state) => state.user);
  const parsedPhoto = safeUrl.safeParse(user?.photoURL);
  const photo = parsedPhoto.success ? parsedPhoto.data : undefined;
  const accountName = user?.displayName || user?.email || '';
  const initials = accountName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  useEffect(() => { setInput(current); }, [current]);
  const matches = suggestions ? searches.filter((item) => !input || normal(item).includes(normal(input))).slice(0, 5) : [];

  function go(value: string, record: boolean) {
    const query = value.trim().slice(0, 120);
    if (record) {
      if (query) saveSearch(query);
      setSuggestions(false);
    }
    const path = '/search' + (query ? '?q=' + encodeURIComponent(query) : '');
    if (location.pathname + location.search !== path) navigate(path, { replace: location.pathname === '/search' && !record });
  }
  return <header className="topbar"><div className="mobile-brand"><Brand /></div>
    <div className="history-controls"><IconButton label={t('back')} onClick={() => navigate(-1)}><ChevronLeft /></IconButton>
      <IconButton label={t('forward')} onClick={() => navigate(1)}><ChevronRight /></IconButton></div>
    <form className="global-search" role="search" onSubmit={(event) => { event.preventDefault(); go(input, true); }}>
      <button className="search-submit" type="submit" aria-label={t('search')}><Search size={20} /></button>
      <input ref={searchRef} maxLength={120} value={input} placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} onChange={(event) => {
        setInput(event.target.value);
        go(event.target.value, false);
      }} autoComplete="off" onFocus={() => setSuggestions(true)} onBlur={(event) => {
        if (!event.currentTarget.closest('form')?.contains(event.relatedTarget)) setSuggestions(false);
      }} onKeyDown={(event) => { if (event.key === 'Escape') setSuggestions(false); }} />
      {input ? <IconButton label={t('clear')} onClick={() => { setInput(''); go('', false); searchRef.current?.focus(); }}><X /></IconButton> : <kbd className="search-kbd">Ctrl K</kbd>}
      {matches.length > 0 && <ul className="suggestions">{matches.map((item) => <li key={item}><button type="button" onClick={() => go(item, true)}><History size={15} />{item}</button></li>)}</ul>}
    </form>
    <Link className={'top-account' + (user ? ' signed-in' : '')} to="/login" aria-label={user ? t('authProfile') + (accountName ? ': ' + accountName : '') : t('login')}>
      {user ? (photo ? <img src={photo} alt="" referrerPolicy="no-referrer" /> : <span aria-hidden="true">{initials || 'A'}</span>) : <><LogIn size={17} aria-hidden="true" /><span className="top-account-label">{t('login')}</span></>}
    </Link>
    <Link className="icon-button top-settings" to="/settings" aria-label={t('settings')}><SettingsIcon /></Link>
  </header>;
}

export default function App() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const entertainment = /^\/(quizzes|radio)(\/|$)/.test(location.pathname);
  const { favorites, playlists, history } = useLibrary();
  const { theme, language, feedback, blockedArtists, searches } = usePreferences();
  const { track, mix, queue } = usePlayer();
  const resume = usePreferences((state) => state.resume);
  const searchRef = useRef<HTMLInputElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [queueOpen, setQueueOpen] = useState(false);
  const [nowOpen, setNowOpen] = useState(false);
  const [details, setDetails] = useState<Track | null>(null);
  const [newPlaylist, setNewPlaylist] = useState(false);
  const [name, setName] = useState('');
  const [playlistTracks, setPlaylistTracks] = useState<Track[]>([]);
  const [toast, setToast] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const chart = useDiscovery('trending');
  const [mixCursor, setMixCursor] = useState(0);
  const related = favorites.find((item) => item.genre || item.artist)?.genre ?? favorites[0]?.artist ?? searches[0] ?? '';
  const mixTerm = mix && queue.length <= 3 ? (mixCursor === 0 && related ? related : genres[mixCursor % genres.length].query) : '';
  const refill = useFederated(mixTerm, {});
  const current = track ?? resume?.track;
  const favorite = Boolean(current && favorites.some((item) => item.id === current.id));

  useEffect(() => {
    if (!mix || queue.length > 3 || !mixTerm || refill.pending || !refill.attempted) return;
    const currentPlayer = usePlayer.getState();
    const excluded = [currentPlayer.track, ...currentPlayer.previous, ...currentPlayer.queue.map((item) => item.track)].flatMap((item) => item ? [item.id] : []);
    const next = mixTracks(mergeTracks(refill.tracks), favorites, history, excluded, feedback, blockedArtists).slice(0, 9);
    if (next.length > 0) next.forEach((item) => player.enqueue(item));
    else if (mixCursor < genres.length - 1) setMixCursor(mixCursor + 1);
  }, [mix, queue.length, mixTerm, mixCursor, refill.pending, refill.attempted, refill.tracks, favorites, history, feedback, blockedArtists]);

  useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)');
    const set = () => { document.documentElement.dataset.theme = theme === 'system' ? (system.matches ? 'dark' : 'light') : theme; };
    set();
    system.addEventListener('change', set);
    return () => system.removeEventListener('change', set);
  }, [theme]);

  useEffect(() => {
    const active = language === 'system' ? 'uk' : language;
    void i18n.changeLanguage(active);
    document.documentElement.lang = active;
  }, [language, i18n]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    const fail = () => setToast(t('storageError'));
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    window.addEventListener('alexflow-storage-error', fail);
    return () => {
      window.removeEventListener('online', update); window.removeEventListener('offline', update);
      window.removeEventListener('alexflow-storage-error', fail);
    };
  }, [t]);

  useEffect(() => { content.current?.scrollTo(0, 0); }, [location.pathname]);
  useEffect(() => {
    if (!entertainment) return;
    player.pause();
    setQueueOpen(false);
    setNowOpen(false);
  }, [entertainment]);
  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (key === 'escape' && !document.querySelector('dialog[open]')) setQueueOpen(false);
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented ||
          target?.closest('input, textarea, select, button, a, summary, [contenteditable]')) return;
      if (/^\/(quizzes|radio)(\/|$)/.test(window.location.pathname) || /^#\/(quizzes|radio)(\/|$)/.test(window.location.hash)) return;
      const state = usePlayer.getState();
      const prefs = usePreferences.getState();
      const actions: Record<string, () => void> = {
        ' ': player.toggle,
        arrowleft: () => player.seek(state.position - 5), arrowright: () => player.seek(state.position + 5),
        arrowup: () => usePreferences.setState({ volume: Math.min(1, prefs.volume + 0.05), muted: false }),
        arrowdown: () => usePreferences.setState({ volume: Math.max(0, prefs.volume - 0.05), muted: false }),
        m: () => usePreferences.setState({ muted: !prefs.muted }),
        s: () => usePlayer.setState({ shuffle: !state.shuffle }), r: cycleRepeat,
        f: () => { if (state.track) setNowOpen((open) => !open); }, q: () => setQueueOpen((open) => !open),
      };
      if (actions[key]) { event.preventDefault(); actions[key](); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const act = (operation: Promise<unknown>) => { void operation.then(() => setToast(t('done')), () => setToast(t('storageError'))); };
  const toggle = (target: Track) => act(toggleFavorite(target));
  const create = (tracks: Track[] = []) => { setName(''); setPlaylistTracks(tracks); setNewPlaylist(true); };
  const startMix = () => {
    setMixCursor(0);
    const tracks = mixTracks(chart.data ?? [], favorites, history, [], feedback, blockedArtists);
    if (tracks.length) playFrom(tracks, 0, true);
    else navigate('/mix');
  };

  const libraryProps = { favorites, history, playlists, details: setDetails, create: () => create(), act };
  const navLink = ([path, label, Icon]: readonly [string, string, typeof Compass]) =>
    <NavLink key={path} to={path} end={path === '/'} className="nav-link"><Icon size={19} aria-hidden="true" /><span>{t(label)}</span></NavLink>;

  return <div className={'app-shell' + (queueOpen ? ' with-queue' : '') + (entertainment ? ' entertainment-shell' : '')}>
    <a className="skip-link" href="#main">{t('skip')}</a>
    <aside className="sidebar"><Brand /><nav aria-label={t('navigation')}>
      <div className="side-group">{firstNav.map(navLink)}{entertainmentNav.map(navLink)}</div>
      <div className="side-group library-group"><div className="library-heading"><span>{t('mine')}</span><IconButton label={t('newPlaylist')} onClick={() => create()}><Plus /></IconButton></div>
        {libraryNav.map(navLink)}
      </div>
      {playlists.length > 0 && <div className="side-playlists">{playlists.slice(0, 8).map((item) => <NavLink key={item.id} to={'/playlist/' + item.id} className="nav-link"><ListMusic size={17} /><span>{item.title}</span></NavLink>)}</div>}
    </nav>
    <div className="side-bottom"><Brand subtitle /></div>
    </aside>
    <div className="center"><TopBar searchRef={searchRef} />
      <div className="scroll-pane" ref={content}><main id="main" tabIndex={-1}>
        {!online && <div className="offline" role="status"><WifiOff size={18} />{t('offline')}</div>}
        <Routes>
          <Route path="/" element={<Home details={setDetails} history={history} mix={startMix} />} />
          <Route path="/explore" element={<Explore details={setDetails} />} />
          <Route path="/search" element={<SearchPage details={setDetails} />} />
          <Route path="/mix" element={<MixPage details={setDetails} favorites={favorites} history={history} />} />
          <Route path="/quizzes" element={<Entertainment kind="quizzes" />} />
          <Route path="/quizzes/:mode" element={<Entertainment kind="quizzes" />} />
          <Route path="/radio" element={<Entertainment kind="radio" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/artist/:id" element={<EntityPage kind="artist" details={setDetails} />} />
          <Route path="/album/:id" element={<EntityPage kind="album" details={setDetails} />} />
          <Route path="/archive/:id" element={<EntityPage kind="archive" details={setDetails} />} />
          <Route path="/library" element={<LibraryPage mode="library" {...libraryProps} />} />
          <Route path="/favorites" element={<LibraryPage mode="favorites" {...libraryProps} />} />
          <Route path="/history" element={<LibraryPage mode="recent" {...libraryProps} />} />
          <Route path="/playlists" element={<LibraryPage mode="playlists" {...libraryProps} />} />
          <Route path="/playlist/:id" element={<LibraryPage mode="playlist" {...libraryProps} />} />
          <Route path="/insights" element={<Insights history={history} />} />
          <Route path="/settings" element={<Settings act={act} />} />
          <Route path="*" element={<Empty title={t('notFound')}><Link className="pill" to="/">{t('home')}</Link></Empty>} />
        </Routes>
      </main></div>
    </div>
    {queueOpen && <><button className="queue-scrim" aria-label={t('close')} onClick={() => setQueueOpen(false)} /><Queue close={() => setQueueOpen(false)} save={create} /></>}
    {!entertainment && <PlayerBar favorite={favorite} onFavorite={toggle} queue={queueOpen} onQueue={() => setQueueOpen(!queueOpen)} onNow={() => setNowOpen(true)} />}
    <nav className="mobile-nav" aria-label={t('navigation')}>{mobileNav.map(navLink)}</nav>
    {nowOpen && track && <NowPlaying close={() => setNowOpen(false)} favorite={favorite} onFavorite={toggle} openQueue={() => { setNowOpen(false); setQueueOpen(true); }} />}
    {details && <TrackDetails track={details} favorites={favorites} playlists={playlists} close={() => setDetails(null)} act={act} />}
    {newPlaylist && <Modal title={t('newPlaylist')} close={() => setNewPlaylist(false)}>
      <form onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) return;
        void createPlaylist(name, playlistTracks).then((id) => { setNewPlaylist(false); navigate('/playlist/' + id); }, () => setToast(t('storageError')));
      }}><label className="field">{t('playlistName')}<input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <button className="pill primary" type="submit" disabled={!name.trim()}>{t('create')}</button></form>
    </Modal>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>;
}
