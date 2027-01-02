import {addStageSource,stageSource,stageProject,pruneStageSources} from '../../src/core/stage-sources.js';
import {partEffect,representativeTime,nativePlacement} from '../../src/effects/material-parts/stage.js';
import {materialById} from '../../src/effects/stage-materials.js';
import {carryKit,kitEffect,kitFocusTime,kitLength,seamless} from '../../src/effects/kit-materials.js';
import {setOption} from '../../src/effects/material-options.js';
import {putEdition,withoutResize} from '../../src/effects/weather-size.js';
import {naturalDuration} from '../../src/effects/assembly/model.js';
import {setMargin} from '../../src/effects/material-parts/margin.js';
import {defaultPlacement} from '../../src/core/placement.js';
import {previewTimes} from './preview-times.js';
import {checkSwap,dropLinks,fillsFlight} from './layer-links.js';
import {catalog,cueDurationLimit,guidedEffect,createDefaultCue,createDefaultGuidedDocument,validateGuidedDocument,compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {STAGES,guidedCueWindows,lastGuidedCueEnd} from '../../src/core/stage-routes.js';
import {stagesFor} from '../../src/core/stage-scenes.js';
import {canAnchorToFeet} from '../../src/core/layer-playback.js';
export {STAGES,stagesFor};
export const effectById=id=>catalog.effects.find(e=>e.id===id)??catalog.materials.find(e=>e.id===id)??partEffect(id)??kitEffect(id);
// Only supply a default at insertion. Loading a work, replacing a material
// or changing its timing must keep the author's choice of playback.
export function followFireball(cue,doc){
 if(!doc?.scene&&cue.phase==='travel'&&cue.attachment==='follow'&&
   partEffect(cue.effect)?.part.source==='fire/fireball'){
  cue.untilEnd=true;
  cue.cycle??=cue.duration;
 }
 // A seamless material flies with its owner for as long as that lasts, at its own pace.
 if(!doc?.scene&&cue.phase==='travel'&&cue.attachment==='follow'&&kitEffect(cue.effect)&&seamless(cue.options.motion)){
  cue.untilEnd=true;
  cue.duration=cue.cycle=kitLength(cue.options);
 }
 return cue;
}
export function applyStage(cue,stageId,doc){
 const s=stagesFor(doc).find(s=>s.id===stageId);
 if(!s)throw Error('알 수 없는 구간입니다.');
 Object.assign(cue,{phase:s.id,trigger:s.trigger,attachment:s.attachment});
 if(!canAnchorToFeet(cue,doc))delete cue.anchorToFeet;
 if(doc?.scene)delete cue.variantLocked;
 delete cue.reason;if(s.reason)cue.reason=s.reason;
 if(cue.attachment!=='follow')delete cue.untilEnd;
 return cue;
}
export function stageOf(cue,doc){return stagesFor(doc).find(s=>s.trigger===cue.trigger&&s.attachment===cue.attachment&&s.reason===cue.reason)?.id??'custom';}
export function createEasyCue(effect,id,stage,doc){
 const cue=applyStage(createDefaultCue(effect,id),stage,doc);
 if(stage==='travel'){
  if(!doc?.scene)cue.duration=Math.min(cue.duration,1.2);
  else if(effectById(effect).material||seamless(cue.options.motion)&&kitEffect(effect))cue.duration=Math.min(doc.scene.duration,cueDurationLimit(effectById(effect)));
 }
 return followFireball(cue,doc);
}
export function createEasyDocument(){const d=createDefaultGuidedDocument();d.id='my-fireball';d.name='나의 파이어볼';d.cues=[createEasyCue('pixelfx-fireball','fireball-1','travel')];return d;}
// Default only for newly authored projectiles. Loaded documents keep their original timing.
export function createStarterSkill(){
 const doc=createEasyDocument(),flight=doc.cues[0];
 flight.untilEnd=true;flight.cycle=flight.duration;
 return doc;
}
/** A copy of a work for a Studio that does not know the wider pictures of the separate materials: each has the size it would have had there. It
 *  knows no launch, hit or followed layer either: the times stay, and a follower stands still where it begins. An old fog
 *  with a size in the mark of 1.7 keeps that size, in a way that all of them read. */
export function withoutRoom(doc){
 const next=dropLinks(structuredClone(doc));
 delete next.board;
 delete next.variantCount;
 delete next.viewElevation;
 for(const cue of next.cues){
  delete cue.sourceElevation;
  delete cue.anchorToFeet;
  delete cue.variantLocked;
  if(kitEffect(cue.effect))setMargin(cue.options);
  withoutResize(cue);
 }
 validateGuidedDocument(next);return next;
}
// ---- the time of a separate material: that of its movement until somebody chooses another one, which then stays whatever is changed.
// A document does not say who set a time. It counts as chosen when it is not the one that the same layer would be given here if it were new.
/** What a layer is given if nobody says how long it lasts: its time, and one round of it. */
export function usualTime(doc,cue){
 const source=stageSource(doc,cue.effect),stage=stageOf(cue,doc),spec=guidedEffect(doc,cue.effect);
 if(source){const time=Math.max(spec.minDuration,stageProject(source).duration);return {duration:time,cycle:time};}
 if(spec.kit){
  const cycle=kitLength(cue.options);
  // The seamless movement fills the part of a scene that it was put into.
  return {duration:doc.scene&&stage==='travel'&&seamless(cue.options.motion)?Math.min(doc.scene.duration,cueDurationLimit(spec)):cycle,cycle};
 }
 const {duration}=stage==='custom'?createDefaultCue(cue.effect,cue.id):createEasyCue(cue.effect,cue.id,stage,doc),time=naturalDuration(cue.options.assembly,duration);
 return {duration:time,cycle:time};
}
/** What of that somebody chose for a layer: nothing, its time, its round or both. The length of a flight is never that of a material. */
export const chosenTime=(doc,cue)=>{
 const usual=usualTime(doc,cue);
 return Object.fromEntries(['duration','cycle'].filter(key=>cue[key]!==undefined&&(cue[key]!==usual[key]||key==='duration'&&cue.link==='flight')).map(key=>[key,cue[key]]));
};
/** Gives a layer that was changed the times that were chosen, and the usual ones for the rest. */
export function settleTime(doc,cue,chosen){
 const usual=usualTime(doc,cue),spec=guidedEffect(doc,cue.effect);
 cue.duration=Math.max(spec.minDuration??.05,Math.min(chosen.duration??usual.duration,cueDurationLimit(spec,cue)));
 if(cue.cycle!==undefined)cue.cycle=chosen.cycle??usual.cycle;
}
/** The time somebody chose for a layer, or null while it has the usual one. */
export const ownDuration=(doc,cue)=>chosenTime(doc,cue).duration??null;
/** Changes settings of a layer in the document itself, several at once if need be. A chosen time stays, any other follows. */
export function changeSettings(doc,cueId,changes){
 const cue=doc.cues.find(c=>c.id===cueId),spec=guidedEffect(doc,cue.effect),chosen=spec.kit&&chosenTime(doc,cue);
 for(const [key,value] of Object.entries(changes)){
  if(key==='edition')putEdition(cue,value);
  else setOption(spec,cue,key,value);
 }
 if(spec.kit)settleTime(doc,cue,chosen);
 return cue;
}
/** Puts the settings of a separate material back to what they begin with. Its picture keeps the room it had, for that is no setting of the drawing. */
export const resetKit=(doc,cueId)=>{
 const {margin,...usual}=createDefaultCue(doc.cues.find(c=>c.id===cueId).effect,cueId).options;
 return changeSettings(doc,cueId,structuredClone(usual));
};
export function nextId(doc,effect){let i=1;while(doc.cues.some(c=>c.id===effect+'-'+i))i++;return effect+'-'+i;}
export function addEffect(doc,effect,stage){if(stageSource(doc,effect))return placeSourceReference(doc,effect,stage);if(doc.cues.length>=16)throw Error('효과는 최대 16개까지 추가할 수 있어요.');const next=structuredClone(doc),cue=createEasyCue(effect,nextId(doc,effect),stage,doc);next.cues.push(cue);validateGuidedDocument(next);return {document:next,cueId:cue.id};}
const plainName=effect=>effect.label.replace(/^pixelfx · /,'');
export function replaceEffect(doc,cueId,effect){const next=structuredClone(doc),index=next.cues.findIndex(c=>c.id===cueId);if(index<0)throw Error('교체할 효과를 선택해 주세요.');const old=next.cues[index],custom=stageSource(next,effect);
 const definition=guidedEffect(next,effect);
 const options=custom?{}:createDefaultCue(effect,old.id).options;
 const previous=partEffect(old.effect)?.part;
 const replacement={...old,effect,options,delay:Math.min(old.delay,definition.delayLimit??3),duration:Math.max(definition.minDuration??.05, Math.min(old.duration,cueDurationLimit(definition)))};
 if(effect!==old.effect){
  delete replacement.originalPart;
  delete replacement.sourceElevation;
 }
 if(old.link==='flight'&&!fillsFlight(definition))replacement.link='launch';
 // One separate material for another keeps the movement, if the new one can move that way, and every setting that both have.
 if(kitEffect(old.effect)&&kitEffect(effect)){
  replacement.options=carryKit(old.options,kitEffect(effect),kitEffect(old.effect));
  // What takes the place of a layer is a new one, also if it is the same material once more.
  setMargin(replacement.options,options.margin);
 }
 if(kitEffect(old.effect)||kitEffect(effect))settleTime(next,replacement,chosenTime(doc,old));
 if(previous||definition.part){
  const before=previous?nativePlacement(previous):defaultPlacement;
  const after=definition.part?nativePlacement(definition.part):defaultPlacement;
  const current=old.placement??before;
  if(current.pivotX===before.pivotX&&current.pivotY===before.pivotY)
   replacement.placement={...current,pivotX:after.pivotX,pivotY:after.pivotY};
 }
 checkSwap(old,replacement,plainName(definition));
 next.cues[index]=replacement;pruneStageSources(next);validateGuidedDocument(next);return {document:next,cueId};}
/** What was chosen in a preview of the library, as a new layer or in the place of one. `changes` are only the settings somebody touched there. */
export function placeChoice(doc,mode,{effect,changes={}}){
 const adds=mode.type==='add',old=adds?null:doc.cues.find(c=>c.id===mode.cueId);
 const next=adds?addEffect(doc,effect,mode.stage):replaceEffect(doc,mode.cueId,effect);
 const cue=changeSettings(next.document,next.cueId,changes),kit=kitEffect(effect);
 // A new layer goes on for as long as its owner flies only if its movement is a seamless one. One that was there keeps its playback.
 if(adds&&kit&&!seamless(cue.options.motion)&&cue.untilEnd){delete cue.untilEnd;delete cue.cycle;}
 // What somebody chose is known from the layer before the exchange: afterwards it could be the usual time of the new material by chance.
 if(kit)settleTime(next.document,cue,adds?{}:chosenTime(doc,old));
 if(old)checkSwap(old,cue,plainName(guidedEffect(next.document,effect)));
 validateGuidedDocument(next.document);
 return next;
}
export function cueStart(cue,scenario){return guidedCueWindows(cue,scenario.events).next().value?.start??NaN;}
// Keep the preview after the last ring starts, while the first is still bright.
export function materialPreviewTime(cue,period=cue.duration){
 if(kitEffect(cue.effect))return kitFocusTime(cue,period);
 if(cue.effect==='part-ring')return period*(.32+.08*(cue.options.count-1));
 if(cue.effect==='part-smoke')return period*.34*((cue.options.lifetime??100)/100);
 return period*.34;
}
export function cueFocusTime(cue,scenario,frame){
 const part=partEffect(cue.effect)?.part;
 // The renderer maps a complete source clip onto each playback cycle.
 // Seek into its first cycle even when the layer spans many repetitions.
 const period=cue.cycle??cue.duration;
 const age=part?representativeTime(cue,part,frame)*(period/cue.duration):
  materialById(cue.effect)||kitEffect(cue.effect)?materialPreviewTime(cue,period):
  Math.min(previewTimes[cue.effect]??.25,cue.duration*.7);
 for(const {start,end} of guidedCueWindows(cue,scenario.events)){
  const until=Math.min(end,scenario.duration);
  if(until<=start)continue;
  return start+(start+age<until ? age : (until-start)/2);
 }
 return null;
}
export function checkDocument(doc){validateGuidedDocument(doc);return compileGuidedDocument(doc);}
export function easyOptions(effect){if(effect.kit)return effect.options.filter(o=>o.type==='number'&&o.key!=='seed');if(effect.part)return effect.options.filter(o=>['speed','opacity'].includes(o.key));const preferred=['studioScale','radius','size','studioGlow','glow','studioOpacity','opacity'];const chosen=[];for(const key of preferred){const o=effect.options.find(o=>o.key===key);if(o&&!(key==='radius'&&chosen.some(o=>o.key==='studioScale')))chosen.push(o);}return chosen;}
export function paletteOptions(effect){return effect.options.filter(o=>['palette','color'].includes(o.type)||(o.key==='palette'&&o.type==='select'));}
// A short replay pause follows the last scheduled visible cue; don't force an empty tail.
export function previewEndTime(doc,scenario){
 return Math.min(scenario.duration, Math.max(.6,doc.scene?.duration??0,lastGuidedCueEnd(doc.cues,scenario.events))+.35);
}

export function placeSource(doc,input,stage,cueId){
 const next=structuredClone(doc);
 const source=addStageSource(next,input);
 return placeSourceReference(next,source.id,stage,cueId);
}

// Preview library items outside the stage. Materialize a copy only on confirmation.
export function applySource(doc,input,mode){
 if(mode.type==='add')return placeSource(doc,input,mode.stage);
 if(mode.type!=='replace')throw Error('효과를 추가하거나 교체할 구간을 선택하세요.');
 const next=structuredClone(doc);
 const source=addStageSource(next,input);
 return replaceEffect(next,mode.cueId,source.id);
}

export function placeSourceReference(doc,sourceId,stage,cueId){
 if(doc.cues.length>=16)throw Error('효과는 최대 16개까지 추가할 수 있어요.');
 const next=structuredClone(doc),source=stageSource(next,sourceId);
 if(!source)throw Error('효과 원본을 찾을 수 없습니다.');
 const cue=applyStage({id:cueId??nextId(next,'cue'),effect:source.id,enabled:true,options:{},
  delay:0,duration:Math.max(guidedEffect(next,source.id).minDuration,stageProject(source).duration),offsetX:0,offsetY:0},stage,next);
 next.cues.push(cue);
 validateGuidedDocument(next);
 return {document:next,cueId:cue.id};
}

export {placeSource as placeParticle, placeSourceReference as placeParticleReference};
