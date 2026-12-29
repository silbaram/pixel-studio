import {readFileSync,writeFileSync} from 'node:fs';
import {createParts,materialFrame,materialSources} from '../../src/effects/material-parts/index.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {composite,clearFrame} from '../../upstream/src/core/fx.js';
import {backgrounds} from '../material-quality/measure.mjs';
import {encodePNG} from '../png.mjs';
import {createCatalogCueProject} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {materialSamples} from '../material-samples.mjs';

const dir='artifacts/material-quality/',out=dir+'sheets/';
const read=path=>JSON.parse(readFileSync(path));
const byId=new Map(materialSources.map(s=>[s.id,s]));
function player(id){
  if(id.startsWith('part-')){
    const sample=[...materialSamples()].find(s=>s.key===id);
    const p=createCatalogCueProject(sample.cue,5),compiled=compileProject(p);
    return {render:i=>renderProject(p,i/p.fps,{compiled,planesOnly:true}).frame};
  }
  const ids=id.includes('#')?[id]:byId.get(id).parts.map(p=>id+'#'+p.key);
  return createBundlePlayer({...newBundle(),timing:'original',layers:ids.map(newMaterialLayer)});
}
const details=[
  ['lightning/lightning-strike', [22,23,24,38,45,51]],
  ['moves/lightning-call', [22,23,24,38,45,51]],
  ['lightning/ball-lightning', [61,62,63,64,65,66]],
  ['lightning/ball-lightning#stroke',[61,62,63,64,65,66]],
  ['ice/ice-spikes',[24,40,41,42,43,54]],
  ['ice/frost-nova#snowflake',[3,6,9,10,11,12]],
  ['ice/frost-nova',[3,6,9,10,11,12]],
  ['ice/frost-breath',[0,9,15,22,32,35]],
  ['fire/flame-pillar',[17,19,31,43,59,71]],
  ['fire/flamethrower',[12,18,21,24,27,34]],
  ['status/burning#paint',[16,17,18,34,35,0]],
  ['status/burning',[16,17,18,34,35,0]],
  ['explosions/smoke-bomb',[29,36,60,90,101,113]],
  ['explosions/small-explosion',[8,16,25,34,51,68]],
  ['part-smoke/뭉게연기',[4,11,16,22,28,36]],
  ['part-smoke/뭉게연기/잿빛 기둥',[4,13,18,22,33,42]],
  ['scifi/emp-blast#pixels',[13,16,18,20,22,24]],
  ['fire/campfire#glow',[0,15,40,44,65,75]]
];
const extra={};
for(const {id,now} of read(dir+'current.json').filter(r=>r.now.outer)){
  const p=player(id),hits=[];
  for(let i=0;i<p.frames;i++){
    const {color,light,w,h}=p.render(i);
    let a=0,l=0,pixels=0;
    for(let j=0;j<w*h;j++){
      if(j>=w&&j<w*(h-1)&&j%w&&j%w!==w-1)continue;
      if(!(color[j]>>>24||light[j]&0xffffff))continue;
      a=Math.max(a,color[j]>>>24);
      l=Math.max(l,light[j]&255,light[j]>>>8&255,light[j]>>>16&255);
      pixels++;
    }
    if(pixels)hits.push({i,a,l,pixels});
  }
  extra[id]={hits,edgeFrames:now.edgeFrames};
}
writeFileSync(out+'edge.json',JSON.stringify(extra,null,2)+'\n');
function put(frame,mode,w,h,W,X,Y,data,bounds){
  const rgba=new Uint8ClampedArray(frame.color.length*4);
  const unlit=mode==='off'||mode==='brightOff';
  const bg=mode==='bright'||mode==='brightOff'?backgrounds.bright:backgrounds.dark;
  composite(unlit?{...frame,light:new Uint32Array(frame.light.length)}:frame,rgba,bg);
  const [l,t,r,b]=bounds??[0,0,frame.w,frame.h],scale=Math.min((w-4)/(r-l),(h-4)/(b-t),6);
  for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
    const a=Math.floor((l+r)/2+(x+1-w/2)/scale),c=Math.floor((t+b)/2+(y+1-h/2)/scale);
    const index=4*((Y*h+y)*W+X*w+x);
    if(a<0||c<0||a>=frame.w||c>=frame.h)continue;
    const j=4*(c*frame.w+a);
    data[index]=rgba[j];data[index+1]=rgba[j+1];data[index+2]=rgba[j+2];data[index+3]=255;
  }
}
for(const [n,[id,frames]] of details.entries()){
  const p=player(id),w=222,h=164,W=w*6,H=h*4,data=new Uint8ClampedArray(4*W*H).fill(80);
  let l=Infinity,t=Infinity,r=0,b=0;
  for(const i of frames){
    const f=p.render(i);
    for(let j=0;j<f.color.length;j++)if(f.color[j]>>>24||f.light[j]&0xffffff){
      const x=j%f.w,y=Math.floor(j/f.w);
      l=Math.min(x,l);t=Math.min(y,t);r=Math.max(x+1,r);b=Math.max(y+1,b);
    }
  }
  for(const [col,i] of frames.entries()){
    const f=p.render(i);
    for(const [row,mode] of ['dark','bright','off','brightOff'].entries())put(f,mode,w,h,W,col,row,data,[l,t,r,b]);
  }
  writeFileSync(out+'D'+String(n+1).padStart(2,'0')+'.png',encodePNG(W,H,data));
}
writeFileSync(out+'D.json',JSON.stringify(details)+'\n');
console.log(extra);
const sources=read(out+'S.json');
for(let k=0;k<sources.length;k+=9){
  const batch=sources.slice(k,k+9),w=146,h=103,W=w*5,H=h*batch.length,data=new Uint8ClampedArray(4*W*H).fill(80);
  for(const [row,{id,frames}] of batch.entries()){
    const fx=createParts(id),frame=materialFrame(id);
    for(let i=0;i<=Math.max(...frames);i++){
      if(i)fx.update(1/30);
      if(!frames.includes(i))continue;
      fx.draw(clearFrame(frame));
      for(const [col,f] of frames.entries())if(i===f)put(frame,'dark',w,h,W,col,row,data);
    }
  }
  writeFileSync(out+'N'+batch[0].page.slice(1)+'.png',encodePNG(W,H,data));
}
