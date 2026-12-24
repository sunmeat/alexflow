import { z } from 'zod';

export const providerIds = ['audius', 'ccmixter', 'archive', 'openverse', 'commons', 'funkwhale', 'peertube', 'suno', 'fma', 'musopen', 'classical', 'incompetech', 'jukebox', 'hiphoparchive', 'livemusic', 'communitymusic', 'freepd', 'ia_classical', 'great78', 'youtube'] as const;
export type ProviderId = typeof providerIds[number];
export const safeUrl = z.string().refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
});

const licenseSchema = z.object({ label: z.string(), url: safeUrl.optional(), attribution: z.string().optional() });
const sourceSchema = z.object({
  provider: z.enum(providerIds), id: z.string(), page: safeUrl, stream: safeUrl.optional(),
  license: licenseSchema.optional(), webAudio: z.boolean().optional(), mime: z.string().optional(),
  origin: z.string().optional(),
});
export const trackSchema = z.object({
  id: z.string(), title: z.string().min(1), artist: z.string().optional(), artistId: z.string().optional(),
  artwork: safeUrl.optional(), duration: z.number().positive().optional(), genre: z.string().optional(),
  year: z.number().optional(), popularity: z.number().optional(), isrc: z.string().optional(),
  album: z.string().optional(), albumId: z.string().optional(), sources: z.array(sourceSchema).min(1),
});
export type Track = z.infer<typeof trackSchema>;
export type TrackSource = z.infer<typeof sourceSchema>;
export type LicenseInfo = z.infer<typeof licenseSchema>;
export interface Artist { id: string; name: string; artwork?: string; description?: string; page?: string; tracks?: Track[] }
export interface Album { id: string; title: string; artist?: string; artwork?: string; description?: string; page?: string; tracks?: Track[] }
export interface ProviderSearchResult { tracks: Track[]; more: boolean }
export interface SearchQuery { text: string; page: number }
export interface ProviderCapabilities { audio: 'full' | 'conditional' | 'none'; search: boolean; external?: boolean; trending?: boolean; latest?: boolean; artists?: boolean; albums?: boolean; playlists?: boolean }
export interface MusicProvider {
  id: ProviderId;
  name: string;
  capabilities: ProviderCapabilities;
  note: string;
  search?: (query: SearchQuery, signal?: AbortSignal) => Promise<ProviderSearchResult>;
  externalUrl?: (query: string) => string;
}
export type ProviderStatus = 'loading' | 'ready' | 'authentication' | 'rate-limited' | 'unavailable' | 'disabled' | 'external';
export const playable = (track: Track) => track.sources.some((source) => Boolean(source.stream));
export const normal = (value = '') => value.normalize('NFKD').toLocaleLowerCase().replace(/\p{M}+/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const formatTime = (seconds = 0) => {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
};

function sameRecording(a: Track, b: Track) {
  if (a.sources.some((left) => b.sources.some((right) =>
    (left.provider === right.provider && left.id === right.id) ||
    (left.stream && left.stream === right.stream)))) return true;
  if (a.isrc && b.isrc) return a.isrc.toUpperCase() === b.isrc.toUpperCase();
  return Boolean(a.artist && b.artist && normal(a.artist) === normal(b.artist) &&
    normal(a.title) === normal(b.title) && a.duration && b.duration &&
    Math.abs(a.duration - b.duration) <= 3);
}

export function mergeTracks(tracks: Track[], query = '') {
  const results: Track[] = [];
  for (const track of tracks) {
    const existing = results.find((candidate) => sameRecording(candidate, track));
    if (!existing) {
      results.push({ ...track, sources: [...track.sources] });
      continue;
    }
    const sources = track.sources.filter((source) => !existing.sources.some((item) => item.provider === source.provider && item.id === source.id));
    existing.sources.push(...sources);
    existing.artwork ??= track.artwork;
    existing.duration ??= track.duration;
  }
  const term = normal(query);
  const score = (track: Track) => Number(playable(track)) * 100 +
    (term && normal(track.title) === term ? 40 : 0) +
    (term && normal(track.artist).includes(term) ? 20 : 0) +
    (term && normal(track.title).includes(term) ? 16 : 0) +
    Math.min(10, Math.log10(1 + (track.popularity ?? 0)));
  return results.sort((left, right) => score(right) - score(left));
}
