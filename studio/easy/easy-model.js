import {addStageSource,stageSource,stageProject,pruneStageSources} from '../../src/core/stage-sources.js';
import {partEffect,representativeTime,nativePlacement} from '../../src/effects/material-parts/stage.js';
import {materialById} from '../../src/effects/stage-materials.js';
import {defaultPlacement} from '../../src/core/placement.js';
import {previewTimes} from './preview-times.js';
import {catalog,cueDurationLimit,guidedEffect,createGuidedCue,createDefaultGuidedDocument,validateGuidedDocument,compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {STAGES,guidedCueWindows,lastGuidedCueEnd} from '../../src/core/stage-routes.js';
import {stagesFor} from '../../src/core/stage-scenes.js';
export {STAGES,stagesFor};
export const effectById=id=>catalog.effects.find(e=>e.id===id)??catalog.materials.find(e=>e.id===id)??partEffect(id);
// Only supply a default at insertion. Loading a work, replacing a material
// or changing its timing must keep the author's choice of playback.
export function followFireball(cue,doc){
 if(!doc?.scene&&cue.phase==='travel'&&cue.attachment==='follow'&&
   partEffect(cue.effect)?.part.source==='fire/fireball'){
  cue.untilEnd=true;
  cue.cycle??=cue.duration;
 }
 return cue;
}
export function applyStage(cue,stageId,doc){
 const s=stagesFor(doc).find(s=>s.id===stageId);
 if(!s)throw Error('알 수 없는 구간입니다.');
 Object.assign(cue,{phase:s.id,trigger:s.trigger,attachment:s.attachment});
 delete cue.reason;if(s.reason)cue.reason=s.reason;
 if(cue.attachment!=='follow')delete cue.untilEnd;
 return cue;
}
export function stageOf(cue,doc){return stagesFor(doc).find(s=>s.trigger===cue.trigger&&s.attachment===cue.attachment&&s.reason===cue.reason)?.id??'custom';}
export function createEasyCue(effect,id,stage,doc){
 const cue=applyStage(createGuidedCue(effect,id),stage,doc);
 if(stage==='travel'){
  if(!doc?.scene)cue.duration=Math.min(cue.duration,1.2);
  else if(effectById(effect).material)cue.duration=doc.scene.duration;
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
export function nextId(doc,effect){let i=1;while(doc.cues.some(c=>c.id===effect+'-'+i))i++;return effect+'-'+i;}
export function addEffect(doc,effect,stage){if(stageSource(doc,effect))return placeSourceReference(doc,effect,stage);if(doc.cues.length>=16)throw Error('효과는 최대 16개까지 추가할 수 있어요.');const next=structuredClone(doc),cue=createEasyCue(effect,nextId(doc,effect),stage,doc);next.cues.push(cue);validateGuidedDocument(next);return {document:next,cueId:cue.id};}
export function replaceEffect(doc,cueId,effect){const next=structuredClone(doc),index=next.cues.findIndex(c=>c.id===cueId);if(index<0)throw Error('교체할 효과를 선택해 주세요.');const old=next.cues[index],custom=stageSource(next,effect);
 const definition=guidedEffect(next,effect);
 const options=custom?{}:createGuidedCue(effect,old.id).options;
 const previous=partEffect(old.effect)?.part;
 const replacement={...old,effect,options,delay:Math.min(old.delay,definition.delayLimit??3),duration:Math.max(definition.minDuration??.05, Math.min(old.duration,cueDurationLimit(definition)))};
 if(effect!==old.effect)delete replacement.originalPart;
 if(previous||definition.part){
  const before=previous?nativePlacement(previous):defaultPlacement;
  const after=definition.part?nativePlacement(definition.part):defaultPlacement;
  const current=old.placement??before;
  if(current.pivotX===before.pivotX&&current.pivotY===before.pivotY)
   replacement.placement={...current,pivotX:after.pivotX,pivotY:after.pivotY};
 }
 next.cues[index]=replacement;pruneStageSources(next);validateGuidedDocument(next);return {document:next,cueId};}
export function cueStart(cue,scenario){return guidedCueWindows(cue,scenario.events).next().value?.start??NaN;}
// Keep the preview after the last ring starts, while the first is still bright.
export function materialPreviewTime(cue,period=cue.duration){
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
  materialById(cue.effect)?materialPreviewTime(cue,period):
  Math.min(previewTimes[cue.effect]??.25,cue.duration*.7);
 for(const {start,end} of guidedCueWindows(cue,scenario.events)){
  const until=Math.min(end,scenario.duration);
  if(until<=start)continue;
  return start+(start+age<until ? age : (until-start)/2);
 }
 return null;
}
export function checkDocument(doc){validateGuidedDocument(doc);return compileGuidedDocument(doc);}
export function easyOptions(effect){if(effect.part)return effect.options.filter(o=>['speed','opacity'].includes(o.key));const preferred=['studioScale','radius','size','studioGlow','glow','studioOpacity','opacity'];const chosen=[];for(const key of preferred){const o=effect.options.find(o=>o.key===key);if(o&&!(key==='radius'&&chosen.some(o=>o.key==='studioScale')))chosen.push(o);}return chosen;}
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
