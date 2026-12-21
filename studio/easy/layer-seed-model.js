import {MAX_SEED,validSeed} from '../../src/core/seed.js';
import {guidedEffect} from '../../src/core/guided-authoring.js';
import {stageSource,detachStageSource} from '../../src/core/stage-sources.js';
import {usesPattern} from '../../src/effects/material-options.js';

// Follow the same precedence as the compiler. In particular, an extracted
// part or a saved pattern cannot be re-seeded by changing the event seed.
export function seedTarget(doc,id){
  const cue=doc.cues.find(c=>c.id===id);
  const effect=cue&&guidedEffect(doc,cue.effect);
  const source=cue&&stageSource(doc,cue.effect);
  const local=(type,value,max=MAX_SEED)=>({type,value,max,id,label:'레이어 시드'});
  if(source&&effect.sourceKind!=='frames'&&validSeed(source.document.seed))
    return local('source',source.document.seed);
  const option=effect?.options.find(o=>o.key==='seed');
  if(!source&&option&&validSeed(cue.options.seed,option.max))return local('option',cue.options.seed,option.max);
  if(cue&&usesPattern(cue.effect)&&cue.options.patternSeed!==undefined)
    return local('pattern',cue.options.patternSeed);
  if(cue?.group&&!source)return local('group',cue.group.seed);
  const fixed=source||effect?.material&&!usesPattern(cue.effect)||effect?.upstream;
  return {type:'document',value:doc.seed,max:MAX_SEED,label:'VFX 공통 시드',
    hint:fixed?'선택한 레이어는 공통 시드의 영향을 받지 않아요. 연기·잔상·파편 등에 적용됩니다.':
      '개별 시드가 있는 재료는 그대로 유지됩니다.'};
}

export function setLayerSeed(doc,target,value){
  if(!validSeed(value,target.max))throw RangeError('시드 범위를 확인하세요.');
  if(target.type==='document'){doc.seed=value;return}
  const cue=doc.cues.find(c=>c.id===target.id);
  if(!cue)throw Error('레이어를 다시 선택하세요.');
  switch(target.type){
    case 'source':detachStageSource(doc,cue.id).document.seed=value;break;
    case 'option':cue.options.seed=value;break;
    case 'pattern':cue.options.patternSeed=value;break;
    case 'group':cue.group.seed=value;break;
    default:throw Error('시드 대상을 확인하세요.');
  }
}
