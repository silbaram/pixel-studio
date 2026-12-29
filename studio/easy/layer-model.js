import {createEasyDocument,nextId} from './easy-model.js';
import {sceneDefaults} from '../../src/core/stage-scenes.js';
import {validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {newSheet} from '../../src/core/sheet-size.js';
import {stageSource,detachStageSource} from '../../src/core/stage-sources.js';
import {leaveGroup,ungroupLayers} from './layer-groups.js';
import {settleSum} from './frame-time.js';

export function createLayerDocument(){
 return {...createEasyDocument(),id:'layers-'+crypto.randomUUID(),name:'나의 VFX',scene:sceneDefaults('layers'),sheet:newSheet(),cues:[]};
}

export function changeLayer(input,id,action,delta=0){
 const document=structuredClone(input),rows=document.cues;
 const index=rows.findIndex(c=>c.id===id);
 if(index<0)throw Error('레이어를 선택하세요.');
 let cue=rows[index];
 if(action==='duplicate'){
  if(rows.length>=16)throw Error('최대 16개까지 추가할 수 있어요.');
  cue={...structuredClone(cue),id:nextId(document,'cue')};
  leaveGroup(document,cue);
  rows.splice(index+1,0,cue);
  if(stageSource(document,cue.effect))detachStageSource(document,cue.id);
 }else if(action==='front'||action==='back'){
  const dest=index+(action==='front'?1:-1);
  if(dest<0||dest>=rows.length)throw Error('더 이동할 수 없습니다.');
  [rows[index],rows[dest]]=[rows[dest],rows[index]];
 }else if(cue.group&&(action==='shift'||action==='ungroup')){
  if(action==='ungroup')return {document:ungroupLayers(input,[cue.group.id]).document,cueId:id};
  for(const c of rows.filter(c=>c.group?.id===cue.group.id))c.delay=settleSum(c.delay+delta);
 }else throw Error('레이어 동작을 선택하세요.');
 validateGuidedDocument(document);
 return {document,cueId:cue.id};
}

export function setKey(cue,key,remove=false){
 const keys=(cue.motion??[]).filter(k=>k.time!==key.time);
 if(!remove)keys.push(structuredClone(key));
 if(keys.length)cue.motion=keys.sort((a,b)=>a.time-b.time);
 else delete cue.motion;
}
