import {clipFrames,materials} from './rules.js';

// Pre-composite RGB channel sum and fully opaque white area, never the
// number of nearly-white pixels after a background or glow was applied.
export function measureFlash({color,light}){
  let rgb=0,white=0;
  for(let i=0;i<light.length;i++){
    const c=light[i];
    rgb+=(c&255)+((c>>>8)&255)+((c>>>16)&255);
    if(color[i]===0xffffffff)white++;
  }
  return {rgb,white};
}

export function whiteMask(frame){
  return {...frame,color:frame.color.map(c=>c===0xffffffff?c:0),light:new Uint32Array(frame.light.length)};
}

export function sampleTiming(rule,read){
  const tracks=materials.map(()=>[]);
  for(let i=0;i<clipFrames;i++){
    // The readers recycle frames. Retain only measurements.
    read(rule,0,i).forEach(({n,frame},j)=>tracks[j].push({n,...measureFlash(frame)}));
  }
  return tracks.map(points=>{
    const peak=points.reduce((best,p)=>p.rgb>best.rgb?p:best);
    const maxWhite=Math.max(...points.map(p=>p.white));
    return {points,peak,maxWhite};
  });
}
