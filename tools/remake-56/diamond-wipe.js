// A second drawing of transitions/diamond-wipe, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a slanting wave of faceted diamonds grows across the screen, bright at the rims, cools to black as
// they lock, then they rise as gems again and shrink away with glints; the lattice, the beats, the violets; sixty frames, once.
// New: every one is a cut stone with a flat table and four sloping sides, and it is thrown in turning on its upright axis:
// it is a sliver, it flashes when a side faces the light, it goes a little too far, rocks, and drops into its place. The wave
// lifts them, so they throw a shade on the picture while they are loose. Leaving, a stone is first pressed out of the black,
// then spins off and is gone edge-on.
// Hidden from frame 22 to frame 36. Outside the sixty frames there is nothing at all.
import {clamp,dice,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LAST=60,{sin,cos,floor,ceil,round,min,max,abs,sqrt,exp,PI}=Math,TAU=PI*2;
const GEM=ramp('#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff'),COVER=ramp('#0b0a10');
const LAMP=[(GEM[4]&255)*.6,(GEM[4]>>>8&255)*.22,(GEM[4]>>>16&255)*.55];
const PITCH=64,FULL=34,GROW=7.4,GO=9.5;

const plan=keep(seed=>{
  const q=dice(seed,383),stones=[];
  for(let j=-1;j<=ceil(H/32)+1;j++)for(let i=-1;i<=ceil(W/PITCH)+1;i++){
    const x=i*PITCH+(j&1?32:0),y=j*32;if(x+FULL<0||y+FULL<0||x-FULL>W||y-FULL>H)continue;
    const u=clamp((x+.45*y)/(W+.45*H)),way=q()<.85?1:-1;
    stones.push({x,y,at:.6+14.6*clamp(u+q.in(-.04,.04)),go:31.6+15*clamp(u+q.in(-.04,.04)),way,rock:q.in(.2,.34),glint:q()<.32,ph:q()*TAU,far:q.in(2.5,3.6)});
  }
  return {stones};
});

export function render(n,seed=1){
  const t=floor(n),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color;
  if(!(t>=0&&t<LAST))return out;
  const P=plan(seed),black=COVER[0];
  const put=(x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&k>.03)over(ink,y*W+x,c,min(1,k));};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r*wide));i<=min(W-1,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const row=(y,a,b,c)=>{a=max(0,ceil(a-.5));b=min(W,ceil(b-.5));if(y>=0&&y<H&&b>a)ink.fill(c,y*W+a,y*W+b);};
  // a turning star of light: four long rays that taper, four short ones
  const glint=(x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
    shine(x,y,6+L*1.5,.8*k);
  };
  const loose=[],glints=[];
  for(const p of P.stones){
    const a=(t-p.at)/GROW,b=(t-p.go)/GO;if(a<=0||b>=1)continue;
    if(b<=0&&a>1.75){for(let y=max(0,floor(p.y-FULL));y<min(H,p.y+FULL);y++){const w=FULL-abs(y+.5-p.y);row(y,p.x-w,p.x+w,black);}continue;}
    // growing: too large, then right; turning: too far, then back. Leaving: pressed out, then away
    const v=min(1,a)-1,size=b>0?FULL*(b<.3?1+.1*sin(b/.3*PI):1-((b-.3)/.7)**2.2):FULL*max(.02,1+3.1*v**3+2.1*v*v);
    const way=p.way*(b>0?b<.3?-.34*sin(b/.3*PI*.5):-.34+(p.far+.34)*((b-.3)/.7)**1.6:-p.far*(1-min(1,a))**1.7+p.rock*sin(a*8.5)*exp(-a*2.3));
    const heat=b>0?smooth(-.02,.22,b):1-smooth(.75,1.75,a);
    loose.push({p,a,b,size,way,heat,lift:b>0?smooth(.1,.8,b):1-min(1,a)});
  }
  // the shade of what is not yet in its place
  for(const {p,size,way,lift} of loose){
    if(lift<.06||size<5)continue;const c=max(.05,abs(cos(way))),X=p.x+5+13*lift,Y=p.y+7+17*lift;
    for(let y=max(0,floor(Y-size));y<min(H,Y+size);y++){const w=(size-abs(y+.5-Y))*c;for(let x=max(0,ceil(X-w));x<min(W,X+w);x++){const o=y*W+x;if(!ink[o])ink[o]=(black&0xffffff|round(150-80*lift)<<24)>>>0;}}
  }
  for(const {p,a,b,size,way,heat} of loose){
    const c=cos(way),s=sin(way),cw=max(.035,abs(c)),face=c<0?-1:1;
    // the light on the table and on the four sides, for the way the stone is turned now
    const toward=(x,y,z)=>{const X=(x*c+z*s)*face,Z=(z*c-x*s)*face;return max(0,-.52*X-.6*y+.61*Z);};
    const flat=toward(0,0,1),side=[toward(-.55,-.5,.67),toward(.55,-.5,.67),toward(-.55,.5,.67),toward(.55,.5,.67)],shows=l=>l>.93?7:.6+4.7*l*l;
    for(let y=max(0,floor(p.y-size));y<min(H,p.y+size);y++){
      const dy=y+.5-p.y,w=(size-abs(dy))*cw;
      for(let x=max(0,ceil(p.x-w-.5));x<min(W,p.x+w-.5);x++){
        const X=(x+.5-p.x)/cw,e=size-abs(X)-abs(dy),d=size-e,o=y*W+x,k=(dy<0?0:2)+(X*face<0?0:1),l=side[k],inner=size*.46;let v;
        if(e*min(1,cw*1.6)<1.7)v=2.6+5*l;
        else if(d<inner)v=d>inner-1.6?3.4+4*flat:shows(flat)-(dy>X*.4?.5:0);
        else if(abs(X)*cw<1||abs(dy)<1)v=2.4+3.4*l;
        else v=shows(l)*(.82+.3*(d-inner)/size);
        v=v*heat+(1-heat)*(e<1.7?1.6*heat:0)-(1-heat)*.6;
        ink[o]=v<.55?black:GEM[clamp(round(v),0,7)];
      }
    }
    if(heat>.1)shine(p.x,p.y,size*cw+20,.42*heat*(.4+flat*.6));
    // a star where a point drops into its place, and another where the stone is gone
    if(p.glint&&a>.55&&a<1.7&&b<=0)glints.push([p.x,p.y-size,20*sin((a-.55)/1.15*PI)**.7,p.ph+a*1.5]);
    if(p.glint&&b>.62)glints.push([p.x,p.y,19*sin((b-.62)/.38*PI)**.7,p.ph+b*2]);
  }
  for(const [x,y,l,a] of glints)glint(x,y,l,a,GEM[7],GEM[5]);
  for(let o=0;o<glow.length;o++){const v=min(1,glow[o]);if(v>.01)out.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return out;
}
