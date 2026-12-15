import {createGuidedCue,createCatalogCueProject} from '../../src/core/guided-authoring.js';
import {supportsPreset,usesPattern} from '../../src/effects/stage-materials.js';

// Personal presets are snapshots of procedural materials. Native part
// corrections and named layer bundles have separate keys and lifetimes.
export const presetPrefix='pixel-vfx-studio.material-presets.v1.';
const schema='pixel-studio/material-preset@1';
const changed='다른 탭에서 내 재료가 바뀌었습니다. 창을 닫고 다시 열어 주세요.';

function cleanName(value){
  const name=typeof value==='string'?value.trim().normalize('NFC'):'';
  if(!name||name.length>60||/[\u0000-\u001f\u007f]/.test(name))
    throw Error('재료 이름을 1~60자로 입력하세요.');
  return name;
}
function fields(value,keys){
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==keys.length||
    keys.some(k=>!Object.hasOwn(value,k)))throw Error('내 재료의 저장 형식을 확인하세요.');
}

export function presetCue(item,version){
  const row=item.entries[version-1];
  if(!Number.isInteger(version)||!row)throw Error('저장된 버전을 선택하세요.');
  const cue=createGuidedCue(item.effect);
  cue.duration=row.duration;
  cue.options=structuredClone(row.options);
  return cue;
}

function verify(item){
  fields(item,['schema','name','effect','entries']);
  if(item.schema!==schema||!supportsPreset(item.effect)||cleanName(item.name)!==item.name||
     !Array.isArray(item.entries)||!item.entries.length)throw Error('지원하지 않는 내 재료입니다.');
  for(const [i,row] of item.entries.entries()){
    fields(row,['renderer','options','duration','savedAt','note']);
    if(row.renderer!==1||(usesPattern(item.effect)&&!Object.hasOwn(row.options,'patternSeed'))||
       typeof row.note!=='string'||row.note.length>100||
       !Number.isSafeInteger(row.savedAt)||row.savedAt<0||row.savedAt>8640000000000000)
      throw Error('내 재료의 버전 정보를 확인하세요.');
    // Use exactly the editor's allow-list and ranges, without importing code.
    createCatalogCueProject(presetCue(item,i+1),42);
  }
}

export function parsePreset(name,text){
  const item=JSON.parse(text);
  verify(item);
  if(item.name!==name)throw Error('내 재료의 이름과 저장 위치가 일치하지 않습니다.');
  return {...item,text};
}

export function listPresets(storage){
  const items=[];
  let unreadable=0;
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(!key?.startsWith(presetPrefix))continue;
    const text=storage.getItem(key);
    try{items.push(parsePreset(key.slice(presetPrefix.length),text));}
    catch{unreadable++;}
  }
  items.sort((a,b)=>b.entries.at(-1).savedAt-a.entries.at(-1).savedAt||a.name.localeCompare(b.name,'ko'));
  return {items,unreadable};
}

function current(storage,expected){
  const text=storage.getItem(presetPrefix+expected.name);
  if(!text||text!==expected.text)throw Error(changed);
  return parsePreset(expected.name,text);
}

export function readPresetVersion(storage,expected,version){
  return presetCue(current(storage,expected),version);
}

function append(storage,name,entries,cue,note){
  if(!supportsPreset(cue.effect))throw Error('저장할 수 있는 기본 재료를 선택하세요.');
  if(typeof note!=='string'||note.length>100)throw Error('메모를 100자 이내로 적어 주세요.');
  const row={renderer:1,options:structuredClone(cue.options),duration:cue.duration,savedAt:Date.now(),note:note.trim()};
  const item={schema,name,effect:cue.effect,entries:[...entries,row]};
  verify(item);
  const last=entries.at(-1);
  if(last&&last.duration===row.duration&&Object.keys(row.options).length===Object.keys(last.options).length&&
     Object.entries(row.options).every(([k,v])=>last.options[k]===v))throw Error('최신 버전과 설정이 같습니다.');
  const text=JSON.stringify(item);
  try{storage.setItem(presetPrefix+name,text);}
  catch{throw Error('내 재료를 저장하지 못했습니다. 브라우저 저장 공간을 확인하세요.');}
  return {...item,text};
}

export function savePreset(storage,name,cue,note=''){
  name=cleanName(name);
  if(storage.getItem(presetPrefix+name)!==null)
    throw Error('이미 사용 중인 이름입니다. 다른 이름을 써 주세요. 같은 종류의 재료라면 새 버전으로 저장할 수 있습니다.');
  return append(storage,name,[],cue,note);
}

export function savePresetVersion(storage,expected,cue,note=''){
  const {name,entries,effect}=current(storage,expected);
  if(effect!==cue.effect)throw Error('같은 종류의 재료에만 새 버전을 추가할 수 있습니다.');
  return append(storage,name,entries,cue,note);
}

export function restorePresetVersion(storage,expected,version){
  const item=current(storage,expected);
  return append(storage,item.name,item.entries,presetCue(item,version),'v'+version+' 복원');
}

export function deletePreset(storage,expected){
  const {name}=current(storage,expected);
  try{storage.removeItem(presetPrefix+name);}
  catch{throw Error('내 재료를 삭제하지 못했습니다. 브라우저 저장 권한을 확인하세요.');}
}
