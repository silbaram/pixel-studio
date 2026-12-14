import {FRAME_SCHEMA,normalizeFrameSource} from '../../src/core/frame-source.js';
import {STUDIO_SOURCE_SCHEMA,normalizeStudioSource} from '../../src/core/studio-source.js';
import {normalizeParticleLabDocument} from '../../src/effects/particle-lab.js';
import {editableSchemas} from '../../src/core/document-schemas.js';
import {parseGuidedDocument,serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {assemblyPreview} from './assembly-vfx.js';
import {lastGuidedCueEnd} from '../../src/core/stage-routes.js';

// One storage key per named snapshot. A stage keeps its own full copy, never a storage key.
const prefix='pixel-vfx-studio.vfx-library.v1.';
export function vfxKind(source){
 if(isAssemblyVfx(source))return (source.scene?.type==='layers'?'레이어 ':'조립 ')+source.cues.length+'줄';
 return source.emitters?'파티클 '+source.emitters.length+'겹':source.frames?source.frames.length+'프레임':'고급 효과';
}
export function isAssemblyVfx(input){
 return editableSchemas.get('.guided.json').includes(input?.schema);
}

export function namedVfx(input,name){
 const label=name.trim().normalize('NFC');
 if(!label||label.length>120)throw Error('VFX 이름을 1~120자로 입력하세요.');
 if(isAssemblyVfx(input)){
  // Keep the editable data, including disabled cues. Never persist a compiled recipe.
  const snapshot=parseGuidedDocument(serializeGuidedDocument({...input,name:label}));
  const {scenario}=assemblyPreview(snapshot);
  if(!lastGuidedCueEnd(snapshot.cues,scenario.events))throw Error('재생할 수 있는 효과를 하나 이상 켜 주세요.');
  return snapshot;
 }
 const document=input.schema===FRAME_SCHEMA?normalizeFrameSource(input):input.schema===STUDIO_SOURCE_SCHEMA
  ? normalizeStudioSource(input)
  : structuredClone(normalizeParticleLabDocument(input));
 delete document.stageSourceId;
 document.name=label;
 return document;
}

export function saveVfx(storage,input,name){
 const document=namedVfx(input,name);
 const key=prefix+document.name;
 const text=JSON.stringify(document);
 const previous=storage.getItem(key);
 if(previous!==null && previous!==text)throw Error('이미 보관한 이름입니다. 다른 이름을 입력하세요.');
 if(previous===null){
  try{storage.setItem(key,text);}
  catch{throw Error('내 VFX에 저장할 수 없습니다. 브라우저 저장 공간을 확인하세요.');}
 }
 return document;
}

export function listVfx(storage){
 const items=[];
 let unreadable=0;
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(!key?.startsWith(prefix))continue;
  try{
   const text=storage.getItem(key);
   const document=namedVfx(JSON.parse(text),key.slice(prefix.length));
   if(key!==prefix+document.name)throw Error('보관본의 이름과 저장 위치가 일치하지 않습니다.');
   items.push({document,text});
  }catch{unreadable++;}
 }
 items.sort((a,b)=>a.document.name.localeCompare(b.document.name,'ko'));
 return {items,unreadable};
}

// Used by both the particle workbench and the selected stage source.
export function vfxSavePanel(input){
 const panel=document.createElement('details');
 panel.className='vfx-save';
 const title=document.createElement('summary');
 title.textContent='내 VFX에 보관';
 const label=document.createElement('label'),name=document.createElement('input');
 label.textContent='보관할 이름';
 name.maxLength=120;
 name.value=input.name;
 label.append(name);
 const save=document.createElement('button'),message=document.createElement('p');
 save.textContent='보관하기';
 message.setAttribute('role','status');
 message.textContent='이 브라우저의 다른 조립에서도 사용할 수 있어요.';
 save.onclick=()=>{
  try{
   const saved=saveVfx(localStorage,input,name.value);
   message.textContent='「'+saved.name+'」 보관 완료 · ＋ 효과 추가에서 찾아보세요.';
  }catch(error){message.textContent=error.message;}
 };
 panel.append(title,label,save,message);
 return panel;
}

export function removeVfx(storage,item){
 const key=prefix+item.document.name;
 if(storage.getItem(key)!==item.text)throw Error('다른 탭에서 보관함이 바뀌었습니다. 다시 열어 주세요.');
 storage.removeItem(key);
}
