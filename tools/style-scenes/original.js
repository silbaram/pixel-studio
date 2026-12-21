import * as strike from '../../upstream/src/fx/lightning/lightning-strike.js';
import {createFx,createFrame} from '../../upstream/src/core/fx.js';
import {fps} from './sequence.js';

// Native timing is preserved. The 0.76 s strike first appears at sample 23.
// Keep it in its own reference tile, never in the event-driven battle.
export function originalStrike(seed,at){
  const [w,h]=strike.meta.size;
  const fx=createFx(strike,{seed});
  for(let i=0;i<at;i++)fx.update(1/fps);
  const frame=createFrame(w,h,-strike.meta.origin[0],-strike.meta.origin[1]);
  fx.draw(frame);
  return frame;
}
