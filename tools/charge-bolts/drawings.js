// The eight bolts a charge throws out, four times beside each other: the original, the two
// drawings there were, and a third one. Of the three the second is confirmed and in the lists.
// The first and the third are under review.
// The smoke beside them on the second page is the confirmed one, the same on all four.
import {boltDrawing as earlierDrawing,boltBundle as earlierBundle,effects as earlier} from '../bolt-batch-1-lit/drawings.js';
import {pairFiles} from '../bolt-batch-1/drawings.js';
import {smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,picture,packed,reach,round} from '../impact-smoke/drawings.js';
export {kept,lightOf,pairs,strayed} from '../bolt-batch-1-lit/drawings.js';

export const forms=['original','first','second','candidate'];
export const called={original:'원본',first:'첫 검토판',second:'직전 보완판',candidate:'새 후보'};
export const effects=Object.fromEntries(['charge','charge-smoke'].map(name=>{
  const was=earlier[name];
  return [name,{...was,confirmed:false,edition:'flung-bolts-burst',title:'손끝에서 터져 뻗는 번개',seeds:[4,8,11,53,10,99,17,28],shown:[48,49,50,51,52,53,54,55,56],second:{edition:was.edition,title:was.title,confirmed:was.confirmed}}];
}));
const own=smokeDrawings(effects,()=>0),before={first:'first',second:'candidate'};
export const {layerId,cue:boltCue,layersDocument}=own;
export const boltDrawing=(name,kind,seed,form='original')=>before[form]?earlierDrawing(name,kind,seed,before[form]):own.drawing(name,kind,seed,form);
export const boltBundle=(name,seed,form='original')=>before[form]?earlierBundle(name,seed,before[form]):own.bundle(name,seed,form);
export const pairDocument=pairFiles(effects);
// The name under which the checks of all these pages look for it.
export {boltDrawing as impactDrawing};

// How bright what is drawn is, 0 to 255.
export function shine(f){
  let sum=0,cells=0;
  for(const v of f.color)if(v>>>24>=40){sum+=.3*(v&255)+.59*(v>>>8&255)+.11*(v>>>16&255);cells++;}
  return cells?sum/cells:0;
}
