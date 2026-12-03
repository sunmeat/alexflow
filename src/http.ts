export class CatalogError extends Error {
  constructor(public status: number, public retryAfter = 0) {
    super('Catalog returned ' + status);
  }
}

export async function json(url: string | URL, signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(8000);
  const response = await fetch(url, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    headers: { accept: 'application/json' },
    credentials: 'omit',
  });
  if (!response.ok) {
    const hint = response.headers.get('retry-after');
    const delay = hint ? (Number(hint) * 1000 || Date.parse(hint) - Date.now()) : 0;
    throw new CatalogError(response.status, Math.max(0, delay || 0));
  }
  const body: unknown = await response.json();
  return body;
}

export function endpoint(base: string, params: Record<string, string | number>) {
  const search = new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)]));
  return base + '?' + search;
}
