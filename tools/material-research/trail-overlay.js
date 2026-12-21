import {painterFor} from '../../upstream/src/core/fx.js';

// Composite a shared head above each trail without editing either source.
export function withOrb(trail,orb){
  const result={...trail,color:trail.color.slice(),light:trail.light.slice()};
  const p=painterFor(result);
  for(let i=0;i<orb.color.length;i++){
    if(orb.color[i]){
      result.color[i]=orb.color[i];
      result.light[i]=orb.light[i];
    }else if(orb.light[i])p.add(i%orb.w,Math.floor(i/orb.w),orb.light[i]);
  }
  return result;
}
