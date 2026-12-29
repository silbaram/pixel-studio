// The third bundle of the fire family, confirmed as versions, for the comparison page, the
// measurements and the tests: the ring that runs along the floor, what a pillar sheds, the
// tongues at the edge of a breath, the tail of a fireball and what the big explosion throws
// out. Three of the effects already have versions of other layers. Each of those stands
// here once more, on both sides, with only the fire of this bundle changed between them.
import {placeMaterialBundle} from '../../studio/easy/library-model.js';
import {createLayerDocument} from '../../studio/easy/layer-model.js';
import {newBundle,newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {smokeDrawings} from '../impact-smoke/drawings.js';
import {bigLeft,bigWays} from '../smoke-batch-3/drawings.js';
export {area,backs,edges,forms,picture,packed,reach,round} from '../impact-smoke/drawings.js';
export {thin} from '../fire-batch/drawings.js';

// The first seed is the default of the effect. `hit` is the last frame that is still the
// original, `span` when there is most of what is new, `last` its last frame.
const effect=(source,edition,title,label,layer,length,hit,first,span,last,shown,seeds,more)=>
  ({source,edition,title,confirmed:true,name:label,length,hit,first,span,last,shown,seeds,layer,...more,
    kinds:{smoke:'extracted-'+source.split('/')[1]+'-'+layer,...more?.left?{}:{whole:source==='fire/fireball'?'pixelfx-fireball':'pixelfx-'+source.replace('/','-')}}});
const ring=effect('fire/fire-ring','waving-ring','높낮이가 이는 불의 고리','불의 고리','flame-tongue',117,10,28,[14,60],77,[12,16,22,28,38,50,66],[6,17,53,2,11,34],{alone:'고리의 불만 · 단독 재료'});
const pillar=effect('fire/flame-pillar','torn-column','찢겨 무너지는 불기둥','화염 기둥','pixels',150,2,64,[18,80],93,[18,30,46,58,64,71,82],[5,17,53,2,11,34],{alone:'불이 든 재료 · 바닥의 띠 포함'});
const breath=effect('fire/fire-breath','licking-breath','휘어 오르는 불끝','화염 숨결','flame-tongue',45,-1,20,[0,44],44,[0,8,16,24,32,40,44],[6,17,53,2,11,34],{alone:'불끝만 · 단독 재료',loop:true});
const fireball=effect('fire/fireball','streaming-tail','뒤로 풀리는 불꼬리','파이어볼','tail',36,-1,13,[0,35],35,[0,6,13,19,25,31,35],[5,17,53,2,11,34],{alone:'꼬리만 · 단독 재료',loop:true});
const big=effect('explosions/big-explosion','fanned-fire','사방으로 뻗는 불길','대폭발','fire',216,0,12,[3,34],67,[3,8,12,18,24,36,48],[11,17,53,2,6,34],{alone:'튀어나온 불만 · 단독 재료',left:bigLeft,ways:bigWays});

// The versions of other layers that stand beside the fire, what the list of the complete
// effect calls the version with them, and that with the new fire as well.
const core={layer:'column',edition:'slim-core',called:'확정 흰 심'},dust={layer:'sim-smoke',edition:'skirting-dust',called:'확정 먼지'};
const soot={layer:'sim-smoke',edition:'lifted-soot',called:'확정 그을음'},sootDust={layer:'sim-smoke',edition:'lifted-soot-dust',called:'확정 먼지와 그을음'};
const forked={layer:'fire-puff',edition:'forked-breath',called:'확정 불길'},smoke={layer:'smoke-puff',edition:'trailing-smoke',called:'확정 연기'};
const rolling={layer:'plume',edition:'rolling-fire',called:'확정 불결'},stacked={layer:'smoke',edition:'stacked-smoke',called:'확정 연기'};
const beside=(base,what,before,both,...others)=>{
  const label='원본 '+what+' · '+others.map(o=>o.called).join(', ');
  return {...base,name:base.name+' · '+others.map(o=>o.called).join(', '),beside:others,...both?{whole:{original:before,candidate:both,label}}:{base:label}};
};
export const effects={
  ring,
  pillar,
  'pillar-core':beside(pillar,'불','slim-core','slim-core-torn',core),
  'pillar-dust':beside(pillar,'불','skirting-dust','skirting-dust-torn',dust),
  'pillar-core-dust':beside(pillar,'불','slim-core-dust','slim-core-dust-torn',core,dust),
  'pillar-soot':beside(pillar,'불','lifted-soot','lifted-soot-torn',soot),
  'pillar-soot-dust':beside(pillar,'불','lifted-soot-dust','lifted-soot-dust-torn',sootDust),
  'pillar-core-soot':beside(pillar,'불','slim-core-soot','slim-core-soot-torn',core,soot),
  'pillar-core-soot-dust':beside(pillar,'불','slim-core-soot-dust','slim-core-soot-dust-torn',core,sootDust),
  breath,
  'breath-forked':beside(breath,'불끝','forked-breath','forked-licking-breath',forked),
  'breath-smoke':beside(breath,'불끝','trailing-smoke','licking-breath-smoke',smoke),
  'breath-forked-smoke':beside(breath,'불끝','forked-breath-smoke','forked-licking-breath-smoke',forked,smoke),
  fireball,
  // It has no complete effect, so there is no version of several. Its file holds them.
  big,
  'big-plume':beside(big,'불길','','',rolling),
  'big-smoke':beside(big,'불길','','',stacked),
  'big-plume-smoke':beside(big,'불길','','',rolling,stacked)
};
export const {layerId,cue:fireCue,bundle:fireBundle,layersDocument,drawing:fireDrawing}=smokeDrawings(effects,()=>0);
// The name under which the checks of all these pages look for it.
export {fireDrawing as impactDrawing};

// The new fire and what stands beside it as layers of one file, each with its version or
// without. `none` has the original of all. Of the big explosion it is the file of sixteen.
export const pairs={none:'모두 원본',fire:'새 불만',beside:'기존 버전만',both:'함께'};
export function pairDocument(name,seed,form){
  const {source,name:label,edition,layer,beside:others,left}=effects[name];
  const chosen={[layer]:form==='fire'||form==='both'?edition:undefined};
  for(const other of others)chosen[other.layer]=form==='beside'||form==='both'?other.edition:undefined;
  const title=label+' 재료별 · '+pairs[form];
  if(left){
    const document=layersDocument(name,seed,'original');
    document.cues.forEach(cue=>{
      const key=Object.keys(chosen).find(key=>cue.effect==='extracted-'+source.split('/')[1]+'-'+key);
      if(key)setEdition(cue.options,chosen[key]);
    });
    return {...document,name:title};
  }
  const layers=[...others.map(o=>o.layer),layer].map(key=>{
    const made=newMaterialLayer(source+'#'+key);
    setEdition(made,chosen[key]);
    return made;
  });
  const {document}=placeMaterialBundle(createLayerDocument(),{...newBundle(),name:label,timing:'original',options:{seed},layers},{type:'new'});
  return {...document,seed,name:title};
}
