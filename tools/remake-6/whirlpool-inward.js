// Oblique view of a whirlpool, 90 frames at 30 Hz. The surface is drawn
// back-to-front across a descending funnel, not spun as a flat sprite.
// The approved flow follows the same inward spiral for the whitecaps and foam.
// The sheet bends over without a rim and two arms wind down it into the dark.
import {clamp, dice, glow, grain, smooth} from '../remake-1/relief-forge.js';
import {dot, ramp} from '../remake-2/quiet-ink.js';

const {sin,cos,abs,sqrt,PI,floor,ceil,max,min}=Math, TAU=2*PI;
const water=ramp('#061127 #0a1b38 #0c2850 #123767 #174986 #1b609e #217bbd #3399d4 #53b9e7 #88d9f6 #c1efff #ebfcff #ffffff');
const foam=ramp('#25679f #388cc1 #45a9e3 #70cdf4 #b1ebff #e2f9ff #ffffff');
const X=128,Y=82,rx=115,sy=.565;
const fract=a=>a-floor(a);

// The crest leads the trough. Arms twist more tightly at the mouth.
// Positive phase carries water anticlockwise and inward.
function roll(a,r,t,k){
  return a+t-2.13*Math.log(.19+r)+.086*sin(3*a+2*t+5*r+k)+.044*cos(7*a+4*t-9*r);
}
// How far the sheet has bent over, 0 on the open water and 1 at the bottom.
// It starts early on the far side, late on the near one, and has no edge.
function bend(r,a){
  const near=smooth(-.75,.85,sin(a)),from=.385-.145*near;
  return clamp((from-r)/(from-.045));
}
const sink=q=>36*q**2.15;
function surface(f,t,k){
  for(let x=-119;x<=119;x++){
    let previous=-1;
    for(let v=-119;v<=120;v++){
      const r=sqrt(x*x+v*v)/rx;
      if(r>1.04)continue;
      const a=Math.atan2(v,x);
      const q=bend(r,a),near=smooth(-.1,.7,sin(a));
      // The deeper the water, the faster it has turned.
      const u=roll(a,r,t,k)+1.5*q**1.6;
      const rough=grain(22*cos(u)+k,22*sin(u)+r*25);
      const outer=.94+.033*cos(a*4+2*t)+.038*sin(3*u+k)+.017*sin(11*u-t)+.018*rough;
      if(r>outer)continue;
      const s=fract((5*u+.48*sin(2*u-k)+.56*cos(9*r+t)+.14*rough)/TAU);
      const peak=smooth(.23,.835,s)*(1-smooth(.835,1,s));
      const rip=sin(13*u-6*r+t+.72*sin(3*u+k)),rip2=cos(26*u+t*2+12*r);
      const breaking=smooth(.23,.37,r)*(1-smooth(.72,.99,r));
      const crest=peak*breaking;
      // The near side keeps its low swell; behind it the wall drops from sight.
      const lip=near*(1-smooth(0,.094,abs(r-.215)));
      const h=crest*(6+rough*2)+breaking*rip*1.12+lip*2.7-sink(q);
      const y=floor(Y+v*sy-h);
      const side=max(0,-cos(a+.73)),angle=.55+.45*cos(2*a+.53);
      const grainy=grain(10*cos(u)-r*12,10*sin(u)+k);
      let l=2.2+side*.7+angle*.55+breaking*(.6+2.38*peak+.71*rip+.47*rip2)+
        grainy*1.24+rough*.73+lip*1.55;
      if(s<.14)l-=1.5*breaking;
      if(s>.68&&s<.89)l+=(2.1*side+rough*1.75)*breaking;
      if(rip2>.88&&rip>.02)l+=1.43*breaking;
      if(q>0){
        // Two of the five arms go on inward; the others thin out on the bend.
        const arm=smooth(.2,.85,.5+.5*cos(2*u+k)),q2=clamp(q+.075*sin(2*u+k-.9)+.05*sin(5*u)+.07*(grainy-.5));
        const seen=1-smooth(.1,.95,q2),thread=smooth(.45,.95,rip)*(.35+.65*arm);
        l=l*seen+(1-breaking)*seen**.7*(4.3*arm*peak+1.5*thread-.5);
      }
      const col=water[floor(clamp(l,0,11))];
      const alpha=r<.56?1:clamp((outer-r)*4.75+.03*rough);
      const rgba=(col&0xffffff)|(Math.round(alpha*255)<<24);
      const lo=previous>=0&&y>previous?previous+1:y;
      for(let py=lo;py<=y;py++){
        const at=py*f.w+X+x;
        // Replace the previous sample along this ray, even on the
        // transparent fringe. Repeated overdraw would leave stripes.
        f.color[at]=rgba;
      }
      previous=y;
    }
  }
}

