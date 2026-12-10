import {particleCatalog,particleDepthLayers,createParticleLabDocument,createParticleLabEmitter,normalizeParticleLabDocument,validateParticleLabEmitter,validateParticleBundle,GROUPED_PARTICLE_SCHEMA,PARTICLE_BUNDLE_SCHEMA} from '../../src/effects/particle-lab.js';
export const PARTICLE_STORAGE_KEY='pixel-vfx-studio.particle-lab.v1';
export const MATERIAL_STORAGE_PREFIX='pixel-vfx-studio.particle-material.v1.';
export const BUNDLE_STORAGE_PREFIX='pixel-vfx-studio.particle-bundle.v1.';
// Emitters are painted in array order, from back to front.
export const layerDepthMoves=[
 {label:'한 겹 앞으로',delta:1},
 {label:'한 겹 뒤로',delta:-1}
];
export function layerStack(doc){
 const ids=doc.splitDepth?particleDepthLayers(doc):{all:doc.emitters.map(e=>e.id)};
 return Object.entries(ids).flatMap(([side,group])=>group.map((id,i)=>({
  emitter:doc.emitters.find(e=>e.id===id),side,
  moves:layerDepthMoves.map(({label,delta})=>({label,target:group[i+delta]}))
 })));
}
export function swapParticleLayers(doc,id,target){
 const a=doc.emitters.findIndex(e=>e.id===id), b=doc.emitters.findIndex(e=>e.id===target);
 [doc.emitters[a],doc.emitters[b]]=[doc.emitters[b],doc.emitters[a]];
}
export const presetById=id=>particleCatalog.find(p=>p.id===id);
export function uniqueEmitterId(doc){let n=1;while(doc.emitters.some(e=>e.id==='emitter-'+n))n++;return 'emitter-'+n;}
export function instantiateEmitter(material,id){
 return typeof material==='string'?createParticleLabEmitter(material,id):validateParticleLabEmitter({...material,id,enabled:true});
}
export function addEmitter(doc,material){const next=structuredClone(doc);if(next.emitters.length>=12)throw Error('방출기는 최대 12개까지 추가할 수 있습니다.');const emitter=instantiateEmitter(material,uniqueEmitterId(next));next.emitters.push(emitter);return {document:normalizeParticleLabDocument(next),id:emitter.id};}
export function replaceEmitter(doc,id,material){const next=structuredClone(doc),i=next.emitters.findIndex(e=>e.id===id);if(i<0)throw Error('교체할 방출기를 선택해 주세요.');next.emitters[i]=instantiateEmitter(material,id);return normalizeParticleLabDocument(next);}
function libraryId(prefix){
 const randomBytes=crypto.getRandomValues(new Uint8Array(16));
 return prefix+'-'+Array.from(randomBytes,byte=>byte.toString(16).padStart(2,'0')).join('');
}
export function saveParticleMaterial(storage,emitter,name){
 const id=libraryId('material');
 const material=validateParticleLabEmitter({...emitter,id,name:name.trim(),enabled:true});
 storage.setItem(MATERIAL_STORAGE_PREFIX+material.id,JSON.stringify(material));
 return material;
}
export function saveParticleBundle(storage,doc,selectedIds,name){
 const emitters=doc.emitters.filter(e=>selectedIds.has(e.id));
 if(!emitters.length||emitters.length!==selectedIds.size)throw Error('저장할 레이어를 선택해 주세요.');
 const bundle=validateParticleBundle({schema:PARTICLE_BUNDLE_SCHEMA,id:libraryId('bundle'),name:name.trim(),emitters});
 storage.setItem(BUNDLE_STORAGE_PREFIX+bundle.id,JSON.stringify(bundle));
 return bundle;
}
export function addParticleBundle(doc,input){
 const bundle=validateParticleBundle(input),next=structuredClone(doc);
 if(next.emitters.length+bundle.emitters.length>12)throw Error('이 묶음을 추가하면 방출기 12개를 초과합니다.');
 const members=[];
 for(const emitter of bundle.emitters){
  const id=uniqueEmitterId(next);
  next.emitters.push({...emitter,id});
  members.push(id);
 }
 next.schema=GROUPED_PARTICLE_SCHEMA;
 next.groups??=[];
 let serial=1;
 while(next.groups.some(g=>g.id==='group-'+serial))serial++;
 next.groups.push({id:'group-'+serial,name:bundle.name,emitterIds:members});
 return {document:normalizeParticleLabDocument(next),id:members[0]};
}
export function removeEmitterFromDocument(doc,id){
 doc.emitters=doc.emitters.filter(e=>e.id!==id);
 if(doc.groups){
  for(const group of doc.groups)group.emitterIds=group.emitterIds.filter(member=>member!==id);
  doc.groups=doc.groups.filter(group=>group.emitterIds.length);
 }
}
export function tintParticleGroup(doc,groupId,color){
 const group=doc.groups?.find(g=>g.id===groupId);
 if(!group)throw Error('색을 바꿀 묶음을 선택해 주세요.');
 for(const emitter of doc.emitters){
  if(group.emitterIds.includes(emitter.id))Object.assign(emitter.options,{color,colorMode:'tint'});
 }
}
export const loadParticleMaterials=storage=>loadLibraryItems(storage,MATERIAL_STORAGE_PREFIX,validateParticleLabEmitter);
export const loadParticleBundles=storage=>loadLibraryItems(storage,BUNDLE_STORAGE_PREFIX,validateParticleBundle);
function loadLibraryItems(storage,prefix,validate){
 const materials=[];
 for(let index=0;index<storage.length;index++){
  const key=storage.key(index);
  if(!key?.startsWith(prefix))continue;
  const raw=storage.getItem(key);
  try{
   const material=validate(JSON.parse(raw));
   if(material.name&&key===prefix+material.id)materials.push(material);
  }catch{
   // Skip unreadable records so the rest of the library remains available.
  }
 }
 return materials.sort((a,b)=>a.name.localeCompare(b.name,'ko')||a.id.localeCompare(b.id));
}
export function createStarterDocument(){const d=createParticleLabDocument();d.name='별빛 분수';d.emitters=[];const specs=[['native-spark',{mode:'stream',count:90,duration:2,life:1.1,speed:45,direction:-90,spread:55,gravity:35,size:2,color:'#a9cfff',colorMode:'tint',glow:.7}],['native-star',{mode:'stream',count:24,duration:2,life:1.3,speed:28,direction:-90,spread:95,gravity:12,size:3,color:'#c1a0ff',colorMode:'tint',glow:.5}],['native-dust',{mode:'stream',count:30,duration:2,life:1.5,speed:14,direction:-90,spread:80,gravity:-5,size:2,color:'#5ce6c3',colorMode:'tint',opacity:.5}]];for(const [id,options]of specs){if(!presetById(id))continue;const e=createParticleLabEmitter(id,'emitter-'+(d.emitters.length+1));Object.assign(e.options,options);d.emitters.push(e);}return normalizeParticleLabDocument(d);}
export function optionGroup(key){if(['mode','count','duration','delay','life','lifeVariation'].includes(key))return '발생과 수명';if(['color','colorMode','size','endSize','opacity','glow','fadeIn','fadeOut'].includes(key))return '모양과 색';if(['speed','speedVariation','direction','spread','motionPlane','characterSide','gravity','drag'].includes(key))return '움직임';return '위치 · 고급';}
