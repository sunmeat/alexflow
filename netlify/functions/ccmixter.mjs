import { queryCcMixter } from '../../server/gateway.mjs';

export default async function handler(request) {
  if (request.method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  const result = await queryCcMixter(Object.fromEntries(new URL(request.url).searchParams));
  const headers = { 'cache-control': 'no-store' };
  if (result.retryAfter) headers['retry-after'] = result.retryAfter;
  return Response.json(result.body, { status: result.status, headers });
}

export const config = { path: '/api/ccmixter' };
