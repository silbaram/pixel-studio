// Compare release drawings against the original event stream. No replacement
// projectile, extra hit, path advance or emitter is created after termination.
import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {combine,fireEndStudy,heatOf} from './fire-end.js';
import {coolingBurst} from './aerial-burst.js';
import {contactPass,cx,ground,fireInk,width,height,noise,hash,ease,put} from './study-paint.js';

const {min,max,round,hypot,exp,abs,atan2,cos}=Math;
const cy=ground.fire;
const plane=()=>createFrame(width,height);
const ink=t=>fireInk[min(6,max(0,round(t)))];
export const quickLife=24,cancelLife=3,heatLife=12;
const flash=[.6,.79,.64,.49,.37,.265,.19];

function strike(head,age,seed){
  // Feed the received core into a growing A-5 flame. Catch up with its
  // native expansion clock by frame 7, before the first smoke parcel.
  const expansion=age+3.55*(1-age/flash.length)**1.3;
  const f=contactPass(age,seed,expansion,flash[age]);
  if(age<2){
    for(let y=-14;y<=14;y++)for(let x=-14;x<=14;x++){
      const i=(y+cy)*width+x+cx,c=head.color[i];
      if((c>>>24)===255&&heatOf(c)===8)f.color[i]=c;
    }
  }
  return f;
}

// Average only the last three actual moves. The independent heat can drift
// beyond the endpoint, but neither the body nor the released path moves.
function inheritedMotion(frames,stop){
  const from=max(0,stop-3),a=frames[from],b=frames[stop];
  const vx=(b.x-a.x)/(stop-from),vy=(b.y-a.y)/(stop-from);
  const drag=1.75;
  return age=>{
    const time=drag*(1-exp(-age/drag));
    return {x:vx*time,y:vy*time};
  };
}

function release(head,seed,velocity){
  const cells=new Array(63*63),offset=hash(seed,3240)*100;
  const speed=hypot(velocity.x,velocity.y)||1;
  const ux=velocity.x/speed,uy=velocity.y/speed;
  for(let y=-31;y<=31;y++)for(let x=-31;x<=31;x++){
    const c=head.color[(cy+y)*width+cx+x];
    if(!c)continue;
    const heat=heatOf(c),r=hypot(x,y)/16;
    const curl=noise(offset+x*.14,y*.16);
    const grain=noise(offset+x*.31+curl,y*.27);
    // Hot folds run along the final velocity. Cooler sides brake sooner.
    // The radial ceiling avoids a clump of saturated lifetimes on the last frame.
    const along=x*ux+y*uy,across=y*ux-x*uy;
    const fold=noise(offset+.068*along+.25*curl,.27*across);
    const life=min(1.02-.59*r+.09*grain,
      .79-.68*r**1.5+.28*curl+.11*grain+.39*fold+.034*(heat-4));
    cells[(y+31)*63+x+31]={heat,life,alpha:(c>>>24)/255};
  }
  return (age,motion)=>{
    const f=plane();
    const t=age/heatLife;
    if(t>=1)return f;
    const lift=round(5*t*t);
    // Travel along a streamline leaves its perpendicular coordinate unchanged.
    // Sample backwards so diagonal motion cannot punch rounding holes in the heat.
    for(let y=-49;y<=49;y++)for(let x=-49;x<=49;x++){
      const across=y*ux-x*uy;
      const carry=1-.027*abs(across)+.20*noise(offset,.22*across);
      const sx=x-round(motion.x*carry),sy=y-round(motion.y*carry);
      if(abs(sx)>31||abs(sy)>31)continue;
      const q=cells[(sy+31)*63+sx+31];
      if(!q||q.life<=t)continue;
      const u=t/q.life;
      const i=(cy+y-lift)*width+cx+x;
      const level=min(6,q.heat)*(1-.71*u)-u;
      put(f,i,ink(level),q.alpha);
    }
    painterFor(f).glow(cx+motion.x,cy+motion.y-lift,22,fireInk[3],.36*(1-ease(0,.65,t)));
    return f;
  };
}

// Collapse the remaining surface into short inward strokes. Nothing is
// emitted radially. Three successively smaller amber silhouettes, no flash.
function contract(head,age,seed){
  const f=plane();
  if(age>=cancelLife)return f;
  const p=painterFor(f).place(cx,cy);
  const radius=[11,6,2.2][age],phase=hash(seed,3280)*Math.PI*2;
  for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++){
    const r=hypot(x,y)/radius;
    const fold=cos(2*atan2(y,x)+phase+2*r)+noise(x*.34,y*.34+seed);
    if(r>.81+.13*fold)continue;
    const c=head.color[(cy+y)*width+cx+x];
    if(!c)continue;
    p.px(x,y,ink(min(heatOf(c),5)-age*.95-2.4*r+.82*fold));
  }
  return f;
}

export function secondEndingStudy(seed=53,path='normal',orb='flow',options){
  const first=fireEndStudy(seed,path,orb,options);
  const {stop,states}=first;
  const head=first.read(stop-1,'hit','effect');
  const move=inheritedMotion(states.expire,stop),drift=release(head,seed,move(1));
  let burst;
  function readSecond(n,reason='hit',layer='all',quick=false){
    const sharedImpact=reason==='hit'&&(n===stop+flash.length||(!quick&&n>stop+flash.length));
    if(n<stop||layer==='wake'||sharedImpact)
      return first.read(n,reason,layer);
    if(!Number.isInteger(n)||n>=first.length||!Object.hasOwn(states,reason)||
      !['all','effect'].includes(layer))throw RangeError('Invalid second ending sample');
    const t=n-stop;
    let front;
    if(reason==='expire')front=drift(t,move(t));
    else if(reason==='cancel')front=contract(head,t,seed);
    else if(t<flash.length)front=strike(head,t,seed);
    else if(t<quickLife){
      // Rapid shots share the initial strike. Remove the smoke pass and
      // shorten only the late embers, keeping the flame's first 13 frames.
      burst??=coolingBurst(seed,{delay:0,rise:14});
      const j=t<=12?t:12+round((t-12)*21/11);
      front=combine(burst(j,'fire'),burst(j,'embers'));
    }
    return combine(layer==='all'?first.read(n,reason,'wake'):null,front);
  }
  return {...first,move,readSecond};
}