// Laid in broken runs. Different arms open and close out of phase.
// A thin blue face under each whitecap keeps it visible over pale water.
function breakers(f,t,k,R){
  for(let i=0;i<30;i++){
    const arm=i%5,band=floor(i/5);
    const start=R.in(.29,.73),end=min(.975,start+R.in(.16,.34));
    const drift=R.in(0,TAU),weight=R.in(.5,1.4);
    const ridge=(arm*TAU+4.85)/5+(.126*band-.24)+.08*sin(t+drift);
    const power=(band===2||band===1?1:.6)*(.75+.25*sin(drift+2*t));
    for(let j=0;j<=112;j++){
      const u=j/112,r=start+(end-start)*u;
      const a=ridge-t+2.13*Math.log(.19+r)+.055*sin(15*r+2*t+drift)+.023*sin(33*r+drift);
      const cell=grain(r*36+drift,cos(t)*1.5+k+sin(t+drift));
      const intensity=power*sin(PI*u)**.55*(.34+cell);
      if(intensity<.32)continue;
      const q0=bend(r,a);if(q0>.12&&sin(a)>.1)continue;
      const x=X+rx*r*cos(a),y=Y+sy*rx*r*sin(a)-3.5*power+sink(q0);
      const height=weight*intensity*3;
      dot(f,x,y+1,foam[0],intensity*.69);
      for(let q=0;q<height;q++){
        const tone=clamp((j%11===0 ? .62 : 0)+intensity*4.8+q*.8,1,6);
        dot(f,x+.25*q*cos(a),y-q,foam[floor(tone)],min(1,intensity*1.34));
      }
    }
  }
}

function flecks(f,t,ph,R,k){
  for(let i=0;i<132;i++){
    const u=fract(ph*(i%4?1:2)+R()),birth=R()*TAU,span=R.in(.56,.83),d=R.in(.9,1.28);
    const r=.20+span*(1-u**1.4);
    // The droplets follow the five curling ridges. The tail follows
    // the preceding part of the path and sinks last.
    const ridge=((i%5)*TAU+4.85)/5+.19*sin(birth)+.18*(d-1);
    const base=ridge-t+2.13*Math.log(.19+r);
    let theta=base;
    for(let h=0;h<2;h++){
      theta=base-.086*sin(3*theta+2*t+5*r+k)-.044*cos(7*theta+4*t-9*r)-1.5*bend(r,theta)**1.6;
    }
    const q=bend(r,theta),down=sink(q);
    // Behind the near lip a drop is out of sight; on the far wall it dims.
    const opacity=smooth(0,.12,u)*(1-smooth(.81,1,u))*(q>0?1-smooth(.1,.75,q+.5*q*smooth(0,.5,sin(theta))):1);
    const x=X+rx*r*cos(theta),y=Y+sy*rx*r*sin(theta)-3.2+down;
    const z=R.in(0,1),trail=2+floor(z*9);
    for(let j=0;j<trail;j++){
      const s=j/trail,a=theta+j*.012,rr=r+j*.0025;
      dot(f,X+rx*rr*cos(a),Y+sy*rx*rr*sin(a)-3.2+down,foam[6-floor(3*s)],opacity*(1-.82*s));
    }
    if(z>.87){
      // A packet leaves the crest along its tangent, arcs and lands.
      const p=fract(u*4),lift=4*p*(1-p)*(4+7*z);
      const a=theta-.11*p,xx=X+(r*rx+3*p)*cos(a),yy=Y+(r*rx+3*p)*sy*sin(a)-lift-3+down;
      const strength=opacity*sin(p*PI);
      dot(f,xx,yy,foam[6],strength);dot(f,xx,yy+1,foam[3],strength);
      dot(f,xx-1,yy,foam[4],strength);
      if(z>.95)glow(f,xx,yy,6,[96,181,255],strength*.45);
    }
    if(i%3===0&&opacity>.14){
      // Secondary foam beads trail the larger crest, crowding at the lip.
      for(let j=1;j<=5;j++){
        const b=theta+.04*j,c=r+.025*cos(2*j+birth);
        dot(f,X+rx*c*cos(b),Y+sy*rx*c*sin(b)-4+2*sin(j*birth)+down,foam[4+j%3],opacity*.88);
      }
    }
    if(z<.1){
      const strength=opacity*max(0,cos(6*t+birth))**5;
      if(strength>.01){
        for(let b=1;b<=3;b++)for(const s of [-1,1]){
          dot(f,x+s*b,y,foam[6],strength*(1-b/4));
          dot(f,x,y+s*b,foam[6],strength*(1-b/4));
        }
        glow(f,x,y,10,[124,194,255],strength*.63);
      }
    }
  }
}

export function render(n,seed=5){
  const w=256,h=168,ph=((floor(n)%90+90)%90)/90,t=ph*TAU;
  const f={w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)};
  const R=dice(seed,34),k=R.in(0,8);
  surface(f,t,k);
  breakers(f,t,k,R);
  flecks(f,t,ph,R,k);
  for(let i=0;i<9;i++){
    const a=i*TAU/9-t;
    glow(f,X+cos(a)*63,Y+sin(a)*36,49,[22,120,220],.18+.09*cos(3*a+t),.57);
  }
  return f;
}
