import type { Album, Artist, LicenseInfo, MusicProvider, SearchQuery, Track, TrackSource } from './domain';
import { normal, safeUrl } from './domain';
import { endpoint, json } from './http';

type Row = Record<string, unknown>;
const row = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {};
const list = (value: unknown) => Array.isArray(value) ? value.map(row) : [];
const str = (value: unknown) => typeof value === 'string' && value.trim() ? value.trim() : undefined;
const identifier = (value: unknown) => str(value) ?? (typeof value === 'number' ? String(value) : undefined);
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
const url = (value: unknown) => safeUrl.safeParse(value).data;
const strip = (value: unknown) => str(value)?.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').trim() || undefined;
const year = (value: unknown) => number(Number(str(value)?.slice(0, 4)));
const segment = encodeURIComponent;
const TRACK_LIMIT = 24;
const audiusBase = 'https://api.audius.co/v1/';
const archiveBase = 'https://archive.org/';
const funkyHosts = [...new Set(['https://open.audio', ...(import.meta.env.VITE_FUNKWHALE_ORIGINS ?? '').split(',')])]
  .map((item) => url(item.trim())).filter((item): item is string => Boolean(item))
  .map((item) => new URL(item).origin);
const peerOrigin = url(import.meta.env.VITE_PEERTUBE_ORIGIN ?? '');
const gateway = import.meta.env.VITE_GATEWAY_URL?.replace(/\/$/, '') ?? '';

