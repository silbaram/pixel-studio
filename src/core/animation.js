/** Declarative bounded property tracks. Sampling never executes effect source. */
export const TRACK_PROPERTIES=Object.freeze({x:[-2048,2048],y:[-2048,2048],angle:[-36000,36000],scale:[.1,3],opacity:[0,1],timeOffset:[-30,30],timeScale:[.1,4]});
export const TRACK_LIMITS=Object.freeze({keysPerTrack:64,totalKeys:1024});
export const EASINGS=Object.freeze(['linear','hold','ease-in','ease-out','ease-in-out']);
function finite(v,lo,hi){return typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;}
export function validateEasing(easing='linear'){
 if(EASINGS.includes(easing))return easing;
 if(Array.isArray(easing)&&easing.length===4&&easing.every(v=>finite(v,0,1)))return easing;
 throw new Error('easing must be linear, hold, ease-in, ease-out, ease-in-out or four bounded cubic-bezier controls');
}
export function validateLayerTracks(tracks,duration,label='layer'){
 if(tracks===undefined)return 0;
 if(!tracks||typeof tracks!=='object'||Array.isArray(tracks))throw new Error(`${label} tracks must be an object`);
 let count=0;
 for(const [property,keys] of Object.entries(tracks)){
  if(!Object.hasOwn(TRACK_PROPERTIES,property))throw new Error(`${label} unknown track property ${property}`);
  if(!Array.isArray(keys)||keys.length<1||keys.length>TRACK_LIMITS.keysPerTrack)throw new Error(`${label} ${property} needs 1–${TRACK_LIMITS.keysPerTrack} keys`);
  let previous=-Infinity;const [lo,hi]=TRACK_PROPERTIES[property];
  for(const key of keys){
   if(!key||typeof key!=='object'||Array.isArray(key)||!finite(key.time,0,duration)||key.time<=previous)throw new Error(`${label} ${property} key times must be finite, strictly increasing and inside the duration`);
   if(!finite(key.value,lo,hi))throw new Error(`${label} ${property} key values must be finite between ${lo} and ${hi}`);
   validateEasing(key.easing);previous=key.time;count++;
  }
 }
 return count;
}
const cubic=(a,b,t)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;
export function easeTrack(u,easing='linear'){
 u=Math.max(0,Math.min(1,u));
 if(easing==='hold')return u===1?1:0;
 if(easing==='ease-in')return u*u;
 if(easing==='ease-out')return 1-(1-u)*(1-u);
 if(easing==='ease-in-out')return u*u*(3-2*u);
 if(Array.isArray(easing)){
  if(u===0||u===1)return u;
  let lo=0,hi=1;
  for(let i=0;i<32;i++){const mid=(lo+hi)/2;if(cubic(easing[0],easing[2],mid)<u)lo=mid;else hi=mid;}
  return cubic(easing[1],easing[3],(lo+hi)/2);
 }
 return u;
}
/** Keys must have passed validateLayerTracks. Ends are held; easing belongs to the outgoing key. */
export function sampleTrack(keys,time){
 if(time<=keys[0].time)return keys[0].value;
 const last=keys.at(-1);if(time>=last.time)return last.value;
 for(let i=0;i<keys.length-1;i++){const left=keys[i],right=keys[i+1];if(time<right.time){const u=(time-left.time)/(right.time-left.time),q=easeTrack(u,left.easing);return left.value+(right.value-left.value)*q;}}
 return last.value;
}
export function sampleLayerConfig(config,time){
 if(!config.tracks)return config;
 const result={...config};for(const [property,keys] of Object.entries(config.tracks))result[property]=sampleTrack(keys,time);return result;
}
