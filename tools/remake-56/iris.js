// A second drawing of transitions/iris, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the dark closes to a warm round spotlight where dust drifts and the rim twinkles, snaps shut into a
// glint, and pops open from a flash with a white-hot rim and sparks; the place, the beats, the warm ramp, the size; sixty-six
// frames, once.
// New: it is the iris of a lens. Thirteen curved leaves lie over one another; each swings on its own pivot, so the opening
// turns as it closes, and the edges of the leaves run out from it. It closes with weight: it goes a little too far, quivers,
// draws breath, and slams. While it is shut the edges go out; the light that is caught behind leaks along them before it opens.
// Hidden from frame 30 to frame 36. Outside the sixty-six frames there is nothing at all.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LAST=66,FX=320,FY=200,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,acos,atan2,PI}=Math,TAU=PI*2;
const WARM=ramp('#1c140c #3b2a18 #6e5233 #a8875a #d9bd8a #f3e2bd #fff7e8 #ffffff'),COVER=ramp('#0b0a10');
const LAMP=[(WARM[4]&255)*.44,(WARM[4]>>>8&255)*.35,5];
const LEAVES=13,STEP=TAU/LEAVES,RHO=394,REST=48,STOP=18.6,SNAP=27,SHUT=29.7,POP=36,WIDE=52.5;
// every cell as seen from the middle of the lens
const FAR=new Float32Array(W*H),WAY=new Float32Array(W*H);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){FAR[y*W+x]=hypot(x+.5-FX,y+.5-FY);WAY[y*W+x]=atan2(y+.5-FY,x+.5-FX)+TAU;}

const reach=t=>{
  if(t<STOP){const u=t/STOP;return REST+(RHO-REST)*(1-(u<.5?4*u**3:1-(2-2*u)**3/2));}
  if(t<SNAP){const g=t-STOP;return REST-8*exp(-g*.34)*sin(g*1.15)+9*smooth(23.4,26.6,t);}
  if(t<SHUT)return (REST+9)*(1-((t-SNAP)/(SHUT-SNAP))**2.4);
  if(t<=POP)return -9;
  return RHO*(1-(1-min(1,(t-POP)/(WIDE-POP)))**4);
};
const plan=keep(seed=>{
  const q=dice(seed,373);
  return {
    dust:Array.from({length:24},()=>{const a=q()*TAU,d=sqrt(q())*44;return {x:FX+cos(a)*d,y:FY+sin(a)*d+9,at:q.in(10,24),vx:q.in(-.4,.4),vy:q.in(.3,1),ph:q()*TAU,life:q.in(9,17),big:q()<.3};}),
    wink:Array.from({length:15},()=>({a:q()*TAU,at:q.in(15,26),life:q.in(5,10),s:q.in(3,6.5)})),
    slam:Array.from({length:26},(_,i)=>({a:i%LEAVES*STEP+q.in(-.05,.05),v:q.in(8,23),life:q.in(4,9)})),
    sparks:Array.from({length:86},()=>({a:q()*TAU,v:q.in(11,37),at:POP-.4+q()*1.2,life:q.in(7,17),fall:q.in(.05,.3),big:q()<.35})),
    shed:Array.from({length:40},()=>{const at=q.in(37.5,47);return {a:q()*TAU,at,r:reach(at),v:reach(at+.5)-reach(at-.5),life:q.in(6,13),s:q.in(1.5,4)};}),
  };
});

