// Only the original strike. Select draw passes on its shared timeline, so
// hiding a pass never changes the simulated paths or particle births.
import {original,sourceId} from './original.js';
import {meta} from '../../src/effects/material-parts/generated/lightning-strike.js';

export const groups={
  all:{label:'전체'},
  charge:{label:'전조',keys:['sigil','veil','static']},
  channel:{label:'줄기',keys:['leader','bolt','cooling']},
  impact:{label:'타격광',keys:['impact','lights']},
  ground:{label:'지면',keys:['cracks','arcs','scorch']},
  particles:{label:'입자',keys:['sparks','embers','dust','grit','smoke','motes']}
};
export const {fps,size:[width,height]}=meta;
export const frames=meta.duration*fps;

export function inspectStrike(group,seed=meta.options.seed){
  if(!Object.hasOwn(groups,group))throw RangeError('Unknown lightning group');
  return original(sourceId,seed,groups[group].keys,fps);
}

// Ignore faint tails for counting only. The canvas always shows the entire
// light buffer. Packed RGB uses the low three bytes, not the high alpha byte.
// A nonzero high nibble in any of the three channels means a value >= 16.
export function measure({color,light}){
  let ink=0,white=0,lit=0,outside=0;
  for(let i=0;i<color.length;i++){
    const painted=color[i]>>>24;
    if(painted)ink++;
    if(color[i]===0xffffffff)white++;
    if(light[i]&0xf0f0f0){
      lit++;
      if(!painted)outside++;
    }
  }
  return {ink,white,lit,outside};
}
