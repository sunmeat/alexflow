import { queryCcMixter } from '../server/gateway.mjs';

export default async function handler(request, response) {
  if (request.method !== 'GET') return response.status(405).json({ error: 'Method not allowed' });
  const result = await queryCcMixter(request.query);
  response.setHeader('cache-control', 'no-store');
  if (result.retryAfter) response.setHeader('retry-after', result.retryAfter);
  return response.status(result.status).json(result.body);
}
