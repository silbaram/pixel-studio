import {newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {qualityDescription,qualityVersion,validateQuality} from '../../src/effects/material-parts/quality.js';

// These are per-material editing revisions. The engine's format version
// stays independent and a saved layer carries its own render settings.
export const revisionPrefix='pixel-vfx-studio.material-revisions.v1.';

export function readRevisions(storage,id){
  return parseRevisions(id,storage.getItem(revisionPrefix+id));
}

export function parseRevisions(id,text){
  if(!qualityDescription(id))throw Error('보정 가능한 재료를 선택하세요.');
  const rows=text===null?[]:JSON.parse(text);
  const entries=[{strength:100,note:'기본 보정'}];
  if(!Array.isArray(rows))throw Error('재료 버전 목록을 확인하세요.');
  for(const row of rows){
    if(!row||Object.keys(row).length!==3||typeof row.note!=='string'||row.note.length>60||
      !Number.isSafeInteger(row.savedAt)||row.savedAt<0||row.savedAt>8640000000000000||
      row.strength===entries.at(-1).strength)throw Error('재료 버전 정보를 확인하세요.');
    validateQuality(id,{version:qualityVersion,strength:row.strength});
    entries.push(row);
  }
  return {id,text,entries};
}

export function saveRevision(storage,history,strength,note=''){
  const {id}=history;
  const current=readRevisions(storage,id);
  if(current.text!==history.text)throw Error('다른 탭에서 버전이 바뀌었습니다. 보정 창을 다시 열어 주세요.');
  validateQuality(id,{version:qualityVersion,strength});
  if(current.entries.at(-1).strength===strength)throw Error('최신 버전과 보정 강도가 같습니다.');
  if(typeof note!=='string'||note.length>60)throw Error('메모를 60자 이내로 적어 주세요.');
  current.entries.push({strength,note:note.trim(),savedAt:Date.now()});
  current.text=JSON.stringify(current.entries.slice(1));
  try{storage.setItem(revisionPrefix+id,current.text);}
  catch{throw Error('버전을 저장하지 못했습니다. 브라우저 저장 공간을 확인하세요.');}
  return current;
}

// Resolve the default only on a new pick, never during playback or import.
export function pickMaterial(id){
  const layer=newMaterialLayer(id);
  if(layer.quality){
    try{layer.quality.strength=readRevisions(localStorage,id).entries.at(-1).strength;}
    catch{/* Storage may be unavailable. The adjustment dialog reports this. */}
  }
  return layer;
}
