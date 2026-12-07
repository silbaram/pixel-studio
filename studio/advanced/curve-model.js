/** Pure UI editing helpers. Tracks use global seconds; easing belongs to the left key.
 * Edits return {keys,index,time}; an empty track returns index=-1,time=null.
 * Remove the property from layer.tracks when deleteKey returns an empty array.
 */
import {TRACK_PROPERTIES,TRACK_LIMITS,validateLayerTracks,validateEasing,sampleTrack} from '../../src/core/animation.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function finite(v,label){if(typeof v!=='number'||!Number.isFinite(v))throw new Error(`${label} must be finite`);return v;}
function bounds(property){if(!Object.hasOwn(TRACK_PROPERTIES,property))throw new Error(`Unknown track property: ${property}`);return TRACK_PROPERTIES[property];}
function options(o){bounds(o.property);finite(o.duration,'duration');if(o.duration<=0)throw new Error('duration must be positive');const fps=o.fps??60;finite(fps,'fps');if(fps<=0)throw new Error('fps must be positive');return {...o,fps,snap:o.snap??true};}
function copy(keys){return keys.map(k=>({...k,...(Array.isArray(k.easing)?{easing:[...k.easing]}:{})}));}
function check(keys,o){if(!Array.isArray(keys))throw new Error('keys must be an array');if(keys.length)validateLayerTracks({[o.property]:keys},o.duration);}
function selection(keys,index){return {keys,index,time:index<0?null:keys[index].time};}
function checkIndex(keys,index){if(!Number.isInteger(index)||index<0||index>=keys.length)throw new Error('Selected key index is out of range');}
function keyValue(value,property){const [lo,hi]=bounds(property);return clamp(finite(value,'value'),lo,hi);}
/** Quantize to the nearest frame, preserving the exact duration endpoint. */
export function snapKeyTime(time,duration,fps=60,snap=true){finite(time,'time');finite(duration,'duration');finite(fps,'fps');if(duration<=0||fps<=0)throw new Error('duration and fps must be positive');const t=clamp(time,0,duration);if(!Number.isFinite(t*fps))throw new Error('time and fps exceed numeric precision');return snap&&t!==duration?clamp(Math.round(t*fps)/fps,0,duration):t;}
/** Current totalKeys includes this track. Omit only if project-wide count is unavailable. */
export function upsertKey(keys,opts){
 const o=options(opts);check(keys,o);const time=snapKeyTime(o.time,o.duration,o.fps,o.snap),value=keyValue(o.value,o.property);
 let index=keys.findIndex(k=>Math.abs(k.time-time)<=Number.EPSILON*4*Math.max(Math.abs(k.time),Math.abs(time)));const adding=index<0;
 if(adding&&keys.length>=TRACK_LIMITS.keysPerTrack)throw new Error(`Track limit is ${TRACK_LIMITS.keysPerTrack} keys`);
 if(o.totalKeys!==undefined){if(!Number.isInteger(o.totalKeys)||o.totalKeys<keys.length)throw new Error('totalKeys must include all current track keys');if(o.totalKeys+(adding?1:0)>TRACK_LIMITS.totalKeys)throw new Error(`Project limit is ${TRACK_LIMITS.totalKeys} keys`);}
 if(o.easing!==undefined)validateEasing(o.easing);
 const next=copy(keys),key={time,value};if(o.easing!==undefined)key.easing=Array.isArray(o.easing)?[...o.easing]:o.easing;
 if(adding){next.push(key);next.sort((a,b)=>a.time-b.time);index=next.findIndex(k=>k.time===time);}else next[index]={...next[index],...key};
 return selection(next,index);
}
// The next representable double avoids arbitrary time epsilons on short timelines.
function adjacent(value,up){if(value===0)return up?Number.MIN_VALUE:-Number.MIN_VALUE;const view=new DataView(new ArrayBuffer(8));view.setFloat64(0,value);let bits=view.getBigUint64(0);bits+=(value>0)===up?1n:-1n;view.setBigUint64(0,bits);return view.getFloat64(0);}
/** Move without swapping keys. A collision clamps to the nearest legal frame;
 * when no frame fits between imported fractional neighbors, retain original time.
 * Finite out-of-range values are clamped; invalid values and easing throw.
 */
