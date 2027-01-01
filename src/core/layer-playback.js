import {EASINGS,easeTrack} from './animation.js';

export const neutralKey=Object.freeze({time:0,x:0,y:0,angle:0,scale:1,opacity:1,tint:'#ffffff',easing:'linear'});
const fields=Object.keys(neutralKey);
const ranges={time:[0,1],x:[-512,512],y:[-512,512],angle:[-720,720],scale:[.1,4],opacity:[0,1]};

export function canAnchorToFeet(item,doc){
 return !doc?.scene&&item.trigger==='contact'&&item.attachment==='snapshot';
}

// Both the editable document and the portable recipe use normalized cycle time.
// Resizing a clip preserves the relative positions of its keys.
export function validatePlayback(item,doc){
 if(item.anchorToFeet!==undefined&&(item.anchorToFeet!==true||!canAnchorToFeet(item,doc)))
  throw Error('발밑 고정은 투사체가 명중한 위치에 남는 레이어에서만 사용할 수 있습니다.');
 if(item.cycle!==undefined&&(!Number.isFinite(item.cycle)||item.cycle<1/120||item.cycle>30))
  throw Error('반복 주기는 1/120초에서 30초까지입니다.');
 if(item.untilEnd!==undefined&&(item.untilEnd!==true||item.attachment!=='follow'))
  throw Error('대상을 따라가는 효과만 종료 시점까지 반복할 수 있습니다.');
 if(item.blend!==undefined&&item.blend!=='add')throw Error('지원하지 않는 합성 방식입니다.');
 if(item.track!==undefined)validateTrack(item.track);
 if(item.motion===undefined)return;
 if(!Array.isArray(item.motion)||item.motion.length<1||item.motion.length>64)
  throw Error('레이어마다 키프레임은 1~64개까지 사용할 수 있습니다.');
 let previous=-1;
 for(const key of item.motion){
  if(!key||typeof key!=='object'||Object.keys(key).some(k=>!fields.includes(k))||
     !EASINGS.includes(key.easing)||typeof key.tint!=='string'||!/^#[0-9a-f]{6}$/i.test(key.tint))
   throw Error('키프레임의 색상과 보간 방식을 확인하세요.');
  for(const [field,[min,max]] of Object.entries(ranges)){
   if(!Number.isFinite(key[field])||key[field]<min||key[field]>max)throw Error('키프레임 범위 초과 · '+field);
  }
  if(key.time<=previous)throw Error('키프레임 위치가 겹치거나 순서가 잘못되었습니다.');
  previous=key.time;
 }
}

export function playbackFields(item){
 const result={};
 for(const k of ['cycle','untilEnd','blend','motion','track','anchorToFeet'])if(item[k]!==undefined)result[k]=item[k];
 return result;
}

// ---- the way of another layer. A layer that keeps to one carries a copy of what moves it, so a recipe needs nothing but its own binding.
export function trackOf({delay,duration,cycle,offsetX,offsetY,motion}){
 return {delay,duration,...(cycle!==undefined?{cycle}:{}),x:offsetX,y:offsetY,...(motion?{motion}:{})};
}
function validateTrack(track){
 if(!track||typeof track!=='object'||Object.keys(track).some(k=>!['delay','duration','cycle','x','y','motion'].includes(k)))throw Error('따라갈 위치를 확인하세요.');
 for(const [key,min,max] of [['delay',0,300],['duration',.001,300],['x',-512,512],['y',-512,512]])
  if(!Number.isFinite(track[key])||track[key]<min||track[key]>max)throw Error('따라갈 위치의 범위 초과 · '+key);
 const {cycle,motion}=track;
 validatePlayback({cycle,motion});
}
/** Where the layer of a track stands at its own age. Before its start it waits at its first place, and after its end it keeps the last one. */
export function trackPosition({duration,cycle,x,y,motion},age){
 const own=Math.max(0,Math.min(duration,age));
 const key=sampleMotion(motion,!cycle?own/duration:own<duration?cycleFraction(own,cycle):duration/cycle%1||1);
 return {x:x+key.x,y:y+key.y};
}

export function cycleFraction(age,period){
 const t=age/period;
 return Math.max(0,t-Math.floor(t+1e-9));
}

export function sampleMotion(keys,time){
 if(!keys?.length)return neutralKey;
 const b=keys.findIndex(k=>k.time>=time);
 if(b<0)return keys.at(-1);
 if(b===0||keys[b].time===time)return keys[b];
 const left=keys[b-1],right=keys[b];
 const f=easeTrack((time-left.time)/(right.time-left.time),left.easing);
 const mix=(a,b)=>a+(b-a)*f;
 const sample={time,easing:left.easing,tint:'#'};
 for(const key of ['x','y','angle','scale','opacity'])sample[key]=mix(left[key],right[key]);
 for(const i of [1,3,5]){
  const channel=k=>parseInt(k.tint.slice(i,i+2),16);
  sample.tint+=Math.round(mix(channel(left),channel(right))).toString(16).padStart(2,'0');
 }
 return sample;
}

// Operate on the fresh source frame only. Color is straight alpha, light additive.
export function shadeLayer(frame,{opacity,tint},additive){
 if(opacity===1&&tint==='#ffffff'&&!additive)return;
 const gain=[1,3,5].map(i=>parseInt(tint.slice(i,i+2),16)/255);
 for(let i=0;i<frame.color.length;i++){
  const c=frame.color[i],l=frame.light[i];
  if(!(c>>>24)&&!(l&0xffffff))continue;
  const alpha=(c>>>24)*opacity;
  let color=Math.round(alpha)<<24,light=0;
  for(let j=0;j<3;j++){
   const shift=8*j,v=((c>>>shift)&255)*gain[j];
   color|=Math.round(v)<<shift;
   const emission=((l>>>shift)&255)*gain[j]*opacity+(additive?v*alpha/255:0);
   light|=Math.min(255,Math.round(emission))<<shift;
  }
  frame.color[i]=additive?0:color;
  frame.light[i]=light;
 }
}
