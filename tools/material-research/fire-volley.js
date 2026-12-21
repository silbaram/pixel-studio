// One event clock and four independent projectile owners. Replay snapshots
// make seek and repeated playback use the same event order as the first pass.
import {createVfxEventRuntime} from '../../src/core/event-runtime.js';
import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {fps,previewRoute,source} from './combinations/forms.js';
import {length as impactLife} from './aerial-burst.js';
import {quickLife} from './fire-end-second.js';
import {thirdEndingStudy} from './fire-end-third.js';
import {put} from './study-paint.js';

const width=438,height=256;
const blank=()=>createFrame(width,height);

export function recordVolley(seed,route,rate){
  const runtime=createVfxEventRuntime({allowedOrigins:['preview'],impactLifetime:impactLife/fps});
  const {at,stop}=route,spacing=rate?fps/rate:0;
  const starts=rate?[0,spacing,2*spacing,3*spacing]:[0];
  const frames=[];
  let sequence=0,fired=0,hits=0;
  const send=(entityId,type,fields)=>{
    const result=runtime.dispatch({type,entityId,generation:1,origin:'preview',seed,
      sequence:++sequence,eventId:'volley-'+sequence,...fields});
    if(!result.accepted)throw Error(result.reason);
  };
  const item=({entityId,x,y,age})=>({entityId,x,y,age:Math.round(age*fps)});
  for(let n=0;n<=starts.at(-1)+stop+impactLife;n++){
    if(n)runtime.advance(1/fps);
    starts.forEach((start,i)=>{
      const age=n-start;
      if(age<0||age>stop)return;
      const point=at(age);
      send(i+1,age?'move':'shot',point);
      if(!age)fired++;
      if(age===stop){
        send(i+1,'hit',{...point,confirmed:true,attachment:'snapshot',duration:impactLife/fps});
        hits++;
      }
    });
    const {bodies,impacts}=runtime.snapshot();
    frames.push({fired,hits,bodies:bodies.map(item),impacts:impacts.map(item)});
  }
  return {frames,starts,spacing};
}

// Store only painted texels. The four shots share a seed and local trajectory,
// but each has its own age, world position, impact and detached wake.
function pack(f){
  const offsets=[],colors=[],lights=[];
  for(let i=0;i<f.color.length;i++){
    if(!f.color[i]&&!f.light[i])continue;
    offsets.push((Math.floor(i/f.w)-f.h/2)*width+i%f.w-f.w/2);
    colors.push(f.color[i]);
    lights.push(f.light[i]);
  }
  return {offsets:Int32Array.from(offsets),colors:Uint32Array.from(colors),lights:Uint32Array.from(lights)};
}

function stamp(frame,texels,anchor){
  const p=painterFor(frame);
  const {offsets,colors,lights}=texels;
  for(let j=0;j<offsets.length;j++){
    const i=anchor+offsets[j],c=colors[j],l=lights[j];
    if(c)put(frame,i,c,(c>>>24)/255);
    if(l)p.add(i%width,Math.floor(i/width),l);
  }
}

function coverage(frame,target,head,anchor){
  let area=0,covered=0,disk=0,overlap=0,headArea=0;
  for(let i=0;i<frame.color.length;i++)if(frame.color[i]>>>24>=128)area++;
  for(let y=-13;y<=13;y++)for(let x=-13;x<=13;x++){
    if(x*x+y*y>169)continue;
    disk++;
    if(frame.color[(target.y+y)*width+target.x+x]>>>24>=128)covered++;
  }
  if(head)for(let j=0;j<head.offsets.length;j++){
    if(head.colors[j]>>>24<128)continue;
    headArea++;
    if(frame.color[anchor+head.offsets[j]]>>>24>=128)overlap++;
  }
  return {area,covered,disk,overlap,headArea};
}

export function volleyStudy(seed=53,path='normal',orb='flow',rate=0){
  if(![0,2,3].includes(rate))throw RangeError('Invalid fire rate');
  const study=thirdEndingStudy(seed,path,orb);
  const route=previewRoute(path==='turn'?'cancel':path);
  const {stop}=route,end=route.at(stop);
  const target={x:Math.round((width+end.x-source.x)/2)-47,y:height/2};
  const anchor=point=>(point.y-end.y+target.y)*width+point.x-end.x+target.x;
  const {frames,starts,spacing}=recordVolley(seed,route,rate);
  const cache=new Map();
  function sprite(kind,age){
    const key=kind+'-'+age;
    if(!cache.has(key)){
      const f=kind==='head'||kind==='flight'?study.readSecond(age,'hit',kind==='head'?'effect':'all'):
        kind==='rapid'?study.readRapid(stop+age):
        kind==='new'?study.readThird(stop+age):study.readSecond(stop+age,'hit','all',kind==='old');
      cache.set(key,pack(f));
    }
    return cache.get(key);
  }
  function sample(n,kind,pass='all'){
    if(!Number.isInteger(n)||!frames[n]||!['long','old','new','rapid'].includes(kind)||!['all','residue','shots'].includes(pass))
      throw RangeError('Invalid volley sample');
    const {bodies,impacts}=frames[n];
    const frame=blank(),next=bodies[0];
    // Measure overlapping residue only once per cell, including older shots.
    const bursts=impacts.filter(p=>kind==='long'||p.age<quickLife);
    const impactsOn=f=>{for(const p of bursts)stamp(f,sprite(kind,p.age),anchor(p))};
    impactsOn(frame);
    const stats=coverage(frame,target,next&&sprite('head',next.age),next&&anchor(next));
    if(pass!=='residue'){
      frame.color.fill(0);
      frame.light.fill(0);
      for(const p of bodies)stamp(frame,sprite('flight',p.age),anchor(p));
      if(pass==='all')impactsOn(frame);
    }
    return {frame,stats};
  }
  return {seed,path,orb,rate,stop,spacing,frames,starts,target,length:frames.length,sample};
}
