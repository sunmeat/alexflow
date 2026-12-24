import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { formatTime, mergeTracks, normal, playable, safeUrl, trackSchema } from '../src/domain';
import type { Track } from '../src/domain';
import { providers } from '../src/providers';

const a: Track = {
  id: 'audius:a', title: 'Écoute', artist: 'Артист', duration: 245,
  sources: [{ provider: 'audius', id: 'a', page: 'https://audius.co/artist/listen', stream: 'https://api.audius.co/v1/tracks/a/stream' }],
};
const b: Track = {
  id: 'archive:b', title: 'Ecoute', artist: 'Артист', duration: 244,
  sources: [{ provider: 'archive', id: 'b', page: 'https://archive.org/details/example' }],
};

describe('catalog domain', () => {
  it('normalizes diacritics and Unicode', () => expect(normal(' Écoute — Артист ')).toBe('ecoute артист'));
  it('merges compatible recordings and prioritizes playable tracks', () => {
    const copies = mergeTracks([b, { ...b, id: 'archive:c', duration: 280, sources: [{ ...b.sources[0], id: 'c' }] }, a], 'écoute');
    expect(copies).toHaveLength(2);
    expect(copies[0].sources).toHaveLength(2);
    expect(playable(copies[0])).toBe(true);
    expect(b.sources).toHaveLength(1);
  });
  it('preserves remixes and tracks with incompatible durations', () => {
    expect(mergeTracks([a, { ...b, title: 'Écoute — live' }])).toHaveLength(2);
    expect(mergeTracks([a, { ...b, duration: 500 }])).toHaveLength(2);
  });
  it('rejects unsafe imports and formats unknown durations', () => {
    expect(trackSchema.safeParse({ ...a, artwork: 'javascript:alert(1)' }).success).toBe(false);
    expect(trackSchema.safeParse(a).success).toBe(true);
    expect(formatTime(Number.NaN)).toBe('0:00');
  });
  it('registers twenty unique sources and URL-encodes external search', () => {
    expect(new Set(providers.map((entry) => entry.id)).size).toBe(20);
    expect(providers.map((entry) => entry.id)).toEqual(expect.arrayContaining(['freepd', 'ia_classical', 'great78']));
    const external = providers.find((entry) => entry.id === 'youtube');
    expect(external?.search).toBeUndefined();
    expect(new URL(external!.externalUrl!('джаз & rock')).searchParams.get('q')).toBe('джаз & rock');
  });
  it('ships a verified public-domain classical catalog for the player and quizzes', () => {
    const catalog = JSON.parse(readFileSync(new URL('../public/quiz-game/classical.json', import.meta.url), 'utf8')) as Array<Record<string, unknown>>;
    const added = catalog.filter((entry) => entry.composed !== undefined);
    expect(catalog.length).toBeGreaterThanOrEqual(50);
    expect(added.length).toBeGreaterThanOrEqual(35);
    expect(new Set(added.map((entry) => entry.composer)).size).toBeGreaterThanOrEqual(15);
    for (const entry of added) {
      expect(safeUrl.safeParse(entry.audio).success).toBe(true);
      expect(String(entry.audio)).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
      expect(safeUrl.safeParse(entry.sourceUrl).success).toBe(true);
      expect(['CC0 1.0', 'Public Domain Mark 1.0']).toContain(entry.license);
      expect(['baroque', 'classical', 'romantic', 'modern']).toContain(entry.period);
      expect(['piano', 'strings', 'orchestra', 'chamber', 'electronic']).toContain(entry.instrument);
      expect(Number(entry.composed)).toBeGreaterThan(0);
    }
  });
});
