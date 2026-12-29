// The sixth and the seventh bundle of the smoke family: the vapour of five effects and the
// dust that falls in two. All are confirmed as versions but the first haze of the firework. For the comparison page, the measurements
// and the tests. Everything is drawn as for the bundles before. Three of the effects have a
// confirmed version of another layer, and there the same new drawing is also compared with
// that version on both sides.
import {placeMaterialBundle} from '../../studio/easy/library-model.js';
import {createLayerDocument} from '../../studio/easy/layer-model.js';
import {newBundle,newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {smokeDrawings} from '../impact-smoke/drawings.js';
export * from '../impact-smoke/drawings.js';

// The first seed is the default of the effect. `hit` is the last frame before the first
// smoke with that seed, `span` when there is most to see.
const effect=(source,edition,title,label,layer,whole,length,hit,first,span,shown,seeds,more)=>
  ({source,edition,title,confirmed:true,name:label,length,hit,first,span,shown,seeds,layer,air:'바닥',alone:more.noun+'만 · 단독 재료',
    kinds:{smoke:'extracted-'+source.split('/')[1]+'-'+layer,...whole&&{whole:'pixelfx-'+source.replace('/','-')}},...more});
const cold={noun:'냉기'},haze={noun:'연무'},dust={noun:'흙먼지'};
// The same small smoke in a complete effect with the confirmed version of another layer,
// `fire`, on both sides.
const over=(base,name,more)=>({...base,name:base.name+' · '+name,...more});
const frost=effect('ice/frost-nova','creeping-frost','바닥을 기는 냉기','서리 파동','sim-vapour',true,102,0,24,[2,100],[8,14,20,28,40,56,84],[4,17,53,1,11,34],cold);
const dirt=effect('explosions/dirt-explosion','landing-dust','떨어진 자리마다 이는 흙먼지','흙 폭발','sim-dust',true,108,10,26,[12,44],[14,18,22,26,30,34,40],[3,17,53,1,11,34],dust);
const sunken=effect('nature/thorns','sunken-dust','가라앉는 흙먼지','가시 지대','sim-dust',true,72,43,50,[44,69],[44,46,48,52,56,60,66],[8,17,53,1,11,34],dust);
const burst={...effect('explosions/firework-burst','petal-haze','꽃잎처럼 번지는 연무','불꽃놀이','sim-vapour',true,108,1,36,[14,90],[6,14,18,26,38,54,74],[9,17,53,1,11,34],haze),confirmed:false};
const again={confirmed:true,edition:'petal-haze-2',title:'꽃잎처럼 번지는 연무 2차',first:40,shown:[14,20,28,38,48,60,74]};
export const effects={
  frost,
  'frost-glow':over(frost,'확정 발광',{fire:{layer:'snowflake',edition:'narrow-glow',only:'눈꽃 발광만'},whole:{original:'narrow-glow',candidate:'narrow-glow-frost',label:'확정 좁은 발광 · 원본 냉기'}}),
  shatter:effect('spawn/shatter-death','broken-chill','깨지며 빠지는 냉기','빙결 파열','sim-vapour',false,99,42,50,[43,90],[43,46,50,56,62,70,80],[14,17,53,1,11,34],cold),
  burst,
  // The second drawing of the same haze, against the original and against the first one.
  'burst-2':over(burst,'2차',again),
  'burst-first':over(burst,'1차와 2차',{...again,before:{edition:'petal-haze',label:'1차 · 속이 빈 고리'},whole:{original:'petal-haze',candidate:'petal-haze-2',label:'1차 · 속이 빈 고리'}}),
  rocket:effect('explosions/firework-rocket','hung-haze','하늘에 걸린 연무','야자수 불꽃놀이','sim-vapour',false,114,-1,48,[0,104],[2,14,28,34,44,60,82],[12,17,53,1,11,34],haze),
  warp:effect('scifi/warp-in','parted-mist','좌우로 갈라지는 냉기','전송 등장','sim-vapour',false,90,3,16,[4,72],[5,9,12,16,22,32,52],[3,17,53,1,11,34],cold),
  dirt,
  'dirt-rising':over(dirt,'확정 솟는 먼지',{fire:{layer:'sim-smoke',edition:'rising-dirt',only:'솟는 흙먼지만'},whole:{original:'rising-dirt',candidate:'rising-dirt-landing',label:'확정 솟는 흙먼지 · 원본 떨어지는 먼지'}}),
  sunken,
  'sunken-trail':over(sunken,'확정 솟을 때 먼지',{fire:{layer:'sim-smoke',edition:'trail-dust',only:'솟을 때 흙먼지만'},whole:{original:'trail-dust',candidate:'trail-dust-sunken',label:'확정 솟을 때 흙먼지 · 원본 가라앉는 먼지'}})
};
export const {layerId,cue:impactCue,bundle:impactBundle,layersDocument,drawing:impactDrawing}=smokeDrawings(effects,()=>0);

// The small smoke and the other layer that has a version of its own, as two layers of one
// file: only the other one in its version, only the small smoke, both.
export const pairs=name=>({fire:effects[name].fire.only,smoke:{'frost-glow':'냉기만','dirt-rising':'떨어지는 먼지만','sunken-trail':'가라앉는 먼지만'}[name],both:'동시'});
export function pairDocument(name,seed,form){
  const {source,name:label,edition,layer,fire}=effects[name];
  const layers=[[layer,edition,'smoke'],[fire.layer,fire.edition,'fire']].map(([key,version,part])=>{
    const made=newMaterialLayer(source+'#'+key);
    if(form===part||form==='both')setEdition(made,version);
    return made;
  });
  const {document}=placeMaterialBundle(createLayerDocument(),{...newBundle(),name:label,timing:'original',options:{seed},layers},{type:'new'});
  return {...document,seed,name:label+' · '+pairs(name)[form]};
}
