// The fifth bundle of the smoke family, all confirmed as versions: seven effects that keep
// giving off smoke, and the soot over the flame pillar, which belongs to a material of the
// first bundle and is not counted again. For the comparison page, the measurements and
// the tests. Everything is drawn as for the bundles before.
import {placeMaterialBundle} from '../../studio/easy/library-model.js';
import {createLayerDocument} from '../../studio/easy/layer-model.js';
import {newBundle,newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {smokeDrawings} from '../impact-smoke/drawings.js';
export * from '../impact-smoke/drawings.js';

// The first seed is the default of the effect. `hit` is the last frame before the first
// smoke, `span` when there is most to see. `loop` goes round without a start.
const effect=(source,edition,title,label,layer,whole,length,hit,first,span,shown,seeds,more)=>
  ({source,edition,title,confirmed:true,name:label,length,hit,first,span,shown,seeds,layer,air:'바닥',
    kinds:{smoke:'extracted-'+source.split('/')[1]+'-'+layer,...whole&&{whole:'pixelfx-'+source.replace('/','-')}},...more});
// The same smoke in a complete effect whose fire, or whose core and dust, has a version of
// its own. Both sides have that version. `fire` is the layer of the other one, and
// `before` the version the layer of the smoke itself is compared with, if it has one.
const over=(base,name,more)=>({...base,name:base.name+' · '+name,...more});
const breath=effect('fire/fire-breath','trailing-smoke','불끝에서 풀리는 연기','화염 숨결','smoke-puff',true,45,-1,24,[0,44],[0,6,12,18,24,31,38],[6,17,53,2,11,34],{loop:true});
const jet=effect('fire/flamethrower','curled-smoke','되말리는 매연','화염 분사','smoke-puff',true,48,-1,12,[0,47],[0,7,14,21,28,35,42],[3,17,53,2,11,34],{loop:true});
const tornado=effect('fire/fire-tornado','wound-smoke','감겨 풀리는 연기','화염 회오리','smoke-puff',true,60,-1,24,[0,59],[0,8,16,24,33,43,52],[4,17,53,2,11,34],{loop:true});
const soot=effect('fire/flame-pillar','lifted-soot','기둥 위로 풀리는 그을음','화염 기둥','sim-smoke',true,150,18,54,[24,110],[20,28,38,50,62,78,98],[5,17,53,2,11,34]);
const summon=effect('spawn/summon-rise','ringed-smoke','마법진 둘레로 번지는 연기','소환 등장','sim-smoke',true,138,6,40,[12,120],[14,34,40,48,60,84,112],[9,17,53,2,11,34]);
const dusty={edition:'skirting-dust',label:'확정 먼지 · 원본 그을음'},core={layer:'column',edition:'slim-core',only:'흰 심만'};
export const effects={
  breath,
  'breath-fire':over(breath,'확정 불',{fire:{layer:'fire-puff',edition:'forked-breath'},whole:{original:'forked-breath',candidate:'forked-breath-smoke',label:'확정 불 · 원본 연기'}}),
  jet,
  'jet-tongues':over(jet,'확정 불끝',{fire:{layer:'flame-tongue',edition:'varied-tongues'},whole:{original:'varied-tongues',candidate:'varied-tongues-smoke',label:'확정 불끝 · 원본 연기'}}),
  tornado,
  'tornado-fire':over(tornado,'확정 불',{fire:{layer:'pixels',edition:'whirling-fire'},whole:{original:'whirling-fire',candidate:'whirling-fire-smoke',label:'확정 불 · 원본 연기'}}),
  summon,
  // What the same drawing was before its end was mended, against what it is now. Only the
  // one of now is confirmed.
  'summon-first':over(summon,'1차와 끝 비교',{first:118,shown:[95,110,118,120,122,124,125],before:{edition:'ringed-smoke-first',label:'1차 · 끝에서 한꺼번에 사라짐'},whole:{original:'ringed-smoke-first',candidate:'ringed-smoke',label:'1차 · 끝에서 한꺼번에 사라짐'}}),
  portal:effect('spawn/spawn-portal','portal-breath','문이 뱉는 연기','소환문','sim-smoke',true,114,8,40,[16,90],[20,30,38,46,58,70,84],[6,17,53,2,11,34]),
  dissolve:effect('spawn/dissolve-burn','ember-smoke','타며 풀리는 연기','연소 소멸','sim-smoke',false,108,10,50,[16,90],[18,30,42,52,62,74,88],[16,17,53,2,11,34]),
  emp:effect('scifi/emp-blast','dying-charge','꺼진 장치의 연기','전자기 파동','sim-smoke',true,96,13,30,[16,90],[18,26,36,50,62,72,84],[33,17,53,2,11,34]),
  soot,
  'soot-dust':over(soot,'확정 먼지',{edition:'lifted-soot-dust',before:dusty,whole:{original:'skirting-dust',candidate:'lifted-soot-dust',label:'확정 먼지 · 원본 그을음'}}),
  'soot-core':over(soot,'확정 흰 심',{fire:core,whole:{original:'slim-core',candidate:'slim-core-soot',label:'확정 흰 심 · 원본 그을음'}}),
  'soot-core-dust':over(soot,'확정 흰 심과 먼지',{edition:'lifted-soot-dust',before:dusty,fire:core,whole:{original:'slim-core-dust',candidate:'slim-core-soot-dust',label:'확정 흰 심과 먼지 · 원본 그을음'}})
};
export const {layerId,cue:impactCue,bundle:impactBundle,layersDocument,drawing:impactDrawing}=smokeDrawings(effects,()=>0);

// The smoke and the other layer that has a version of its own, as two layers of one file:
// only the fire, or the core, in its version, only the smoke, both.
export const pairs=name=>({fire:effects[name].fire.only??'불만',smoke:'연기만',both:'동시'});
export function pairDocument(name,seed,form){
  const {source,name:label,edition,layer,before,fire}=effects[name];
  const layers=[[layer,edition,'smoke'],[fire.layer,fire.edition,'fire']].map(([key,version,part])=>{
    const made=newMaterialLayer(source+'#'+key),chosen=form===part||form==='both';
    if(chosen||part==='smoke'&&before)setEdition(made,chosen?version:before.edition);
    return made;
  });
  const {document}=placeMaterialBundle(createLayerDocument(),{...newBundle(),name:label,timing:'original',options:{seed},layers},{type:'new'});
  return {...document,seed,name:label+' · '+pairs(name)[form]};
}
