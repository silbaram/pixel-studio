// The first bundle of the smoke family, eight effects in drawings that are confirmed
// as versions, for the comparison page, the measurements and the tests. Everything is
// drawn as for the three impacts before them.
import {smokeDrawings} from '../impact-smoke/drawings.js';
import {airLooks,floorLooks} from '../../src/effects/material-parts/role-smoke.js';
export * from '../impact-smoke/drawings.js';

// The first seed is the default of the effect. `hit` is the last frame before its
// smoke. `air` is smoke that never touches the floor, and what its height is counted
// from. The flame pillar stands here twice: on its
// own, and with the narrow white core that is confirmed for it, which both sides
// of the comparison have.
const effect=(source,edition,title,name,length,hit,first,shown,more={})=>
  ({source,edition,title,confirmed:true,name,length,hit,first,shown,...more,kinds:{smoke:'extracted-'+source.split('/')[1]+'-sim-smoke',...more.kinds}});
const whole=id=>({kinds:{whole:'pixelfx-'+id}});
export const effects={
  smite:effect('holy/smite','struck-dust','꽂혀 퍼지는 먼지','천벌',84,16,27,[16,20,27,33,40,50,62],{seeds:[9,17,53,2,11,34],...whole('holy-smite')}),
  cleave:effect('melee/heavy-cleave','cleft-dust','갈라 밀리는 먼지','강한 베기',57,10,24,[10,13,18,24,32,40,48],{seeds:[5,17,53,3,11,24],...whole('melee-heavy-cleave')}),
  pillar:effect('fire/flame-pillar','skirting-dust','밀려 깔리는 먼지','화염 기둥',150,17,30,[17,21,30,40,52,75,110],{seeds:[5,17,53,2,11,34],...whole('fire-flame-pillar')}),
  charge:effect('lightning/charge-up','spent-haze','맴도는 잔연','전기 충전',81,50,62,[50,54,58,62,66,70,75],{seeds:[4,17,53,2,11,34],air:'바닥'}),
  zap:effect('lightning/zap-hit','contact-wisp','풀리는 잔연','전기 타격',27,4,14,[4,7,10,14,17,20,24],{seeds:[3,17,53,2,11,34],air:'맞은 자리',...whole('lightning-zap-hit')}),
  chain:effect('lightning/chain-lightning','link-wisps','마디마다 풀리는 잔연','연쇄 번개',54,7,24,[7,12,18,24,32,38,44],{seeds:[3,17,53,2,11,34],air:'바닥',...whole('lightning-chain-lightning')}),
  root:effect('nature/root-snare','loosened-dust','풀려 흩어지는 흙먼지','뿌리 속박',81,52,62,[52,55,58,62,66,70,75],{seeds:[7,17,53,2,11,34],...whole('nature-root-snare')}),
  statue:effect('status/petrified','settling-dust','가라앉는 돌가루','석화',114,66,80,[66,70,75,80,86,92,102],{seeds:[3,17,53,2,11,34]})
};
effects['pillar-core']={...effects.pillar,name:'화염 기둥 · 좁은 흰 심',whole:{original:'slim-core',candidate:'slim-core-dust',label:'좁은 흰 심'}};
export const {layerId,cue:impactCue,bundle:impactBundle,layersDocument,drawing:impactDrawing}=
  smokeDrawings(effects,source=>floorLooks[source]?.at??0);
