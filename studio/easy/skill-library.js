import {parseGuidedDocument,serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {isLayerDocument,sceneType} from '../../src/core/stage-scenes.js';
import {prepareStage} from '../combat/stage-playback.js';

// Keep the editable snapshot independent of the autosave, VFX shelf and combat session.
// A stable storage ID keeps links valid across renames without rewriting the recipe ID.
export const skillPrefix='pixel-vfx-studio.skill-library.v1.';
const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
export function skillName(value){
  const name=value.trim().normalize('NFC');
  if(!name||name.length>120)throw Error('작업 이름을 1~120자로 입력하세요.');
  return name;
}

export function skillKind(doc){
  return sceneType(doc).label+' · '+doc.cues.filter(c=>c.enabled).length+'개 효과';
}

function validate(doc){
  if(isLayerDocument(doc))throw Error('레이어 작업은 내 VFX에 보관하세요.');
  if(skillName(doc.name)!==doc.name)throw Error('저장한 스킬 이름을 확인하세요.');
  if(!doc.cues.some(c=>c.enabled))throw Error('저장할 스킬에 효과를 하나 이상 켜 주세요.');
}

export function readSkill(storage,id){
  const text=validId(id)?storage.getItem(skillPrefix+id):null;
  if(!text)throw Error('저장한 스킬을 찾을 수 없습니다. 내 스킬에서 목록을 확인하세요.');
  const document=parseGuidedDocument(text);
  validate(document);
  return {id,document,text};
}

export function listSkills(storage){
  const items=[];
  let unreadable=0;
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(!key?.startsWith(skillPrefix))continue;
    try{items.push(readSkill(storage,key.slice(skillPrefix.length)));}
    catch{unreadable++;}
  }
  items.sort((a,b)=>a.document.name.localeCompare(b.document.name,'ko'));
  return {items,unreadable};
}

function assertCurrent(storage,item){
  if(!validId(item.id)||storage.getItem(skillPrefix+item.id)!==item.text)
    throw Error('다른 탭에서 스킬이 변경되거나 삭제됐어요. 내 스킬에서 다시 확인하세요.');
}

export function saveSkill(storage,input,name,previous=null){
  const document=parseGuidedDocument(serializeGuidedDocument({...input,name:skillName(name)}));
  validate(document);
  prepareStage(document);
  const id=previous?.id??crypto.randomUUID(),text=JSON.stringify(document);
  if(listSkills(storage).items.some(item=>item.id!==id&&item.document.name===document.name))
    throw Error('같은 이름의 스킬이 있어요. 다른 이름을 입력하세요.');
  if(previous)assertCurrent(storage,previous);
  else if(storage.getItem(skillPrefix+id)!==null)throw Error('스킬을 다시 저장해 주세요.');
  try{storage.setItem(skillPrefix+id,text);}
  catch{throw Error('내 스킬에 저장할 수 없습니다. 브라우저 저장 공간을 확인하세요.');}
  return {id,document,text};
}

export function removeSkill(storage,item){
  assertCurrent(storage,item);
  storage.removeItem(skillPrefix+item.id);
}
