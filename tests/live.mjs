import assert from 'node:assert/strict';
import { EnvHttpProxyAgent, fetch } from 'undici';
import { queryCcMixter } from '../server/gateway.mjs';

const dispatcher = new EnvHttpProxyAgent();
const request = (url, headers) => fetch(url, { dispatcher, headers, signal: AbortSignal.timeout(18_000) });
const checks = [
  ['Audius', async () => {
    const catalog = await request('https://api.audius.co/v1/tracks/trending?app_name=AlexFlow&limit=10');
    assert.equal(catalog.status, 200);
    const { data } = await catalog.json();
    const track = data.find((item) => item.is_streamable && !item.is_stream_gated);
    assert.ok(track?.id);
    const stream = await request('https://api.audius.co/v1/tracks/' + encodeURIComponent(track.id) + '/stream?app_name=AlexFlow', { Range: 'bytes=0-16383', Origin: 'http://localhost:3000' });
    assert.ok([200, 206].includes(stream.status));
    assert.match(stream.headers.get('content-type') ?? '', /^audio\//);
    if (stream.status === 206) assert.match(stream.headers.get('content-range') ?? '', /^bytes 0-\d+\/\d+$/);
    const reader = stream.body.getReader();
    try { assert.ok((await reader.read()).value?.byteLength); } finally { await reader.cancel(); }
    console.log('Audius returned a catalog and audio bytes (' + stream.status + ')');
  }],
  ['ccMixter', async () => {
    const result = await queryCcMixter({ q: 'jazz', page: '1' });
    assert.equal(result.status, 200);
    assert.ok(result.body.some((item) => item.license_url && item.files.some((file) => file.file_format_info.mime_type === 'audio/mpeg')));
    console.log('ccMixter returned licensed audio metadata through the gateway');
  }],
  ['Internet Archive', async () => {
    const response = await request('https://archive.org/metadata/stigae002');
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.match(data.metadata.licenseurl, /creativecommons\.org/);
    assert.ok(data.files.some((file) => file.name.endsWith('.mp3')));
    console.log('Internet Archive returned licensed independent music metadata');
  }],
  ['Wikimedia Commons', async () => {
    const response = await request('https://commons.wikimedia.org/w/api.php?action=query&titles=File:It%27s_a_jazz_thing.ogg&prop=imageinfo&iiprop=url%7Cmime%7Cextmetadata&format=json&origin=*');
    assert.equal(response.status, 200);
    const { query } = await response.json();
    const info = Object.values(query.pages)[0].imageinfo[0];
    assert.match(info.mime, /ogg/);
    assert.match(info.extmetadata.LicenseUrl.value, /creativecommons\.org/);
    console.log('Wikimedia Commons returned a licensed Ogg recording');
  }],
];
const results = await Promise.allSettled(checks.map(([, check]) => check()));
results.forEach((result, index) => {
  if (result.status === 'rejected') {
    console.error(checks[index][0] + ': ' + result.reason.message);
    process.exitCode = 1;
  }
});
await dispatcher.close();
