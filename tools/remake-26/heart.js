// A second drawing of pickups/heart-pickup, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the plump glossy heart and its measures, its reds, the two beats of a loop of 36 frames (a big
// one at frame 2, a smaller one at frame 9), the ring that the big beat throws off, the glint on the shoulder after each,
// four tiny hearts that rise at the places and moments the seed gives them, the shadow that spreads with the beat.
// New: the heart is a solid whose every cell is found on its surface, so that both lobes, the cleft and the point are
// round. It draws itself together before a beat, bursts wide and springs back, and the beat runs down through it, the
// lobes first and the point after. The ring leaves with the outline of the heart and grows round; the small beat sends
// a smaller, thinner one after it. The tiny hearts are shot up by the beat, slow down, and go out as an empty outline.
import {clamp,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=112,H=120,OX=56,OY=104,T=36,{sin,cos,floor,round,min,max,abs,hypot,imul,atan2,exp,cbrt,PI}=Math,TAU=PI*2;
const RED=ramp('#1a0408 #320710 #4a0a14 #6a0e1b #8a1222 #ad1b2c #d02436 #e83746 #ff4a56 #ff6a72 #ff8a8e #ffadad #ffd0cc #ffe8e6 #ffffff'),[INK,SHADE]=ramp('#12060c #0b0814');
const wrap=(t,n=T)=>((t%n)+n)%n,pick=v=>RED[clamp(round(v),0,14)],unit=(x,y,z)=>{const l=hypot(x,y,z);return [x/l,y/l,z/l];};
// The dice of the original, so that the tiny hearts come where and when they came there.
const hash=(...ns)=>{let h=0x9e3779b9;for(const n of ns){h=imul(h^(n|0),0x85ebca6b);h^=h>>>13;h=imul(h,0xc2b2ae35);h^=h>>>16;}return h>>>0;};
const dice=(...ns)=>{let s=hash(...ns)||1;return ()=>{let t=s=s+0x6d2b79f5>>>0;t=imul(t^t>>>15,t|1);t^=t+imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};};

// A beat `u` of a loop after its moment: it draws together, bursts wide, springs back and rings out.
const LUB=.05,DUB=.245;
const beat=u=>{u=wrap(u+.09,1)-.09;if(u<-.035)return -.3*smooth(-.09,-.035,u);if(u<.004)return mix(-.3,1,smooth(-.035,.004,u));return exp(-(u-.004)*11.5)*cos((u-.004)*31)*(1-smooth(.28,.42,u));};
const pulse=ph=>beat(ph-LUB)+.5*beat(ph-DUB);

// The solid: inside where this is below 0. X to the right, Y up, Z to the eye; about 1 from the middle to the edge.
const solid=(x,y,z)=>x*x+y*y+2*z*z-1-cbrt(x*x+.11*z*z)*y;
// How far its outline is from the middle in a direction.
const RIM=Array.from({length:96},(_,i)=>{const a=i/96*TAU,x=cos(a),y=sin(a);let p=0,q=1.6;for(let k=0;k<24;k++){const m=(p+q)/2;if(solid(x*m,y*m,0)<0)p=m;else q=m;}return p;});
const rim=a=>{const v=wrap(a/TAU*96,96),i=floor(v);return mix(RIM[i],RIM[(i+1)%96],v-i);};

const L=unit(-.55,.62,.56),HALF=unit(L[0],L[1],L[2]+1),S=14.4/1.14,DROP=.12;
function heart(f,cx,cy,ph){
  const N=23,on=new Uint8Array((2*N+1)**2),put=[],all=max(0,pulse(ph));
  for(let j=-N;j<N;j++)for(let i=-N;i<N;i++){
    // the beat reaches the point a little later than the lobes
    const b=pulse(ph-.022*(j+12)/24),wide=S*(1+.19*b),tall=S*(1-.1*b),x=(i+.5)/wide,y=DROP-(j+.5)/tall;
    if(solid(x,y,0)>=0)continue;
    let z=.84;while(z>0&&solid(x,y,z)>=0)z-=.06;let p=max(0,z),q=p+.06;for(let k=0;k<6;k++){const m=(p+q)/2;if(solid(x,y,m)<0)p=m;else q=m;}z=p;
    const e=.02,n=unit(solid(x+e,y,z)-solid(x-e,y,z),solid(x,y+e,z)-solid(x,y-e,z),solid(x,y,z+e)-solid(x,y,z-e));
    const lam=max(0,n[0]*L[0]+n[1]*L[1]+n[2]*L[2]),shine=max(0,n[0]*HALF[0]+n[1]*HALF[1]+n[2]*HALF[2]),low=max(0,n[0]*.62-n[1]*.6+n[2]*.1);
    // flesh lit from the top left, a small hard shine, and a little light from below along the dark side
    let c=3.3+6.6*lam**1.1+3.8*shine**22+3.4*shine**90+2.4*low**3;
    // the blood rises with the beat, and a wave of light runs over the swell from the middle out
    const r=hypot(x,y),u=wrap(ph-LUB,1),v=wrap(ph-DUB,1);c+=.9*all+(u<.2?2.4*(1-u/.2)*exp(-(((r-.15-u*7)/.2)**2)):0)+(v<.16?1.3*(1-v/.16)*exp(-(((r-.15-v*7)/.2)**2)):0);
    put.push(i,j,c);on[(j+N)*(2*N+1)+i+N]=1;
  }
  const has=(i,j)=>i>=-N&&j>=-N&&i<=N&&j<=N&&on[(j+N)*(2*N+1)+i+N];
  for(let j=-N;j<=N;j++)for(let i=-N;i<=N;i++)if(!has(i,j)&&(has(i-1,j)||has(i+1,j)||has(i,j-1)||has(i,j+1)))dot(f,cx+i,cy+j,INK);
  for(let k=0;k<put.length;k+=3)dot(f,cx+put[k],cy+put[k+1],pick(clamp(put[k+2],2,14)));
}

// The tiny hearts, drawn by hand in three sizes: each cell knows whether it is on the edge.
const TINY=['.#.#. ##### .###. ..#..','.##.##. ####### ####### .#####. ..###.. ...#...','.###.###. ######### ######### ######### .#######. ..#####.. ...###... ....#....'].map(m=>{const rows=m.split(' '),at=(i,j)=>rows[j]?.[i]==='#';return rows.flatMap((row,j)=>[...row].map((v,i)=>v==='#'&&[i-(row.length-1)/2,j-(rows.length-1)/2,!at(i-1,j)||!at(i+1,j)||!at(i,j-1)||!at(i,j+1)]).filter(Boolean));});
// `k` is how much of its life is gone: full, then only the outline, and that breaks up.
function small(f,x,y,size,k){
  for(const [i,j,edge] of TINY[size]){
    const lit=-i-j*1.1;if(!edge&&k>.64)continue;if(k>.82&&(round(i*3+j*5)+40)%4<(k-.82)*21)continue;
    dot(f,round(x)+i,round(y)+j,RED[edge?(lit>1?8:lit<-3?5:6):lit>size*1.1?13:lit>-1?10:8]);
  }
}
// A ring thrown off by a beat: it leaves as the outline of the heart and grows round, thins and falls into three arcs.
function ring(f,cx,cy,k,from,to,power){
  const R=mix(from,to,1-(1-k)**3),bend=smooth(0,.55,k),N=floor(to*1.25)+3,thick=(2.1*(1-k)+.7)*power;
  for(let j=-N;j<=N;j++)for(let i=-N;i<=N;i++){
    const a=atan2(-j-.5,i+.5),d=hypot(i+.5,j+.5),want=mix(rim(a)*R*.94,R,bend),off=abs(d-want);if(off>4)continue;
    const whole=.5+.5*cos(a*3+PI/2+k*1.2)>k*1.15-.25,x=cx+i,y=cy+j;
    if(off<thick/2&&whole&&y<OY-4)dot(f,x,y,pick(mix(11.5,7.5,k)));
    const q=(1-off/4)**2*.5*power*(1-k)*(whole?1:.3),o=y*W+x;if(x>1&&y>1&&x<W-2&&y<H-2&&!(f.color[o]>>>24))f.light[o]=min(255,(f.light[o]&255)+round(150*q))|(f.light[o]&0xffff00);
  }
}

function glint(f,x,y,n,tip){
  x=floor(x);y=floor(y);
  for(let d=n;d>0;d--)for(const [i,j] of [[d,0],[-d,0],[0,d],[0,-d]])dot(f,x+i,y+j,RED[d>n*.6?tip:13]);
  if(n>2)for(const [i,j] of [[1,1],[-1,1],[1,-1],[-1,-1]])dot(f,x+i,y+j,RED[12]);
  if(n>0)dot(f,x,y,RED[14]);
}
// Red light, with next to no green or blue: it tints a pale ground and does not bleach it.
function gleam(f,x,y,rx,ry,[a,b,c],k,air,solid){
  for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i,q=(1-d*d)**2.2*k*mix(air,solid,(f.color[o]>>>24)/255)*min(1,min(i,W-1-i,j,H-1-j)/10),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;
  }
}