export function render(n,seed=1){
  const t=floor(n),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color;
  if(!(t>=0&&t<LAST))return out;
  const P=plan(seed),r=reach(t),c=RHO-r,black=COVER[0];
  const put=(x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&k>.03)over(ink,y*W+x,c,min(1,k));};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r*wide));i<=min(W-1,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(x,y,X,Y,k,shade)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=L;i++)put(mix(x,X,i/L),mix(y,Y,i/L),shade(i/L),k*(1-i/L*.6));};
  // a turning star of light: four long rays that taper, four short ones
  const glint=(x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
    shine(x,y,6+L*1.5,.8*k);
  };
  const turn=.6+1.7*(r/RHO)+(t>30&&t<=POP?-.05*smooth(31,35,t):0),hot=t>=POP?1-smooth(POP,WIDE+2,t):t<SNAP?.5+.25*smooth(12,STOP,t):.85;
  // how lit the edges of the leaves are, and how far out light leaks along them while it is shut
  const still=t<SHUT?.75:t<=POP?.75*(1-smooth(29.7,33,t)):.9*(1-smooth(POP+4,WIDE,t)),leak=t>30&&t<=POP?230*smooth(32,36.5,t)**2:0;

  // for every distance from the middle: how far round a leaf reaches there
  const M=ceil(FAR[W*H-1]+FAR[0])*4,half=new Float32Array(M),hc=new Float32Array(M),hs=new Float32Array(M);
  for(let i=0;i<M;i++){const d=i/4+.125,v=(RHO*RHO-d*d-c*c)/(2*d*max(c,.01));half[i]=v>=1?0:v<=-1?PI:acos(v);hc[i]=cos(half[i]);hs[i]=sin(half[i]);}
  const rw=10+6*(t>=POP?hot:0),glare=t>=POP?.42+.45*hot:.3+.2*hot,shut=t>=SHUT&&t<=POP;
  if(t<=WIDE+1)for(let o=0;o<ink.length;o++){
    const d=FAR[o];if(shut&&still<.03&&d>=leak){ink[o]=black;continue;}
    const i=min(M-1,floor(d*4)),a=half[i],w=WAY[o]+PI-turn;
    const m=(w/STEP-floor(w/STEP+.5))*STEP,deep=a===PI?99:sqrt(max(0,d*d+c*c+2*d*c*(1-m*m/2)))-RHO;
    if(deep<=0&&!shut){if(deep>-34&&r>2)glow[o]=glare*(1+deep/34)**2;continue;}
    // the leaf that lies on top here, how far the cell is from its edge, and from the edge of the one above it
    const k=floor((w+a)/STEP),e=w+a-k*STEP,near=b=>sqrt(max(0,d*d+c*c+2*d*c*(hc[i]*(1-b*b/2)+hs[i]*(b-b*b*b/6))))-RHO;
    const s=e<.5?near(e):99,over_=-near(e-STEP),face=.5+.5*cos(k*STEP+turn+PI-2.3);
    if(deep<rw&&!shut){
      // the rim: a bevel, bright where it is turned to the light
      const u=deep/rw,l=hot*(.55+.6*(.5-.5*cos(WAY[o]-.79)));
      ink[o]=u<.2?WARM[l>.5?7:l>.3?6:5]:u<.42?WARM[l>.4?6:5]:u<.66?WARM[l>.3?5:4]:u<.86?WARM[3]:WARM[2];
      if(u<.6)glow[o]=.7*l*(1-u/.6);continue;
    }
    const lit=max(still*(.45+.55*face),d<leak?1.1-d/leak:0),v=s<1.3?lit*6.4:s<2.8?lit*4:s<6?lit*2.6:over_<9&&a<PI?0:lit*(2.5-s*.024);
    ink[o]=v<.62?black:WARM[clamp(round(v)-1,0,7)];if(s<4&&leak&&d<leak)glow[o]=.5*(1-d/leak);
  }
  // the pool of light in the opening
  if(r>0&&r<170&&t<SHUT){const k=1-r/170;shine(FX,FY,r*1.25+12,.25+.45*k);}

  for(const p of P.dust){const g=t-p.at;if(g<0||g>=p.life||t>=SHUT)continue;const x=p.x+p.vx*g+sin(g*.3+p.ph)*2,y=p.y-p.vy*g,k=sin(g/p.life*PI);if(hypot(x-FX,y-FY)>r-3)continue;put(x,y,WARM[k>.4?7:5],k*1.4);if(p.big&&k>.45)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])put(x+i,y+j,WARM[5],.85);}
  for(const p of P.wink){const g=t-p.at;if(g<0||g>=p.life||t>=SHUT)continue;const k=sin(g/p.life*PI);glint(FX+cos(p.a)*(r+4),FY+sin(p.a)*(r+4),p.s*k*1.5,0,WARM[7],WARM[5],k);}
  // light runs once round the rim as it turns
  if(t>2&&t<SNAP){const a=-2.4+(t-2.4)/(SNAP-2.4)*TAU,x=FX+cos(a)*(r+4),y=FY+sin(a)*(r+4);if(x>4&&y>4&&x<W-4&&y<H-4)glint(x,y,15+5*sin(t*.4),t*.1,WARM[7],WARM[5]);}
  // it slams: the light goes into one point, and is squeezed out along the edges
  const g=t-SHUT;
  if(g>-2&&g<7){glint(FX,FY,32*(1-abs(g+.3)/7.4),g*.13,WARM[7],WARM[4]);for(const p of P.slam)if(g>0&&g<p.life){const f=w=>p.v*(1-exp(-w*.35))/.35,A=p.a+turn+g*.01;trail(FX+cos(A)*f(g),FY+sin(A)*f(g),FX+cos(A)*f(g-1),FY+sin(A)*f(g-1),1-g/p.life,u=>WARM[u<.4?6:4]);}}
  // and pops
  const p0=t-POP;
  if(p0>=0&&p0<8){glint(FX,FY,58*(1-p0/8)**1.4,.3-p0*.1,WARM[7],WARM[5]);shine(FX,FY,250,.95*(1-p0/8));}
  for(const p of P.sparks){const w=t-p.at;if(w<0||w>=p.life)continue;const f=v=>{const s=(1-exp(-v*.13))/.13;return [FX+cos(p.a)*p.v*s,FY+sin(p.a)*p.v*s+p.fall*v*v];},[x,y]=f(w),[X,Y]=f(max(0,w-1)),k=1-(w/p.life)**2;trail(x,y,X,Y,k,u=>WARM[u<.25?7:u<.6?5:3]);if(p.big)trail(x,y+1,X,Y+1,k,u=>WARM[u<.3?6:4]);}
  for(const p of P.shed){const w=t-p.at;if(w<0||w>=p.life)continue;const s=p.r+4+p.v*.4*(1-exp(-w*.2))/.2,k=1-w/p.life;glint(FX+cos(p.a)*s,FY+sin(p.a)*s,p.s*k*2,0,WARM[7],WARM[4],k);}
  for(let o=0;o<glow.length;o++){const v=min(1,glow[o]);if(v>.01)out.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return out;
}
