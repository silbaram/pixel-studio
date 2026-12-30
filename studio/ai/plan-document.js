// From a checked plan to a work of the Studio, and from there into the one that is open. The layers are made by the same functions as those that a
// person adds: nothing in them says that a model chose them, and every one can be edited, linked, grouped, saved and exported like any other.
import {changeSettings,createEasyCue,effectById} from '../easy/easy-model.js';
import {createLayerDocument} from '../easy/layer-model.js';
import {copyLayers,pasteLayers} from '../easy/layer-batch.js';
import {compileGuidedDocument,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {neutralKey} from '../../src/core/layer-playback.js';
import {defaultPlacement} from '../../src/core/placement.js';
import {usesPattern} from '../../src/effects/stage-materials.js';
import {frameTime} from '../easy/frame-time.js';
import {planMaterial} from './plan-materials.js';
import {PLAN_SCHEMA} from './plan.js';

const between=(a,b,part)=>a+(b-a)*part;
/** Where the way from the launch to the hit is at a frame. It does not go on behind either end. */
const along=({launch,hit},frame)=>{
  const part=Math.max(0,Math.min(1,(frame-launch.frame)/(hit.frame-launch.frame)));
  return {x:Math.round(between(launch.x,hit.x,part)),y:Math.round(between(launch.y,hit.y,part)),part};
};
/** The keyframes of a layer: its way, and how it comes and goes. None if it does neither. */
function keysOf(plan,layer){
  const {start,frames,fadeIn,fadeOut,place}=layer,moves=place==='path';
  if(!moves&&!fadeIn&&!fadeOut)return undefined;
  const {launch,hit}=plan,times=new Set([0,1]);
  if(fadeIn)times.add(fadeIn/frames);
  if(fadeOut)times.add(1-fadeOut/frames);
  // One that outlasts the flight stays where it hit.
  if(moves&&start+frames>hit.frame)times.add((hit.frame-start)/frames);
  if(moves&&start<launch.frame)times.add((launch.frame-start)/frames);
  return [...times].filter(t=>t>=0&&t<=1).sort((a,b)=>a-b).map(time=>{
    const at=moves?along(plan,start+time*frames):hit,since=time*frames,left=frames-since;
    const seen=Math.min(fadeIn?since/fadeIn:1,fadeOut?left/fadeOut:1,1);
    return {...neutralKey,time,x:at.x-hit.x,y:at.y-hit.y,opacity:Number(Math.max(0,seen).toFixed(4))};
  });
}
const GROUPS={launch:'발사',flight:'비행',hit:'충돌'};

/**
 * Builds the work of a plan that `checkPlan` let through: {document, layers, notes}. `layers` leads from every layer of the plan to its cue.
 * The rules of the Studio have the last word. A work that they refuse is none, and an Error says so.
 */
export function buildPlan(plan){
  if(plan?.schema!==PLAN_SCHEMA)throw Error('검사를 마친 조립안만 만들 수 있습니다.');
  const doc=createLayerDocument(),ids=new Map(),used=new Map(),{launch,hit}=plan;
  doc.name=plan.title;
  plan.layers.forEach((layer,i)=>ids.set(layer.id,'cue-'+(i+1)));
  const angle=Math.atan2(hit.y-launch.y,hit.x-launch.x)*180/Math.PI,moved=launch.x!==hit.x||launch.y!==hit.y;
  const onPath=layer=>layer?.place==='path';
  for(const layer of plan.layers){
    const material=planMaterial(layer.material),motion=material.motions.find(m=>m.id===layer.motion)??material.motions[0],id=ids.get(layer.id);
    const cue=createEasyCue(material.id,id,'impact',doc),{style,...rest}=layer.settings;
    doc.cues.push(cue);
    // The movement and the shape come first: the other settings are those of what they choose.
    if(material.kind==='kit')changeSettings(doc,id,{motion:motion.id});
    if(style!==undefined)changeSettings(doc,id,{style});
    changeSettings(doc,id,rest);
    // The same material twice is not the same picture twice.
    const before=used.get(material.id)??0;used.set(material.id,before+1);
    if(before&&effectById(material.id).kit)changeSettings(doc,id,{seed:1+before});
    else if(before&&usesPattern(material.id))cue.options.patternSeed=doc.seed+before;
    cue.delay=frameTime(layer.start);cue.duration=frameTime(layer.frames);
    delete cue.cycle;delete cue.untilEnd;
    const at=layer.follow?{x:0,y:0}:layer.place==='launch'?launch:layer.place==='center'?{x:0,y:0}:hit;
    Object.assign(cue,{offsetX:at.x+layer.x,offsetY:at.y+layer.y});
    const motionKeys=keysOf(plan,layer);
    if(motionKeys)cue.motion=motionKeys;
    // What flies, and what hangs on it, points where it flies to. The materials are drawn flying to the right.
    const flying=onPath(layer)||onPath(plan.layers.find(l=>l.id===layer.follow));
    if(flying&&moved&&layer.when==='flight'&&Math.abs(angle)>=1)cue.placement={...defaultPlacement,rotation:Number(angle.toFixed(1))};
    if(layer.follow)cue.follow=ids.get(layer.follow);
    // One that is over before the hit would play again if the flight were made longer, so it only keeps to the launch.
    if(layer.when!=='free')cue.link=layer.when==='flight'&&motion.play==='once'&&layer.start+layer.frames<hit.frame?'launch':layer.when;
  }
  if(doc.cues.some(cue=>cue.link))doc.beats={launch:frameTime(launch.frame),hit:frameTime(hit.frame)};
  // Moments that several layers share are groups, as somebody would make them by hand. One group of everything would only be in the way.
  const moments=Object.keys(GROUPS).map(when=>plan.layers.filter(l=>l.when===when)).filter(rows=>rows.length>1&&rows.length<plan.layers.length);
  moments.forEach((rows,i)=>{
    for(const row of rows)doc.cues.find(c=>c.id===ids.get(row.id)).group={id:'batch-'+(i+1),name:GROUPS[rows[0].when],seed:doc.seed};
  });
  try{validateGuidedDocument(doc);compileGuidedDocument(doc);}
  catch(error){throw Error('조립안이 Studio의 규칙에 맞지 않습니다. '+error.message);}
  return {document:doc,layers:plan.layers.map(layer=>({...layer,cueId:ids.get(layer.id)}))};
}

const sameBeats=(a,b)=>a.launch===b.launch&&a.hit===b.hit;
/**
 * The layers of a draft in front of those of a work: {document, ids, note}. Nothing of the work itself is changed. It has only one launch and one
 * hit. Without any of its own it takes those of the draft, and with others the new layers keep their times and are not linked.
 */
export function mergeDraft(doc,draft){
  if(doc.scene?.type!=='layers')throw Error('VFX 제작 작업에만 추가할 수 있습니다.');
  if(doc.cues.length+draft.cues.length>16)
    throw Error('추가하면 레이어가 '+(doc.cues.length+draft.cues.length)+'개가 되어 16개를 넘습니다. 새 작업으로 열거나 지금 작업의 레이어를 줄이세요.');
  const clip=copyLayers(draft,draft.cues.map(c=>c.id)),base=structuredClone(doc);
  if(draft.beats&&(!base.beats||sameBeats(base.beats,draft.beats))){
    base.beats={...draft.beats};
    clip.id=base.id;
  }
  return pasteLayers(base,clip);
}
