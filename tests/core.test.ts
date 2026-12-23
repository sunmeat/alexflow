import { describe, expect, it } from 'vitest';
import { formatTime, mergeTracks, normal, playable, trackSchema } from '../src/domain';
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
  it('registers seventeen unique sources and URL-encodes external search', () => {
    expect(new Set(providers.map((entry) => entry.id)).size).toBe(17);
    const external = providers.find((entry) => entry.id === 'youtube');
    expect(external?.search).toBeUndefined();
    expect(new URL(external!.externalUrl!('джаз & rock')).searchParams.get('q')).toBe('джаз & rock');
  });
});

