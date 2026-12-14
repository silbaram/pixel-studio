import {createGuidedCue,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {sceneDefaults} from '../../src/core/stage-scenes.js';
import {normalizeBundle,span,fps} from '../../src/effects/material-parts/bundle.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {setQuality} from '../../src/effects/material-parts/quality.js';
import {partEffect,partEffectId} from '../../src/effects/material-parts/stage.js';
import {applyStage,followFireball,nextId,createEasyDocument,replaceEffect} from './easy-model.js';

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
    if(!partEffect(cue.effect).options.some(o=>o.key==='palette'))delete cue.options.palette;
    validateGuidedDocument(result.document);
    return result;
  }
  const fresh=mode.type==='new';
  if(!fresh&&mode.type!=='add')throw Error('조립 방법을 확인하세요.');
  const next=fresh?{...createEasyDocument(),id:'material-assembly',name:bundle.name||'나의 재료 조립',
    scene:sceneDefaults(doc?.scene?.type==='layers'?'layers':'burst'),cues:[]}:structuredClone(doc);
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
    if(!partEffect(cue.effect).options.some(o=>o.key==='palette'))delete cue.options.palette;
    next.cues.push(followFireball(cue,next));
    if(cue.enabled&&!focus)focus=cue.id;
  }
  validateGuidedDocument(next);
  return {document:next,cueId:focus??next.cues.at(-bundle.layers.length).id};
}
