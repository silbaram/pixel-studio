// A second drawing of holy/halo, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a ring of gold light that floats over a head (which is not drawn), its near side thick and its
// far side thin, a glint that runs round it once, winks about it, fine dust that sifts down; the place, the size, the
// gold; sixty frames.
// New: the ring is a round bar with a body. Of its near side the outer face is seen, lit from above; of its far side the
// inner face, lit from below. The glint is a reflection that slides along the metal with a tail behind it, small as it goes
// round the back and full in front. The ring rises, sinks and tips a little, as if on a breath. The dust is leaf gold: each
// flake turns over as it falls, flashes when it lies flat, and slows down before it is gone.
import {clamp,dice,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=112,H=160,LOOP=60,CX=56,CY=48,RX=20,RY=6.2,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,sqrt,PI}=Math,TAU=PI*2;
const GOLD=ramp('#3b1d2a #5b2c2b #7a3a2c #9f4f2d #c4652e #da8337 #f0a040 #f8b94f #ffd25e #ffe17f #fff0a0 #fff6c0 #fffbe0 #ffffff'),gold=v=>GOLD[clamp(round(v),0,13)];
const wrap=(v,m)=>((v%m)+m)%m;

const plan=keep(seed=>{
  const q=dice(seed,61);
  return {
    // the flakes leave the ring in turn, one here, one there
    dust:Array.from({length:29},(_,i)=>({leaf:i<11,t0:(i*7%29+q.in(-.35,.35))/29*LOOP,life:i<11?q.in(36,54):q.in(28,46),g:(i*11%29+q.in(-.4,.4))/29*TAU,far:q.in(18,33),sway:q.in(1.6,3.4),at:q()*TAU,beat:q.in(.26,.44)*(q()<.5?-1:1),size:q.in(1.5,2.4)})),
    winks:Array.from({length:5},(_,i)=>({t0:i*12+q.in(0,7),life:q.in(9,15),g:(i*2%5+q.in(-.3,.3))/5*TAU,far:q.in(1.12,1.45),up:q.in(3,9),size:q.in(3.4,5.4)}))};
});

