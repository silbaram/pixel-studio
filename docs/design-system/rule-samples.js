import {inspectStrike} from '../../tools/electric-study/strike-analysis.js';
import {inspectSmoke,inspectProbe} from '../../tools/material-research/smoke-analysis.js';
import {inspectIce,inspectIceDetails} from '../../tools/material-research/ice-analysis.js';
import {materials,seed,clipFrames} from './rules.js';

// Keep native pixel size and the original ground line. Only pad around the
// frame. In particular the ice effect grows rightwards from its left anchor.
export const size=264,ground=228;
const blank=new Uint32Array(size*size);
const unlit=frame=>({...frame,light:blank.subarray(0,frame.w*frame.h)});
export function placement({w,h,oy}){
  const left=(size-w)/2,top=ground+oy;
  if(left<0||top<0||top+h>size)throw RangeError('Invalid study dimensions');
  return {left,top};
}

// Readers reuse their buffers. Render each returned row before seeking again.
export function createRuleReader(){
  const full=inspectStrike('all',seed),channel=inspectStrike('channel',seed);
  const smoke=inspectSmoke(seed),probe=inspectProbe(seed);
  const ice=inspectIce(seed),detail=inspectIceDetails(seed);
  const readers={
    strike:{
      full,channel,channelColor:n=>unlit(channel(n))
    },
    smoke:{
      full:n=>smoke(n).all,flat:n=>smoke(n).flat,cloud:n=>smoke(n).cloud,
      lower:n=>probe(n,'lower'),rim:n=>probe(n,'rim'),color:n=>unlit(smoke(n).all)
    },
    ice:{
      full:n=>ice(n).original,body:n=>ice(n).body,back:n=>ice(n,'back').variant,
      flash:n=>ice(n,'flash').variant,silhouette:n=>detail(n,'silhouette').views[2],
      rimtone:n=>detail(n,'rimtone').views[1]
    }
  };
  return (rule,side,offset=null)=>{
    if(side!==0&&side!==1)throw RangeError('Invalid comparison side');
    if(offset!==null&&(!Number.isInteger(offset)||offset<0||offset>=clipFrames))throw RangeError('Invalid clip frame');
    return materials.map(({key},i)=>{
      const entry=rule.examples[i];
      const shot=offset===null?entry.shots[side]:{pass:'full',n:entry.start+offset,label:'원본 재생'};
      const frame=readers[key][shot.pass](shot.n);
      return {...shot,frame};
    });
  };
}
