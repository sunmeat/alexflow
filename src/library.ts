import Dexie from 'dexie';
import type { Table } from 'dexie';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { safeUrl, trackSchema } from './domain';
import type { Track } from './domain';

const playlistSchema = z.object({ id: z.string(), title: z.string().trim().min(1).max(80), tracks: z.array(trackSchema), created: z.number(), description: z.string().max(500).optional(), artwork: safeUrl.optional() });
const entrySchema = z.object({ id: z.string(), track: trackSchema, seconds: z.number().min(0), at: z.number(), complete: z.boolean() });
export type Playlist = z.infer<typeof playlistSchema>;
export type HistoryEntry = z.infer<typeof entrySchema>;

class Library extends Dexie {
  favorites!: Table<Track, string>;
  playlists!: Table<Playlist, string>;
  history!: Table<HistoryEntry, string>;

  constructor() {
    super('alexflow-library');
    this.version(1).stores({ favorites: 'id', playlists: 'id,created', history: 'id,at' });
  }
}

export const library = new Library();

export function useLibrary() {
  const [data, setData] = useState<{ favorites: Track[]; playlists: Playlist[]; history: HistoryEntry[] }>({ favorites: [], playlists: [], history: [] });
  useEffect(() => {
    const subscription = Dexie.liveQuery(async () => {
      const [favorites, playlists, history] = await Promise.all([
        library.favorites.toArray(), library.playlists.orderBy('created').reverse().toArray(), library.history.orderBy('at').reverse().toArray(),
      ]);
      return { favorites, playlists, history };
    }).subscribe({ next: setData, error: () => window.dispatchEvent(new Event('alexflow-storage-error')) });
    return () => subscription.unsubscribe();
  }, []);
  return data;
}

export async function toggleFavorite(track: Track) {
  await library.transaction('rw', library.favorites, async () => {
    if (await library.favorites.get(track.id)) await library.favorites.delete(track.id);
    else await library.favorites.put(track);
  });
}

export async function createPlaylist(title: string, tracks: Track[] = []) {
  const playlist = playlistSchema.parse({ title, id: crypto.randomUUID(), tracks, created: Date.now() });
  await library.playlists.add(playlist);
  return playlist.id;
}

export async function addToPlaylist(id: string, track: Track) {
  await library.transaction('rw', library.playlists, async () => {
    const item = await library.playlists.get(id);
    if (item && !item.tracks.some((entry) => entry.id === track.id)) await library.playlists.put({ ...item, tracks: [...item.tracks, track] });
  });
}

export async function removeFromPlaylist(id: string, trackId: string) {
  await library.transaction('rw', library.playlists, async () => {
    const item = await library.playlists.get(id);
    if (item) await library.playlists.put({ ...item, tracks: item.tracks.filter((track) => track.id !== trackId) });
  });
}

const backup = z.object({ version: z.literal(1), favorites: z.array(trackSchema), playlists: z.array(playlistSchema), history: z.array(entrySchema) });
export async function exportLibrary() {
  const [favorites, playlists, history] = await Promise.all([library.favorites.toArray(), library.playlists.toArray(), library.history.toArray()]);
  const blob = new Blob([JSON.stringify({ version: 1, favorites, playlists, history }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'alexflow-library.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function importLibrary(file: File) {
  if (file.size > 10_000_000) throw new Error('Backup too large');
  const data = backup.parse(JSON.parse(await file.text()));
  await library.transaction('rw', [library.favorites, library.playlists, library.history], async () => {
    await library.favorites.bulkPut(data.favorites);
    await library.playlists.bulkPut(data.playlists);
    await library.history.bulkPut(data.history);
  });
}

export async function clearLibrary() {
  await library.transaction('rw', [library.favorites, library.playlists, library.history], async () => {
    await Promise.all([library.favorites.clear(), library.playlists.clear(), library.history.clear()]);
  });
}

export interface LibrarySnapshot {
  favorites: Track[];
  playlists: Playlist[];
}

// Merge a cloud snapshot into the local Dexie library without removing local-only items.
// The local database stays authoritative for offline use; callers may upload the result.
export async function mergeLibrarySnapshot(remote: unknown): Promise<LibrarySnapshot> {
  const snapshot = remote && typeof remote === 'object' ? remote as Record<string, unknown> : {};
  const remoteFavorites = z.array(trackSchema).safeParse(snapshot.favorites);
  const remotePlaylists = z.array(playlistSchema).safeParse(snapshot.playlists);
  const [localFavorites, localPlaylists] = await Promise.all([library.favorites.toArray(), library.playlists.toArray()]);
  const favorites = new Map(localFavorites.map((track) => [track.id, track]));
  for (const track of remoteFavorites.success ? remoteFavorites.data : []) if (!favorites.has(track.id)) favorites.set(track.id, track);
  const playlists = new Map(localPlaylists.map((playlist) => [playlist.id, playlist]));
  for (const playlist of remotePlaylists.success ? remotePlaylists.data : []) {
    const existing = playlists.get(playlist.id);
    if (!existing) {
      playlists.set(playlist.id, playlist);
      continue;
    }
    const tracks = new Map(existing.tracks.map((track) => [track.id, track]));
    for (const track of playlist.tracks) if (!tracks.has(track.id)) tracks.set(track.id, track);
    playlists.set(playlist.id, { ...existing, tracks: [...tracks.values()] });
  }
  const merged = { favorites: [...favorites.values()], playlists: [...playlists.values()] };
  await library.transaction('rw', library.favorites, library.playlists, async () => {
    await library.favorites.bulkPut(merged.favorites);
    await library.playlists.bulkPut(merged.playlists);
  });
  return merged;
}
