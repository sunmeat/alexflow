import {queryOpenMusic} from '../../server/open-music.mjs';
export default async function handler(req){
  if(req.method!=='GET')return Response.json({error:'Method not allowed'},{status:405});
  const result=await queryOpenMusic(Object.fromEntries(new URL(req.url).searchParams));
  return Response.json(result.body,{status:result.status,headers:{'cache-control':result.status===200?'public, max-age=300':'no-store'}});
}
export const config={path:'/api/open-music'};
