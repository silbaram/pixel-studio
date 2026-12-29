import {cueDurationLimit,guidedEffect,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {BEAT_LIMIT,LINKS,fillsFlight} from '../../src/core/layer-links.js';
import {trackOf,trackPosition} from '../../src/core/layer-playback.js';
import {FPS,bothText,frameText,moveFrames,secondText,settleSum} from './frame-time.js';

// The launch and the hit of a work, and the layers that keep to them. A layer always has its own start and length. `link` only says which moment
// they are counted from: what lies between the two, the gap, is never stored, so a layer that is dragged has another gap and nothing moves twice.
export {BEAT_LIMIT,LINKS,fillsFlight};
export const linkNames={launch:'발사',flight:'비행',hit:'충돌(타격)'};
const shortNames={...linkNames,hit:'충돌'};
/** An offset of a layer that has no other to follow lies within this many pixels. So does the distance to the followed one. */
export const PLACE=128;

const near=n=>Math.round(n*FPS)/FPS;
const anchor=(beats,link)=>beats[link==='hit'?'hit':'launch'];
const inside=({x,y})=>Math.abs(x)<=PLACE&&Math.abs(y)<=PLACE;

/** How far a linked layer begins from its moment, in seconds, and how far one that fills the flight ends from the hit. */
export function gapsOf({beats},cue){
  if(!beats||!cue?.link)return null;
  const gap={start:settleSum(cue.delay-anchor(beats,cue.link))};
  if(cue.link==='flight')gap.end=settleSum(cue.delay+cue.duration-beats.hit);
  return gap;
}
const signed=(time,frames)=>(time>0?'+':time<0?'−':'')+(frames?frameText(Math.abs(time)):secondText(Math.abs(time)));
/** "충돌 +2장", "비행", "비행 +1장 / −2장". */
export function linkText(doc,cue,frames=true){
  const gap=gapsOf(doc,cue);
  if(!gap)return '';
  const {start,end}=gap,name=shortNames[cue.link];
  if(end!==undefined)return name+(start||end?' '+(start?signed(start,frames):'0')+' / '+(end?signed(end,frames):'0'):'');
  return name+(start?' '+signed(start,frames):'');
}

const limitsOf=(doc,cue)=>{
  const effect=guidedEffect(doc,cue.effect);
  return {limit:effect.delayLimit??3,min:effect.minDuration??.05,max:cueDurationLimit(effect,cue)};
};

/**
 * What moving the launch, the hit or both by whole pictures does: {beats, by, patches, held}. `patches` has the new start, and for a layer that
 * fills the flight the new length, of every linked layer and of no other. The distance is cut where the first of them reaches an end, and `held`
 * says which one that was, so that nothing is cut without a word.
 */
export function moveBeats(doc,mode,frames){
  const {launch,hit}=doc.beats,first=mode==='hit'?0:1,last=mode==='launch'?0:1;
  let low=-Infinity,high=Infinity,under=null,over=null;
  const within=(value,step,min,max,cue,kinds)=>{
    if(!step)return;
    const ends=[[(min-value)*FPS,kinds[0],min],[(max-value)*FPS,kinds[1],max]];
    if(step<0)ends.reverse();
    const from=Math.ceil(ends[0][0]*step-1e-6),to=Math.floor(ends[1][0]*step+1e-6);
    if(from>low){low=from;under={cue,kind:ends[0][1],at:ends[0][2]};}
    if(to<high){high=to;over={cue,kind:ends[1][1],at:ends[1][2]};}
  };
  within(launch,first,0,BEAT_LIMIT,null,['first','last']);
  within(hit,last,0,BEAT_LIMIT,null,['first','last']);
  within(hit-launch,last-first,0,BEAT_LIMIT,null,['cross','last']);
  const linked=doc.cues.filter(cue=>cue.link);
  for(const cue of linked){
    const {limit,min,max}=limitsOf(doc,cue);
    within(cue.delay,cue.link==='hit'?last:first,0,limit,cue.id,['start','limit']);
    if(cue.link==='flight')within(cue.duration,last-first,min,max,cue.id,['short','long']);
  }
  const by=Math.max(low,Math.min(high,frames))||0,patches=new Map();
  if(by)for(const cue of linked){
    const step=cue.link==='hit'?last:first,patch={};
    if(step)patch.delay=moveFrames(cue.delay,step*by);
    if(cue.link==='flight'&&last!==first)patch.duration=moveFrames(cue.duration,(last-first)*by);
    if(Object.keys(patch).length)patches.set(cue.id,patch);
  }
  return {mode,by,patches,beats:{launch:moveFrames(launch,first*by),hit:moveFrames(hit,last*by)},held:by===frames?null:frames<by?under:over};
}
/** Why a move went no further. `title` gives the name of a layer. */
export function heldText({cue,kind,at},title){
  const who=cue?'「'+title(cue)+'」 ':'';
  return {first:'기준은 0장보다 앞설 수 없습니다.',last:'기준은 '+bothText(BEAT_LIMIT)+'까지입니다.',cross:'발사와 충돌이 만났습니다.',
    start:who+'시작이 0장이라 더 앞당길 수 없습니다.',limit:who+'시작은 '+bothText(at)+'까지입니다.',
    short:who+'길이는 '+bothText(at)+'보다 짧을 수 없습니다.',long:who+'길이는 '+bothText(at)+'까지입니다.'}[kind];
}
export function applyBeats(input,{beats,patches}){
  const doc=structuredClone(input);
  doc.beats={...beats};
  for(const cue of doc.cues)Object.assign(cue,patches.get(cue.id));
  return validateGuidedDocument(doc);
}

/** The launch and the hit where a layer begins and ends, or for one that keeps to the hit only the hit, where it begins. No layer is moved. */
export function fitBeats(input,id){
  const doc=structuredClone(input),cue=doc.cues.find(c=>c.id===id);
  if(doc.scene?.type!=='layers'||!cue)throw Error('기준으로 삼을 레이어를 선택하세요.');
  const start=Math.min(BEAT_LIMIT,near(cue.delay)),end=Math.min(BEAT_LIMIT,near(cue.delay+cue.duration));
  doc.beats=cue.link==='hit'?{launch:Math.min(doc.beats?.launch??0,start),hit:start}:{launch:start,hit:end};
  return validateGuidedDocument(doc);
}
/** Why a layer cannot keep to a moment, or nothing. */
export function linkRefusal(doc,id,link){
  const cue=doc.cues.find(c=>c.id===id);
  if(!cue)return '연결할 레이어를 선택하세요.';
  if(!LINKS.includes(link))return '발사, 비행, 충돌 가운데 하나를 고르세요.';
  return link==='flight'&&!fillsFlight(guidedEffect(doc,cue.effect))?
    '완성 효과와 합쳐 둔 VFX는 길이가 정해져 있어 비행에 맞춰 늘릴 수 없습니다. 발사나 충돌에 연결하세요.':'';
}
/** Links a layer, or lets go of it with null. Neither changes a time. The first link of a work sets its two moments by that layer. */
export function linkLayer(input,id,link){
  const refusal=linkRefusal(input,id,link||'launch');
  if(refusal)throw Error(refusal);
  const linked={...input,cues:input.cues.map(c=>c.id===id?{...loose(c),...(link?{link}:{})}:c)};
  if(!link||input.beats)return validateGuidedDocument(structuredClone(linked));
  return fitBeats(linked,id);
}
const loose=({link,...cue})=>cue;
/** Takes the two moments away. Every layer stays where it is. */
export function clearBeats(input){
  const {beats,...doc}=structuredClone(input);
  doc.cues=doc.cues.map(loose);
  return validateGuidedDocument(doc);
}
/** Sets one gap of a linked layer, in seconds. A layer that fills the flight keeps its other end. */
export function setGap(input,id,which,time){
  const doc=structuredClone(input),cue=doc.cues.find(c=>c.id===id),{limit,min,max}=limitsOf(doc,cue);
  if(!gapsOf(doc,cue)||which==='end'&&cue.link!=='flight'||!Number.isFinite(time))throw Error('연결한 레이어의 간격을 확인하세요.');
  const end=cue.delay+cue.duration,from=which==='end'?doc.beats.hit:anchor(doc.beats,cue.link),at=settleSum(from+time);
  const low=which==='end'?cue.delay+min:cue.link==='flight'?Math.max(0,end-max):0,high=which==='end'?cue.delay+max:cue.link==='flight'?Math.min(limit,end-min):limit;
  if(at<low-1e-9||at>high+1e-9)throw Error('이 간격이면 '+(which==='end'?'끝':'시작')+'이 '+frameText(at).replace('-','−')+'이 됩니다. '+bothText(settleSum(low))+'부터 '+bothText(settleSum(high))+'까지 놓을 수 있습니다.');
  if(which==='start')cue.delay=Math.max(low,Math.min(high,at));
  if(cue.link==='flight')cue.duration=Math.max(min,Math.min(max,settleSum((which==='end'?at:end)-cue.delay)));
  return validateGuidedDocument(doc);
}

// ---- places
/** Where the followed layer stands when another one begins. */
const under=(doc,cue)=>{
  const body=doc.cues.find(c=>c.id===cue.follow);
  return body?trackPosition(trackOf(body),cue.delay-body.delay):{x:0,y:0};
};
/** The offset that a layer would have without a layer to follow, at the moment it begins. Its own keyframes come on top of it either way. */
export function placeAtStart(doc,cue){
  const at=under(doc,cue);
  return {x:Math.round(cue.offsetX+at.x),y:Math.round(cue.offsetY+at.y)};
}
/** The layers that one could follow, and why there is none. A followed layer follows no other, so a chain can never come back to itself. */
export function bodiesFor(doc,id){
  const followers=doc.cues.filter(c=>c.follow===id);
  if(followers.length)return {bodies:[],followers};
  return {bodies:doc.cues.filter(c=>c.id!==id&&!c.follow),followers};
}
/** Why a layer cannot follow another one, or nothing. */
export function followRefusal(doc,id,bodyId){
  const body=doc.cues.find(c=>c.id===bodyId);
  if(id===bodyId)return '레이어는 자기 자신을 따라갈 수 없습니다.';
  if(!body||!doc.cues.some(c=>c.id===id))return '따라갈 수 있는 레이어를 고르세요.';
  if(bodiesFor(doc,id).followers.length)return '이 레이어를 따라가는 레이어가 있어 다른 레이어를 따라갈 수 없습니다.';
  return body.follow?'다른 레이어를 따라가는 레이어는 따라갈 수 없습니다. 그 본체를 바로 따라가게 하세요.':'';
}
/** Follows another layer from now on, or none with null. Either way the layer begins where it began before. */
export function followLayer(input,id,bodyId){
  const doc=structuredClone(input),cue=doc.cues.find(c=>c.id===id);
  if(!cue)throw Error('레이어를 선택하세요.');
  const from=placeAtStart(doc,cue);
  let centred=false;
  if(bodyId){
    const refusal=followRefusal(doc,id,bodyId);
    if(refusal)throw Error(refusal);
    cue.follow=bodyId;
    const at=under(doc,cue),gap={x:Math.round(from.x-at.x),y:Math.round(from.y-at.y)};
    centred=!inside(gap);
    Object.assign(cue,centred?{offsetX:0,offsetY:0}:{offsetX:gap.x,offsetY:gap.y});
  }else{
    if(!inside(from))throw Error('시작할 때 자리가 가로 '+from.x+', 세로 '+from.y+'라서 고정할 수 없습니다. 고정한 위치는 −'+PLACE+'부터 '+PLACE+'까지입니다. 본체와 가깝게 옮긴 뒤 고정하세요.');
    delete cue.follow;
    Object.assign(cue,{offsetX:from.x,offsetY:from.y});
  }
  return {document:validateGuidedDocument(doc),centred};
}
/** Fixes a follower where it begins, within what an offset can be. `doc` has to hold the followed layer still. True if it had to come closer. */
export function settlePlace(doc,cue){
  if(!cue.follow)return false;
  const at=placeAtStart(doc,cue),hold=n=>Math.max(-PLACE,Math.min(PLACE,n));
  delete cue.follow;
  Object.assign(cue,{offsetX:hold(at.x),offsetY:hold(at.y)});
  return !inside(at);
}
const fixedText=(count,closer)=>(count?' 따라가던 '+count+'줄은 시작할 때 자리에 고정했어요.':'')+(closer?' 그중 '+closer+'줄은 위치 한계 ±'+PLACE+'에 맞췄습니다.':'');
/** Takes layers out of a document itself. Those that followed one of them stay where they begin. Returns what to say about that. */
export function removeLayers(doc,ids){
  const left=doc.cues.filter(c=>!ids.includes(c.id)),followers=left.filter(c=>ids.includes(c.follow));
  const closer=followers.filter(cue=>settlePlace(doc,cue)).length;
  doc.cues=left;
  // An empty work begins anew.
  if(!left.length)delete doc.beats;
  return fixedText(followers.length,closer);
}
/** Lets every layer of a document go, for a place that knows neither the two moments nor followed layers. Times stay. */
export function dropLinks(doc){
  for(const cue of doc.cues)settlePlace(doc,cue);
  for(const cue of doc.cues)delete cue.link;
  delete doc.beats;
  return doc;
}
/** Copies of layers in another document or beside the old ones: `ids` leads from the old names to the new. A copy follows the copy of its layer.
 *  Without one it keeps to the old layer where that is the same work, and stays where it begins elsewhere. Moments of another work mean nothing. */
export function relink(doc,clip,ids){
  let fixed=0,closer=0,unlinked=0;
  const same=clip.id===doc.id;
  for(const original of clip.cues){
    const cue=doc.cues.find(c=>c.id===ids.get(original.id));
    if(cue.link&&!(same&&doc.beats)){delete cue.link;unlinked++;}
    if(!cue.follow)continue;
    if(ids.has(cue.follow))cue.follow=ids.get(cue.follow);
    else if(!(same&&doc.cues.some(c=>c.id===cue.follow&&!c.follow))){
      const {x,y,closer:less}=clip.places[original.id];
      delete cue.follow;
      Object.assign(cue,{offsetX:x,offsetY:y});
      fixed++;closer+=less;
    }
  }
  return fixedText(fixed,closer)+(unlinked?' '+unlinked+'줄의 기준 연결은 풀었습니다. 시간은 그대로입니다.':'');
}
/** For a clip: where each follower would stand without the layer it follows. */
export function placesOf(doc,cues){
  return Object.fromEntries(cues.filter(c=>c.follow).map(original=>{
    const cue={...original},closer=settlePlace(doc,cue);
    return [cue.id,{x:cue.offsetX,y:cue.offsetY,closer:closer?1:0}];
  }));
}
/** What an exchange could not keep as it was, for the message about it. */
export function swapNote(doc,before,after){
  const {limit,max}=limitsOf(doc,after),note=[];
  if(before.link==='flight'&&after.link!=='flight')note.push('완성 효과와 합쳐 둔 VFX는 비행 길이에 맞춰 늘어나지 않아 발사에만 연결했습니다.');
  if(after.delay<before.delay)note.push('시작은 이 재료의 한계인 '+bothText(limit)+'으로 당겼습니다.');
  if(before.duration>max+1e-9)note.push('길이는 이 재료의 한계인 '+bothText(max)+'으로 줄였습니다.');
  return note.map(text=>' '+text).join('');
}
/** After an exchange: a layer that could not keep its linked times is not exchanged at all. */
export function checkSwap(before,after,name){
  if(!before.link)return;
  if(Math.abs(after.delay-before.delay)>1e-9)throw Error('「'+name+'」의 시작은 '+bothText(after.delay)+'까지라서 지금 시작 '+bothText(before.delay)+'에 넣을 수 없습니다. 기준을 앞당기거나 연결을 해제한 뒤 교체하세요.');
  if(after.link==='flight'&&Math.abs(after.duration-before.duration)>1e-9)
    throw Error('「'+name+'」의 길이는 '+bothText(after.duration)+(after.duration<before.duration?'까지라서':'부터라서')+' 비행 '+bothText(before.duration)+'에 맞출 수 없습니다. 비행 길이를 바꾸거나 연결을 해제한 뒤 교체하세요.');
}
