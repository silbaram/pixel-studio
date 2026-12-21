// Round four: the wisps and grains of round three, re-timed so they hang in
// the air. Each one is released beside the front crystal at a fixed place on
// the travelled path, so in flight the orb leaves it behind. Standing alone
// there is no travel, so it drifts back at an idle pace instead. Cold air
// sinks: every wisp falls towards world down, and three in five form below
// the crystal. Colour comes from the ice palette at three fixed strengths: a lit
// crest, a cyan body and a blue underside. Nothing is fainter than 20%. One
// clear pixel always separates the mist from the crystal outline.
import {rand} from '../../upstream/src/core/math.js';
import {hex} from '../../upstream/src/core/color.js';
import {cycle,reach} from './combinations/forms.js';
import {icePalette} from './ice-orb.js';

const {PI,abs,sin,min,max,hypot,round,floor,ceil}=Math;
const rgb=k=>hex(icePalette[k])&0xffffff;
// Palette tones and fixed opacities: fresh, then thinning. The crest goes first.
export const chillStyle={
  tones:{crest:rgb(6),core:rgb(5),body:rgb(5),under:rgb(3)},
  stages:[{crest:.66,core:.5,body:.28,under:.34},{crest:0,core:.28,body:.2,under:.24}],
  floor:.14
};
const smooth=t=>t*t*(3-2*t);
const mod=(v,m)=>(v%m+m)%m;
const wispEvery=2,grainEvery=2;
export const idleDrift=2.5,wispLife=18,grainLife=5;

// World down, measured along (+d) and across (+y) the wake at distance s.
function down(path,s){
  let start=0;
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j],len=hypot(b.x-a.x,b.y-a.y);
    if(!len)continue;
    if(start+len>=s||j===path.length-1){
      const tx=(b.x-a.x)/len,ty=(b.y-a.y)/len;
      return {along:ty,across:-tx};
    }
    start+=len;
  }
  return {along:0,across:1};
}

// travelled(a) is the distance flown in the last a frames, or null when the
// release would precede the launch.
export function chillStrip(ice,{pivot,seed,age,length,path},travelled=a=>idleDrift*a){
  const {w,h}=ice,color=new Uint32Array(ice.color.length);
  const scale=reach/max(1,length);
  const ink=ice.color;
  function put(d,y,colour,alpha){
    if(!alpha||d<0||d>reach||pivot.y+y<1||pivot.y+y>h-2)return;
    const i=(pivot.y+y)*w+pivot.x-d;
    if(ink[i]||ink[i-1]||ink[i+1]||ink[i-w]||ink[i+w])return;
    // Keep the strongest sample, so overlapping wisps never build into fog.
    const a=round(255*alpha);
    if(a>(color[i]>>>24))color[i]=(a<<24|colour)>>>0;
  }
  // Thin out by whole stages near the end of the wake instead of clipping.
  const tail=s=>Number(s>.72*length)+Number(s>.9*length);

  for(let a=0;a<wispLife;a++){
    const e=age-a;
    if(mod(e,wispEvery))continue;
    const moved=travelled(a);
    if(moved===null)continue;
    const slot=mod(e,cycle)/wispEvery;
    const r=k=>rand(seed,610+slot,k);
    const t=a/(14+4*r(0));
    if(t>=1)continue;
    const side=slot%5===1||slot%5===3?-1:1;
    // Full strength on the second frame, so the mist leaves the crystal itself.
    const strength=min(1,(a+1)/2)*(1-smooth(t));
    const sink=side<0?.12*a+.012*a*a:.3*a+.02*a*a;
    // Swell quickly, then slowly: in flight a wisp reaches the end of the
    // wake within about eight frames.
    const g=1-Math.exp(-a/5);
    const centre=9+5*r(1)+moved+6*g;
    const radius=5+g*(12+5*r(2));
    const dn=down(path,centre);
    const stage=(t<.6?0:1)+tail(centre);
    if(stage>1)continue;
    const tone=chillStyle.stages[stage],ink4=chillStyle.tones,up=dn.across<0?1:-1;
    const turn=2*PI*r(3)+3*t;
    const lift=(side<0?8.5:6.6)+(1+1.5*r(4))*g*g;
    const s0=centre+sink*dn.along;
    function density(u,y){
      if(abs(u)>=1)return 0;
      const roll=sin(turn+u*3.6)+.48*sin(2*turn+u*6.3);
      const y0=side*(lift+.8*u+(.55+1.15*g)*roll)+sink*dn.across;
      const spread=(2+2.8*g)*(1-u*u);
      const v=(1-u*u)*(1-abs(y-y0)/(spread+.5))*strength;
      return v>=chillStyle.floor?v:0;
    }
    for(let d=max(0,ceil((s0-radius)*scale));d<=min(reach,floor((s0+radius)*scale));d++){
      const u=(d/scale-s0)/radius;
      for(let y=-24;y<=24;y++){
        const v=density(u,y);
        if(!v)continue;
        // Lit from above: a bright crest on the upper edge and a blue underside
        // where the wisp faces world down. Only thick sections get them, so a
        // thin wisp never splits into parallel 1px stripes.
        const thick=(2+2.8*g)*(1-u*u)>=2.2;
        if(thick&&v>.4&&tone.crest&&!density(u,y+up))put(d,y,ink4.crest,tone.crest);
        else if(thick&&tone.under&&!density(u,y-up))put(d,y,ink4.under,tone.under);
        else if(v>.5)put(d,y,ink4.core,tone.core);
        else put(d,y,ink4.body,tone.body);
      }
    }
  }

  // Grains glint for two frames, dim for two, then go out. They fall faster
  // than the mist and stay where they were released.
  for(let a=0;a<grainLife;a++){
    const e=age-a;
    if(mod(e,grainEvery)!==1)continue;
    const moved=travelled(a);
    if(moved===null)continue;
    const slot=(mod(e,cycle)-1)/grainEvery;
    const r=k=>rand(seed,670+slot,k);
    const side=r(0)<.36?-1:1;
    const fall=.3*a+.12*a*a;
    const s0=8+14*r(1)+moved;
    const dn=down(path,s0);
    const s=s0+fall*dn.along;
    const y=round(side*(9+4*r(2))+fall*dn.across);
    if(a>=4||tail(s)>1)continue;
    const d=round(round(s)*scale);
    if(a<2){
      put(d,y,rgb(6),.9);
      put(d,y-(dn.across<0?-1:1),rgb(4),.45);
    }else put(d,y,rgb(5),.55);
  }
  return {...ice,color};
}
