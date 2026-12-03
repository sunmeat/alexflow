import { EnvHttpProxyAgent, fetch } from 'undici';

const agent = new EnvHttpProxyAgent({ maxHeaderSize: 256 * 1024 });
const retained = new Map();
const inFlight = new Map();
const cacheLife = 120_000;

export async function queryCcMixter(input) {
  const query = typeof input.q === 'string' ? input.q.trim().normalize('NFKC') : '';
  const page = Number(input.page ?? 1);
  if (Object.keys(input).some((key) => key !== 'q' && key !== 'page') ||
      !query || query.length > 120 || !Number.isInteger(page) || page < 1 || page > 20) {
    return { status: 400, body: { error: 'Invalid query or page' } };
  }

  const url = new URL('https://ccmixter.org/api/query');
  url.search = new URLSearchParams({
    f: 'json', search: query, search_type: 'any', limit: '12', offset: String((page - 1) * 12),
  });
  const key = url.href;
  const cached = retained.get(key);
  if (cached && cached.until > Date.now()) return cached.result;
  const active = inFlight.get(key);
  if (active) return active;
  if (inFlight.size >= 12) return { status: 429, retryAfter: '5', body: { error: 'Gateway busy' } };
  const request = getCatalog(url);
  inFlight.set(key, request);
  try {
    const result = await request;
    if (result.status === 200) {
      if (retained.size >= 128) retained.delete(retained.keys().next().value);
      retained.set(key, { result, until: Date.now() + cacheLife });
    }
    return result;
  } finally {
    inFlight.delete(key);
  }
}

async function getCatalog(url) {
  try {
    const response = await fetch(url, {
      dispatcher: agent, signal: AbortSignal.timeout(6500), redirect: 'error',
      headers: { accept: 'application/json', 'user-agent': 'AlexFlow/0.1 (+https://github.com/sunmeat/alexflow)' },
    });
    if (response.status === 429) {
      await response.body?.cancel();
      return { status: 429, retryAfter: response.headers.get('retry-after') ?? '30', body: { error: 'Provider is rate limited' } };
    }
    if (!response.ok || !response.body) throw new Error('Catalog unavailable');
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let size = 0;
    let raw = '';
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 1_000_000) throw new Error('Catalog response too large');
        raw += decoder.decode(value, { stream: true });
      }
      raw += decoder.decode();
    } finally {
      await reader.cancel().catch(() => {});
    }
    const body = JSON.parse(raw);
    if (!Array.isArray(body)) throw new Error('Unexpected catalog response');
    // Keep upstream filesystem paths and comment markup out of API responses.
    const fields = body.slice(0, 12).map((item) => ({
      upload_id: item.upload_id, upload_name: item.upload_name, user_real_name: item.user_real_name,
      user_name: item.user_name, upload_tags: item.upload_tags, file_page_url: item.file_page_url,
      license_url: item.license_url, license_name: item.license_name,
      files: (item.files ?? []).slice(0, 8).map((file) => ({
        download_url: file.download_url, file_format_info: file.file_format_info,
      })),
    }));
    return { status: 200, body: fields };
  } catch {
    return { status: 502, body: { error: 'ccMixter unavailable' } };
  }
}
