import { querySunoCatalog } from '../server/suno-catalog.mjs';
export default async function handler(request, response) {
  if (request.method !== 'GET') return response.status(405).json({error:'Method not allowed'});
  const result = await querySunoCatalog(request.query);
  response.setHeader('cache-control',result.status === 200 ? 'public, s-maxage=900, stale-while-revalidate=600' : 'no-store');
  return response.status(result.status).json(result.body);
}
