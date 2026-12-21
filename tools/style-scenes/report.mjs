import {readFileSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {frameToRGBA,inspectFrame} from '../../src/core/runtime.js';
import {encodePNG} from '../png.mjs';
import {effects,sequence,optionsFor} from './sequence.js';
import {width,height} from './brush.js';
import {renderStudy} from './render.js';

const styles=['detail','retro'];
const ids=Object.keys(effects);
const W=width*4,H=height*ids.length;
const rows=[];
let frames=0;
for(const id of ids)for(const scenario of optionsFor(id)){
  frames+=sequence(id,scenario).states.length*styles.length*2;
}
console.log('Scenario frames, two seeds and two styles',frames);

for(const style of styles){
  const out=Buffer.alloc(W*H*4);
  for(const [row,id] of ids.entries()){
    const clip=sequence(id);
    const run=()=>{
      for(const s of clip.states)renderStudy(s,style);
    };
    run();
    const costs=Array.from({length:5},()=>{
      const t=performance.now();
      run();
      return (performance.now()-t)/clip.states.length;
    }).sort((a,b)=>a-b);
    const count=[];
    for(const {at,pose} of clip.marks){
      const frame=renderStudy(clip.states[at],style);
      const stats=inspectFrame(frame);
      if(stats.clipped||!stats.colorPixels)throw Error('Bad pose '+id+' '+at);
      count.push(stats.colorPixels);
      const rgba=frameToRGBA(frame,'composite','#101721');
      for(let y=0;y<height;y++){
        out.set(rgba.subarray(y*width*4,(y+1)*width*4),((row*height+y)*W+pose*width)*4);
      }
    }
    rows.push({id,style,'ms/frame':+costs[2].toFixed(3),pixels:count.join(' / ')});
  }
  const file=new URL('../../docs/archive/design-system/scenes-'+style+'.png',import.meta.url);
  const png=encodePNG(W,H,out);
  if(process.argv.includes('--write'))writeFileSync(file,png);
  else if(!readFileSync(file).equals(png))throw Error('Review changed scene sheet '+file.pathname);
}
console.table(rows);

// The dummy has a solid radius of 13 pixels. Count occupied colour pixels,
// excluding the halo, at the first three contact frames.
const clip=sequence('fireball');
for(const compact of [false,true]){
  const occupied=[0,1,2].map(i=>{
    const frame=renderStudy(clip.states[clip.contact+i],'detail',{compact});
    let count=0;
    for(let y=-13;y<=13;y++)for(let x=-13;x<=13;x++){
      if(x*x+y*y<=169&&(frame.color[(height/2+y)*width+width/2+x]>>>24))count++;
    }
    return count;
  });
  console.log(compact?'small':'large',occupied);
}
