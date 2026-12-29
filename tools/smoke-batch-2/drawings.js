// The second bundle of the smoke family, the ground dust of seven effects in drawings
// that are confirmed as versions, for the comparison page, the measurements and the
// tests. Everything is drawn as for the first bundle and the three impacts before it.
import {smokeDrawings} from '../impact-smoke/drawings.js';
export * from '../impact-smoke/drawings.js';

// The first seed is the default of the effect. `hit` is the last frame before its
// dust. The dust of two of them is a layer of another name.
const effect=(source,edition,title,name,length,hit,first,shown,seeds,layer='sim-smoke')=>
  ({source,edition,title,confirmed:true,name,length,hit,first,shown,seeds,layer,kinds:{smoke:'extracted-'+source.split('/')[1]+'-'+layer,whole:'pixelfx-'+source.replace('/','-')}});
export const effects={
  quake:effect('nature/quake','rift-dust','갈라진 틈의 먼지','지진',93,2,34,[8,15,20,28,34,44,56],[12,17,53,2,11,34]),
  spike:effect('nature/earth-spike','breach-dust','뚫고 나온 흙먼지','대지 가시',102,10,20,[12,14,18,24,32,42,50],[5,17,53,2,11,34]),
  thorns:effect('nature/thorns','trail-dust','가시마다 이는 흙먼지','가시 지대',72,3,20,[5,9,13,17,22,30,38],[8,17,53,2,11,34]),
  sweep:effect('melee/spear-sweep','wake-dust','쓸려 가는 먼지','하단 휩쓸기',45,1,12,[2,4,7,12,18,24,32],[10,17,53,2,11,34]),
  slam:effect('impacts/ground-slam','rolling-front','달려 나가는 먼지','지면 강타',96,1,26,[3,6,12,20,32,46,62],[5,17,53,2,11,34]),
  strike:effect('lightning/lightning-strike','scorch-haze','그을린 자리의 잔연','낙뢰',90,26,45,[29,32,38,45,52,60,70],[5,17,53,2,11,34],'smoke'),
  landing:effect('impacts/heavy-landing','stamped-dust','발밑에서 밀려난 먼지','무거운 착지',48,1,8,[2,4,6,9,13,18,24],[14,17,53,2,11,34],'sim-dust')
};
// The middle of what was hit, for the measurements. Only the thorns stand beside it.
const middle={'nature/thorns':62};
export const {layerId,cue:impactCue,bundle:impactBundle,layersDocument,drawing:impactDrawing}=
  smokeDrawings(effects,source=>middle[source]??0);
