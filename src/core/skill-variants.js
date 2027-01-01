import {usesPattern} from '../effects/material-options.js';

// Numbers are one-based in the UI, events and game kits. Number 1 is the original.
export const variantCounts=[4,8,16];

export function canVary(cue,effect){
  if(cue.group||effect.sourceKind||cue.options.assembly||cue.options.patternSeed!==undefined)return false;
  if(cue.options.seed===undefined)return effect.material?usesPattern(cue.effect):!effect.upstream;
  return cue.options.seed===effect.options.find(o=>o.key==='seed')?.default;
}

// Self-contained so the standalone web player can use this same selector.
export function pickVariant(count,previous,random=Math.random){
  if(count<=1)return 1;
  const exclude=previous>=1&&previous<=count;
  const index=1+Math.floor(random()*(count-(exclude?1:0)));
  return exclude&&index>=previous?index+1:index;
}

// Each material's default seed keeps its own phase. Split pieces stay in sync.
export function applyVariant(project,number){
  const shift=7919*(number-1);
  const local=project.params?.settings??project.params?.upstream;
  if(Number.isInteger(local?.seed))local.seed=(local.seed+shift)%1000000;
  project.seed=(project.seed+shift)>>>0;
}
