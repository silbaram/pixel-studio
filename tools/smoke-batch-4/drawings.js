// The fourth bundle of the smoke family, the smoke of five shots and flights, for the
// comparison page, the measurements and the tests. Four of the drawings are confirmed as
// versions. Of the gun that fires on and on the original stays, so its drawing is only
// here. Everything is drawn as for the three bundles and the three impacts before it.
import {smokeDrawings} from '../impact-smoke/drawings.js';
export * from '../impact-smoke/drawings.js';

// The first seed is the default of the effect. `hit` is the last frame before the
// first smoke. `span` is when there is most to see, for the measurements.
const effect=(name,edition,title,label,length,hit,first,span,shown,seeds)=>
  ({source:'projectiles/'+name,edition,title,confirmed:true,name:label,length,hit,first,span,shown,seeds,layer:'cloud',air:'바닥',
    kinds:{smoke:'extracted-'+name+'-cloud',whole:'pixelfx-projectiles-'+name}});
export const effects={
  shotgun:effect('muzzle-shotgun','rolling-blast','밀려 구르는 포연','넓은 발사광',96,0,16,[6,50],[2,5,9,16,26,40,56],[5,17,53,2,11,34]),
  pistol:effect('muzzle-pistol','hooked-wisp','갈고리로 말리는 연기','짧은 발사광',54,0,14,[5,34],[2,5,9,14,20,28,38],[3,17,53,2,11,34]),
  missile:effect('homing-missile','hanging-trail','궤적에 걸린 연기','유도 비행',114,0,46,[14,80],[8,18,28,36,44,58,78],[8,17,53,2,11,34]),
  flare:effect('flare','lit-plume','불빛을 머금은 연기','신호 섬광',150,0,60,[14,110],[6,14,24,34,60,90,124],[2,17,53,6,11,34]),
  smg:{...effect('muzzle-smg','drifting-haze','이어지는 연무','연속 발사광',30,-1,12,[0,30],[0,4,8,13,18,23,28],[6,17,53,2,11,34]),confirmed:false}
};
export const {layerId,cue:impactCue,bundle:impactBundle,layersDocument,drawing:impactDrawing}=smokeDrawings(effects,()=>0);