export function moveKey(keys,index,opts){
 const o=options(opts);check(keys,o);checkIndex(keys,index);const next=copy(keys),key=next[index];
 if(o.time!==undefined){let time=snapKeyTime(o.time,o.duration,o.fps,o.snap);const lo=index?adjacent(keys[index-1].time,true):0,hi=index<keys.length-1?adjacent(keys[index+1].time,false):o.duration;
  if(o.snap){let frameLo=Math.ceil(lo*o.fps)/o.fps,frameHi=Math.floor(hi*o.fps)/o.fps;
   // Floating multiplication may round a strict neighbor bound back onto its key.
   if(index&&frameLo<=keys[index-1].time)frameLo=(Math.floor(keys[index-1].time*o.fps)+1)/o.fps;
   if(index<keys.length-1&&frameHi>=keys[index+1].time)frameHi=(Math.ceil(keys[index+1].time*o.fps)-1)/o.fps;
   if(index===keys.length-1&&time===o.duration)time=clamp(time,lo,hi);
   else time=frameLo<=frameHi?clamp(time,frameLo,frameHi):key.time;
  }else time=clamp(time,lo,hi);
  key.time=time;
 }
 if(o.value!==undefined)key.value=keyValue(o.value,o.property);
 if(o.easing!==undefined){validateEasing(o.easing);key.easing=Array.isArray(o.easing)?[...o.easing]:o.easing;}
 check(next,o);return selection(next,index);
}
/** Select the following key, or the previous key when deleting the final key. */
export function deleteKey(keys,index){checkIndex(keys,index);const next=copy(keys);next.splice(index,1);return selection(next,next.length?Math.min(index,next.length-1):-1);}
/** Resolve a stored selected time after edits; nearest key wins, earlier on ties. */
export function findKeyIndex(keys,time){finite(time,'time');let index=-1,distance=Infinity;keys.forEach((k,i)=>{const d=Math.abs(k.time-time);if(d<distance){distance=d;index=i;}});return index;}
const DEFAULT_RANGES={x:[-128,128],y:[-128,128],angle:[-180,180],scale:[.1,3],opacity:[0,1],timeOffset:[-1,1],timeScale:[.1,4]};
/** Meaningful stable baseline, expanded for existing key values within core bounds. */
export function curveValueRange(property,keys=[]){const [lo,hi]=bounds(property),base=DEFAULT_RANGES[property];let min=base[0],max=base[1];for(const k of keys){finite(k.value,'value');min=Math.min(min,k.value);max=Math.max(max,k.value);}const pad=(max-min)*.08;return [clamp(min===base[0]?min:min-pad,lo,hi),clamp(max===base[1]?max:max+pad,lo,hi)];}
/** Padding is a uniform pixel inset. Inverse functions clamp to graph bounds.
 * Layout coordinates are local SVG/canvas pixels, independent of DOM sizing.
 */
export function createCurveLayout({property,keys=[],duration,width,height,padding=20,valueRange}){
 const o=options({property,duration});check(keys,o);finite(width,'width');finite(height,'height');finite(padding,'padding');if(padding<0||width<=padding*2||height<=padding*2)throw new Error('Graph dimensions must exceed twice padding');
 const range=valueRange??curveValueRange(property,keys);if(!Array.isArray(range)||range.length!==2)throw new Error('valueRange must have two bounds');const min=finite(range[0],'range minimum'),max=finite(range[1],'range maximum');if(min>=max)throw new Error('valueRange must be increasing');
 const left=padding,top=padding,right=width-padding,bottom=height-padding;
 return {property,duration,width,height,padding,left,top,right,bottom,plotWidth:right-left,plotHeight:bottom-top,valueMin:min,valueMax:max,valueRange:[min,max],timeToX:t=>left+clamp(finite(t,'time')/duration,0,1)*(right-left),valueToY:v=>bottom-clamp((finite(v,'value')-min)/(max-min),0,1)*(bottom-top),xToTime:x=>clamp((finite(x,'x')-left)/(right-left),0,1)*duration,yToValue:y=>min+clamp((bottom-finite(y,'y'))/(bottom-top),0,1)*(max-min)};
}
/** {x,y,time,value} points, including exact keys and vertical hold jumps.
 * Empty tracks produce []; scalar fallback belongs to the caller.
 */
export function sampleCurve(keys,layout,{samples=160}={}){
 if(!Number.isInteger(samples)||samples<2||samples>8192)throw new Error('samples must be an integer from 2 to 8192');check(keys,layout);if(!keys.length)return [];
 const times=new Set(keys.map(k=>k.time));for(let i=0;i<samples;i++)times.add(layout.duration*i/(samples-1));const result=[];
 for(const time of [...times].sort((a,b)=>a-b)){const index=keys.findIndex(k=>k.time===time);if(index>0&&keys[index-1].easing==='hold'){const value=keys[index-1].value;result.push({time,value,x:layout.timeToX(time),y:layout.valueToY(value)});}const value=sampleTrack(keys,time);result.push({time,value,x:layout.timeToX(time),y:layout.valueToY(value)});}
 return result;
}
