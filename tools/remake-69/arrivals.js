// On which frames the seven drops of ./life-steal-a.js come home. The drawing takes the moment of each from its seed, up to .3 of a frame
// early or late, so the fourth is home on frame 30 or 31 and the last one on frame 36 or 37. The page asks here instead of naming one
// frame for every seed. The numbers are drawn in the order of `plan` in the drawing; tests/force-a-drafts.test.mjs holds the two together.
import {dice} from '../remake-1/relief-forge.js';

const FLY=[12.2,11.6,11,10.6,10.2,9.8,9.6];
/** The first whole frame on which each drop is at the heart, in the order in which they come. */
export const arrivals=seed=>{
  const q=dice(seed,3473),skip=n=>{while(n--)q();};
  return FLY.map((fly,i)=>{skip(3);const torn=12.4+i*2.35+q.in(-.3,.3);skip(14);return Math.ceil(torn+fly);});
};