export function render(n,seed=5){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed),ph=TAU*t/LOOP,glow=new Float32Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2)over(f.color,y*W+x,c,a);};
  const shine=(x,y,r,power,tall=1)=>{
    for(let j=max(1,floor(y-r*tall));j<=min(H-2,ceil(y+r*tall));j++)for(let i=max(1,floor(x-r));i<=min(W-2,ceil(x+r));i++){const d=(i+.5-x)**2+((j+.5-y)/tall)**2;if(d<r*r){const k=1-sqrt(d)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const cross=(x,y,L,top)=>{for(const [a,b,m] of [[1,0,.7],[-1,0,.7],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m;i++)put(x+a*i,y+b*i,gold(top-6*i/L/m));if(L>4)for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(x+a,y+b,GOLD[9]);};
  const y0=CY-1.5*sin(ph),tip=.055*sin(ph+1.1),at=g=>[CX+cos(g)*RX,y0+sin(g)*RY+cos(g)*RX*tip],lead=PI/2+ph;

  const dust=near=>{
    for(const s of P.dust){
      if(sin(s.g)>=0!==near)continue;
      const age=wrap(t-s.t0,LOOP),u=age/s.life;if(u>=1)continue;
      const [x0,y1]=at(s.g),fall=1-(1-u)**1.6,x=x0+(CX-x0)*.1*u+s.sway*sin(u*5.2+s.at),y=y1+2.4+s.far*fall,face=abs(cos(s.at+age*s.beat)),k=smooth(0,.12,u)*(1-smooth(.62,1,u));
      if(k<.05)continue;
      if(!s.leaf){put(x,y,gold((near?8:6.6)+2.6*face-2.4*(1-k)),min(1,.3+k));continue;}
      // a flake: a narrow leaf that rocks, wide and bright when its face is turned to us, a thread when it is not
      const a=.62*sin(s.at*2+age*.13),c=cos(a),e=sin(a),L=s.size*(.55+.45*k),w=.5+.95*face*k,X=floor(x),Y=floor(y);
      for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const dx=X+i+.5-x,dy=Y+j+.5-y,d=abs(dx*c+dy*e)/L+abs(dy*c-dx*e)/w*.62;if(d<=1)put(X+i,Y+j,gold((face>.8?13:near?8.8:7.4)-3.4*d-(dy*c-dx*e>.2?1.6:0)-(1-k)*2),min(1,.35+k));}
      if(face>.8&&k>.5)shine(x,y,7,.34);
    }
  };

  // the bar: each cell is given to the nearest point of the ring; the far half first, then what falls behind, then the near half
  const half=near=>{
    const x0=floor(CX-RX-6),w=ceil(RX*2+12),h=26,top=floor(y0)-13,best=new Float32Array(w*h).fill(9),ang=new Float32Array(w*h),nx=new Float32Array(w*h),ny=new Float32Array(w*h);
    for(let k=0;k<150;k++){
      const g=(near?0:PI)+k/149*PI,[x,y]=at(g),r=1.72+.56*sin(g);
      for(let j=max(0,floor(y-r-3)-top);j<min(h,ceil(y+r+3)-top);j++)for(let i=max(0,floor(x-r-3)-x0);i<min(w,ceil(x+r+3)-x0);i++){
        const dx=x0+i+.5-x,dy=top+j+.5-y,d=hypot(dx,dy)-r,o=j*w+i;if(d<best[o]){best[o]=d;ang[o]=g;nx[o]=dx/r;ny[o]=dy/r;}
      }
    }
    for(let o=0;o<w*h;o++){
      const d=best[o];if(d>1.05)continue;
      const x=x0+o%w,y=top+floor(o/w),g=ang[o];
      if(d>0){put(x,y,GOLD[near?ny[o]<0?3:2:3]);continue;}
      const nz=sqrt(max(0,1-nx[o]**2-ny[o]**2)),l=near?-.4*nx[o]-.8*ny[o]+.42*nz:-.3*nx[o]+.72*ny[o]+.2*nz;
      // the reflection: a bright head, a long tail behind it, and its faint second on the other side of the ring
      const back=wrap(lead-g+.2,TAU),second=wrap(lead-g+PI+.2,TAU),run=(back<.2?back/.2:exp(-(back-.2)/.5))+.4*(second<.2?second/.2:exp(-(second-.2)/.34)),band=.55+.45*max(0,l);
      put(x,y,gold((near?6.7:5)+(near?2.5:1.9)*l+max(0,sin(3*g-2*ph)-.35)*1.4+run*(near?5.6:4.8)*band));
    }
  };
  half(false);dust(false);half(true);dust(true);

  // where the reflection stands it throws a small star, largest in front
  const [gx,gy]=at(lead),front=.5+.5*sin(lead);
  cross(gx,gy-(sin(lead)>0?1:0),2+4*front**1.5,13);
  for(const s of P.winks){
    const k=wrap(t-s.t0,LOOP)/s.life;if(k>=1)continue;const L=s.size*sin(PI*k);if(L<1)continue;
    const x=CX+cos(s.g)*RX*s.far,y=CY-4-abs(sin(s.g))*RY-s.up;cross(x,y,L,12.5);shine(x,y,9,.34*sin(PI*k));
  }

  // the light: round the ring, under it towards the head, and with the reflection
  shine(CX,y0,42,.62);shine(CX,y0+14,18,.5,1.25);shine(gx,gy,19,.4+.5*front);
  for(let k=0;k<26;k++){const [x,y]=at(k/26*TAU);shine(x,y,10,.72);}
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&!f.color[o]&&min(.92,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(48*v)|round(19*v)<<8|round(v)<<16;
  }
  return f;
}
