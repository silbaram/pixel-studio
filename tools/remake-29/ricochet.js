// A second drawing of impacts/ricochet, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the tracer that comes in at the same slant and speed, touches the floor at the same point in
// the third frame and leaves at the same flatter angle, a star that leans the way it goes, a gouge that glows and
// cools to soot, sparks along the floor, violet grit; white, gold, orange and red; 33 frames, nothing outside of them.
// New: it is one path. The round comes down a line, drags along the floor for the length of its gouge and leaves from
// the end of it; its tail is bent at the floor, and what it has heated in the air hangs there for a few frames, so that
// both legs can be read. It leaves tumbling. The gouge is cut: a groove with a raised lip and scratches ahead of it,
// that goes from white to red to black from its thin end on. Nothing sprays: sparks and grit keep low and go one way.
import {clamp,dice,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=464,H=168,OX=128,OY=120,LAST=33,IN=.32,OUT=-.21,HIT=1.5,SPEED=1520/30,DRAG=20,BURNT=288,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,imul,PI}=Math,TAU=PI*2;
const FIRE=ramp('#2c0d10 #4a1712 #8a1d18 #c9281f #e23c1d #f2561d #ff8a2a #ffb545 #ffe26b #fff3a6 #ffffff'),fire=v=>FIRE[clamp(round(v),0,10)];
const STONE=ramp('#15101d #231c33 #362d4c #4a4066 #5b5079 #766b93 #968cae #bcb4cb'),SOOT=ramp('#0d0a12')[0];
// the dice of the original, so that a seed keeps its star
const rolls=seed=>{let s=seed>>>0||1;return (a,b)=>{let t=s=s+0x6d2b79f5>>>0;t=imul(t^t>>>15,t|1);t^=t+imul(t^t>>>7,t|61);return a+(b-a)*((t^t>>>14)>>>0)/4294967296;};};

const plan=keep(seed=>{
  const R=rolls(seed),q=dice(seed,9);
  const star=Array.from({length:9},(_,i)=>{
    const a=OUT+i/9*TAU+R(-.18,.18),c=cos(a-OUT);let L=R(6,9)*(1+2.6*max(0,c)**3+.6*max(0,-c)**3);const w=R(1.4,1.9);
    if(sin(a)>.2)L*=.3;if(abs(sin(a-OUT))>.6)L*=.65;return {a,L:L*2.3,w:w*2.4};
  });
  // sparks that skim the floor in one or two flat skips, and a few that go up with the round
  const sparks=Array.from({length:20},(_,i)=>{const low=i<13;return {low,a:low?0:OUT+q.in(-.34,.1),far:low?q.in(70,214):q.in(70,170),hold:q.in(.2,.32),t0:q.in(0,.8),life:low?q.in(6,13):q.in(4.5,9),hop:q.in(6,17),skip:q.in(42,86),x:q.in(4,22)};});
  const grit=Array.from({length:7},(_,i)=>{const a=-q.in(.3,.95),v=q.in(3.6,7.4);return {vx:cos(a)*v,vy:sin(a)*v,size:i<3?q.in(4.6,6.2):q.in(2.6,3.8),x:q.in(0,18),at:q()*6.28,spin:q.in(.3,.7),life:q.in(17,26),cut:[[1,q.in(-.2,.1)],[q.in(-.1,.35),q.in(.4,.62)],[q.in(-.95,-.6),q.in(.1,.4)],[q.in(-.6,-.1),-q.in(.3,.55)]]};});
  // a skirt of dust, thrown forward off the gouge
  const dust=Array.from({length:7},(_,i)=>({x:q.in(2,24),far:q.in(16,62),up:q.in(2,13),size:q.in(5,10),t0:q.in(0,1.4),life:q.in(7,13),u:q()*256,v:q()*256}));
  const lines=Array.from({length:4},(_,i)=>({y:[-1,1,2,0][i],from:q.in(12,20),to:DRAG+q.in(7,26)}));
  return {star,sparks,grit,dust,lines,u:q()*256};
});
// The path of the round: `s` is how far it has come since it touched the floor.
const way=s=>s<0?[OX+cos(IN)*s,OY-2+sin(IN)*s]:s<DRAG?[OX+s,OY-2]:[OX+DRAG+cos(OUT)*(s-DRAG),OY-2+sin(OUT)*(s-DRAG)];

