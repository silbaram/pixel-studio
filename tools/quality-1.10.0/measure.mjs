// Run inside an isolated copy, after audit:quality. Full original clock for comparability.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {Worker, isMainThread, workerData, parentPort} from 'node:worker_threads';
import {materialSources} from '../../src/effects/material-parts/index.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {renderPadding} from '../../src/effects/render-padding.js';
import {createMeter} from '../material-quality/measure.mjs';

const dir='artifacts/material-quality/';
const native=JSON.parse(readFileSync(dir+'measurements.json'));
const byId=new Map(native.flatMap(s=>s.rows).map(r=>[r.id,r]));
function measure(source,id){
  const item=getMaterial(id),layer=newMaterialLayer(id);
  const pad=renderPadding[id]??[0,0];
  function run(l){
    const player=createBundlePlayer({...newBundle(),timing:'original',layers:[l]});
    const {w,h}=player.frame;
    assert.deepEqual([w,h],item.size.map((x,i)=>x+2*pad[i]));
    assert.equal(player.frames,item.frames);
    const meter=createMeter(source.meta.loop);
    const dark=new Uint8ClampedArray(w*h*4),bright=dark.slice();
    let out=0,outer=0,firstOut=null;
    for(let f=0;f<player.frames;f++){
      const frame=player.render(f);
      meter.push(frame,dark,bright);
      if(pad[0]||pad[1]){
        let extended=false,touch=false;
        for(let i=0;i<w*h;i++){
          if(!(frame.color[i]>>>24||frame.light[i]&0xffffff))continue;
          const x=i%w,y=Math.floor(i/w);
          if(x<pad[0]||x>=w-pad[0]||y<pad[1]||y>=h-pad[1])extended=true;
          if(x===0||x===w-1||y===0||y===h-1)touch=true;
        }
        if(extended){out++;firstOut??=f;}
        if(touch)outer++;
      }
    }
    return {...meter.finish(),out,outer,firstOut};
  }
  const now=run(layer),orig=byId.get(id);
  const ungraded=layer.quality?run({id,delay:0,hidden:false}):now;
  return {id,pad,quality:layer.quality??null,seed:source.meta.options.seed,now,
    ungraded:layer.quality?ungraded:null,baseMismatch:!pad.some(Boolean)&&ungraded.sha256!==orig.sha256};
}
if(isMainThread){
  const lines=new Map();
  await Promise.all([0,1,2,3].map(k=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:k});
    worker.on('message',row=>{
      lines.set(row.id,row);
      if(lines.size%200===0)console.log(lines.size);
    });
    worker.on('error',reject);
    worker.on('exit',code=>code?reject(Error('scan '+code)):resolve());
  })));
  assert.equal(lines.size,1890);
  const data=[...byId.keys()].map(id=>lines.get(id));
  assert.ok(data.every(Boolean));
  writeFileSync(dir+'current.json',JSON.stringify(data)+'\n');
  console.log('total',data.length,'base mismatch',data.filter(r=>r.baseMismatch).length);
}else{
  for(const [i,source] of materialSources.entries()){
    if(i%4!==workerData)continue;
    for(const {key} of source.parts)parentPort.postMessage(measure(source,source.id+'#'+key));
  }
}
