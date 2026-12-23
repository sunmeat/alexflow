import {queryOpenMusic} from '../server/open-music.mjs';
export default async function handler(req,res){
  if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
  const result=await queryOpenMusic(req.query);
  res.setHeader('cache-control',result.status===200?'public, s-maxage=600, stale-while-revalidate=600':'no-store');
  return res.status(result.status).json(result.body);
}
