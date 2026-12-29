import {createGuidedCue,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {sceneDefaults} from '../../src/core/stage-scenes.js';
import {newSheet} from '../../src/core/sheet-size.js';
import {normalizeBundle,span,fps} from '../../src/effects/material-parts/bundle.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {setQuality} from '../../src/effects/material-parts/quality.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {setMargin} from '../../src/effects/material-parts/margin.js';
import {partEffect,partEffectId} from '../../src/effects/material-parts/stage.js';
import {applyStage,followFireball,nextId,createEasyDocument,replaceEffect} from './easy-model.js';
import {baseOf} from '../materials/variants.js';
import {pickMaterial} from '../materials/revisions.js';

// A variant swaps the source, not the placement or user-authored controls.
// Always take its own palette, native pivot and saved correction strength.
export function changeMaterialVariant(doc,cueId,part){
  const current=doc.cues.find(c=>c.id===cueId);
  const before=partEffect(current?.effect);
  if(!before||!part||baseOf(before.part)!==baseOf(part))throw Error('같은 재료의 옵션을 선택하세요.');
  if(before.part===part)return doc;
  const next=replaceEffect(doc,cueId,partEffectId(part)).document;
  const target=next.cues.find(c=>c.id===cueId);
  if(target.duration!==current.duration)throw Error('이 옵션의 재생 한도보다 긴 레이어입니다. 시간을 줄인 뒤 변경하세요.');
  for(const key of ['color','opacity','speed','repeat','timing'])target.options[key]=current.options[key];
  if(current.options.seed!==before.options.find(o=>o.key==='seed').default)target.options.seed=current.options.seed;
  setQuality(target.options,pickMaterial(part.id).quality);
  return validateGuidedDocument(next);
}

// Expand into ordinary, independently editable cues. Never mutate the shelf or
// the original assembly, including when the final cue fails validation.
export function placeMaterialBundle(doc,input,mode){
  const bundle=normalizeBundle(input);
  if(mode.type==='replace'){
    if(bundle.layers.length!==1)throw Error('교체할 재료를 한 개만 선택하세요.');
    const id=partEffectId(getMaterial(bundle.layers[0].id));
    const result=replaceEffect(doc,mode.cueId,id);
    const cue=result.document.cues.find(c=>c.id===mode.cueId);
    Object.assign(cue.options,bundle.options,{timing:bundle.timing});
    setQuality(cue.options,bundle.layers[0].quality);
    setEdition(cue.options,bundle.layers[0].edition);
    setMargin(cue.options,bundle.layers[0].margin);
    if(!partEffect(cue.effect).options.some(o=>o.key==='palette'))delete cue.options.palette;
    validateGuidedDocument(result.document);
    return result;
  }
  const fresh=mode.type==='new';
  if(!fresh&&mode.type!=='add')throw Error('조립 방법을 확인하세요.');
  const layers=doc?.scene?.type==='layers';
  const next=fresh?{...createEasyDocument(),id:'material-assembly',name:bundle.name||'나의 재료 조립',
    scene:sceneDefaults(layers?'layers':'burst'),...(layers?{sheet:newSheet()}:{}),cues:[]}:structuredClone(doc);
  if(next.cues.length+bundle.layers.length>16)throw Error('한 조립에는 최대 16개까지 담을 수 있어요.');
  let focus;
  for(const layer of bundle.layers){
    const p=getMaterial(layer.id),[first,last]=span(p,bundle.timing);
    const cue=createGuidedCue(partEffectId(p),nextId(next,'part'));
    applyStage(cue,fresh?'impact':mode.stage,next);
    cue.enabled=!layer.hidden;
    cue.duration=(last-first+1)/fps;
    cue.delay=layer.delay/fps;
    Object.assign(cue.options,structuredClone(bundle.options),{timing:bundle.timing});
    setQuality(cue.options,layer.quality);
    setEdition(cue.options,layer.edition);
    setMargin(cue.options,layer.margin);
    if(!partEffect(cue.effect).options.some(o=>o.key==='palette'))delete cue.options.palette;
    next.cues.push(followFireball(cue,next));
    if(cue.enabled&&!focus)focus=cue.id;
  }
  validateGuidedDocument(next);
  return {document:next,cueId:focus??next.cues.at(-bundle.layers.length).id};
}
