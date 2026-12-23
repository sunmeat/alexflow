import { EnvHttpProxyAgent, fetch } from 'undici';
const root = 'https://huggingface.co/datasets/Kukedlc/suno-ai-music-dataset';
const agent = new EnvHttpProxyAgent();
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const PAGE_SIZE = 24;
const normalize = (value) => String(value ?? '').normalize('NFKD').toLowerCase().replace(/\p{M}+/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const aliases = { 'джаз':'jazz','рок':'rock','поп':'pop','классика':'classical','класика':'classical','электроника':'electronic','електроніка':'electronic','эмбиент':'ambient','реп':'rap','рэп':'rap','хип хоп':'hip hop' };
let cached, inFlight;

export function parseCSV(raw) {
  const rows = []; let row = [], value = '', quoted = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c === '"') { if (quoted && raw[i+1] === '"') { value += '"'; i++; } else quoted = !quoted; }
    else if (c === ',' && !quoted) { row.push(value); value = ''; }
    else if (c === '\n' && !quoted) { row.push(value.replace(/\r$/, '')); rows.push(row); row = []; value = ''; }
    else value += c;
  }
  if (value || row.length) { row.push(value.replace(/\r$/, '')); rows.push(row); }
  const header = (rows.shift() ?? []).map((key) => key.replace(/^\uFEFF/, ''));
  return rows.filter((r) => r.length === header.length).map((r) => Object.fromEntries(header.map((key, i) => [key, r[i]])));
}

export function selectCatalog(rows) {
  const unique = new Map();
  for (const r of rows) {
    const duration = Number(r.duration);
    if (!UUID.test(r.id ?? '') || r.file_name !== 'audio/' + r.id + '.mp3' || r.status !== 'complete' || /^true$/i.test(r.is_trashed ?? '') || !Number.isFinite(duration) || duration < 1 || !r.title?.trim()) continue;
    const genre = [r.tax_genero, r.tax_subgenero, r.tax_sub_sub_genero].filter(Boolean).join(' / ') || (r.tags ?? '').slice(0, 140);
    const artwork = [r.image_large_url, r.image_url].find((v) => /^https:\/\/cdn[0-9]*\.suno\.ai\//i.test(v ?? ''));
    const searchable = normalize([r.title, r.tags, genre, r.tax_mood, r.gpt_description_prompt, r.is_instrumental === 'True' ? 'instrumental' : 'vocal', 'suno ai music kukito'].join(' '));
    unique.set(r.id, { id:r.id, title:r.title.trim().slice(0, 180), duration, genre:genre.slice(0,180), createdAt:r.created_at, artwork, searchable });
  }
  return [...unique.values()];
}

async function load() {
  if (cached && cached.until > Date.now()) return cached.tracks;
  if (inFlight) return inFlight;
  inFlight = (async () => {
    const response = await fetch(root + '/raw/main/metadata.csv', { dispatcher: agent, signal: AbortSignal.timeout(6500) });
    if (!response.ok || !response.body) throw Error('Suno catalog unavailable');
    const reader = response.body.getReader(), decoder = new TextDecoder();
    let size = 0, raw = '';
    try {
      for (;;) {
        const {value,done} = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 16_000_000) throw Error('Catalog too large');
        raw += decoder.decode(value,{stream:true});
      }
      raw += decoder.decode();
    } finally { await reader.cancel().catch(() => {}); }
    const tracks = selectCatalog(parseCSV(raw));
    if (!tracks.length) throw Error('Empty catalog');
    cached = {tracks, until:Date.now()+30*60_000};
    return tracks;
  })();
  try { return await inFlight; } finally { inFlight = undefined; }
}

export function filterCatalog(tracks, query, page) {
  const term = normalize(query);
  const words = (aliases[term] ?? term).split(' ').filter(Boolean);
  const matches = tracks.filter((t) => words.every((word) => t.searchable.includes(word)));
  const offset = (page - 1) * PAGE_SIZE;
  return { tracks: matches.slice(offset, offset + PAGE_SIZE).map(({id,title,duration,genre,createdAt,artwork}) => ({id,title,duration,genre,createdAt,artwork})), more: matches.length > offset + PAGE_SIZE, total: matches.length };
}

export async function querySunoCatalog(input) {
  const q = typeof input.q === 'string' ? input.q.trim() : '', page = Number(input.page ?? 1);
  if (!q || q.length > 120 || !Number.isInteger(page) || page < 1 || page > 50 || Object.keys(input).some((k) => k !== 'q' && k !== 'page')) return {status:400,body:{error:'Invalid query or page'}};
  try { return {status:200, body:filterCatalog(await load(),q,page)}; }
  catch { return {status:502,body:{error:'Suno archive unavailable'}}; }
}
