import {guidedCueWindows} from '../../src/core/stage-routes.js';
import {cueDurationLimit} from '../../src/core/guided-authoring.js';
import {defaultPlacement, placementLimits} from '../../src/core/placement.js';
import {FPS,framesOf,stepFrames} from './frame-time.js';

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const round=(n,digits=2)=>Number(n.toFixed(digits));
export function trackWindow(cue,scenario){
  const windows=[...guidedCueWindows(cue,scenario.events)];
  if(!windows.length)return null;
  const {start,end}=windows[0];
  // A move binding fires repeatedly. Keep one editable bar and show the rest as echoes.
  return {start,end,base:start-cue.delay,finish:cue.untilEnd?Math.max(start,end):start+cue.duration,
    last:cue.untilEnd?Math.max(windows.at(-1).end,windows.at(-1).start):windows.at(-1).start+cue.duration,windows};
}

export function timelineLength(cues,scenario){
  let last=scenario.events.at(-1)?.at??0;
  for(const cue of cues)last=Math.max(last,trackWindow(cue,scenario)?.last??0);
  return Math.max(2.5,Math.ceil((last+.25)*2)/2);
}

export function shiftTiming(cue,effect,mode,delta){
  const min=effect.minDuration??.05,max=cueDurationLimit(effect,cue);
  if(mode==='delay')return {delay:clamp(round(cue.delay+delta),0,effect.delayLimit??3)};
  if(mode==='duration')return {duration:clamp(round(cue.duration+delta),min,max)};
  // Trimming the leading edge keeps the end fixed, even for fractional source lengths.
  const total=cue.duration+cue.delay;
  const delay=clamp(round(cue.delay+delta), Math.max(0,total-max), Math.min(effect.delayLimit??3,total-min));
  return {delay,duration:clamp(round(total-delay,10),min,max)};
}

/** The same three moves in whole pictures: the edge that is dragged comes to lie on a picture, and nothing else moves. */
export function shiftFrames(cue,effect,mode,frames){
  if(!frames)return {};
  const min=effect.minDuration??.05,max=cueDurationLimit(effect,cue),limit=effect.delayLimit??3;
  const up=n=>(Math.ceil(n*FPS-1e-6)||0)/FPS,down=n=>Math.floor(n*FPS+1e-6)/FPS;
  if(mode==='delay')return {delay:clamp(stepFrames(cue.delay,frames),0,down(limit))};
  if(mode==='duration')return {duration:clamp(stepFrames(cue.duration,frames),up(min),down(max))};
  const total=cue.delay+cue.duration,end=framesOf(total);
  const delay=clamp(stepFrames(cue.delay,frames),up(Math.max(0,total-max)),down(Math.min(limit,total-min)));
  return {delay,duration:clamp(end.exact?(end.count-Math.round(delay*FPS))/FPS:round(total-delay,10),min,max)};
}

export function changePlacement(cue,patch){
  const placement={...defaultPlacement,...cue.placement};
  for(const [key,value] of Object.entries(patch)){
    const [min,max]=placementLimits[key];
    placement[key]=clamp(round(value,key==='rotation'?1:3),min,max);
  }
  return {placement};
}

export function dragTransform(cue,region,mode,from,to,{snap=false,zoom=1}={}){
  const p=cue.placement??defaultPlacement;
  const dx=to.x-from.x,dy=to.y-from.y;
  const axis=(offset,d)=>clamp(Math.round(offset+d),-128,128);
  if(mode==='move'){
    const move=(origin,d)=>snap&&Math.abs(origin+d)<=4?0:axis(origin,d);
    return {offsetX:move(cue.offsetX,dx),offsetY:move(cue.offsetY,dy)};
  }
  if(mode==='pivot'){
    // Counter-move the local pivot so the image stays put while the anchor changes.
    const offsetX=axis(cue.offsetX,dx),offsetY=axis(cue.offsetY,dy);
    const x=offsetX-cue.offsetX,y=offsetY-cue.offsetY;
    const pivotX=p.pivotX+zoom*(x*region.c+y*region.s)/region.scaleX;
    const pivotY=p.pivotY+zoom*(-x*region.s+y*region.c)/region.scaleY;
    if(Math.abs(pivotX)>512||Math.abs(pivotY)>512)return {};
    return {offsetX,offsetY,...changePlacement(cue,{pivotX,pivotY})};
  }
  const radius=point=>Math.hypot(point.x-region.x,point.y-region.y);
  if(mode==='scale'){
    const scale=p.scale*radius(to)/Math.max(.001,radius(from));
    return changePlacement(cue,{scale:snap?Math.round(scale*10)/10:scale});
  }
  const angle=point=>Math.atan2(point.y-region.y,point.x-region.x);
  let rotation=p.rotation+(angle(to)-angle(from))*180/Math.PI;
  if(snap)rotation=15*Math.round(rotation/15);
  return changePlacement(cue,{rotation:((rotation+540)%360)-180});
}
