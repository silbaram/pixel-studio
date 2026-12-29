// The second bundle of lightning for the comparison page, the measurements and the tests: the
// small currents of a charge, of a thunderclap and of an electrified body, the arcs of an
// electric pulse and those of a plasma explosion. That of the thunderclap is confirmed, and the
// others are under review. The charge, the thunderclap and
// the pulse have confirmed versions of other layers. Each stands here once more with those on
// both sides. The smoke of the thunderclap that was not confirmed is in none of them.
import {placeMaterialBundle} from '../../studio/easy/library-model.js';
import {createLayerDocument} from '../../studio/easy/layer-model.js';
import {newBundle,newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,forms,picture,packed,reach,round} from '../impact-smoke/drawings.js';
export {kept,lightOf,strayed} from '../bolt-batch-1-lit/drawings.js';

// The first seed is the default of the effect. `spans` are where there is something new,
// `hit` the last frame before that, `loop` one that repeats.
const effect=(source,layer,edition,title,label,length,first,spans,shown,seeds,alone,more)=>
  ({source,edition,title,name:label,layer,length,first,hit:spans[0][0]-1,spans,last:spans.at(-1)[1],shown,seeds,alone,...more,
    kinds:{smoke:'extracted-'+source.split('/')[1]+'-'+layer,...more?.complete?{whole:more.complete}:{}}});
const charge=effect('lightning/charge-up','crackle','clinging-sparks','손끝에 물리는 잔전류','전기 충전',81,41,[[10,48],[53,63]],[30,38,41,43,46,53,55,58,61],[4,5,17,53,1,11],'잔전류만 · 단독 재료',{layers:13});
const thunder=effect('lightning/thunderclap','crackle','fading-sparks','식으며 사그라드는 잔전류','천둥 파동',57,11,[[10,30]],[10,11,12,13,14,16,19,22,26],[6,5,17,53,3,11],'잔전류만 · 단독 재료',{confirmed:true,layers:15});
const pulse=effect('scifi/emp-blast','stroke-arc','crawling-arcs','껍질을 타고 식는 전류','전자기 파동',96,14,[[0,50]],[8,12,13,15,17,19,30,42,48],[33,5,17,53,1,11],'전류만 · 단독 재료',{complete:'pixelfx-scifi-emp-blast'});
const plasma=effect('explosions/plasma-explosion','arc','relit-plasma','심에서 다시 켜지는 방전','플라스마 폭발',51,6,[[0,22]],[2,3,4,5,6,7,8,10,14],[7,5,17,53,1,11],'방전만 · 단독 재료',{complete:'pixelfx-plasma-explosion'});
const body=effect('lightning/electrified','crackle','gripping-sparks','몸에 물리는 감전 전류','감전',60,4,[[0,59]],[0,1,4,5,22,23,41,58,59],[5,3,17,53,1,11],'감전 전류만 · 단독 재료',{layers:5,loop:true});
// What stands beside it: the end of a file name, the layer, its version and what it is called.
const bolt=(edition)=>({part:'bolt',layer:'stroke',edition,called:'확정 줄기'}),smoke=edition=>({part:'smoke',layer:'sim-smoke',edition,called:'확정 연기'});
const beside=(base,what,whole,...others)=>{
  const label='원본 '+what+' · '+others.map(o=>o.called).join(', ');
  return {...base,name:base.name+' · '+others.map(o=>o.called).join(', '),beside:others,...whole?{whole:{...whole,label}}:{},base:label};
};
export const effects={
  charge,
  // It has no complete effect, so there is no version of several. Its file holds them.
  'charge-bolt':beside(charge,'잔전류','',bolt('flung-bolts-lit')),
  'charge-smoke':beside(charge,'잔전류','',smoke('spent-haze')),
  'charge-both':beside(charge,'잔전류','',bolt('flung-bolts-lit'),smoke('spent-haze')),
  thunder,
  'thunder-bolt':beside(thunder,'잔전류','',bolt('clapped-bolts-lit')),
  pulse,
  'pulse-smoke':beside(pulse,'전류',{original:'dying-charge',candidate:'crawling-arcs-dying-charge'},smoke('dying-charge')),
  plasma,
  body
};
export const {layerId,cue:boltCue,bundle:boltBundle,layersDocument,drawing:boltDrawing}=smokeDrawings(effects,()=>0);
// The name under which the checks of all these pages look for it.
export {boltDrawing as impactDrawing};

// The new current and what stands beside it as layers of one file, for every choice of their
// versions: with one beside it there are four, with two eight.
export function pairs(name){
  const parts=[['rest','새 잔전류'],...(effects[name].beside??[]).map(o=>[o.part,o.called])];
  if(parts.length<2)return {};
  return Object.fromEntries(Array.from({length:2**parts.length},(_,i)=>parts.filter((_,j)=>i>>j&1)).map(chosen=>
    [chosen.length===0?'none':chosen.length===parts.length?'both':chosen.map(([part])=>part).join('-'),
      chosen.length===0?'모두 원본':chosen.length===parts.length?'함께':chosen.map(([,label])=>label).join('과 ')+(chosen.length<2?'만':'')]));
}
export function pairDocument(name,seed,form){
  const {source,name:label,edition,layer,beside:others}=effects[name],every=form==='both',chosen=form.split('-');
  const layers=[{part:'rest',layer,edition},...others].map(o=>{
    const made=newMaterialLayer(source+'#'+o.layer);
    setEdition(made,every||chosen.includes(o.part)?o.edition:undefined);
    return made;
  });
  const {document}=placeMaterialBundle(createLayerDocument(),{...newBundle(),name:label,timing:'original',options:{seed},layers},{type:'new'});
  return {...document,seed,name:label+' 재료별 · '+pairs(name)[form]};
}
// How bright what is drawn is, 0 to 255.
export {shine} from '../charge-bolts/drawings.js';