function ccLicense(value: unknown, label?: string, attribution?: string): LicenseInfo | undefined {
  const licenseUrl = url(str(value)?.replace(/^http:\/\//i, 'https://'));
  if (!licenseUrl || !/^https:\/\/creativecommons\.org\/(licenses\/(by(?:-nc)?(?:-sa|-nd)?)|publicdomain\/(zero|mark))\//i.test(licenseUrl)) return;
  const slug = new URL(licenseUrl).pathname.split('/').slice(2, 4).join(' ').toUpperCase();
  return { label: label ?? 'CC ' + slug, url: licenseUrl, attribution };
}

const track = (title: string | undefined, source: TrackSource, details: Omit<Track, 'id' | 'title' | 'sources'>): Track[] =>
  title ? [{ id: source.provider + ':' + source.id, title, sources: [source], ...details }] : [];

async function audius(path: string, params: Record<string, string | number>, signal?: AbortSignal) {
  return row(await json(endpoint(audiusBase + path, { ...params, app_name: 'AlexFlow' }), signal)).data;
}

function audiusTrack(item: Row) {
  const id = identifier(item.id);
  const permalink = str(item.permalink);
  const page = permalink?.startsWith('/') && !permalink.startsWith('//') ? url('https://audius.co' + permalink) : undefined;
  if (!id || !page || item.is_unlisted || item.is_delete || item.is_available === false) return [];
  const artist = row(item.user);
  const stream = item.is_streamable === true && !item.is_stream_gated ? endpoint(audiusBase + 'tracks/' + segment(id) + '/stream', { app_name: 'AlexFlow' }) : undefined;
  return track(str(item.title), { provider: 'audius', id, page, stream, webAudio: true, license: ccLicense(item.license) }, {
    artist: str(artist.name), artistId: identifier(artist.id),
    artwork: url(row(item.artwork)['480x480']) ?? url(row(item.artwork)['150x150']),
    duration: number(item.duration), genre: str(item.genre), year: year(item.release_date),
    popularity: number(item.play_count), isrc: str(item.isrc), albumId: identifier(row(item.album_backlink).playlist_id),
    album: str(row(item.album_backlink).playlist_name),
  });
}

function audiusArtist(item: Row): Artist[] {
  const id = identifier(item.id);
  const name = str(item.name);
  const handle = str(item.handle);
  return id && name ? [{ id, name, description: str(item.bio), artwork: url(row(item.profile_picture)['480x480']), page: handle ? 'https://audius.co/' + segment(handle) : undefined }] : [];
}

function audiusAlbum(item: Row): Album[] {
  const id = identifier(item.id);
  const title = str(item.playlist_name);
  const permalink = str(item.permalink);
  return id && title && !item.is_private ? [{
    id, title, artist: str(row(item.user).name), description: str(item.description),
    artwork: url(row(item.artwork)['480x480']) ?? url(row(item.artwork)['150x150']),
    page: permalink?.startsWith('/') ? url('https://audius.co' + permalink) : undefined,
  }] : [];
}

export async function discovery(mode: 'trending' | 'latest', signal?: AbortSignal) {
  return list(await audius('tracks/' + mode, { limit: 20 }, signal)).flatMap(audiusTrack);
}

export async function audiusEntities(kind: 'artist' | 'album' | 'playlist', query: string, signal?: AbortSignal) {
  const data = list(await audius((kind === 'artist' ? 'users' : 'playlists') + '/search', { query, limit: 20 }, signal));
  if (kind === 'artist') return data.flatMap(audiusArtist);
  return data.filter((item) => Boolean(item.is_album) === (kind === 'album')).flatMap(audiusAlbum);
}

export async function audiusDetails(kind: 'artist' | 'release', id: string, signal?: AbortSignal) {
  if (kind === 'artist') {
    const [profile, tracks, albums] = await Promise.all([
      audius('users/' + segment(id), {}, signal),
      audius('users/' + segment(id) + '/tracks', { limit: 40 }, signal),
      audius('users/' + segment(id) + '/albums', { limit: 24 }, signal).catch(() => []),
    ]);
    return { artist: audiusArtist(row(profile))[0], tracks: list(tracks).flatMap(audiusTrack), albums: list(albums).flatMap(audiusAlbum) };
  }
  const data = list(await audius('playlists/' + segment(id), {}, signal));
  const entries = list(await audius('playlists/' + segment(id) + '/tracks', { limit: 50 }, signal));
  return { album: data.flatMap(audiusAlbum)[0], tracks: entries.flatMap(audiusTrack), albums: [] };
}

async function searchCc({ text, page }: SearchQuery, signal?: AbortSignal) {
  const items = list(await json(endpoint(gateway + '/api/ccmixter', { q: text, page }), signal));
  const tracks = items.flatMap((item) => {
    const id = identifier(item.upload_id), page = url(item.file_page_url);
    const artist = str(item.user_real_name) ?? str(item.user_name);
    const license = ccLicense(item.license_url, str(item.license_name), artist);
    if (!id || !page || !license) return [];
    const file = list(item.files).find((entry) => str(row(entry.file_format_info).mime_type) === 'audio/mpeg');
    const format = row(file?.file_format_info);
    const parts = str(format.ps)?.split(':').map(Number);
    const duration = parts?.reduce((seconds, part) => seconds * 60 + part, 0);
    return track(str(item.upload_name), { provider: 'ccmixter', id, page, stream: url(file?.download_url), mime: 'audio/mpeg', license }, { artist, duration: number(duration) });
  });
  return { tracks, more: items.length === TRACK_LIMIT && page < 20 };
}

type ArchiveProvider = 'archive' | 'fma' | 'musopen' | 'livemusic' | 'communitymusic' | 'ia_classical' | 'great78';

export async function archiveAlbum(id: string, signal?: AbortSignal, provider: ArchiveProvider = 'archive'): Promise<Album> {
  const info = row(await json(archiveBase + 'metadata/' + segment(id), signal));
  const meta = row(info.metadata);
  const page = archiveBase + 'details/' + segment(id);
  const title = str(meta.title) ?? id;
  const artist = str(meta.artist) ?? str(meta.creator);
  const artwork = archiveBase + 'services/img/' + segment(id);
  const license = ccLicense(Array.isArray(meta.licenseurl) ? meta.licenseurl[0] : meta.licenseurl, undefined, artist);
  const tracks: Track[] = [];
  if (!license || meta.mediatype !== 'audio' || (meta['access-restricted-item'] === 'true' || meta['access-restricted-item'] === true)) return { id, title, artist, artwork, page, tracks };
  const files = list(info.files);
  const audioFiles = files.filter((file) => /\.(mp3|ogg|opus|flac|wav|m4a)$/i.test(str(file.name) ?? '') && file.private !== 'true' && file.private !== true);
  const selected = new Map<string, Row>();
  for (const file of audioFiles) {
    const name = str(file.name);
    if (!name) continue;
    const key = normal((str(file.original) ?? name).replace(/\.[^.]+$/, ''));
    if (!selected.has(key) || name.toLowerCase().endsWith('.mp3')) selected.set(key, file);
  }
  for (const file of selected.values()) {
    const name = str(file.name);
    const title = str(file.title) ?? name?.replace(/\.[^.]+$/, '').replaceAll('_', ' ');
    if (!name) continue;
    const sourceId = id + '/' + name;
    tracks.push(...track(title, {
      provider, id: sourceId, page, license, webAudio: true,
      stream: archiveBase + 'download/' + segment(id) + '/' + name.split('/').map(segment).join('/'),
    }, { artist: str(file.artist) ?? str(file.creator) ?? artist, album: str(file.album) ?? str(meta.album), albumId: id, duration: number(Number(file.length)), artwork, year: year(meta.date) }));
  }
  return { id, title, artist, artwork, page, tracks, description: strip(meta.description) };
}

async function searchArchive({ text, page }: SearchQuery, signal?: AbortSignal, provider: ArchiveProvider = 'archive') {
  const safe = text.replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ').trim().replace(/\s+/g, ' ');
  if (!safe) return { tracks: [], more: false };
  const scopes: Record<ArchiveProvider, string> = {
    archive: '(collection:netlabels OR collection:78rpm OR collection:audio_music)',
    fma: 'collection:freemusicarchive',
    musopen: '(collection:musopen OR creator:musopen OR identifier:Musopen*)',
    livemusic: 'collection:etree',
    communitymusic: 'collection:opensource_audio AND (subject:music OR subject:jazz OR subject:rock OR subject:electronic OR subject:classical OR subject:folk)',
    ia_classical: '(collection:classical_music OR (collection:audio_music AND subject:classical))',
    great78: '(collection:georgeblood OR collection:78rpm)',
  };
  const scope = scopes[provider];
  const browseQueries: Partial<Record<ArchiveProvider, string>> = {
    fma: 'free music archive', musopen: 'musopen', livemusic: 'live music archive',
    communitymusic: 'community music', ia_classical: 'internet archive classical', great78: 'great 78 project',
  };
  const browse = browseQueries[provider] === normal(safe);
  const data = row(row(await json(endpoint(archiveBase + 'advancedsearch.php', {
    q: 'mediatype:audio AND ' + scope + ' AND licenseurl:*' + (browse ? '' : ' AND "' + safe + '"'),
    'fl[]': 'identifier', rows: 10, page, output: 'json',
  }), signal)).response);
  const docs = list(data.docs);
  const results = await Promise.allSettled(docs.flatMap((item) => {
    const id = str(item.identifier);
    return id ? [archiveAlbum(id, signal, provider)] : [];
  }));
  const tracks = results.flatMap((item) => item.status === 'fulfilled' ? (item.value.tracks ?? []).slice(0, TRACK_LIMIT) : []);
  return { tracks, more: docs.length === 10 && (number(data.numFound) ?? 0) > page * 10 };
}

async function searchOpenverse({ text, page }: SearchQuery, signal?: AbortSignal) {
  const data = row(await json(endpoint('https://api.openverse.org/v1/audio/', { q: text, page, page_size: TRACK_LIMIT, category: 'music' }), signal));
  const tracks = list(data.results).flatMap((item) => {
    const id = str(item.id), page = url(item.foreign_landing_url);
    const artist = str(item.creator);
    const license = ccLicense(item.license_url, undefined, strip(item.attribution) ?? artist);
    if (!id || !page || !license || (item.category && item.category !== 'music')) return [];
    const stream = url(item.url);
    return track(str(item.title), { provider: 'openverse', id, page, license, stream: stream && /\.(mp3|ogg|opus|flac|wav|m4a)([?#]|$)/i.test(stream) ? stream : undefined, origin: str(item.provider) }, {
      artist, duration: number(Number(item.duration) / 1000), artwork: url(item.thumbnail),
    });
  });
  return { tracks, more: page < (number(data.page_count) ?? 0) };
}

async function searchCommons({ text, page }: SearchQuery, signal?: AbortSignal) {
  const query = text.replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ').trim();
  if (!query) return { tracks: [], more: false };
  const data = row(await json(endpoint('https://commons.wikimedia.org/w/api.php', {
    action: 'query', generator: 'search', gsrnamespace: 6, gsrlimit: TRACK_LIMIT, gsroffset: (page - 1) * TRACK_LIMIT,
    gsrsearch: query + ' filetype:audio', prop: 'imageinfo', iiprop: 'url|mime|extmetadata', format: 'json', origin: '*',
  }), signal));
  const tracks = Object.values(row(row(data.query).pages)).map(row).sort((a, b) => Number(a.index) - Number(b.index)).flatMap((item) => {
    const id = identifier(item.pageid);
    const image = list(item.imageinfo)[0] ?? {};
    const meta = row(image.extmetadata);
    const value = (key: string) => row(meta[key]).value;
    const page = url(image.descriptionurl), stream = url(image.url);
    const evidence = [value('Categories'), value('ImageDescription'), value('ObjectName')].map(strip).join(' ');
    const artist = strip(value('Artist'));
    const license = ccLicense(value('LicenseUrl'), strip(value('LicenseShortName')), artist);
    if (!id || !page || !stream || !license || !/^(audio\/|application\/ogg$)/.test(str(image.mime) ?? '') ||
        !/\b(music|song|jazz|orchestr|piano|sonata|symphon|concerto|violin|guitar|band|opera|nocturne|prelude|etude|waltz|quartet|suite|fugue|overture|aria|cello|flute|organ|harp|acoustic|folk|blues|ambient|electronic|synth|baroque|classical)/i.test(evidence) ||
        /speech|interview|pronunciation|sound effects|podcast/i.test(evidence)) return [];
    return track(strip(value('ObjectName')) ?? str(item.title)?.replace(/^File:/, '').replace(/\.[^.]+$/, ''), {
      provider: 'commons', id, page, stream, license, webAudio: true, mime: str(image.mime),
    }, { artist });
  });
  return { tracks, more: Boolean(data.continue) };
}

async function searchFunkwhale({ text, page }: SearchQuery, signal?: AbortSignal) {
  const results = await Promise.allSettled(funkyHosts.map(async (host) => {
    const data = row(await json(endpoint(host + '/api/v2/tracks/', { q: text, page, page_size: TRACK_LIMIT }), signal));
    const tracks = list(data.results).flatMap((item) => {
      const id = identifier(item.id);
      const page = id ? host + '/library/tracks/' + segment(id) : undefined;
      const artist = list(item.artist_credit).map((credit) => str(credit.credit)).filter(Boolean).join(', ') || undefined;
      if (!id || !page || item.content_category !== 'music') return [];
      const upload = list(item.uploads).find((file) => str(file.mimetype)?.startsWith('audio/'));
      const relative = str(upload?.listen_url);
      const slug = str(item.license);
      const match = /^(cc-(by(?:-nc)?(?:-sa|-nd)?)|cc0)-(\d+\.\d+)$/.exec(slug ?? '');
      const licenseUrl = match ? (match[1] === 'cc0' ? 'https://creativecommons.org/publicdomain/zero/' + match[3] + '/' : 'https://creativecommons.org/licenses/' + match[2] + '/' + match[3] + '/') : undefined;
      const license = ccLicense(row(item.license).url ?? licenseUrl ?? item.license, str(row(item.license).name), artist);
      const stream = item.is_playable === true && license && relative?.startsWith('/api/v2/listen/') ? host + relative : undefined;
      return track(str(item.title), { provider: 'funkwhale', id: new URL(host).host + ':' + id, page, stream, license, mime: str(upload?.mimetype), origin: host }, {
        artist, album: str(row(item.album).title), duration: number(upload?.duration), artwork: url(row(item.cover).original),
      });
    });
    return { tracks, more: Boolean(data.next) };
  }));
  const successful = results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);
  if (!successful.length && results[0]?.status === 'rejected') throw results[0].reason;
  return { tracks: successful.flatMap((result) => result.tracks), more: successful.some((result) => result.more) };
}

async function searchPeer({ text, page }: SearchQuery, signal?: AbortSignal) {
  if (!peerOrigin) return { tracks: [], more: false };
  const host = new URL(peerOrigin).origin;
  const { data, total } = row(await json(endpoint(host + '/api/v1/search/videos', { search: text, categoryOneOf: 1, count: 6, start: (page - 1) * 6 }), signal));
  const items = list(data);
  const resolved = await Promise.allSettled(items.flatMap((item) => {
    const uuid = identifier(item.uuid);
    return uuid && row(item.privacy).id === 1 && typeof row(item.licence).id === 'number' ?
      [json(host + '/api/v1/videos/' + segment(uuid), signal).then(row)] : [];
  }));
  const tracks = resolved.flatMap((result) => {
    if (result.status !== 'fulfilled') return [];
    const item = result.value;
    const id = identifier(item.uuid), page = url(item.url);
    const file = list(item.files).find((file) => row(file.resolution).id === 0 && /\.(mp3|ogg|opus|flac|wav|m4a)([?#]|$)/i.test(str(file.fileUrl) ?? ''));
    const stream = url(file?.fileUrl);
    const artist = str(row(item.account).displayName);
    const code: Record<number, string> = { 1: 'by', 2: 'by-sa', 3: 'by-nd', 4: 'by-nc', 5: 'by-nc-sa', 6: 'by-nc-nd' };
    const licenseId = Number(row(item.licence).id);
    const license = ccLicense(licenseId === 7 ? 'https://creativecommons.org/publicdomain/mark/1.0/' : code[licenseId] ? 'https://creativecommons.org/licenses/' + code[licenseId] + '/4.0/' : null, str(row(item.licence).label), artist);
    if (!id || !page || !stream || !license) return [];
    return track(str(item.name), { provider: 'peertube', id, page, stream, license, origin: host }, { artist, duration: number(item.duration) });
  });
  return { tracks, more: Number(total) > page * 6 };
}

const sunoRoot = 'https://huggingface.co/datasets/Kukedlc/suno-ai-music-dataset';
async function searchSuno({ text, page }: SearchQuery, signal?: AbortSignal) {
  const data = row(await json(endpoint(gateway + '/api/suno-catalog', { q: text, page }), signal));
  const tracks = list(data.tracks).flatMap((item) => {
    const id = str(item.id), title = str(item.title);
    if (!id || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) || !title) return [];
    const artist = 'Kukito (Kukedlc) · Suno AI';
    return track(title, { provider: 'suno', id, page: sunoRoot, stream: sunoRoot + '/resolve/main/audio/' + id + '.mp3',
      license: { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/', attribution: artist }, mime: 'audio/mpeg', origin: 'Hugging Face · AI-generated' },
      { artist, duration: number(item.duration), genre: str(item.genre), year: year(item.createdAt), artwork: url(item.artwork) });
  });
  return { tracks, more: data.more === true };
}

const classicAliases: Record<string, string> = {
  'бах':'bach','бетховен':'beethoven','моцарт':'mozart','шопен':'chopin','чайковский':'tchaikovsky',
  'вивальди':'vivaldi','шуберт':'schubert','дебюсси':'debussy','лист':'liszt','рахманинов':'rachmaninoff',
  'гендель':'handel','брамс':'brahms','шуман':'schumann','мендельсон':'mendelssohn','григ':'grieg',
  'дворжак':'dvorak','сати':'satie','grieg':'grieg','гріг':'grieg',
  'bach':'bach','beethoven':'beethoven','mozart':'mozart','chopin':'chopin','tchaikovsky':'tchaikovsky',
  'vivaldi':'vivaldi','schubert':'schubert','debussy':'debussy','liszt':'liszt','rachmaninoff':'rachmaninoff',
  'handel':'handel','brahms':'brahms','schumann':'schumann','mendelssohn':'mendelssohn',
  'баха':'bach','бахом':'bach','чайковський':'tchaikovsky','вівальді':'vivaldi',
  'рахманінов':'rachmaninoff','генделя':'handel','дебюссі':'debussy',
  'ліст':'liszt','шопена':'chopin','моцарта':'mozart','бетховена':'beethoven',
};
async function searchClassical({ text, page }: SearchQuery, signal?: AbortSignal) {
  const data = list(await json(import.meta.env.BASE_URL + 'quiz-game/classical.json', signal));
  const query = normal(text);
  const browse = ['classical','classical essentials','классика','класика','classique','klassik','clasica'].includes(query);
  const found = data.flatMap((item) => {
    const id = str(item.id), title = str(item.title), composer = str(item.composer), artist = str(item.artist);
    const stream = url(item.audio), sourcePage = url(item.sourceUrl), label = str(item.license);
    if (!id || !title || !composer || !stream || !sourcePage || !label || !['CC0 1.0','Public Domain Mark 1.0','Общественное достояние'].includes(label)) return [];
    const words = normal(composer).split(' ');
    const haystack = normal([title, composer, artist, ...words.map((word) => classicAliases[word] ?? '')].join(' '));
    if (!browse && !query.split(' ').every((part) => haystack.includes(part))) return [];
    return track(title, { provider: 'classical', id, page: sourcePage, stream,
      license: { label, url: label === 'CC0 1.0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : 'https://creativecommons.org/publicdomain/mark/1.0/', attribution: artist ?? composer }, origin: 'Wikimedia Commons · classical selection' },
      { artist: artist ? composer + ' · ' + artist : composer, genre: 'classical' });
  });
  return { tracks: found.slice((page - 1) * TRACK_LIMIT, page * TRACK_LIMIT), more: found.length > page * TRACK_LIMIT };
}

async function searchExtra(provider: 'incompetech' | 'jukebox' | 'hiphoparchive' | 'freepd', { text, page }: SearchQuery, signal?: AbortSignal) {
  const data = row(await json(endpoint(gateway + '/api/open-music', { source: provider, q: text, page }), signal));
  const tracks = list(data.tracks).flatMap((item) => {
    const id = str(item.id), title = str(item.title), page = url(item.page), stream = url(item.stream);
    const artist = str(item.artist), label = str(item.license);
    const license = label && ccLicense(item.licenseUrl, label, artist);
    if (!id || !title || !page || !stream || !license) return [];
    return track(title, { provider, id, page, stream, license, mime: 'audio/mpeg' },
      { artist, duration: number(item.duration), genre: str(item.genre), artwork: url(item.artwork), year: number(item.year), isrc: str(item.isrc) });
  });
  return { tracks, more: data.more === true };
}

export const providers: MusicProvider[] = [
  { id: 'audius', name: 'Audius', capabilities: { audio: 'full', search: true, trending: true, latest: true, artists: true, albums: true, playlists: true }, note: 'audiusNote',
    async search({ text, page }, signal) {
      const data = list(await audius('tracks/search', { query: text, limit: TRACK_LIMIT, offset: (page - 1) * TRACK_LIMIT }, signal));
      return { tracks: data.flatMap(audiusTrack), more: data.length === TRACK_LIMIT };
    } },
  { id: 'ccmixter', name: 'ccMixter', capabilities: { audio: 'full', search: true }, search: searchCc, note: 'ccNote' },
  { id: 'archive', name: 'Internet Archive', capabilities: { audio: 'full', search: true }, search: searchArchive, note: 'archiveNote' },
  { id: 'openverse', name: 'Openverse', capabilities: { audio: 'conditional', search: true }, search: searchOpenverse, note: 'openNote' },
  { id: 'commons', name: 'Wikimedia Commons', capabilities: { audio: 'full', search: true }, search: searchCommons, note: 'commonsNote' },
  { id: 'funkwhale', name: 'Funkwhale', capabilities: { audio: 'conditional', search: true }, search: searchFunkwhale, note: 'funkNote' },
  { id: 'peertube', name: 'PeerTube', capabilities: { audio: peerOrigin ? 'conditional' : 'none', search: Boolean(peerOrigin) }, search: searchPeer, note: 'peerNote' },
  { id: 'suno', name: 'Suno AI Archive', capabilities: { audio: 'full', search: true }, search: searchSuno, note: 'sunoNote' },
  { id: 'fma', name: 'Free Music Archive', capabilities: { audio: 'full', search: true }, search: (query, signal) => searchArchive(query, signal, 'fma'), note: 'fmaNote' },
  { id: 'musopen', name: 'Musopen', capabilities: { audio: 'full', search: true }, search: (query, signal) => searchArchive(query, signal, 'musopen'), note: 'musopenNote' },
  { id: 'classical', name: 'Classical Essentials', capabilities: { audio: 'full', search: true }, search: searchClassical, note: 'classicalNote' },
  { id: 'incompetech', name: 'Incompetech', capabilities: { audio: 'full', search: true }, search: (q, signal) => searchExtra('incompetech', q, signal), note: 'incompetechNote' },
  { id: 'jukebox', name: 'National Jukebox', capabilities: { audio: 'full', search: true }, search: (q, signal) => searchExtra('jukebox', q, signal), note: 'jukeboxNote' },
  { id: 'hiphoparchive', name: 'FMA Hip-Hop Archive', capabilities: { audio: 'full', search: true }, search: (q, signal) => searchExtra('hiphoparchive', q, signal), note: 'hiphoparchiveNote' },
  { id: 'livemusic', name: 'Live Music Archive', capabilities: { audio: 'full', search: true }, search: (q, signal) => searchArchive(q, signal, 'livemusic'), note: 'livemusicNote' },
  { id: 'communitymusic', name: 'Community Music', capabilities: { audio: 'full', search: true }, search: (q, signal) => searchArchive(q, signal, 'communitymusic'), note: 'communitymusicNote' },
  { id: 'freepd', name: 'FreePD', capabilities: { audio: 'full', search: true }, search: (q, signal) => searchExtra('freepd', q, signal), note: 'freepdNote' },
  { id: 'ia_classical', name: 'Internet Archive Classical', capabilities: { audio: 'full', search: true }, search: (q, signal) => searchArchive(q, signal, 'ia_classical'), note: 'iaClassicalNote' },
  { id: 'great78', name: 'Great 78 Project', capabilities: { audio: 'full', search: true }, search: (q, signal) => searchArchive(q, signal, 'great78'), note: 'great78Note' },
  { id: 'youtube', name: 'YouTube Music', capabilities: { audio: 'none', search: false, external: true }, externalUrl: (query) => endpoint('https://music.youtube.com/search', { q: query }), note: 'youtubeNote' },
];

export const providerRegistry = new Map(providers.map((provider) => [provider.id, provider]));
