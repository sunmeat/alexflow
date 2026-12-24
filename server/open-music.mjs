import { EnvHttpProxyAgent, fetch } from 'undici';
const agent = new EnvHttpProxyAgent();
const inc = 'https://incompetech.com/music/royalty-free/';
const hf = 'https://huggingface.co/datasets/travis-moore/dj-music';
const loc = 'https://www.loc.gov/';
const freepdBase = 'https://freepd.com/';
const CC = 'https://creativecommons.org/';
const cache = new Map(), pending = new Map();
const PAGE = 24;
const norm = (v) => String(v ?? '').normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const str = (v) => typeof v === 'string' ? v.trim() : '';
const array = (v) => Array.isArray(v) ? v : [];
const strings = (v) => Array.isArray(v) ? v.map(str).filter(Boolean).join(' ') : str(v);
const safe = (v, host) => { try { const u = new URL(v); return u.protocol === 'https:' && !u.username && !u.password && (!host || u.hostname === host) ? u.href : undefined; } catch { return undefined; } };
const aliases = { 'джаз':'jazz','рок':'rock','классика':'classical','класика':'classical','реп':'rap','рэп':'rap','хип хоп':'hip hop','хіп хоп':'hip hop','электроника':'electronic','електроніка':'electronic','музыка':'music','музика':'music','кевин маклауд':'kevin macleod' };
async function raw(url, max = 8_000_000, timeout = 6000) {
  const r = await fetch(url,{dispatcher:agent,signal:AbortSignal.timeout(timeout),headers:{'user-agent':'AlexFlow/0.2 (+https://github.com/sunmeat/alexflow)'}});
  if (!r.ok || !r.body) throw Error('Upstream HTTP '+r.status);
  const reader = r.body.getReader(), decoder = new TextDecoder(); let size=0, data='';
  try { for (;;) { const {value,done}=await reader.read(); if(done)break; size+=value.byteLength; if(size>max)throw Error('Catalog response too large'); data+=decoder.decode(value,{stream:true}); } data+=decoder.decode(); }
  finally { await reader.cancel().catch(()=>{}); }
  return data;
}
const json = async (url,max,timeout) => JSON.parse(await raw(url,max,timeout));
async function cached(key, task, ttl=1800000) {
  const saved = cache.get(key); if (saved && saved.until>Date.now()) return saved.value;
  if (pending.has(key)) return pending.get(key);
  const work = Promise.resolve().then(task).then(value=>{if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(key,{value,until:Date.now()+ttl});return value;});
  pending.set(key,work);try{return await work;}finally{pending.delete(key);}
}
function duration(v) { if(typeof v==='number')return v>0?v:undefined; const s=str(v); if(!s)return;const n=s.split(':').reduce((a,b)=>a*60+Number(b),0);return Number.isFinite(n)&&n>0?n:undefined; }
function unpack(v) { return Array.isArray(v) ? v : Object.values(v ?? {}); }
function genreMap(v) { if(Array.isArray(v))return Object.fromEntries(v.flatMap((x,i)=>typeof x==='string'?[[String(i),x]]:x&&typeof x==='object'?[[String(x.id??x.genreid??i),str(x.name??x.genre??x.title)]]:[]));return v&&typeof v==='object'?v:{}; }
export function normalizeIncompetech(data, genres={}) {
  const result=[];
  for(const t of unpack(data)) {
    if(!t||typeof t!=='object')continue;
    const id=str(t.uuid)||str(t.isrc), title=str(t.title), filename=str(t.filename);
    const file=filename && !/\.[a-z0-9]{2,5}$/i.test(filename)?filename+'.mp3':filename;
    if(!id||!title||!file||/[\/\\]/.test(file)||!(/\.mp3$/i.test(file)))continue;
    const genreValue=genres[String(t.genre)], genre=typeof genreValue==='string'?genreValue:str(genreValue?.name??genreValue?.genre)||strings(t.genre);
    result.push({id,title,artist:'Kevin MacLeod',page:inc+'music.html?isrc='+encodeURIComponent(str(t.isrc)||id),stream:inc+'mp3-royaltyfree/'+encodeURIComponent(file),license:'CC BY 4.0',licenseUrl:CC+'licenses/by/4.0/',duration:duration(t.length),genre,isrc:str(t.isrc)||undefined,search:[genre,strings(t.instruments),strings(t.feel),str(t.description),'incompetech kevin macleod instrumental'].join(' ')});
  }
  return result;
}
async function incompetech(){return cached('inc',async()=>{const [data,genres]=await Promise.all([json(inc+'pieces.json'),json(inc+'genre.json').catch(()=>({}))]);const tracks=normalizeIncompetech(data,genreMap(genres));if(!tracks.length)throw Error('Empty Incompetech catalog');return tracks;});}
export function fmaLicense(value) {
  const original=str(value), s=original.toLowerCase();
  if(/public domain mark|public domain$/.test(s))return {license:original,licenseUrl:CC+'publicdomain/mark/1.0/'};
  if(/\bcc0\b|public domain dedication/.test(s))return {license:original,licenseUrl:CC+'publicdomain/zero/1.0/'};
  const compact=s.replace(/[^a-z]/g,'');
  const codes=['by-nc-nd','by-nc-sa','by-nc','by-nd','by-sa','by'];
  const short=s.match(/\bby(?:[- ]nc)?(?:[- ]sa|[- ]nd)?\b/)?.[0]?.replaceAll(' ','-');
  const names={'attributionnoncommercialnoderivatives':'by-nc-nd','attributionnoncommercialnoderivs':'by-nc-nd','attributionnoncommercialsharealike':'by-nc-sa','attributionnoncommercial':'by-nc','attributionnoderivatives':'by-nd','attributionnoderivs':'by-nd','attributionsharealike':'by-sa','attribution':'by'};
  const kind=short&&codes.includes(short)?short:Object.entries(names).find(([name])=>compact.startsWith(name)||compact.startsWith('creative'+ 'commons'+name))?.[1];
  const version=s.match(/\b([1-4]\.[05])\b/)?.[1];
  if(!kind||!version)return;
  const tail=s.slice(s.indexOf(version)+version.length).trim().replace(/^[\s,()/-]+|[\s,()/-]+$/g,'');
  const countries={'united states':'us','hungary':'hu','germany':'de','france':'fr','spain':'es','italy':'it','netherlands':'nl','uk':'uk','england and wales':'uk','australia':'au','canada':'ca','austria':'at','poland':'pl','brazil':'br','japan':'jp','belgium':'be'};
  if(tail&&!['international','unported','generic'].includes(tail)&&!countries[tail])return;
  return {license:original,licenseUrl:CC+'licenses/'+kind+'/'+version+'/'+(countries[tail]?countries[tail]+'/':'')};
}
export function normalizeHipHop(rows) {
  return rows.flatMap(t=>{
    const id=str(t.id),path=str(t.path),title=str(t.title),artist=str(t.artist),license=fmaLicense(t.licence);
    if(!/^fma_\d{6}$/.test(id)||!/^audio\/fma\/hiphop\/\d{3}\/\d{6}\.mp3$/.test(path)||!path.endsWith('/'+id.slice(4)+'.mp3')||!title||!artist||!license)return [];
    return [{id,title,artist,page:hf,stream:hf+'/resolve/main/'+path,...license,duration:duration(t.seconds),genre:'Hip-hop',search:'hip hop rap beats fma hip hop archive'}];
  });
}
async function hiphop(){return cached('hiphop',async()=>{
  const tree=await json('https://huggingface.co/api/datasets/travis-moore/dj-music/tree/main/metadata/fma?limit=1000',2_000_000);
  const files=array(tree).map(x=>str(x.path)).filter(x=>/^metadata\/fma\/part-[a-zA-Z0-9_-]+\.jsonl$/.test(x)).slice(0,80);
  if(!files.length)throw Error('Empty hip-hop manifest');
  const all=[]; let failed=0; const deadline=Date.now()+5600;
  for(let i=0;i<files.length&&Date.now()<deadline;i+=12){
    const results=await Promise.allSettled(files.slice(i,i+12).map(async file=>(await raw(hf+'/resolve/main/'+file,2_000_000,Math.max(250,deadline-Date.now()))).split('\n').filter(Boolean).flatMap(line=>{try{return [JSON.parse(line)];}catch{return []}})));
    for(const result of results)if(result.status==='fulfilled')all.push(...normalizeHipHop(result.value));else failed++;
  }
  const tracks=[...new Map(all.map(t=>[t.id,t])).values()];
  if(!tracks.length||failed===files.length)throw Error('Hip-hop archive unavailable');return tracks;
},120000);}
function locAudio(resources) {
  const files=array(resources).flatMap(r=>array(r.files).flat(2));
  return files.map(f=>safe(f?.url)).find(u=>u&&new URL(u).hostname.endsWith('.loc.gov')&&/\.mp3(?:[?#]|$)/i.test(u));
}
export function normalizeJukebox(result, detail) {
  const item=detail?.item??result?.item??{}, title=str(item.title)||str(result?.title);
  const page=safe(str(result?.id??result?.url??item.id).replace(/^http:/,'https:'),'www.loc.gov');
  const year=Number(String(item.date??result?.date??'').match(/\b(19[01]\d|192[012])\b/)?.[0]);
  const type=norm(strings(item.audio_type)), genre=strings(item.genre)||strings(result?.genre);
  if(!page||!title||!year||!/music|musical|song|instrumental|vocal/i.test(type+' '+genre)||/non music|speech|spoken word|monologue|dialogue|recitation/i.test(type+' '+genre))return;
  const stream=locAudio(detail?.resources??result?.resources);
  if(!stream)return;
  return {id:page,title,artist:strings(item.contributors)||strings(result?.contributor)||'National Jukebox',page,stream,license:'Public domain (US)',licenseUrl:CC+'publicdomain/mark/1.0/',genre,year,artwork:safe(array(result?.image_url)[0])};
}
const decodeHtml = (value) => String(value ?? '').replace(/<[^>]*>/g,'').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&#0*39;|&apos;/gi,"'").replace(/&quot;/gi,'"').trim();
export function normalizeFreepd(html) {
  const tracks = [];
  for (const match of String(html ?? '').matchAll(/<tr\b[\s\S]*?<\/tr>/gi)) {
    const block = match[0];
    const audio = /<source\b[^>]*\bsrc\s*=\s*["']([^"']+\.mp3(?:\?[^"']*)?)["']/i.exec(block);
    if (!audio) continue;
    let stream;
    try {
      const parsed = new URL(decodeHtml(audio[1]), freepdBase);
      if (parsed.pathname.startsWith('/music/') && /\.mp3$/i.test(parsed.pathname)) stream = safe(parsed.href, 'freepd.com');
    } catch { stream = undefined; }
    if (!stream) continue;
    const pathname = new URL(stream).pathname;
    const id = decodeURIComponent(pathname.slice('/music/'.length)).replace(/\.mp3$/i, '');
    const title = decodeHtml(/<b[^>]*>([\s\S]*?)<\/b>/i.exec(block)?.[1]) || decodeURIComponent(pathname.slice('/music/'.length)).replace(/\.mp3$/i, '').replaceAll('_', ' ');
    const artist = decodeHtml(/Written by\s*<a\b[^>]*>([\s\S]*?)<\/a>/i.exec(block)?.[1]) || undefined;
    const time = /Time:\s*<\/strong>\s*(?:&nbsp;)?\s*([0-9]+:[0-9]{2})/i.exec(block)?.[1];
    if (!id || !title) continue;
    tracks.push({
      id, title, artist, page: freepdBase, stream, license: 'CC0 1.0',
      licenseUrl: CC + 'publicdomain/zero/1.0/', duration: duration(time), genre: 'FreePD',
      search: ['freepd cc0 public domain', title, artist].filter(Boolean).join(' '),
    });
  }
  return [...new Map(tracks.map((track) => [track.id, track])).values()];
}
async function freepd() {
  return cached('freepd', async () => {
    const home = await raw(freepdBase);
    const categories = [...new Set([...home.matchAll(/\bhref\s*=\s*["']\/([a-z0-9_-]+\.php)["']/gi)].map((match) => match[1]))].slice(0, 14);
    const pages = await Promise.allSettled(categories.map((category) => raw(freepdBase + category)));
    const tracks = [...normalizeFreepd(home), ...pages.flatMap((page) => page.status === 'fulfilled' ? normalizeFreepd(page.value) : [])];
    const unique = [...new Map(tracks.map((track) => [track.id, track])).values()];
    if (!unique.length) throw Error('Empty FreePD catalog');
    return unique;
  }, 120000);
}
async function jukebox(q,page) {
  const term=norm(q)==='national jukebox'?'':q;
  const u=new URL(loc+'collections/national-jukebox/');
  u.search=new URLSearchParams({fo:'json',dates:'1900/1922',fa:'partof_repository:recorded sound section, library of congress|location:united states',q:term,c:'6',sp:String(page)});
  const data=await json(u,3_000_000,5000);
  const results=array(data.results);
  const found=await Promise.allSettled(results.map(async r=>{
    const direct=normalizeJukebox(r,r);if(direct)return direct;
    const url=safe(str(r.id??r.url).replace(/^http:/,'https:'),'www.loc.gov');
    if(!url||!new URL(url).pathname.startsWith('/item/'))return;
    const detailUrl=new URL(url);detailUrl.search=new URLSearchParams({fo:'json',at:'item,resources'});
    return normalizeJukebox(r,await json(detailUrl,2_000_000,5000));
  }));
  return {tracks:found.flatMap(x=>x.status==='fulfilled'&&x.value?[x.value]:[]),more:results.length===6&&Number(data.pagination?.total??Infinity)>page*6};
}
export function filterTracks(tracks,q,page){
  const term=norm(q), words=(aliases[term]??term).split(' ').filter(Boolean);
  const list=tracks.filter(t=>words.every(w=>norm([t.title,t.artist,t.genre,t.search].join(' ')).includes(w)));
  return {tracks:list.slice((page-1)*PAGE,page*PAGE).map(t=>({id:t.id,title:t.title,artist:t.artist,page:t.page,stream:t.stream,license:t.license,licenseUrl:t.licenseUrl,duration:t.duration,genre:t.genre,isrc:t.isrc})),more:list.length>page*PAGE,total:list.length};
}
export async function queryOpenMusic(input){
  const source=input.source,q=typeof input.q==='string'?input.q.trim():'',page=Number(input.page??1);
  if(!['incompetech','hiphoparchive','jukebox','freepd'].includes(source)||!q||q.length>120||!Number.isInteger(page)||page<1||page>50||Object.keys(input).some(k=>!['source','q','page'].includes(k)))return {status:400,body:{error:'Invalid catalog query'}};
  try{
    const body=source==='jukebox'?await cached('loc:'+q+':'+page,()=>jukebox(q,page),600000):filterTracks(await(source==='incompetech'?incompetech():source==='freepd'?freepd():hiphop()),q,page);
    return {status:200,body};
  }catch{return {status:502,body:{error:'Music catalog unavailable'}};}
}
