// Sample the archived 5-4 strip at native resolution. The first paint keeps
// its coverage; the second stabilizes the root before sampling the same path.
import {cycle,reach,scene,standalone} from './combinations/forms.js';
import {follow,render} from './combinations/render.js';
import {icePalette} from './ice-orb.js';
import {validSeed} from '../../src/core/seed.js';
import {coldStrip} from './ice-trail-cold.js';
import {chillStrip} from './ice-trail-chill.js';

const {abs,min,max}=Math;

// Two broad planes meet at the axis. A short oblique cut belongs only to the
// thick root. Beyond it the bevels converge and the last row stays continuous.
function facet(d,y,above,below){
  if(y< -above||y>below)return y<0?4:3; // existing translucent wisps
  if(y===0)return d<32?6:d<46?5:d<58?4:3;
  if(y<0){
    const h=-y;
    if(d<29){
      const fold=d-19+h*.88;
      if(h===above)return d<18?5:4;
      if(abs(fold)<.65)return 6;
      if(fold<0){
        if(h===above-1)return 6;
        return h<1+d*.13||d>13+h*.18?5:4;
      }
      if(h===above-1&&d<26)return 6;
    }
    if(h===1&&d<45)return d<27?5:4;
    if(h===above&&above>2)return 5;
    return h+d*.14<7.5?4:3;
  }
  if(y===below)return below>2?1:2;
  if(d<29){
    const cut=d-19+y;
    if(abs(cut)<.64)return 5;
    if(cut<0){
      if(y===below-1&&y>2)return 4;
      return d+.91*y<12?3:y<.37*below?4:2;
    }
    if(y===below-1&&below>=4)return 3;
  }
  if(y===1&&d<44)return 4;
  return d+5*y<45?3:2;
}

// The reflection travels away from the attachment. The smaller return on
// the dark side follows the crest. No new particles, glow or opacity.
function reflection(tone,d,y,front){
  if(y===0){
    // Retire the trailing edge before the next pass starts at the root.
    const span=min(21,(cycle/2-1)*4-front);
    if(d<=front&&d>front-span){
      if(d<50&&d>front-18)return 7;
      return max(tone,d<52?6:d<61?5:4);
    }
  }
  if(y<0){
    // Narrow as the bevel thins. Let the ridge lead and keep the outside
    // contour visible even at the peak.
    const dist=abs(d-front-y*.88+(d-19-y*.88>0?2:0));
    if(y===-1&&d<46&&d>front-13&&d<front)return max(tone,6);
    if(d<46&&y>=-7){
      if(dist<1.3&&d<29&&y>-6)return 7;
      if(dist<2.5&&d<37)return max(tone,6);
      if(dist<4.4)return max(tone,5);
    }
    if(front>=8&&front<=12&&abs(d-12)+abs(y+8)<2)return 7;
  }
  if(y>0&&y<4&&d<30&&tone>1){
    const dist=abs(d-front+2.5+.62*y);
    if(dist<2.4)return max(tone,dist<1.2?6:5);
  }
  return tone;
}

// Use the unmodulated 5-4 profile for the crystal. Measure the outer edge
// of the solid strip only, so translucent wisps never widen the new root.
function steadyRoot(strip,pivot){
  const {w}=strip,color=strip.color.slice();
  const root=24,tail=34;
  for(let d=0;d<tail;d++){
    const i=pivot.y*w+pivot.x-d;
    const cap=min(1,(d+2)/13);
    const taper=1-max(0,(d-11)/(78-11));
    const width=10*cap*taper*taper;
    const blend=max(0,(d-root)/(tail-root));
    for(const step of [-w,w]){
      let extent=0;
      while(color[i+(extent+1)*step]>>>24===255)extent++;
      const fixed=width*(step<0?1:.79);
      const edge=Math.round(fixed+(extent-fixed)*blend);
      // The common paint pass replaces these opaque mask samples with ink.
      for(let j=extent+1;j<=edge;j++)color[i+j*step]=0xff000000;
      for(let j=edge+1;j<=extent;j++)color[i+j*step]=0;
    }
  }
  return {...strip,color};
}

