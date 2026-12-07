import {createParticleLabPreview, normalizeParticleLabDocument} from '../effects/particle-lab.js';

export const STAGE_PARTICLE_SCHEMA='vfx-studio/guided-authoring@2';

export function particleSource(doc,id){
 return doc.particleSources?.find(source=>source.id===id);
}

export function nextSourceId(doc){
 let index=1;
 while(particleSource(doc,'particle-'+index))index++;
 return 'particle-'+index;
}

// The graph has an ordered mix feeding one output. Enabled emitters are its connected inputs.
// Keeping these edges in the particle document lets the inspector, CLI and graph share one model.
export function addParticleSource(doc,input){
 const document=normalizeParticleLabDocument(input);
 const origin=particleSource(doc,document.stageSourceId);
 delete document.stageSourceId;
 const encoded=JSON.stringify(document);
 const matches=source=>JSON.stringify({...source.document,stageSourceId:undefined})===encoded;
 const existing=origin&&matches(origin)?origin:doc.particleSources?.find(matches);
 if(existing)return existing;
 const source={id:nextSourceId(doc),document};
 doc.schema=STAGE_PARTICLE_SCHEMA;
 (doc.particleSources??=[]).push(source);
 return source;
}

export function detachParticleSource(doc,cueId){
 const cue=doc.cues.find(candidate=>candidate.id===cueId);
 const source=cue&&particleSource(doc,cue.effect);
 if(!source)throw Error('파티클 효과 구간을 선택하세요.');
 if(doc.cues.filter(other=>other.effect===source.id).length===1)return source;
 const copy={id:nextSourceId(doc),document:structuredClone(source.document)};
 doc.particleSources.push(copy);
 cue.effect=copy.id;
 return copy;
}

export function pruneParticleSources(doc){
 if(doc.particleSources)doc.particleSources=doc.particleSources.filter(source=>doc.cues.some(cue=>cue.effect===source.id));
}

export function patchEmitterOptions(document,edits){
 if(!edits||Array.isArray(edits)||typeof edits!=='object')throw Error('레이어 ID별 옵션 객체가 필요합니다.');
 const next=structuredClone(document);
 for(const [id,options] of Object.entries(edits)){
  const layer=next.emitters.find(e=>e.id===id);
  if(!layer)throw Error('Unknown emitter ID: '+id);
  if(!options||Array.isArray(options)||typeof options!=='object')throw Error('Invalid options for '+id);
  const {enabled,...params}=options;
  if(Object.hasOwn(options,'enabled')){
   if(typeof enabled!=='boolean')throw Error('enabled must be a boolean');
   layer.enabled=enabled;
  }
  layer.options={...layer.options,...params};
  if(Object.hasOwn(options,'color')&&!Object.hasOwn(options,'colorMode'))layer.options.colorMode='tint';
 }
 return normalizeParticleLabDocument(next);
}

export function stageParticleProject(source){
 const project=createParticleLabPreview(source.document);
 project.params.particleSeed=source.document.seed;
 return project;
}
