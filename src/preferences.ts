import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ProviderId, Track } from './domain';
import type { Language } from './locales';

export interface Preferences {
  theme: 'dark' | 'light' | 'system';
  language: Language | 'system';
  disabled: ProviderId[];
  priority: ProviderId[];
  searches: string[];
  artists: string[];
  albums: string[];
  blockedArtists: string[];
  feedback: Record<string, number>;
  volume: number;
  muted: boolean;
  analysis: boolean;
  equalizer: number[];
  preamp: number;
  visualizer: 'bars' | 'wave' | 'circle' | 'pulse';
  autoplay: boolean;
  resume: { track: Track; position: number } | null;
}
export const defaults: Preferences = {
  theme: 'dark', language: 'ru', disabled: [], priority: ['audius', 'archive', 'ccmixter', 'commons', 'funkwhale', 'openverse', 'peertube', 'suno', 'fma', 'musopen', 'classical', 'incompetech', 'jukebox', 'hiphoparchive', 'livemusic', 'communitymusic', 'freepd', 'ia_classical', 'great78'],
  searches: [], artists: [], albums: [], blockedArtists: [], feedback: {}, volume: 0.75, muted: false, analysis: false,
  equalizer: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], preamp: 0, visualizer: 'bars', autoplay: true, resume: null,
};

export const usePreferences = create<Preferences>()(persist(() => defaults, { name: 'alexflow-preferences', version: 4, migrate: (stored) => { const prefs = stored as Partial<Preferences> | undefined; return { ...defaults, ...prefs, priority: [...new Set([...(prefs?.priority ?? []), ...defaults.priority])] }; } }));
export function saveSearch(text: string) {
  const searches = usePreferences.getState().searches.filter((item) => item.toLowerCase() !== text.toLowerCase());
  usePreferences.setState({ searches: [text, ...searches].slice(0, 10) });
}

export function moveItem<T>(items: T[], index: number, offset: number) {
  const target = index + offset;
  if (target < 0 || target >= items.length || index < 0 || index >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
