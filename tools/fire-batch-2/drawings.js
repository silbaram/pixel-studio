// The second bundle of the fire family, confirmed as versions, for the comparison page,
// the measurements and the tests: the fire two explosions throw out and the hot part of the
// big fireball. With it come two smokes that are drawn inside another layer, `builtIn`.
// They belong to the smoke family and are not counted as fires. Everything is drawn as for
// the bundles before.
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
const effect=(source,edition,title,label,layer,length,hit,first,span,shown,seeds,more)=>
  ({source,edition,title,confirmed:true,name:label,length,hit,first,span,shown,seeds,layer,...more,
    kinds:{smoke:'extracted-'+source.split('/')[1]+'-'+layer,...more?.left?{}:{whole:'pixelfx-'+source.replace('/','-')}}});
// The same fire over a smoke of the third bundle. Both sides have that smoke.
const over=(base,smoke,both,label)=>({...base,name:base.name+' · 확정 연기',smoke,beside:[smoke],whole:{original:smoke.edition,candidate:both,label}});
const label='원본 불 · 확정 연기';
const grenade=effect('explosions/grenade','spitting-fire','짧게 튀는 불길','소형 폭발','solid',126,50,53,[51,72],[49,50,51,53,55,58,64],[6,17,53,2,11,34],{alone:'불이 든 재료 · 단색 도형',ground:true});
const barrel=effect('explosions/barrel-explosion','drum-fire','통에서 솟는 불기둥','폭발 통','solid',156,26,30,[27,50],[25,26,28,30,34,42,48],[8,17,53,2,11,34],{alone:'불이 든 재료 · 단색 도형',ground:true});
const big=effect('explosions/big-explosion','rolling-fire','한 덩이로 도는 불결','대폭발','plume',216,2,28,[4,68],[4,14,28,44,68,96,130],[11,17,53,2,6,34],{alone:'화염구만 · 단독 재료',left:bigLeft,ways:bigWays});
export const effects={
  grenade,
  'grenade-smoke':over(grenade,{layer:'sim-smoke',edition:'burst-smoke'},'spitting-fire-smoke',label),
  barrel,
  'barrel-smoke':over(barrel,{layer:'sim-smoke',edition:'oily-smoke'},'drum-fire-smoke',label),
  big,
  // It has no complete effect, so there is no version for both. Its file holds two.
  'big-smoke':{...big,name:'대폭발 · 확정 연기',smoke:{layer:'smoke',edition:'stacked-smoke'},beside:[{layer:'smoke',edition:'stacked-smoke'}],base:'원본 불결 · 확정 연기'},
  jetpack:effect('scifi/jetpack','driven-smoke','아래로 밀려 퍼지는 연기','추진 불꽃','solid',60,-1,24,[0,59],[0,10,24,36,48,58,59],[30,17,53,2,11,34],{alone:'연기가 든 재료 · 단색 도형',noun:'내장 연기',builtIn:true,loop:true}),
  shadow:effect('shadow/shadow-flames','violet-wisps','감겨 오르는 보랏빛 연기','그림자 불꽃','solid',72,-1,36,[0,71],[0,12,24,36,48,60,71],[12,17,53,2,11,34],{alone:'연기가 든 재료 · 단색 도형',noun:'내장 연기',builtIn:true,loop:true})
};
export const {layerId,cue:fireCue,bundle:fireBundle,layersDocument,drawing:fireDrawing}=smokeDrawings(effects,()=>0);
// The name under which the checks of all these pages look for it.
export {fireDrawing as impactDrawing};

// The fire and the smoke of one effect as two layers, each with its new drawing or without.
// `none` has the original of both. Of the big explosion it is the file of sixteen layers.
export const pairs={none:'둘 다 원본',fire:'불만',smoke:'연기만',both:'동시'};
export function pairDocument(name,seed,form){
  const {source,name:label,edition,layer,smoke,left}=effects[name],chosen={[layer]:form==='fire'||form==='both'?edition:undefined,[smoke.layer]:form==='smoke'||form==='both'?smoke.edition:undefined};
  const title=label.split(' ·')[0]+' 불과 연기 · '+pairs[form];
  if(left){
    const document=layersDocument(name,seed,'original');
    document.cues.forEach(cue=>{
      const key=Object.keys(chosen).find(key=>cue.effect==='extracted-'+source.split('/')[1]+'-'+key);
      if(key)setEdition(cue.options,chosen[key]);
    });
    return {...document,name:title};
  }
  const layers=[smoke.layer,layer].map(key=>{
    const made=newMaterialLayer(source+'#'+key);
    setEdition(made,chosen[key]);
    return made;
  });
  const {document}=placeMaterialBundle(createLayerDocument(),{...newBundle(),name:label,timing:'original',options:{seed},layers},{type:'new'});
  return {...document,seed,name:title};
}
