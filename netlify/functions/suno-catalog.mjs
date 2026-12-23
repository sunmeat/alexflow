import { querySunoCatalog } from '../../server/suno-catalog.mjs';
export default async (request) => {
  if (request.method !== 'GET') return Response.json({error:'Method not allowed'},{status:405});
  const result = await querySunoCatalog(Object.fromEntries(new URL(request.url).searchParams));
  return Response.json(result.body,{status:result.status,headers:{'cache-control':result.status===200?'public, max-age=300':'no-store'}});
};

export const config = { path: '/api/suno-catalog' };
