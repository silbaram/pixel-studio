// Study only. Keep the original stream in steady flight and let the last
// pockets of fuel separate as the pressure falls away.
import {hex,mix} from '../../upstream/src/core/color.js';
import {ease,fireInk,hash,noise} from './study-paint.js';

const {cos,sin,floor,ceil,min,max,abs}=Math;

// The air gap grows on a downward sweep. Only old fuel outside the new
// stream loses lift and cools sooner. No change to the release bearing.
export function exposure(q,age,aim){
  return ease(.02,.41,aim-q.angle)*ease(6,17,age);
}

// A pair of distorted coordinates travels with the last fuel, slowing
// horizontally as the remains rise. The folds open progressively at the
// edges and then run through the hotter interior.
export function coolingField(seed,off){
  const shift=hash(seed,512)*256;
  const t=off-14;
  const x0=142+2.4*t-.095*t*t,y0=121-1.3*t-.047*t*t;
  const open=ease(4,16,off);
  return (x,y,value)=>{
    const u=x-x0,v=y-y0;
    const fold=noise(shift+u*.082,v*.105+off*.024);
    const wave=v+u*.48+fold*3.4+1.9*sin(u*.18+shift);
    const streak=noise(shift+13+u*.09,wave*.18);
    const fleck=noise(shift+u*.25,wave*.35);
    const pocket=noise(shift+u*.11+v*.03,wave*.12+shift);
    const burn=ease(-.31,.59,streak*.7+pocket*.67+.28*fleck);
    const seam=1-ease(1.3,4.6,abs(wave+2.8*streak+1.8*cos(u*.16)));
    const cut=max(5.6*burn,6.9*seam)-.5*fold-.65*fleck-.35;
    return value-open*max(0,cut)-.5*ease(19,28,off);
  };
}

const ash=hex('#4c4049');
// The vapour curls and thins around its own drifting centre. Perturb both
// the edge and the interior instead of stacking uniform translucent discs.
export function wisp(p,q){
  const age=1-q.k;
  const s=q.spin,lean=sin(s)*.47;
  const r=q.size*(.8+age*.6),h=r*(1.2+.43*cos(s));
  const opacity=.41*ease(0,.14,age)*(1-ease(.44,1,age));
  const col=mix(fireInk[0],ash,ease(0,.42,age));
  for(let y=floor(q.y-1.55*h);y<=ceil(q.y+1.55*h);y++){
    const dy=(y-q.y)/h;
    const cx=q.x+r*(lean*dy+.25*sin(s+age*4+dy*3));
    for(let x=floor(cx-1.6*r);x<=ceil(cx+1.6*r);x++){
      const dx=(x-cx)/r;
      const swirl=noise(s*19+dx*1.6+age,dy*1.6+age*2);
      const puff=1-dx*dx-dy*dy+.66*swirl;
      if(puff>0)p.blendPx(x,y,col,opacity*min(1,puff)*(.8+.2*swirl));
    }
  }
}
