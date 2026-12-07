import {particleCatalog,createParticleLabDocument,createParticleLabEmitter,validateParticleLabDocument,validateParticleLabEmitter} from '../../src/effects/particle-lab.js';
export const PARTICLE_STORAGE_KEY='pixel-vfx-studio.particle-lab.v1';
export const MATERIAL_STORAGE_PREFIX='pixel-vfx-studio.particle-material.v1.';
export const presetById=id=>particleCatalog.find(p=>p.id===id);
export function uniqueEmitterId(doc){let n=1;while(doc.emitters.some(e=>e.id==='emitter-'+n))n++;return 'emitter-'+n;}
export function instantiateEmitter(material,id){
 return typeof material==='string'?createParticleLabEmitter(material,id):validateParticleLabEmitter({...material,id,enabled:true});
}
export function addEmitter(doc,material){const next=structuredClone(doc);if(next.emitters.length>=12)throw Error('방출기는 최대 12개까지 추가할 수 있습니다.');const emitter=instantiateEmitter(material,uniqueEmitterId(next));next.emitters.push(emitter);return {document:validateParticleLabDocument(next),id:emitter.id};}
export function replaceEmitter(doc,id,material){const next=structuredClone(doc),i=next.emitters.findIndex(e=>e.id===id);if(i<0)throw Error('교체할 방출기를 선택해 주세요.');next.emitters[i]=instantiateEmitter(material,id);return validateParticleLabDocument(next);}
export function saveParticleMaterial(storage,emitter,name){
 const randomBytes=crypto.getRandomValues(new Uint8Array(16));
 const id='material-'+Array.from(randomBytes,byte=>byte.toString(16).padStart(2,'0')).join('');
 const material=validateParticleLabEmitter({...emitter,id,name:name.trim(),enabled:true});
 storage.setItem(MATERIAL_STORAGE_PREFIX+material.id,JSON.stringify(material));
 return material;
}
export function loadParticleMaterials(storage){
 const materials=[];
 for(let index=0;index<storage.length;index++){
  const key=storage.key(index);
  if(!key?.startsWith(MATERIAL_STORAGE_PREFIX))continue;
  const raw=storage.getItem(key);
  try{
   const material=validateParticleLabEmitter(JSON.parse(raw));
   if(material.name&&key===MATERIAL_STORAGE_PREFIX+material.id)materials.push(material);
  }catch{
   // Skip unreadable records so the rest of the library remains available.
  }
 }
 return materials.sort((a,b)=>a.name.localeCompare(b.name,'ko')||a.id.localeCompare(b.id));
}
export function createStarterDocument(){const d=createParticleLabDocument();d.name='별빛 분수';d.emitters=[];const specs=[['native-spark',{mode:'stream',count:90,duration:2,life:1.1,speed:45,direction:-90,spread:55,gravity:35,size:2,color:'#a9cfff',colorMode:'tint',glow:.7}],['native-star',{mode:'stream',count:24,duration:2,life:1.3,speed:28,direction:-90,spread:95,gravity:12,size:3,color:'#c1a0ff',colorMode:'tint',glow:.5}],['native-dust',{mode:'stream',count:30,duration:2,life:1.5,speed:14,direction:-90,spread:80,gravity:-5,size:2,color:'#5ce6c3',colorMode:'tint',opacity:.5}]];for(const [id,options]of specs){if(!presetById(id))continue;const e=createParticleLabEmitter(id,'emitter-'+(d.emitters.length+1));Object.assign(e.options,options);d.emitters.push(e);}return validateParticleLabDocument(d);}
export function optionGroup(key){if(['mode','count','duration','delay','life','lifeVariation'].includes(key))return '발생과 수명';if(['color','colorMode','size','endSize','opacity','glow','fadeIn','fadeOut'].includes(key))return '모양과 색';if(['speed','speedVariation','direction','spread','gravity','drag'].includes(key))return '움직임';return '위치 · 고급';}
