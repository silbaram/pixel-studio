// The third bundle of the smoke family, the smoke of five explosions in drawings that
// are confirmed as versions, for the comparison page, the measurements and the tests.
// Everything is drawn as for the two bundles and the three impacts before it.
import {explosionLooks} from '../../src/effects/material-parts/explosion-smoke.js';
import {smokeDrawings} from '../impact-smoke/drawings.js';
export * from '../impact-smoke/drawings.js';

// The first seed is the default of the effect. `hit` is the last frame before the
// blast, or before the first smoke where some comes earlier. `span` is when there is
// most to see, for the measurements.
const effect=(source,edition,title,name,length,hit,first,span,shown,seeds,{layer='sim-smoke',whole=true,left,ways}={})=>
  ({source,edition,title,confirmed:true,name,length,hit,first,span,shown,seeds,layer,left,ways,kinds:{smoke:'extracted-'+source.split('/')[1]+'-'+layer,...(whole&&{whole:'pixelfx-'+source.replace('/','-')})}});
export const bigLeft=['flare','shell','rings','trails','ash','pool'];
export const bigWays={file:'전체 효과 · 편집 파일 16층 (내려받은 파일과 같은 그림)',whole:'전체 효과 · 22재료 참고 (파일과 다른 그림)'};
export const effects={
  grenade:effect('explosions/grenade','burst-smoke','터지고 말리는 연기','소형 폭발',126,48,64,[54,78],[50,54,58,64,72,84,98],[6,17,53,2,11,34]),
  nuke:effect('explosions/nuke','base-surge','바닥을 훑는 폭풍 먼지','대형 구름 폭발',270,2,24,[8,44],[5,9,15,24,38,56,80],[5,17,53,2,11,34],{whole:false}),
  meteor:effect('fire/meteor','falling-smoke','꼬리에서 이어지는 연기','운석 낙하',150,5,40,[14,56],[12,18,24,32,40,56,76],[9,17,53,2,11,34]),
  big:effect('explosions/big-explosion','stacked-smoke','세 번 솟는 연기','대폭발',216,1,30,[7,48],[4,9,16,30,46,66,90],[11,17,53,2,6,34],
    // A work file holds sixteen layers. These six of the twenty-two are the ones that
    // have the least to do with the smoke. The page shows first what the file draws, and
    // the picture with all of them for reference.
    {layer:'smoke',whole:false,left:bigLeft,ways:bigWays}),
  barrel:effect('explosions/barrel-explosion','oily-smoke','기름 먹은 검은 연기','폭발 통',156,3,42,[28,64],[18,28,34,42,52,66,86],[8,17,53,2,11,34])
};
// The middle of what was hit, for the measurements. The grenade has rolled there.
const middle={'explosions/grenade':explosionLooks['explosions/grenade'].at};
export const {layerId,cue:impactCue,bundle:impactBundle,layersDocument,drawing:impactDrawing}=
  smokeDrawings(effects,source=>middle[source]??0);
