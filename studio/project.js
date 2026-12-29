import {revisionPrefix,parseRevisions} from './materials/revisions.js';
import {presetPrefix,parsePreset} from './materials/preset-library.js';
import {parseGuidedDocument,compileGuidedDocument} from '../src/core/guided-authoring.js';
import {isLayerDocument} from '../src/core/stage-scenes.js';
import {listSkills,skillPrefix} from './easy/skill-library.js';
import {prepareStage} from './combat/stage-playback.js';
import {listVfx} from './easy/vfx-library.js';
import {followFavorites,isMaterial,loadShelf,starEntries,starPrefix} from './materials/storage.js';
import {josa} from './josa.js';

const schema='pixel-vfx-studio/project@1';
const prefix='pixel-vfx-studio.',materials=prefix+'material-library.v1.',vfx=prefix+'vfx-library.v1.';
const slots=['easy','layers'].flatMap(slot=>['','.previous'].map(end=>prefix+slot+'.v1'+end));
export const projectLimit=32*1024*1024;
function allowed(key){
  return typeof key==='string'&&(slots.includes(key)||key===materials+'favorites'||key===materials+'draft'||
    [materials+'saved.',vfx,skillPrefix,revisionPrefix,presetPrefix].some(p=>key.startsWith(p)&&key.length>p.length));
}

const byKey=([a],[b])=>a<b?-1:a>b?1:0;
/** Everything of the workspace as this browser keeps it. */
function stored(storage){
  const entries=[];
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(allowed(key)||key?.startsWith(starPrefix))entries.push([key,storage.getItem(key)]);
  }
  return entries.sort(byKey);
}
/** The same as a file holds it: favourites are one list there, which every version reads. */
export function projectEntries(storage){
  const entries=stored(storage),rest=entries.filter(([key])=>!key.startsWith(starPrefix));
  if(rest.length===entries.length)return entries;
  const list=materials+'favorites',ids=[...loadShelf(storage).favorites];
  return ids.length||storage.getItem(list)!==null?[...rest.filter(([key])=>key!==list),[list,JSON.stringify(ids)]].sort(byKey):rest;
}

export function projectText(name,entries){
  name=name.trim();
  if(!name||name.length>100)throw Error('프로젝트 이름을 1~100자로 입력하세요.');
  if(!entries.length)throw Error('백업할 작업이 없어요. 먼저 VFX나 스킬을 만들어 주세요.');
  const text=JSON.stringify({schema,name,entries});
  if(new TextEncoder().encode(text).length>projectLimit)throw Error('프로젝트가 32 MiB를 넘습니다.');
  return text;
}

export function parseProject(text){
  if(typeof text!=='string'||new TextEncoder().encode(text).length>projectLimit)throw Error('프로젝트 파일 크기를 확인하세요.');
  const data=JSON.parse(text);
  if(data?.schema!==schema||typeof data.name!=='string'||!data.name.trim()||data.name.length>100||
    !Array.isArray(data.entries)||!data.entries.length)throw Error('지원하지 않는 프로젝트 파일입니다.');
  const values=new Map();
  let revisions=0,presets=0,presetVersions=0;
  for(const entry of data.entries){
    if(!Array.isArray(entry)||entry.length!==2||!allowed(entry[0])||typeof entry[1]!=='string'||values.has(entry[0]))
      throw Error('지원하지 않거나 중복된 저장 항목이 있습니다.');
    const [key,value]=entry;
    if(slots.includes(key)){
      const doc=parseGuidedDocument(value);
      if(isLayerDocument(doc)!==key.startsWith(prefix+'layers.'))throw Error('작업 유형과 저장 위치가 일치하지 않습니다.');
      compileGuidedDocument(doc);
    }else if(key===materials+'favorites'){
      const list=JSON.parse(value);
      if(!Array.isArray(list)||list.some(id=>typeof id!=='string'||!isMaterial(id)))throw Error('즐겨찾기 재료를 확인하세요.');
    }else if(key.startsWith(presetPrefix)){
      const item=parsePreset(key.slice(presetPrefix.length),value);
      presets++;
      presetVersions+=item.entries.length;
    }else if(key.startsWith(revisionPrefix)){
      const history=parseRevisions(key.slice(revisionPrefix.length),value);
      revisions+=history.entries.length-1;
    }else if(key.startsWith(vfx)){
      const item=JSON.parse(value);
      if(key!==vfx+item?.name)throw Error('보관한 VFX 이름이 일치하지 않습니다.');
    }
    values.set(key,value);
  }
  const storage={length:values.size,key:i=>data.entries[i][0],getItem:key=>values.get(key)??null};
  const effects=listVfx(storage),skills=listSkills(storage),shelf=loadShelf(storage);
  if(effects.unreadable||skills.unreadable||shelf.damaged||
     new Set(skills.items.map(item=>item.document.name)).size!==skills.items.length)
    throw Error('보관함이나 재료에 손상 또는 중복된 항목이 있습니다.');
  // Apply the same playability check as saveSkill before touching local storage.
  for(const {document} of skills.items){
    try{prepareStage(document);}
    catch(error){throw Error('내 스킬 「'+document.name+'」'+josa(document.name,'을')+' 재생할 수 없습니다. '+error.message);}
  }
  const drafts=slots.filter(key=>values.has(key)).length;
  return {name:data.name,entries:data.entries,summary:'작업·복구본 '+drafts+'개 · 내 VFX '+effects.items.length+
    '개 · 내 스킬 '+skills.items.length+'개 · 재료 묶음 '+shelf.items.length+'개 · 즐겨찾기 '+shelf.favorites.size+'개'+
    (revisions?' · 재료 버전 '+revisions+'개':'')+
    (presets?' · 내 재료 '+presets+'개 (버전 '+presetVersions+'개)':'')};
}

// Only replace Studio workspace keys. Keep the exact old strings for rollback.
export function checkProjectSnapshot(storage,expected){
  const before=projectEntries(storage);
  if(JSON.stringify(before)!==JSON.stringify(expected))throw Error('다른 탭에서 작업이 바뀌었습니다. 파일을 다시 선택하세요.');
  return before;
}

export function restoreProject(storage,text,expected){
  const {entries}=parseProject(text);
  checkProjectSnapshot(storage,expected);
  const before=stored(storage);
  // The favourites are set here and not only once an editor opens, because an older page may write over the list before that. They come
  // first, so that a page that is open and hears of the list finds them.
  const changed=new Map(entries),stars=new Map(starEntries(storage,JSON.parse(changed.get(materials+'favorites')??'[]'))),old=new Map(before);
  const removed=before.filter(([key,value])=>changed.get(key)!==value);
  const added=entries.filter(([key,value])=>old.get(key)!==value);
  const written=[];
  try{
    for(const [key,value] of stars){storage.setItem(key,value);written.push(key);}
    for(const [key] of removed)if(!stars.has(key))storage.removeItem(key);
    for(const [key,value] of added){storage.setItem(key,value);written.push(key);}
  }catch{
    try{
      for(const key of written)storage.removeItem(key);
      for(const [key,value] of removed)if(storage.getItem(key)!==value)storage.setItem(key,value);
    }catch{throw Error('복구를 마치지 못했습니다. 교체 전 백업 파일을 보관하세요.');}
    throw Error('복원에 실패해 기존 작업으로 되돌렸습니다. 브라우저 저장 공간을 확인하세요.');
  }
  followFavorites(storage);
}
