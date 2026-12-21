// Round three: cold air and small frost grains in the wake's local coordinates.
// The ice itself is read-only, including translucent streaks at the thin end.
import {rand} from '../../upstream/src/core/math.js';
import {hex} from '../../upstream/src/core/color.js';
import {cycle,reach} from './combinations/forms.js';

const {PI,abs,sin,min,max,round,floor,ceil}=Math;
const colours=['#316dc7','#449ee8','#69d1fc','#a5f1ff','#c1f7ff'].map(hex);
const opacity=[.09,.18,.29,.4];
const smooth=t=>t*t*(3-2*t);

export function coldStrip(ice,{pivot,seed,age,length}){
  const color=new Uint32Array(ice.color.length);
  const presence=smooth(min(1,length/60));
  // Use the strongest sample, so overlapping wisps cannot turn into white fog.
  function put(d,y,tone,alpha){
    if(d<0||d>reach)return;
    const i=(pivot.y+y)*ice.w+pivot.x-d;
    if(ice.color[i])return;
    const a=round(255*alpha*presence);
    if(a>(color[i]>>>24))color[i]=(a<<24)|(colours[tone]&0xffffff);
  }

  // Stagger release along both bevels. The front of each wisp travels
  // backwards faster than the base. Its crest rolls away from the ridge
  // before the last, thinner pixels dissipate. No per-frame random samples.
  for(let j=0;j<9;j++){
    const r=k=>rand(seed,210+j,k);
    const t=((age+j*4+2*r(0))%cycle)/(19+5*r(1));
    if(t>=1)continue;
    const side=j%2?1:-1;
    const strength=min(1,t*5)*(1-smooth(t));
    const centre=9+5*r(2)+(44+7*r(3))*t;
    const radius=6+t*(14+6*r(4));
    const turn=r(5)*2*PI+3*t;
    const lift=(side<0?8.5:6.6)-3*t+(3+4*r(6))*t*t;
    for(let d=ceil(centre-radius);d<=floor(centre+radius);d++){
      const u=(d-centre)/radius;
      const roll=sin(turn+u*3.6)+.48*sin(2*turn+u*6.3);
      const y0=side*(lift+.8*u+(.55+1.15*t)*roll);
      const spread=(2.3+3.1*t)*(1-u*u);
      for(let y=ceil(y0-spread);y<=floor(y0+spread);y++){
        const density=(1-u*u)*(1-abs(y-y0)/(spread+.5))*strength;
        if(density<.045)continue;
        const tone=density>.57?3:density>.32?2:density>.16?1:0;
        put(d,y,tone,opacity[tone]);
      }
    }
  }

  // Frost grains peel off individually, coast and settle. Each grain lives
  // for part of a cycle and fades out before its next release.
  for(let j=0;j<10;j++){
    const r=k=>rand(seed,370+j,k);
    const t=((age+j*cycle/10+2*r(0))%cycle)/(13+6*r(1));
    if(t>=1)continue;
    const side=j%2?1:-1;
    const d=round(11+5*r(2)+(46+9*r(3))*t);
    const y=round(side*((side<0?8:6)+t*(5+6*r(4)))+t*t*4);
    const strength=sin(PI*t);
    put(d,y,4,.86*strength);
    if(r(5)>.45&&t<.65)put(d-1,y,2,.46*strength);
  }
  return {...ice,color};
}
