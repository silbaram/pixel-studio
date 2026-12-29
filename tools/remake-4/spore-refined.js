// spore.js with a gentler flash. Every cell of its colour is left as it is; only the added light of the four frames
// of the burst is held back, and most of all where the toadstool stands, so that the white does not eat the cap and
// its gills. The first of the four is still the strongest. Drawn for twice the density of cells, 96 frames.
import {render as first} from './spore.js';
import {crowd} from '../remake-3/refined-air.js';

// From the frame it bursts: how much of the light is kept in the air, and how much on what is solid.
const FROM=24,AIR=[.73,.78,.85,.92],BODY=[.36,.46,.64,.84];

export function render(n,seed){
  const f=first(n,seed),k=Math.floor(n)-FROM;
  if(!(k>=0&&k<AIR.length))return f;
  const {w,h,color,light}=f,solid=crowd(Uint8Array.from(color,c=>c>>>24===255?1:0),w,h,3);
  for(let i=0;i<light.length;i++){
    const v=light[i];
    if(!v)continue;
    // A lone spore is not a body: only where solid cells stand close together is the light held back further.
    const q=AIR[k]+(BODY[k]-AIR[k])*Math.min(1,solid[i]*1.8);
    light[i]=Math.round((v&255)*q)|Math.round((v>>>8&255)*q)<<8|Math.round((v>>>16&255)*q)<<16;
  }
  return f;
}
