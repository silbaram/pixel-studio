import {frameFormat,FRAME_SCHEMA} from './frame-source.js';
import {studioFormat,STUDIO_SOURCE_SCHEMA} from './studio-source.js';
import {createParticleLabPreview, inspectParticleLabDocument, normalizeParticleLabDocument, particleEditOptionSpecs, patchEmitterOptions} from '../effects/particle-lab.js';
import {createSkeletonProject, patchSkeletonOptions, skeletonOptionSpecs, validateSkeleton} from './skeleton.js';
import {PARTICLE_LAB_SCHEMA, GROUPED_PARTICLE_SCHEMA, SKELETON_SCHEMA, STAGE_SOURCE_SCHEMA, STAGE_PARTICLE_SCHEMA} from './document-schemas.js';

const particle = {
 kind:'particle', category:'particles', description:'직접 만든 파티클 효과', minDuration:.05, durationLimit:20,
 normalize:normalizeParticleLabDocument,
 patchOptions:patchEmitterOptions,
 describe(doc){
  return {
   editScope:'emitter',options:particleEditOptionSpecs,seed:doc.seed,viewElevation:doc.viewElevation??0,splitDepth:!!doc.splitDepth,
   exportStatus:inspectParticleLabDocument(doc).exportStatus,
   layers:doc.emitters.map(({id,name,preset,enabled,options})=>({id,name,preset,enabled,options}))
  };
 },
 project(doc){
  const project=createParticleLabPreview(doc);
  project.params.particleSeed=doc.seed;
  return project;
 }
};
const skeleton = {
 kind:'skeleton', category:'skeleton', description:'관절 애니메이션과 부착 효과', minDuration:2/60, durationLimit:30,
 normalize:doc=>structuredClone(validateSkeleton(doc)),
 patchOptions:patchSkeletonOptions,
 describe:doc=>({editScope:'document',options:skeletonOptionSpecs(doc),document:doc}),
 project:doc=>createSkeletonProject(doc,{fixedSeed:doc.seed})
};
const formats=new Map([[PARTICLE_LAB_SCHEMA,particle],[GROUPED_PARTICLE_SCHEMA,particle],[SKELETON_SCHEMA,skeleton],[STUDIO_SOURCE_SCHEMA,studioFormat],[FRAME_SCHEMA,frameFormat]]);
export function stageFormat(document){
 const format=formats.get(document?.schema);
 if(!format)throw Error('지원하지 않는 구간 원본 형식입니다.');
 return format;
}
export function stageSources(doc){return doc.sources??doc.particleSources??[];}
export function stageSource(doc,id){return stageSources(doc).find(source=>source.id===id);}
export function stageProject(source){return stageFormat(source.document).project(source.document);}

export function nextSourceId(doc,kind='particle'){
 let n=1;
 while(stageSource(doc,kind+'-'+n))n++;
 return kind+'-'+n;
}
// JSON objects are unordered. Array order carries emitter, bone and keyframe ordering.
function sameData(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(key=>Object.hasOwn(b,key)&&sameData(a[key],b[key]));
}
export function addStageSource(doc,input,{independent=false}={}){
 const format=stageFormat(input),document=format.normalize(input);
 const origin=stageSource(doc,document.stageSourceId);
 delete document.stageSourceId;
 const matches=source=>{
  const {stageSourceId,...stored}=source.document;
  return sameData(document,stored);
 };
 const existing=!independent&&(origin&&matches(origin)?origin:stageSources(doc).find(matches));
 if(existing)return existing;
 const source={id:nextSourceId(doc,format.kind),document};
 if(format!==particle&&doc.schema!==STAGE_SOURCE_SCHEMA){
  doc.sources=doc.particleSources??[];
  delete doc.particleSources;
  doc.schema=STAGE_SOURCE_SCHEMA;
 }else if(doc.schema!==STAGE_SOURCE_SCHEMA){
  doc.schema=STAGE_PARTICLE_SCHEMA;
  doc.particleSources??=[];
 }
 stageSources(doc).push(source);
 return source;
}

export function detachStageSource(doc,cueId){
 const cue=doc.cues.find(item=>item.id===cueId),source=cue&&stageSource(doc,cue.effect);
 if(!source)throw Error('편집할 원본이 있는 구간을 선택하세요.');
 if(doc.cues.filter(other=>other.effect===source.id).length===1)return source;
 const copy={id:nextSourceId(doc,stageFormat(source.document).kind),document:structuredClone(source.document)};
 stageSources(doc).push(copy);
 cue.effect=copy.id;
 return copy;
}

export function pruneStageSources(doc){
 const sources=stageSources(doc);
 for(let i=sources.length-1;i>=0;i--){
  if(!doc.cues.some(cue=>cue.effect===sources[i].id))sources.splice(i,1);
 }
}
