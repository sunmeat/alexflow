import { useEffect, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { providers } from './providers';
import { usePreferences } from './preferences';
import { CatalogError } from './http';
import type { ProviderId, ProviderStatus } from './domain';

const outages = new Map<ProviderId, { failures: number; until: number; status: number }>();
const limit = 4;
let running = 0;
const pending: Array<() => void> = [];

async function withSlot<T>(signal: AbortSignal, work: () => Promise<T>): Promise<T> {
  if (running >= limit) {
    await new Promise<void>((resolve, reject) => {
      const resume = () => { signal.removeEventListener('abort', cancel); running += 1; resolve(); };
      const cancel = () => { const index = pending.indexOf(resume); if (index >= 0) pending.splice(index, 1); reject(signal.reason); };
      if (signal.aborted) return reject(signal.reason);
      pending.push(resume);
      signal.addEventListener('abort', cancel, { once: true });
    });
  } else running += 1;
  try {
    signal.throwIfAborted();
    return await work();
  } finally {
    running -= 1;
    pending.shift()?.();
  }
}

export function useDebounce(value: string) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value.trim()), 400);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
}

export function useFederated(text: string, depths: Partial<Record<ProviderId, number>>, enabled = true, source?: ProviderId) {
  const disabled = usePreferences((state) => state.disabled);
  const active = enabled && text ? providers.filter((provider) => provider.capabilities.search && !disabled.includes(provider.id) && (!source || provider.id === source)) : [];
  const entries = active.flatMap((provider) => Array.from({ length: depths[provider.id] ?? 1 }, (_, index) => ({ provider, page: index + 1 })));
  const results = useQueries({
    queries: entries.map(({ provider, page }) => ({
      queryKey: ['search', provider.id, text, page],
      queryFn: ({ signal }: { signal: AbortSignal }) => withSlot(signal, async () => {
        const outage = outages.get(provider.id);
        if (outage && Date.now() < outage.until) throw new CatalogError(outage.status, outage.until - Date.now());
        try {
          const data = await provider.search!({ text, page }, signal);
          outages.delete(provider.id);
          return data;
        } catch (error) {
          if (!signal.aborted) {
            const status = error instanceof CatalogError ? error.status : 503;
            const failures = (outage?.failures ?? 0) + 1;
            const blocked = status === 401 || status === 403 || status === 429 || failures >= 3;
            const wait = error instanceof CatalogError && error.retryAfter ? error.retryAfter : 60_000;
            outages.set(provider.id, { failures, until: blocked ? Date.now() + wait : 0, status });
          }
          throw error;
        }
      }),
      staleTime: 5 * 60_000,
      gcTime: 25 * 60_000,
      retry: (count: number, error: Error) => count < 2 && (!(error instanceof CatalogError) || error.status >= 500),
      retryDelay: (count: number) => 500 * 2 ** count + Math.random() * 250,
      refetchOnWindowFocus: false,
      networkMode: 'online' as const,
    })),
  });

  const latest = entries.flatMap(({ provider, page }, index) => page === (depths[provider.id] ?? 1) ? [{ provider, result: results[index] }] : []);
  const status = (id: ProviderId): ProviderStatus | undefined => {
    const entry = latest.find(({ provider }) => provider.id === id);
    if (!entry) return;
    if (entry.result.isPending) return 'loading';
    const error = entry.result.error;
    if (!error) return 'ready';
    if (error instanceof CatalogError) {
      if (error.status === 401) return 'authentication';
      if (error.status === 429) return 'rate-limited';
    }
    return 'unavailable';
  };
  return {
    tracks: results.flatMap((result) => result.data?.tracks ?? []),
    pending: results.some((result) => result.isFetching),
    attempted: entries.length > 0,
    failures: results.some((result) => result.isError),
    more: latest.filter(({ result }) => result.data?.more && !result.isFetching).map(({ provider }) => provider.id),
    status,
    retry() {
      for (const { provider, result } of latest) {
        if (!result.isError) continue;
        const outage = outages.get(provider.id);
        if (outage?.status === 429 && outage.until > Date.now()) continue;
        outages.delete(provider.id);
        void result.refetch();
      }
    },
  };
}