export function render(n,seed=8){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const {star,sparks,grit,dust,lines,u:grains}=plan(seed),Y=OY-2,heat=new Float32Array(W*H),age=t-HIT,gone=age*SPEED;
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const hot=(x,y,v)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&v>heat[y*W+x])heat[y*W+x]=v;};
  // painted warmth, so that a pale ground turns orange, not white
  const warm=(x,y,rx,ry,k)=>{for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const q=(1-d*d)**2*k*smooth(0,12,min(i,W-1-i,j,H-1-j));put(i,j,FIRE[6],q);
    const o=j*W+i,l=f.light[o];f.light[o]=min(255,(l&255)+round(80*q))|min(255,(l>>>8&255)+round(27*q))<<8;
  }};
  if(age>=0){const k=[.46,.34,.2,.11,.06,.03][floor(age)]??0;if(k)warm(OX+18+age*5,Y-3,72,42,k);}

  // the gouge: it opens under the round; its thin end cools first, and the soot is gone at the very end
  if(age>=0){
    const open=min(1,(age+.4)/1),fade=1-smooth(LAST-10,LAST-1.5,t);
    for(let i=-6;i<=DRAG+6;i++){
      const q=(i+6)/(DRAG+12);if(q>open+.02)break;
      const half=(2.6*sin(min(1,q*1.25)*PI*.5)*smooth(1.02,.72,q)+.5)*(.85+.3*grain(i*9+grains,3)),x=OX+i,mid=OY+.4+.6*grain(i*5,grains);
      for(let j=-3;j<=4;j++){
        const d=(j+.5-(mid-OY))/half;if(d<-1.9||d>1.7)continue;
        const cool=10.6-age*(.3+.17*(1-q)+.1*abs(d))-1.8*d*d+(grain(i*11+7,j*23+grains)-.5)*2.2;
        // the lip that was pushed up on the far side catches the light; the groove itself glows, then is black
        if(d<-1||d>1){put(x,OY+j,d<0?STONE[age<3?6:5]:STONE[1],fade*(d<0?.95:.7));continue;}
        if(cool>2.6)put(x,OY+j,fire(cool),fade);else put(x,OY+j,d>.35?STONE[2]:SOOT,fade*.92);
      }
    }
    for(const l of lines)for(let i=floor(l.from);i<l.to*min(1,(age+.5)/1.5);i++){const q=(i-l.from)/(l.to-l.from),v=9.4-age*.62-3.4*q;if(grain(i*13,l.y*40+grains)<q*.55)continue;put(OX+i,OY+l.y,v>2.4?fire(v):STONE[1],fade*(v>2.4?1:.7)*(1-q*.5));}
    const k=clamp(1-age/24);warm(OX+DRAG/2,OY,30,9,.2*k*k);
  }

  // grit: corners of the floor, knocked loose; they turn, drop and stay where they fall
  for(const g of grit){
    const a=age-.2;if(a<=0||a>g.life)continue;const G=.62,y0=-3,land=(-g.vy+Math.sqrt(g.vy*g.vy-2*G*(y0+g.size*.5)))/G,on=min(a,land),slide=max(0,a-land),x=OX+g.x+g.vx*(on+1.6*(1-exp(-slide/2))),y=a<land?OY+y0+g.vy*a+.5*G*a*a:OY-g.size*.5,turn=g.at+g.spin*(on+1.2*(1-exp(-slide/1.5))),b=g.size*(1-.7*smooth(.82,1,a/g.life)),B=ceil(b+1);
    const c=cos(turn),d=sin(turn),walls=g.cut.map(([x,y],i)=>{const [X,Y]=g.cut[(i+1)%4],l=hypot(X-x,Y-y);return [(Y-y)/l,(x-X)/l,x*b,y*b];});
    for(let j=-B;j<=B;j++)for(let i=-B;i<=B;i++){
      const x1=(i+.5)*c+(j+.5)*d,y1=(j+.5)*c-(i+.5)*d,out=max(...walls.map(([nx,ny,x0,y0])=>(x1-x0)*nx+(y1-y0)*ny));if(out>.9)continue;
      // two faces along a ridge
      const side=y1>0?1:-1,lam=side*(d*.5-c*.85);put(x+i,y+j,out>0?STONE[0]:STONE[clamp(round(4.2+2.3*lam),2,7)]);
    }
  }

  // dust that is thrown forward off the floor: low, ragged, soon thin
  for(const p of dust){
    const a=age-p.t0;if(a<=0||a>=p.life)continue;const k=a/p.life,go=1-exp(-.3*a),x=OX+p.x+p.far*go,b=p.size*(.5+.8*go),y=OY-b*.45-p.up*go*.7,torn=smooth(.15,1,k);
    for(let j=floor(-b*.8);j<=b*.8;j++)for(let i=floor(-b*1.6);i<=b*1.6;i++){
      const g=grain(i*5+p.u-a*9,j*7+p.v),d=hypot((i+j*.5)/(b*1.5),j/(b*.72))+(g-.5)*.7;if(d>1-torn*.85||y+j>OY)continue;
      const lit=-j/b*.9-i/b*.25+(g-.5)*1.6;put(x+i,y+j,STONE[clamp(round(4.6+lit*1.9),2,7)],.86-.4*k);
    }
  }

  // the round and its tail, laid along the path so that both bend at the floor
  const tail=age<0?46:min(gone+30,54+age*22),strength=1-smooth(5.2,8.6,age);
  if(strength>0)for(let i=0;i<=tail*1.4;i++){
    const d=i/1.4,q=d/tail,s=gone-d,[x,y]=way(s),leg=s<0?IN:s<DRAG?0:OUT;
    if(s>BURNT)continue;const spent=smooth(BURNT,BURNT-70,s);
    // tumbling after the floor: it flickers, and the tail is not quite straight; it burns out before it is out of sight
    const swing=s>DRAG?.7*sin(s*.16)*smooth(.1,.5,q):0,w=(q<.05?1.6:2.5*(1-q)**1.2)*(1-.35*smooth(3,7,age))*(age>5?spent:1),v=11-7.6*q**.8-(1-strength)*3.4+(s>DRAG?.8*sin(s*.3):0)-(age>5?2*(1-spent):0);
    for(let o=-w;o<=w;o+=.5)hot(x-sin(leg)*(o+swing),y+cos(leg)*(o+swing),v-abs(o)*1.5);
  }
  // the air it has heated on both legs
  if(age>=0)for(let s=-104;s<gone-40&&s<BURNT;s+=1){
    const since=(gone-s)/SPEED,v=6.4-since*(s<0?1.15:.78)-(s<0?abs(s)/60:0)-2*smooth(BURNT-60,BURNT,s);if(v<1.6||grain(s*3+grains,60)<smooth(2,6,since)*.6)continue;
    const [x,y]=way(s);if(x<8)continue;put(x,y,fire(v),.35+.09*v);
  }

  // the star of the glance: flat on the floor, leaning the way out
  if(age>=0&&age<2.6){
    const [size,fat,v0,cool]=[[1.15,1.35,12.4,5],[1.55,.9,10.6,6.4],[1.8,.4,7.6,4.6]][floor(age)],X=OX+6+age*5;
    for(const s of star){const L=s.L*size,w=s.w*fat,c=cos(s.a),d=sin(s.a);
      for(let j=floor(-L-3);j<=3;j++)for(let i=floor(-L-3);i<=L+3;i++){const e=(i+.5)*c+(j+.5)*d;if(e<0||e>L)continue;const k=e/L,h=max(.5,w*(1-k)**1.4*min(1,.6+e/12)),q=abs((j+.5)*c-(i+.5)*d)/h;if(q<=1)hot(X+i,Y+j,v0-cool*k**1.3-(h>1?2.4*q*q:0));}}
    const r=age<1?9:6;for(let j=-r;j<=2;j++)for(let i=-r;i<=r*1.6;i++){const d=hypot(i>0?i/1.6:i,j)/r;if(d<1)hot(X+i,Y+j,v0-2.4*d*d);}
  }

  for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
    const o=j*W+i,v=heat[o];if(v>0){put(i,j,fire(max(1.6,v)));continue;}
    const near=max(heat[o-1],heat[o+1],heat[o-W],heat[o+W]);if(near>4.6)put(i,j,FIRE[near>8.6?4:near>6?3:2],.9);
  }

  // sparks: long flat dashes that skip along the floor, or go up with the round
  for(const s of sparks){
    const a=age+.4-s.t0;if(a<=0||a>=s.life)continue;
    const k=a/s.life,at=g=>{const d=s.far*(1-exp(-s.hold*max(0,g)));if(!s.low)return [OX+s.x+cos(s.a)*d,Y+sin(s.a)*d+.05*g*g];const hop=floor(d/s.skip);return [OX+s.x+d,Y-1-s.hop*abs(sin(d/s.skip*PI))*.5**hop];},v=10.6-6.8*k**1.2,m=40;let px=-1,py=-1;
    for(let i=0;i<=m;i++){const e=i/m,[x,y]=at(a-1.5*(1-e)),ix=floor(x),iy=floor(y);if(ix===px&&iy===py||y>OY-1||k>.8&&e<.4)continue;px=ix;py=iy;put(ix,iy+1,FIRE[1],.5);put(ix,iy,fire(v-4.6*(1-e)));}
  }

  return f;
}
