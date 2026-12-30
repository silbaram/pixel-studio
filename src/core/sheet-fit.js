// How a sheet holds a work with an assembly of modules, which may last longer than anything else: which frames stay when there is no room
// for all of them, and how much smaller it has to be drawn so that all of them fit. Neither changes the work. Both are for one export
// that somebody chose.
import {defaultPlacement,placementLimits} from './placement.js';
import {kitEffect,kitPoster,kitRoomy} from '../effects/kit-materials.js';
import {isOldWeather} from '../effects/weather-size.js';
import {momentsOf} from '../effects/assembly/model.js';

/** Whether nothing of a layer may be left out or drawn smaller in a sheet unless somebody chose that: an assembly of modules, and a separate
 *  material that has room for every seed or is newer than that room. A layer from before it is exported the way it always was. */
export const needsAnswer=cue=>!!cue.options.assembly||kitRoomy(cue);
/** The frames of a layer that a sheet with too little room keeps: `firm` always, `soft` before any other. */
export const keyMoments=(cue,seed,count)=>cue.options.assembly?momentsOf(cue.options.assembly,seed,count):{firm:[count-1],soft:[kitPoster(cue)]};

/** Whether a layout can be made and lies within the size that the work asked for. */
export const fitsSheet=(layout,sheet)=>!layout.limitError&&(!sheet||Math.max(layout.width,layout.height)<=sheet.maxSize);

const evenly=(list,n)=>list.filter((_,i)=>Math.floor((i+1)*n/list.length)>Math.floor(i*n/list.length));
/**
 * The `room` of `count` frames that stay, in order. All of `firm` do, and those of `soft` before any other. The rest is left out evenly
 * over the whole length, for frames missing side by side would look like a stop. Null if there is no room even for `firm`.
 */
export function keptFrames(count,room,firm,soft=[]){
  const inside=list=>new Set(list.filter(n=>Number.isInteger(n)&&n>=0&&n<count)),first=inside([0,...firm]),second=inside(soft);
  if(count<=room)return Array.from({length:count},(_,n)=>n);
  if(first.size>room)return null;
  const others=[],next=[];
  for(let n=0;n<count;n++)if(!first.has(n))(second.has(n)?next:others).push(n);
  const wanted=evenly(next,Math.min(next.length,room-first.size));
  return [...first,...wanted,...evenly(others,room-first.size-wanted.length)].sort((a,b)=>a-b);
}

/** The same sheet with at most `most` of its frames, for an engine whose clips end there. Each takes over the time of those left out after it. */
export function clipOf(atlas,most=256){
  const {frames,meta}=atlas.metadata,keep=keptFrames(frames.length,most,meta.vfx.keyFrames??[]);
  if(!keep)throw Error('엔진용 재생 자료에 담을 장면이 너무 많습니다. 효과의 재생 시간을 줄여 주세요.');
  if(keep.length===frames.length)return atlas;
  const part=keep.map((n,i)=>({...frames[n],duration:frames.slice(n,keep[i+1]).reduce((sum,f)=>sum+f.duration,0)}));
  return {...atlas,metadata:{...atlas.metadata,frames:part}};
}

// ---- drawn smaller
const least=.25,whole=v=>Math.round(v)||0,smallest=cue=>kitEffect(cue.effect)?.options.find(o=>o.key==='studioScale').min??least;
/** A layer at another size around the centre of the work, or null if it cannot be that small. Times, seeds and settings stay. */
export function scaledCue(cue,scale){
  const next=structuredClone(cue),{options}=next;
  next.offsetX=whole(cue.offsetX*scale);next.offsetY=whole(cue.offsetY*scale);
  for(const key of next.motion??[]){key.x*=scale;key.y*=scale;}
  if(typeof options.studioScale==='number'&&!isOldWeather(cue)){
    // Drawn anew at that size, exactly as with its own setting.
    options.studioScale=Math.round(options.studioScale*scale*1e4)/1e4;
    if(next.placement){next.placement.pivotX*=scale;next.placement.pivotY*=scale;}
    return options.studioScale<smallest(cue)?null:next;
  }
  next.placement={...defaultPlacement,...next.placement};next.placement.scale*=scale;
  return next.placement.scale<placementLimits.scale[0]?null:next;
}
/** A whole work drawn smaller. Only where everything happens at one place: the way of a projectile would keep its length. */
export function scaledWork(doc,scale){
  if(!doc.scene)return null;
  // A layer that is switched off is not drawn, but others may still keep to its place.
  const held=new Set(doc.cues.filter(c=>c.enabled&&c.follow).map(c=>c.follow));
  const cues=doc.cues.map(c=>c.enabled?scaledCue(c,scale):held.has(c.id)?{...structuredClone(c),offsetX:whole(c.offsetX*scale),offsetY:whole(c.offsetY*scale),
    ...(c.motion?{motion:c.motion.map(key=>({...key,x:key.x*scale,y:key.y*scale}))}:{})}:structuredClone(c));
  return cues.includes(null)?null:{...structuredClone(doc),cues};
}
/** The largest scale below 1, in hundredths, for which `layout(scale)` gives one that fits. `layout` returns null where it cannot be drawn. */
export function largestScale(layout){
  let low=1,high=99,best=null;
  while(low<=high){
    const at=low+high>>1,found=layout(at/100);
    // Too small to be drawn is no reason to look below it.
    if(found===null)low=at+1;
    else if(found.fits){best={scale:at/100,width:found.width,height:found.height};low=at+1;}
    else high=at-1;
  }
  return best;
}
/** How a scale is said, and what it takes to see the picture at its own size again. */
export const percent=scale=>Math.round(scale*1000)/10+'%';
export const enlarge=scale=>Math.round(100/scale)/100;
export function validSheetScale(scale){
  if(!Number.isFinite(scale)||scale<=0||scale>1)throw Error('시트 배율은 0보다 크고 1 이하여야 합니다.');
  return scale;
}
