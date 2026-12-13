import {PRESETS,createProject} from '../effects/presets.js';
import {validateProject} from './runtime.js';
import {composeProjects,COMPOSITION_LIMITS} from './composition.js';
import {editableEffectControls,applyEffectEdits} from './effect-controls.js';

export const STUDIO_SOURCE_SCHEMA='vfx-studio/studio-source@1';
const fields=['id','name','width','height','fps','duration','seed','loop','layers','layerOrder','params'];
const settings=project=>Object.fromEntries(fields.filter(k=>project[k]!==undefined).map(k=>[k,structuredClone(project[k])]));
const unsupported='설정으로 보관하려면 내장 효과를 선택하세요. 직접 작성한 코드는 고급 편집기에서 적용한 뒤 프레임으로 보관할 수 있습니다.';

// Never put executable source in a guided document. Match the actual code, not an editable ID.
export function studioSource(project){
 validateProject(project);
 const doc={schema:STUDIO_SOURCE_SCHEMA,layers:{},params:{},...settings(project)};
 if(project.composition){
  doc.inputs=project.composition.inputs.map(({id,name,project:child})=>({id,name,effect:studioSource(child)}));
 }else{
  const preset=PRESETS.find(item=>item.source===project.source);
  if(!preset)throw Error(unsupported);
  doc.preset=preset.id;
 }
 return normalizeStudioSource(doc);
}

function checkKeys(data,allowed){
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).some(key=>!allowed.includes(key)))
  throw Error('지원하지 않는 고급 효과 설정입니다.');
}

export function studioProject(doc,child=false){
 checkKeys(doc,['schema','preset','inputs',...fields]);
 if(doc.schema!==STUDIO_SOURCE_SCHEMA||Object.hasOwn(doc,'inputs')===Object.hasOwn(doc,'preset'))throw Error(unsupported);
 if(typeof doc.name!=='string'||typeof doc.id!=='string'||!doc.layers||!doc.params)throw Error(unsupported);
 if(![doc.width,doc.height,doc.seed,doc.fps,doc.duration].every(Number.isFinite))throw Error(unsupported);
 const values=settings(doc);
 let base;
 if(Object.hasOwn(doc,'inputs')){
  if(child||!Array.isArray(doc.inputs)||doc.inputs.length<1||doc.inputs.length>COMPOSITION_LIMITS.groups)throw Error(unsupported);
  const inputs=doc.inputs.map(input=>{
   checkKeys(input,['id','name','effect']);
   return {...values.layers[input.id],id:input.id,name:input.name,project:studioProject(input.effect,true)};
  });
  base=composeProjects(inputs,values);
 }else{
  if(typeof doc.preset!=='string')throw Error(unsupported);
  base=createProject(doc.preset);
 }
 applyEffectEdits(base,values.params);
 for(const layer of Object.values(values.layers??{})){
  checkKeys(layer,['start','end','timeOffset','timeScale','x','y','angle','scale','opacity','enabled','tracks']);
  for(const track of Object.values(layer.tracks??{})){
   if(!Array.isArray(track))throw Error('키프레임 목록을 확인하세요.');
   for(const key of track)checkKeys(key,['time','value','easing']);
  }
 }
 return validateProject({...base,...values,params:base.params,preserveSeed:true});
}

export function normalizeStudioSource(doc){
 studioProject(doc);
 return structuredClone(doc);
}

export function studioOptions(doc){
 return editableEffectControls(studioProject(doc)).map(spec=>({...spec,type:'number'}));
}
export function patchStudioOptions(doc,edits){
 const project=studioProject(doc);
 applyEffectEdits(project,edits);
 return normalizeStudioSource({...doc,params:project.params});
}
export const studioFormat={
 kind:'studio',category:'studio',description:'고급 편집기에서 만든 효과',minDuration:1/120,durationLimit:30,
 normalize:normalizeStudioSource,project:studioProject,patchOptions:patchStudioOptions,
 describe:doc=>({editScope:'document',options:studioOptions(doc),document:doc})
};
