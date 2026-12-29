// The five bolts of the first bundle of lightning once more, in a second drawing beside the
// first and the original. In the first the light stayed where the original had it, and a
// thin current ran there. Here the light lies on the bolt. All of these are
// confirmed, and all of the first ones are still under review.
import {boltDrawing as earlierDrawing,boltBundle as earlierBundle,effects as earlier,pairFiles} from '../bolt-batch-1/drawings.js';
import {smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,picture,packed,reach,round} from '../impact-smoke/drawings.js';
export {bends,kept,pairs,strayed} from '../bolt-batch-1/drawings.js';

export const forms=['original','first','candidate'];
// The scenes the two reviews name come first.
const second={
  zap:['빛까지 물고 있는 전류',[3,17,21,5,53,1],[2,3,4,5,6,7,8,9]],
  coil:['빛과 함께 식는 방전',[4,5,37,17,53,1],[14,15,16,17,18,19,47,49,52]],
  charge:['빛을 두른 채 뻗는 번개',[4,8,11,17,53,1],[49,50,51,52,53,54,55]],
  thunder:['빛을 두른 채 내리친 번개',[6,23,17,53,5,1],[4,5,6,7,8,9,10,11]],
  spark:['빛을 이고 오르는 전류',[2,1,17,53,5,11],[12,24,30,33,36,40,42,43]]
};
export const effects=Object.fromEntries(Object.entries(earlier).map(([name,was])=>{
  const [title,seeds,shown]=second[name.split('-')[0]],edition=was.edition+'-lit',{whole}=was;
  return [name,{...was,confirmed:true,edition,title,seeds,shown,earlier:{edition:was.edition,title:was.title},...whole?{whole:{...whole,first:whole.candidate,candidate:edition+'-'+whole.original}}:{}}];
}));
const own=smokeDrawings(effects,()=>0);
export const {layerId,cue:boltCue,layersDocument}=own;
export const boltDrawing=(name,kind,seed,form='original')=>form==='first'?earlierDrawing(name,kind,seed,'candidate'):own.drawing(name,kind,seed,form);
export const boltBundle=(name,seed,form='original')=>form==='first'?earlierBundle(name,seed,'candidate'):own.bundle(name,seed,form);
export const pairDocument=pairFiles(effects);
// The name under which the checks of all these pages look for it.
export {boltDrawing as impactDrawing};

// How much light there is in a frame: the strongest channel of every cell, added up.
export const lightOf=f=>f.light.reduce((n,v)=>n+Math.max(v&255,v>>>8&255,v>>>16&255),0);
