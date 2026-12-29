// The first bundle of ice for the comparison page, the measurements and the tests: the pieces a
// frozen body bursts into, the splinters of ice spikes, of a shattered block and of a fallen
// icicle, and the snow a blizzard whirls up. The first and the third are confirmed, and the icicle
// keeps its original. Of the two others a second drawing was confirmed: tools/ice-second. None of
// the five effects has a confirmed version of another layer. That of the frost nova is the nearest
// one, so a file of each new drawing holds it as well, to put them in and take them out one by one.
import {placeMaterialBundle} from '../../studio/easy/library-model.js';
import {createLayerDocument} from '../../studio/easy/layer-model.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {area,backs,picture,smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,forms,picture,packed,reach} from '../impact-smoke/drawings.js';
export {shine} from '../charge-bolts/drawings.js';

// The first seed is the default of the effect. `spans` are where there is something new, `hit`
// the last frame before that, `loop` one that repeats, `parts` what the measurements tell apart.
const effect=(source,layer,edition,noun,title,name,length,first,spans,shown,seeds,parts,more)=>
  ({source,edition,title,name,noun,layer,length,first,hit:spans[0][0]-1,spans,last:spans.at(-1)[1],shown,seeds,parts,alone:noun+'만 · 단독 재료',...more,
    kinds:{smoke:'extracted-'+source.split('/')[1]+'-'+layer,...more?.complete?{whole:more.complete}:{}}});
export const effects={
  freeze:effect('ice/freeze','line','cut-edges','조각 모서리','그늘진 단면으로 갈라지는 조각','빙결',120,77,[[76,118]],[74,75,76,77,78,80,84,90,98],[5,3,17,53,1,11],{'터진 직후':[76,79],'날아가는 동안':[80,95]},{confirmed:true,layers:12}),
  spikes:effect('ice/ice-spikes','bits-draw','blade-splinters','부스러기','날이 선 가시 부스러기','얼음 가시',90,48,[[3,88]],[10,14,41,42,43,45,48,52,60,70],[3,5,17,53,1,11],{'솟는 동안':[3,42],'깨진 직후':[43,50],'가라앉는 동안':[51,62],'사라지는 동안':[63,88]},{complete:'pixelfx-ice-ice-spikes'}),
  blizzard:effect('ice/blizzard-vortex','solid','snow-clumps','눈덩이','휩쓸려 부서지는 눈덩이','눈보라 소용돌이',60,24,[[0,59]],[0,6,15,24,33,41,50,58,59],[17,3,5,53,1,11],{'한 바퀴':[0,59]},{complete:'pixelfx-ice-blizzard-vortex',loop:true}),
  shatter:effect('ice/ice-shatter','bits-draw','cube-chips','부스러기','모서리가 남은 얼음 부스러기','얼음 파열',84,26,[[8,82]],[10,20,21,23,26,32,40,52,70],[6,5,17,53,1,11],{'맞은 뒤':[8,20],'터진 직후':[21,30],'떨어지는 동안':[31,45],'사라지는 동안':[46,82]},{confirmed:true,complete:'pixelfx-ice-ice-shatter'}),
  icicle:effect('ice/icicle-fall','bits-draw','icicle-stubs','부스러기','토막 난 고드름 부스러기','고드름 낙하',78,33,[[18,76]],[19,24,29,30,33,36,42,50,62],[4,5,17,53,1,11],{'부러진 뒤':[18,28],'꽂힌 직후':[29,38],'눕는 동안':[39,50],'사라지는 동안':[51,76]},{complete:'pixelfx-ice-icicle-fall'})
};
export const {layerId,cue:iceCue,bundle:iceBundle,layersDocument,drawing:iceDrawing}=smokeDrawings(effects,()=>0);
// The name under which the checks of all these pages look for it.
export {iceDrawing as impactDrawing};

// The new drawing and the confirmed frost of the nova as layers of one file, for every choice of
// their versions.
export const nova={id:'ice/frost-nova#sim-vapour',edition:'creeping-frost'};
export const pairs={none:'모두 원본',rest:'새 그림만',nova:'확정된 서리 파동의 냉기만',both:'함께'};
export function pairDocument(name,seed,form){
  const {name:label,edition}=effects[name],layers=[[layerId(name),edition,'rest'],[nova.id,nova.edition,'nova']].map(([id,own,part])=>{
    const made=newMaterialLayer(id);
    setEdition(made,form==='both'||form===part?own:undefined);
    return made;
  });
  const {document}=placeMaterialBundle(createLayerDocument(),{...newBundle(),name:label,timing:'original',options:{seed},layers},{type:'new'});
  return {...document,seed,name:label+'와 서리 파동 · '+pairs[form]};
}

// How many cells of a layer can be told from what lies behind them, on each background: where one
// of the three colours is off by at least 48 of 255. The white of the original is 39 from the
// bright background. `under` is the picture without the layer, or nothing for the bare ground.
export const told=48;
export function seen(f,back,under){
  const own=picture(f,back),plain=under?picture(under,back):null,ground=[1,3,5].map(i=>parseInt(backs[back].slice(i,i+2),16));
  let n=0;
  for(let i=0;i<own.length;i+=4)n+=[0,1,2].some(k=>Math.abs(own[i+k]-(plain?plain[i+k]:ground[k]))>=told);
  return n;
}
// The whole effect as its layers draw it, and the same without the one that is new.
export function around(name,seed,form){
  const all=iceBundle(name,seed,form),left=createBundlePlayer({...all,layers:all.layers.filter(l=>l.id!==layerId(name))}),full=createBundlePlayer(all);
  return n=>({whole:full.render(n),rest:left.render(n)});
}
// The share of what is drawn that can be told from the bright and from the dark background.
export const legible=f=>{const all=area(f,1);return Object.fromEntries(Object.keys(backs).map(back=>[back,all?100*Math.min(all,seen({...f,light:new Uint32Array(f.light.length)},back))/all:0]));};
