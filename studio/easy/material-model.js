import {catalog,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {newSheet} from '../../src/core/sheet-size.js';
import {materialById,restyle} from '../../src/effects/stage-materials.js';
import {kitEffect} from '../../src/effects/kit-materials.js';
import {setMargin} from '../../src/effects/material-parts/margin.js';
import {presetSpec} from '../materials/preset-library.js';
import {addEffect,chosenTime,createEasyCue,createEasyDocument,nextId,replaceEffect,settleTime,stageOf} from './easy-model.js';

export const materialSets=[
  {name:'태양 불꽃',colors:['#ff983d','#ff541f','#ff7521','#ffde77','#ff9e40','#c18b77','#ffac51','#ff5739']},
  {name:'서리 결정',colors:['#38c2ff','#52efff','#3794ff','#99e9ff','#61ddff','#a1d6ed','#56daff','#16b9ff']},
  {name:'별빛 소용돌이',colors:['#ff86cd','#bc7bff','#8550ff','#ee9bff','#fff4b0','#bd81ed','#ca8bff','#b063ff']}
];

const suggested={launch:'shards',travel:'body',impact:'wave',residual:'smoke'};
const starter=['body','trail','glow','wave','shards','smoke'];

// Copy settings, never a reference to the shelf. Replacing a different
// effect keeps its timeline window, just like the other picker actions. With a separate
// material that is a chosen time only: the usual one gives way to the time of the preset.
export function placePreset(doc,mode,preset){
  if(!presetSpec(preset.effect))throw Error('지원하지 않는 내 재료입니다.');
  if(!['add','apply','replace'].includes(mode.type))throw Error('재료 적용 방법을 확인하세요.');
  if(mode.type==='apply'&&!doc.cues.some(c=>c.id===mode.cueId&&c.effect===preset.effect))
    throw Error('같은 종류의 재료를 선택하세요.');
  const next=mode.type==='add'?addEffect(doc,preset.effect,mode.stage):
    replaceEffect(doc,mode.cueId,preset.effect);
  const cue=next.document.cues.find(c=>c.id===next.cueId);
  const old=doc.cues.find(c=>c.id===mode.cueId),{margin}=(mode.type==='apply'?old:cue).options;
  cue.options=structuredClone(preset.options);
  // How much room a picture has belongs to the layer: a new one has the room of a new one, and one that only takes over settings keeps its own.
  if(kitEffect(cue.effect))setMargin(cue.options,margin);
  if(mode.type!=='replace')cue.duration=preset.duration;
  else if(kitEffect(old.effect)||kitEffect(cue.effect))settleTime(next.document,cue,{duration:preset.duration,...chosenTime(doc,old)});
  validateGuidedDocument(next.document);
  return next;
}
export function materialRows(doc,mode,setIndex=0){
  const set=materialSets[setIndex];
  const existing=mode.type==='replace'?doc.cues.find(c=>c.id===mode.cueId):null;
  const focus=existing?stageOf(existing,doc):mode.stage;
  const initial=materialById(existing?.effect)?.material??suggested[focus]??'body';
  return catalog.materials.map((m,i)=>{
    const original=existing?.effect===m.id && mode.keepStyle;
    // Keep the six-layer starter intact. Ring halves specify occlusion,
    // so selecting a colour theme must not switch which half is visible.
    const ring=m.material==='ring';
    return {
      id:m.id,enabled:(!existing&&!focus&&starter.includes(m.material))||initial===m.material,
      stage:doc.scene?.type==='layers'?'impact':focus??m.suggestedPhase,
      style:original?existing.options.style:m.options[0].values[ring?0:setIndex],
      color:original?existing.options.color:set.colors[i]
    };
  });
}

// One commit per batch. A replacement never recreates the cue or its event route.
export function composeMaterials(doc,mode,rows){
  const chosen=rows.filter(r=>r.enabled);
  if(!chosen.length)throw Error('한 가지 이상 골라 주세요.');
  if(new Set(chosen.map(r=>r.id)).size!==chosen.length)throw Error('같은 재료는 한 번에 하나씩 추가해 주세요.');
  if(chosen.some(row=>!materialById(row.id)))throw Error('알 수 없는 재료입니다.');
  if(mode.type==='replace'){
    if(chosen.length!==1)throw Error('교체할 재료 하나를 고르세요.');
    const [row]=chosen;
    const {document:next,cueId}=replaceEffect(doc,mode.cueId,row.id);
    const old=doc.cues.find(c=>c.id===cueId);
    const cue=next.cues.find(c=>c.id===cueId);
    if(old.effect===row.id)cue.options=structuredClone(old.options);
    cue.options={...restyle(materialById(row.id),cue.options,row.style),color:row.color};
    validateGuidedDocument(next);
    return {document:next,cueId};
  }
  if(mode.type!=='new'&&mode.type!=='add')throw Error('잘못된 추가 방식입니다.');
  const next=mode.type==='new'?{...createEasyDocument(),id:mode.id,name:mode.name,...(doc.scene?{scene:structuredClone(doc.scene)}:{}),
    ...(doc.scene?.type==='layers'?{sheet:newSheet()}:{}),cues:[]}:structuredClone(doc);
  if(next.cues.length+chosen.length>16)throw Error('한 조립에는 최대 16개까지 넣을 수 있어요. 선택한 재료 수를 줄여 주세요.');
  // Back-to-front drawing order inside one event. Keep the other tracks in place.
  const order=['smoke','ring','glow','trail','beam','body','wave','shards'];
  let firstId;
  for(const type of order){
    const row=chosen.find(r=>r.id==='part-'+type);
    if(!row)continue;
    const cue=createEasyCue(row.id,nextId(next,row.id),row.stage,next);
    cue.options={...restyle(materialById(row.id),cue.options,row.style),color:row.color};
    if(row.stage==='residual'&&type==='smoke')cue.delay=.12;
    if(!firstId||type==='body')firstId=cue.id;
    next.cues.push(cue);
  }
  validateGuidedDocument(next);
  return {document:next,cueId:firstId};
}
