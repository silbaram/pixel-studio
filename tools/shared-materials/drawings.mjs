// Which file of tools/remake-* a version of a finished effect is drawn by.
import {readFileSync,readdirSync} from 'node:fs';
import {approvedSeries} from '../../src/effects/material-parts/approved-series.js';
import {isWholeRemake} from '../../src/effects/material-parts/remakes.js';

const root=new URL('../../',import.meta.url),read=path=>readFileSync(new URL(path,root),'utf8').replace(/\r\n/g,'\n');
const files=new Set(readdirSync(new URL('tools/',root)).filter(d=>/^remake-\d+$/.test(d)).flatMap(d=>readdirSync(new URL('tools/'+d+'/',root)).filter(f=>f.endsWith('.js')).map(f=>d+'/'+f.slice(0,-3))));
const packed=new Map([...read('tools/remake-2/pack.mjs').match(/for\(const name of \[(.*?)\]\)\{/s)[1].matchAll(/'([^']+)'/g)].map(([,s])=>s.startsWith('../')?s.slice(3):'remake-2/'+s).map(s=>[s.split('/')[1],s]));
const keys=new Map([...read('src/effects/material-parts/remakes.js').matchAll(/\['([\w-]+)',\['([\w-]+)','([\w-]+)'\]\]/g)].map(m=>[m[1]+' '+m[2],m[3]]));
/** 'remake-34/flurry', or null for a version that is put together from its parts. */
export function drawingOf(id,edition){
  if(!edition||!isWholeRemake(id,edition))return null;
  const series=approvedSeries.find(s=>s.id===edition),file=series?'remake-'+series.folder+'/'+series.file:packed.get(keys.get(edition+' '+id));
  if(!files.has(file))throw Error('No drawing of '+id+' '+edition);
  return file;
}