// The four tiny hearts of one seed: when they are born and how they go.
const flock=keep(seed=>[0,1,2,3].map(i=>{const born=dice(seed,i,911)()*T,r=dice(seed,i),to=(a,b)=>a+(b-a)*r();return {born,side:i%2?1:-1,x:to(2,5)*2,go:to(9,15)*2,sway:to(0,TAU),up:to(14,19)*2};}));

export function render(n,seed=4){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)),ph=t/T,b=pulse(ph),cy=OY-round(36+2.4*sin(ph*TAU)),wide=16+3.4*b;
  for(let j=-3;j<=3;j++)for(let i=-24;i<=24;i++){const d=hypot((i+.5)/wide,j/2.8);if(d<1)dot(f,OX+i,OY+j,SHADE,(d<.62?1:.55)*.72);}
  const u=wrap(ph-LUB,1),v=wrap(ph-DUB,1);
  // the tiny hearts, behind the big one: shot up fast, then they hang and sway
  for(const h of flock(seed)){
    const age=wrap(t-h.born),life=28.5;if(age>=life)continue;const k=age/life,rise=(1-exp(-3.2*k))/(1-exp(-3.2)),s=age/30;
    const x=OX+h.side*(h.x+h.go*.95*mix(k,rise,.6))+sin(s*7+h.sway)*3*smooth(0,.4,k),y=cy-8-h.up*.95*rise;
    const size=age<1.6?0:age<3||k>.5?1:2;
    gleam(f,x,y,9,9,[180,8,26],.3*(1-k),.7,.1);small(f,x,y,size,k);
  }
  gleam(f,OX,cy,44+10*max(0,b),44+10*max(0,b),[196,6,24],.3+.2*max(0,b),.62,0);
  if(v<.25)ring(f,OX,cy,v/.25,17,25,.64);
  if(u<.31)ring(f,OX,cy,u/.31,16,35,1);
  heart(f,OX,cy,ph);
  // the glint on its shoulder after each beat
  const g=wrap(ph-.12,.5);
  if(g<.12){const k=sin(g/.12*PI),n=round(5*k);if(n>1)glint(f,OX-7,cy-8,n,12);gleam(f,OX-7,cy-8,14,14,[220,30,50],.35*k,.4,.2);}
  return f;
}
