// The burning fuel at the end of the flamethrower's jet, in a drawing under review, for the
// comparison page, the measurements and the tests. The effect already has confirmed
// versions of the tongues along its stream, of its smoke and of both. Each of the three ways
// to have those stands here once more, on both sides, with only the end of the jet changed.
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,forms,picture,packed,reach,round} from '../impact-smoke/drawings.js';
export {thin} from '../fire-batch/drawings.js';

// The first seed is the default of the effect. It repeats, so there is no last frame.
const tip={source:'fire/flamethrower',edition:'curling-tip',title:'끝에서 말려 넘어가는 불',name:'화염 분사',layer:'fire-puff',length:48,hit:-1,first:24,span:[0,47],last:47,
  shown:[24,20,28,36,42,2,12],seeds:[3,17,53,2,11,34],loop:true,alone:'불덩이 층만 · 떨어지는 불방울과 노즐의 불 포함',
  kinds:{smoke:'extracted-flamethrower-fire-puff',whole:'pixelfx-fire-flamethrower'}};
const tongues={layer:'flame-tongue',edition:'varied-tongues',called:'확정 불끝'},smoke={layer:'smoke-puff',edition:'curled-smoke',called:'확정 연기'};
const beside=(before,both,...others)=>{
  const called=others.map(o=>o.called).join(', '),label='원본 끝의 불 · '+called;
  return {...tip,name:tip.name+' · '+called,beside:others,whole:{original:before,candidate:both,label},base:label};
};
export const effects={
  tip,
  'tip-tongues':beside('varied-tongues','varied-tongues-curling-tip',tongues),
  'tip-smoke':beside('curled-smoke','curled-smoke-curling-tip',smoke),
  'tip-both':beside('varied-tongues-smoke','varied-tongues-smoke-curling-tip',tongues,smoke)
};
export const {layerId,cue:fireCue,bundle:fireBundle,layersDocument,drawing:fireDrawing}=smokeDrawings(effects,()=>0);
// The name under which the checks of all these pages look for it.
export {fireDrawing as impactDrawing};

// All six layers of the effect as one file: which of them have a version.
export const pairs={none:'모두 원본',fire:'끝의 불만',beside:'기존 버전만',both:'함께'};
export function pairDocument(name,seed,form){
  const {source,name:label,edition,layer,beside:others=[]}=effects[name],document=layersDocument('tip',seed,'original');
  const chosen={[layer]:form==='fire'||form==='both'?edition:undefined};
  for(const other of others)chosen[other.layer]=form==='beside'||form==='both'?other.edition:undefined;
  document.cues.forEach(cue=>{
    const key=Object.keys(chosen).find(key=>cue.effect==='extracted-'+source.split('/')[1]+'-'+key);
    if(key)setEdition(cue.options,chosen[key]);
  });
  return {...document,name:label+' 6층 · '+pairs[form]};
}
