import {normalizeParticleLabDocument} from '../effects/particle-lab.js';
import {stageSource, stageFormat, addStageSource, detachStageSource} from './stage-sources.js';
export {patchEmitterOptions} from '../effects/particle-lab.js';
export {STAGE_PARTICLE_SCHEMA} from './document-schemas.js';
export {pruneStageSources as pruneParticleSources, stageProject as stageParticleProject} from './stage-sources.js';

export function particleSource(doc,id){
 const source=stageSource(doc,id);
 return source&&stageFormat(source.document).kind==='particle'?source:undefined;
}
export {nextSourceId} from './stage-sources.js';
export function addParticleSource(doc,input){
 return addStageSource(doc,normalizeParticleLabDocument(input));
}
export function detachParticleSource(doc,cueId){
 if(!particleSource(doc,doc.cues.find(c=>c.id===cueId)?.effect))throw Error('파티클 효과 구간을 선택하세요.');
 return detachStageSource(doc,cueId);
}
