import { describe, expect, it } from 'vitest';
// @ts-expect-error Native ESM shared with serverless runtime.
import { parseCSV, selectCatalog, filterCatalog, querySunoCatalog } from '../server/suno-catalog.mjs';

describe('Suno archive', () => {
  const id = '12345678-abcd-abcd-abcd-123456789abc';
  const raw = 'file_name,id,title,status,duration,tags,is_trashed\naudio/'+id+'.mp3,'+id+',"Jazz, Night",complete,240,"jazz, piano",False\n';
  it('parses quoted CSV and keeps only completed eligible tracks', () => {
    const data = selectCatalog(parseCSV(raw));
    expect(data).toHaveLength(1);
    expect(data[0].title).toBe('Jazz, Night');
    expect(filterCatalog(data,'джаз',1).tracks[0].duration).toBe(240);
    expect(filterCatalog(data,'rock',1).total).toBe(0);
    expect(selectCatalog([{ ...parseCSV(raw)[0], is_trashed:'True' }])).toHaveLength(0);
  });
  it('validates requests before network access', async () => {
    expect((await querySunoCatalog({q:'jazz',page:51})).status).toBe(400);
    expect((await querySunoCatalog({q:'jazz',page:1,url:'https://example.com'})).status).toBe(400);
  });
});
