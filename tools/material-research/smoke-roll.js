// The cloud, wake and small puffs use one rotating surface. Work in the
// coordinates of each parcel so seeking never changes its folds or holes.
import {ease,noise,put,smokeInk} from './study-paint.js';
import {hex} from '../../upstream/src/core/index.js';

const {sin,cos,min,max,abs,sqrt,floor,ceil}=Math;
const soot=['#332e3b','#514550','#746470','#95838a'].map(hex);
// Preserve the shadow ramp and hue. Only turn up the lit side of a wake.
const wakeInk=[...smokeInk.slice(0,4),...['#867c97','#a99fb9','#cec6d7','#eee7ec'].map(hex)];
const profiles={
  air:{ink:smokeInk,strength:.88,limit:.75,tear:.56},
  trail:{ink:smokeInk,strength:.54,limit:.6,tear:.43},
  small:{ink:soot,strength:.28,limit:.30,tear:.43},
  jet:{ink:soot,strength:.25,limit:.28,tear:.44}
};

// Saturate only the upper part of the accumulated opacity curve. The limit
// does not depend on the background, target location or projectile position.
export function limitOverlap(frame,role){
  const limit=profiles[role].limit,knee=limit*.59;
  for(let i=0;i<frame.color.length;i++){
    const c=frame.color[i],a=(c>>>24)/255;
    if(a<=knee)continue;
    const opacity=limit-(limit-knee)*Math.exp((knee-a)/(limit-knee));
    frame.color[i]=(c&0xffffff)|(Math.round(255*opacity)<<24);
  }
}

export function roll(frame,{x,y,r,t,phase,spin,lean=0,depth=0,linger=false,wind=0,cooling=t},role,pass){
  if(t<=0||t>=1||r<=0)return;
  const {strength,tear}=profiles[role];
  const ink=role==='trail'&&(pass==='rim'||pass==='second')?wakeInk:profiles[role].ink;
  const small=role==='small'||role==='jet';
  const closed=pass==='round',flat=closed||pass==='outline';
  // Retain the turning surface and the original release clock. Delay
  // erosion more than transparency to let a thin, pale edge survive.
  const decay=linger?Math.max(0,(t-.37)/.63):0;
  const release=linger?.36*ease(tear,1,t)+.64*decay**12:ease(tear,1,cooling);
  const opacity=strength*ease(0,small?.14:.11,t)*(1-ease(tear-.06,1,linger?.37+.63*decay**1.4:cooling));
  const turn=phase+spin*(2.9*t+.65*t*t);
  const stretch=abs(wind);
  const rx=r*(small?.8+stretch*(.12+.23*cos(phase)):1+.11*sin(phase));
  const ry=r*(small?1.52-stretch*(.44+.26*sin(phase)):1-.09*sin(phase));
  const span=ceil(1.65*ry);
  for(let j=max(0,floor(y-span));j<=min(frame.h-1,ceil(y+span));j++){
    const v=(j+.5-y)/ry;
    const bend=closed?0:(small?.47:.22)*sin(turn+2.6*v)*v;
    const cx=x+rx*(lean*v+bend)+ry*wind*v;
    for(let i=max(0,floor(cx-rx*1.6));i<=min(frame.w-1,ceil(cx+rx*1.6));i++){
      const u=(i+.5-cx)/rx,d=u*u+v*v;
      if(d>2.36)continue;
      const a=turn*.56+spin*max(0,1-d*.72)**2*(1.32+1.8*t);
      const s=u*cos(a)+v*sin(a),h=v*cos(a)-u*sin(a);
      const wave=noise(phase*14+s*1.5,h*1.55+phase);
      const ridge=noise(s*3.1+wave*.6+phase,h*3.2+phase*7);
      // Subpixel grain on a 3px puff reads as glitter. Keep the large
      // concavity and the taper of the peeling lip at that size.
      const grain=small?0:noise(6*s+phase,6*h+ridge);
      const crest=v+.21-.38*sin(u*3.5+turn)-.31*wave;
      // Cut a tilted notch through the upper lip. Short puffs need a
      // legible fork rather than extra dots or a uniform dark centre.
      const notch=small?ease(.6,-.69,v)*max(0,1-abs(u+.32*sin(turn+v*3))*2.25):0;
      const inside=1-d+(closed?0:.49*wave+.24*ridge+.084*grain-1.32*notch);
      const split=release*(1.05-.63*wave+.18*ridge);
      const pocket=.32+.21*wave+.16*ridge-.29*abs(crest);
      const skin=min(inside-split,1.05-1.28*release-pocket);
      if(skin<=0)continue;
      const fold=.37*wave+.19*ridge-.52*max(0,1-abs(crest)*4);
      const light=-.35*u-.75*v+.27*sqrt(max(0,inside))+fold+.1*grain+.12*depth;
      const level=flat?.44:.4+.38*light;
      const index=min(ink.length-1,max(0,floor(level*ink.length)));
      put(frame,j*frame.w+i,ink[index],opacity*(.37+.63*ease(0,small?.5:.19,skin)));
    }
  }
  if(small||closed||t<.18)return;
  // A thin branch grows from one shoulder, sharing its turn and age.
  const curl=ease(.18,.73,t),steps=ceil(r*7);
  for(let k=0;k<steps;k++){
    const u=k/steps,b=2.35-u*curl*(role==='trail'?2.7:4.2)+.44*sin(turn),rad=.46*(1-.63*u);
    const i=floor(x+rx*spin*(.71+cos(b)*rad+.12*curl));
    const j=floor(y-ry*(.63+.31*curl-sin(b)*rad));
    if(i<0||j<0||i>=frame.w||j>=frame.h)continue;
    const at=j*frame.w+i;
    if((frame.color[at]>>>24)<opacity*48)put(frame,at,ink[flat?3:4],opacity*.5*curl*(1-.77*u)*(1-release));
  }
}
