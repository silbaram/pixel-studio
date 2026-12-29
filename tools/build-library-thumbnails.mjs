// The cards of the library that have no picture yet: the separate materials and the ten effects that are only there as materials.
// node tools/build-library-thumbnails.mjs [--check]
import {readFile,writeFile} from 'node:fs/promises';
import {composite} from '../upstream/src/core/fx.js';
import {createCatalogCueProject} from '../src/core/guided-authoring.js';
import {renderProject} from '../src/core/runtime.js';
import {createBundlePlayer} from '../src/effects/material-parts/bundle.js';
import {kitCue,kitEffects,kitFocusTime} from '../src/effects/kit-materials.js';
import {kitMaterials} from '../src/effects/assembly/material.js';
import {pickWhole} from '../studio/materials/revisions.js';
import {finishedEffects} from '../studio/materials/library-items.js';
import {encodePNG} from './png.mjs';

const W=160,H=100,PAPER=[16,23,34],check=process.argv.includes('--check');
const filled=rgba=>{let n=0;for(let i=3;i<rgba.length;i+=4)if(rgba[i]>10)n++;return n;};
/** The drawn part of a picture, at most twice its size, in the middle of a card. What is not stronger than `faint` does not count as drawn, except in one that has no rim: there it would be a straight edge. */
function card({width,height,rgba},faint=10){
  let x0=width,y0=height,x1=-1,y1=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(rgba[(y*width+x)*4+3]>faint){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  if(x1<0)throw Error('A card without a picture');
  const sw=x1-x0+1,sh=y1-y0+1,scale=Math.min(2,(W-16)/sw,(H-16)/sh),dw=Math.max(1,Math.floor(sw*scale)),dh=Math.max(1,Math.floor(sh*scale));
  const left=Math.floor((W-dw)/2),top=Math.floor((H-dh)/2),out=new Uint8ClampedArray(W*H*4);
  for(let i=0;i<W*H;i++)out.set([...PAPER,255],i*4);
  for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
    const from=((y0+Math.min(sh-1,Math.floor(y/scale)))*width+x0+Math.min(sw-1,Math.floor(x/scale)))*4,to=((y+top)*W+x+left)*4,a=rgba[from+3]/255;
    for(let k=0;k<3;k++)out[to+k]=Math.round(rgba[from+k]*a+out[to+k]*(1-a));
  }
  return encodePNG(W,H,out);
}
function whole(id){
  const player=createBundlePlayer(pickWhole(id)),{w:width,h:height}=player.frame;
  let best=null,most=0;
  // eight moments of the first two thirds: the effect at its largest
  for(let i=1;i<=8;i++){
    const rgba=new Uint8ClampedArray(width*height*4);composite(player.render(Math.floor(player.frames*i/12)),rgba);
    const n=filled(rgba);if(n>most){most=n;best=rgba;}
  }
  return card({width,height,rgba:best});
}
const cards=[
  ...kitEffects.map(e=>[e.id,()=>{const cue=kitCue(e);return card(renderProject(createCatalogCueProject(cue,42),kitFocusTime(cue)),kitMaterials.get(e.kit.id).fades?0:10);}]),
  ...finishedEffects.filter(e=>e.whole).map(e=>[e.id,()=>whole(e.whole)])
];
let stale=0;
for(const [id,draw] of cards){
  const file=new URL('../studio/thumbnails/'+id+'.png',import.meta.url),png=draw();
  if(!check)await writeFile(file,png);
  else if(!Buffer.from(png).equals(await readFile(file).catch(()=>Buffer.alloc(0)))){stale++;console.error('Out of date: '+id);}
}
console.log(cards.length+(check?' cards checked, '+stale+' out of date.':' cards drawn.'));
if(stale)process.exitCode=1;
