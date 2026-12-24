import { describe, expect, it } from 'vitest';
// @ts-expect-error Native ESM shared with serverless runtime.
import { normalizeIncompetech, normalizeHipHop, normalizeJukebox, normalizeFreepd, filterTracks, queryOpenMusic, fmaLicense } from '../server/open-music.mjs';
describe('extended music catalogs',()=>{
  it('normalizes Incompetech recordings with attribution and filters unsafe filenames',()=>{
    const tracks=normalizeIncompetech([{uuid:'a',title:'Jazz Night',filename:'Jazz Night.mp3',length:'03:15',genre:2},{uuid:'b',title:'Bad',filename:'../private.mp3'}],{'2':'Jazz'});
    expect(tracks).toHaveLength(1);
    expect(tracks[0].stream).toContain('Jazz%20Night.mp3');
    expect(tracks[0].duration).toBe(195);
    expect(filterTracks(tracks,'джаз',1).total).toBe(1);
  });
  it('preserves FMA license versions and refuses unknown rights',()=>{
    expect(fmaLicense('Attribution-NonCommercial-ShareAlike 3.0 United States')?.licenseUrl).toBe('https://creativecommons.org/licenses/by-nc-sa/3.0/us/');
    expect(fmaLicense('All rights reserved')).toBeUndefined();
    expect(normalizeHipHop([{id:'fma_123456',path:'audio/fma/hiphop/123/123456.mp3',title:'Beat',artist:'Artist',licence:'CC BY 4.0',seconds:200}])).toHaveLength(1);
  });
  it('keeps only historic music with a public audio URL',()=>{
    const r={id:'http://www.loc.gov/item/example/',date:'1915',title:'Ragtime'};
    const detail={item:{title:'Ragtime',date:'1915',audio_type:'Music'},resources:[{files:[[{url:'https://tile.loc.gov/sample.mp3'}]]}]};
    expect(normalizeJukebox(r,detail)?.year).toBe(1915);
    expect(normalizeJukebox(r,{...detail,item:{...detail.item,audio_type:'Speech'}})).toBeUndefined();
    expect(normalizeJukebox(r,{...detail,item:{...detail.item,date:'1930'}})).toBeUndefined();
  });
  it('rejects arbitrary upstream sources',async()=>{
    expect((await queryOpenMusic({source:'https://example.com',q:'music',page:1})).status).toBe(400);
  });
  it('normalizes public CC0 FreePD listings and rejects unsafe paths',()=>{
    const html=`<tr><td><B>Jazz Night</B></td><td><audio><source src="/music/Jazz Night.mp3" type="audio/mpeg"></audio></td><td><strong>Time:</strong>&nbsp;3:15</td><td>Written by <A HREF="https://example.com">Test Artist</A>. This music is available for commercial and non-commercial purposes.</td></tr>`;
    const tracks=normalizeFreepd(html);
    expect(tracks).toHaveLength(1);
    expect(tracks[0]).toMatchObject({id:'Jazz Night',title:'Jazz Night',artist:'Test Artist',duration:195,license:'CC0 1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/'});
    expect(tracks[0].stream).toBe('https://freepd.com/music/Jazz%20Night.mp3');
    expect(filterTracks(tracks,'jazz',1).total).toBe(1);
    expect(normalizeFreepd(`<tr><td><B>Bad</B><audio><source src="/music/../private.mp3"></audio></td></tr>`)).toEqual([]);
  });
});
