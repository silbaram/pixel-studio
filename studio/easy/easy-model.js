import {addParticleSource,particleSource,stageParticleProject,pruneParticleSources} from '../../src/core/stage-particles.js';
import {previewTimes} from './preview-times.js';
import {catalog,createGuidedCue,createDefaultGuidedDocument,validateGuidedDocument,compileGuidedDocument} from '../../src/core/guided-authoring.js';
export const STAGES=Object.freeze([
 {id:'launch',label:'쏠 때',hint:'출발 위치에서 한 번',trigger:'shot',attachment:'snapshot',at:0},
 {id:'travel',label:'날아갈 때',hint:'발사부터 본체를 따라감',trigger:'shot',attachment:'follow',at:0},
 {id:'impact',label:'맞았을 때',hint:'명중 위치에서 한 번',trigger:'contact',attachment:'snapshot',at:1.2},
 {id:'residual',label:'사라질 때',hint:'명중으로 종료된 위치에서 한 번',trigger:'end',attachment:'snapshot',reason:'hit',at:1.2}
]);
export const effectById=id=>catalog.effects.find(e=>e.id===id);
export function applyStage(cue,stageId){const s=STAGES.find(s=>s.id===stageId);if(!s)throw Error('알 수 없는 구간입니다.');Object.assign(cue,{phase:s.id,trigger:s.trigger,attachment:s.attachment});delete cue.reason;if(s.reason)cue.reason=s.reason;return cue;}
export function stageOf(cue){return STAGES.find(s=>s.trigger===cue.trigger&&s.attachment===cue.attachment&&s.reason===cue.reason)?.id??'custom';}
export function createEasyCue(effect,id,stage){const cue=applyStage(createGuidedCue(effect,id),stage);if(stage==='travel')cue.duration=Math.min(cue.duration,1.2);return cue;}
export function createEasyDocument(){const d=createDefaultGuidedDocument();d.id='my-fireball';d.name='나의 파이어볼';d.cues=[createEasyCue('pixelfx-fireball','fireball-1','travel')];return d;}
export function nextId(doc,effect){let i=1;while(doc.cues.some(c=>c.id===effect+'-'+i))i++;return effect+'-'+i;}
export function addEffect(doc,effect,stage){if(particleSource(doc,effect))return placeParticleReference(doc,effect,stage);if(doc.cues.length>=16)throw Error('효과는 최대 16개까지 추가할 수 있어요.');const next=structuredClone(doc),cue=createEasyCue(effect,nextId(doc,effect),stage);next.cues.push(cue);validateGuidedDocument(next);return {document:next,cueId:cue.id};}
export function replaceEffect(doc,cueId,effect){const next=structuredClone(doc),index=next.cues.findIndex(c=>c.id===cueId);if(index<0)throw Error('교체할 효과를 선택해 주세요.');const old=next.cues[index],custom=particleSource(next,effect);
 const options=custom?{}:createGuidedCue(effect,old.id).options;
 next.cues[index]={...old,effect,options,duration:Math.min(old.duration,custom?20:effectById(effect).upstream?8:5)};pruneParticleSources(next);validateGuidedDocument(next);return {document:next,cueId};}
export function cueStart(cue,scenario){return scenario.events.find(({event})=>event.type===cue.trigger&&(cue.trigger!=='end'||event.reason===cue.reason))?.at+cue.delay;}
export function cueFocusTime(cue,scenario){const at=cueStart(cue,scenario);if(!Number.isFinite(at))return null;let age=Math.min(previewTimes[cue.effect]??.25,cue.duration*.7);if(cue.trigger==='shot'&&cue.attachment==='follow'){const end=scenario.events.find(({event})=>event.type==='end')?.at??Infinity;if(at>=end)return null;age=Math.min(age,(end-at)*.5);}return Math.min(scenario.duration,at+age);}
export function checkDocument(doc){validateGuidedDocument(doc);return compileGuidedDocument(doc);}
export function easyOptions(effect){const preferred=['studioScale','radius','size','studioGlow','glow','studioOpacity','opacity'];const chosen=[];for(const key of preferred){const o=effect.options.find(o=>o.key===key);if(o&&!(key==='radius'&&chosen.some(o=>o.key==='studioScale')))chosen.push(o);}return chosen;}
export function paletteOptions(effect){return effect.options.filter(o=>['palette','color'].includes(o.type)||(o.key==='palette'&&o.type==='select'));}
// A short replay pause follows the last scheduled visible cue; don't force an empty tail.
export function previewEndTime(doc,scenario){const ends=[];for(const cue of doc.cues.filter(c=>c.enabled)){const events=scenario.events.filter(({event})=>event.type===cue.trigger&&(cue.trigger!=='end'||event.reason===cue.reason));for(const {at}of events){const start=at+cue.delay;let end=start+cue.duration;if(cue.attachment==='follow'){const terminal=scenario.events.find(x=>x.at>=at&&x.event.type==='end')?.at??Infinity;end=Math.min(end,terminal);}if(end>start)ends.push(end);}}return Math.min(scenario.duration,Math.max(.6,...ends)+.35);}

export function placeParticle(doc,input,stage,cueId){
 const next=structuredClone(doc);
 const source=addParticleSource(next,input);
 return placeParticleReference(next,source.id,stage,cueId);
}

export function placeParticleReference(doc,sourceId,stage,cueId){
 if(doc.cues.length>=16)throw Error('효과는 최대 16개까지 추가할 수 있어요.');
 const next=structuredClone(doc),source=particleSource(next,sourceId);
 if(!source)throw Error('파티클 원본을 찾을 수 없습니다.');
 const cue=applyStage({id:cueId??nextId(next,'cue'),effect:source.id,enabled:true,options:{},
  delay:0,duration:Math.max(.05,stageParticleProject(source).duration),offsetX:0,offsetY:0},stage);
 next.cues.push(cue);
 validateGuidedDocument(next);
 return {document:next,cueId:cue.id};
}
