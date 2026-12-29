import {createGuidedCue,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {defaultPlacement,validatePlacement} from '../../src/core/placement.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {nativePlacement,partEffect,partEffectId} from '../../src/effects/material-parts/stage.js';
import {applyRingPreset,conversionFor} from '../../src/effects/ground-ring-presets.js';

// Coordinates in the old bitmap are relative to its authored origin. The
// procedural canvas is centred. Carry over any adjustment made by the user.
function shiftedPlacement(cue,part,sign){
  const current=cue.placement??defaultPlacement,original=nativePlacement(part);
  const result={...current,pivotX:current.pivotX+sign*original.pivotX,
    pivotY:current.pivotY+sign*original.pivotY};
  try{validatePlacement(result);}
  catch{throw Error('전환 후 중심점이 범위를 벗어납니다. 중심점을 조정해 주세요.');}
  return result;
}

export function conversionStatus(cue){
  const part=partEffect(cue.effect)?.part;
  const preset=conversionFor(part?.id);
  if(!preset)return null;
  const defaults=createGuidedCue(cue.effect);
  const blocked=reason=>({preset,reason});
  if(cue.delay>3)return blocked('시작 지연이 3초를 넘습니다.');
  if(cue.duration!==defaults.duration)return blocked('기본 길이 '+preset.frames+'프레임에서 전환할 수 있습니다.');
  const settings=cue.options;
  for(const opt of partEffect(cue.effect).options){
    if(JSON.stringify(settings[opt.key])!==JSON.stringify(defaults.options[opt.key]))
      return blocked(opt.label+' 설정이 기본값과 다릅니다.');
  }
  if(settings.quality?.version!==defaults.options.quality.version||settings.quality.strength!==100)
    return blocked('보정 강도 100%에서 전환할 수 있습니다.');
  try{shiftedPlacement(cue,part,-1);}
  catch(error){return blocked(error.message);}
  return {preset};
}

// The saved ID can only point to a verified, bundled material. No raw
// document or editable code is embedded in the backup or the preset shelf.
export function convertPart(document,cueId){
  validateGuidedDocument(document);
  const next=structuredClone(document),cue=next.cues.find(row=>row.id===cueId);
  const status=cue&&conversionStatus(cue);
  if(!status||status.reason)throw Error(status?.reason??'동일한 출력을 확인한 분리 재료를 선택하세요.');
  const {preset}=status;
  cue.placement=shiftedPlacement(cue,getMaterial(preset.reference),-1);
  cue.originalPart=preset.reference;
  cue.effect='part-ring';
  cue.options=createGuidedCue(cue.effect).options;
  applyRingPreset(cue,preset.id);
  return validateGuidedDocument(next);
}

export function restorePart(document,cueId){
  validateGuidedDocument(document);
  const next=structuredClone(document),cue=next.cues.find(row=>row.id===cueId);
  if(!cue?.originalPart)throw Error('전환한 지면 고리를 선택하세요.');
  const part=getMaterial(cue.originalPart);
  cue.placement=shiftedPlacement(cue,part,1);
  cue.effect=partEffectId(part);
  const original=createGuidedCue(cue.effect);
  cue.options=original.options;
  // A layer that fills the flight is as long as that.
  if(cue.link!=='flight')cue.duration=original.duration;
  delete cue.originalPart;
  return validateGuidedDocument(next);
}