function paint(strip,pivot,n){
  const {w,color}=strip;
  const base=color.slice(),moving=color.slice();
  const front=4*(n%(cycle/2));
  for(let d=0;d<=reach;d++){
    const i=pivot.y*w+pivot.x-d;
    if(!color[i])continue;
    let above=0,below=0;
    while(color[i-(above+1)*w])above++;
    while(color[i+(below+1)*w])below++;
    for(let y=-max(6,above);y<=max(4,below);y++){
      const k=i+y*w,alpha=color[k]&0xff000000;
      if(!alpha)continue;
      const tone=facet(d,y,above,below);
      const lit=y< -above||y>below?tone:reflection(tone,d,y,front);
      base[k]=alpha|(icePalette[tone]&0xffffff);
      moving[k]=alpha|(icePalette[lit]&0xffffff);
    }
  }
  return {planes:{...strip,color:base},candidate:{...strip,color:moving}};
}

function frostLayers(steady,part,project){
  const cold=project(coldStrip(steady.candidate,part)),crystal=project(steady.candidate);
  const color=crystal.color.slice();
  for(let i=0;i<color.length;i++)if(cold.color[i])color[i]=cold.color[i];
  return {steady:crystal,cold,frost:{...crystal,color}};
}

// The projectile needs the third drawing only, with no synthetic end event.
export function iceWake(part){
  const local=standalone('trail','ice',part.seed,part.age);
  const steady=paint(steadyRoot(render(local),local.pivot),local.pivot,local.age);
  return frostLayers(steady,part,f=>follow(f,part)).frost;
}

export function iceTrailStudy(seed=53,route='solo'){
  if(!validSeed(seed)||!['solo','normal','bend'].includes(route))throw RangeError('Invalid trail study');
  const flight=route==='solo'?null:scene({orb:'ice',trail:'ice',burst:'ice'},route,seed);
  const length=flight?flight.stop:cycle;
  // Distance flown up to each frame. Round four anchors its mist to it.
  const odometer=[0];
  for(let k=1;flight&&k<length;k++){
    const {parts}=flight.states[k],{parts:before}=flight.states[k-1];
    const a=(before.trail??before.orb).point,b=(parts.trail??parts.orb).point;
    odometer.push(odometer[k-1]+Math.hypot(b.x-a.x,b.y-a.y));
  }
  const cache=new Map();
  function read(n){
    if(!Number.isInteger(n)||n<0||n>=length)throw RangeError('Invalid trail frame');
    if(cache.has(n))return cache.get(n);
    const local=standalone('trail','ice',seed,n);
    const part=flight?flight.states[n].parts.trail:local;
    // No travelled distance on launch. Exclude the orb and impact entirely.
    if(!part)return null;
    const strip=render(local);
    const {planes,candidate}=paint(strip,local.pivot,local.age);
    const steady=paint(steadyRoot(strip,local.pivot),local.pivot,local.age);
    const project=f=>flight?follow(f,part):f;
    const sample={point:part.point,pivot:part.pivot,original:project(strip),
      planes:project(planes),candidate:project(candidate),
      steadyPlanes:project(steady.planes),...frostLayers(steady,part,project)};
    const travelled=flight?a=>n-a<1?null:odometer[n]-odometer[n-a]:undefined;
    sample.chill=project(chillStrip(steady.candidate,part,travelled));
    // Path sampling can close the one-pixel gap at a joint. Reopen it.
    const ink=sample.steady.color,fourth=ink.slice(),mist=sample.chill.color,{w}=sample.chill;
    for(let i=0;i<fourth.length;i++){
      if(!mist[i])continue;
      if(ink[i]||ink[i-1]||ink[i+1]||ink[i-w]||ink[i+w])mist[i]=0;
      else fourth[i]=mist[i];
    }
    sample.fourth={...sample.steady,color:fourth};
    cache.set(n,sample);
    return sample;
  }
  return {length,read};
}
