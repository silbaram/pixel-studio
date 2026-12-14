// Measure missed native samples in isolation. A gap is a review signal only,
// since many effects deliberately stipple, fade, or fragment their contours.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {clearFrame} from '../../upstream/src/core/fx.js';
import {createParts,materialSources,materialFrame} from '../../src/effects/material-parts/index.js';
import {getMaterial,materialCatalog} from '../../src/effects/material-parts/catalog.js';

const dir='artifacts/material-quality';
mkdirSync(dir,{recursive:true});
const results=[];
for(const {id,parts,meta} of materialSources){
  const frame=materialFrame(id),{w,h,color}=frame;
  const missed=new Set(),directions=[1,w,w-1,w+1];
  const fx=createParts(id,{stylePass(p){
    const {put}=p;
    p.put=(x,y,c,a=1)=>{
      put.call(p,x,y,c,a);
      if(!c||a<.35||a>=1)return;
      const i=(y-p.oy)*w+x-p.ox;
      if(!color[i]&&x>=p.ox&&x<p.ox+w&&y>=p.oy&&y<p.oy+h)
        missed.add(i);
    };
  }});
  const records=parts.map(({key})=>({id:id+'#'+key,key,frames:0,hits:0,gaps:0,max:0,at:null}));
  for(let t=0;t<Math.ceil(meta.fps*meta.duration-1e-9);t++){
    if(t)fx.update(1/meta.fps);
    for(const row of records){
      missed.clear();
      fx.select([row.key]);
      fx.draw(clearFrame(frame));
      row.frames++;
      let count=0;
      for(const i of missed){
        if(color[i]||i%w===0||i%w===w-1||i<w||i>=w*(h-1))continue;
        if(!directions.some(d=>color[i-d]>>>24&&color[i+d]>>>24))continue;
        count++;
      }
      if(count>0)row.hits++;
      row.gaps+=count;
      if(count>row.max){row.at=t;row.max=count;}
    }
  }
  for(const row of records)assert.equal(row.frames,getMaterial(row.id).frames);
  results.push(...records);
}
assert.deepEqual(new Set(results.map(r=>r.id)),new Set(materialCatalog.map(p=>p.id)));
writeFileSync(dir+'/gaps.json',JSON.stringify(results));
console.log(results.length,'parts,',results.reduce((sum,r)=>sum+r.frames,0),'frames,',results.filter(r=>r.hits).length,'with potential gaps');
