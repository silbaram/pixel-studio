// A second drawing of impacts/parry, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: two edges that cross in an X at the slants the seed gives them, a hard four-point star at the
// same point, white in the first frame, larger and golden in the next two, a ring in six arcs, sparks thrown up and out
// to both sides, a few glints; brown, gold, cream and white; 30 frames, nothing outside of them.
// New: the X is made of blades. They lock for two frames, slide up along each other and are flung apart, each back
// round its own hilt; the light of the clash runs out to the tips, and they go on trembling, less and less. Sparks
// come in two bursts, at the lock and at the release: short slivers of gold that are spent in the air. The ring
// is only the clang: six thin arcs that are out and gone in a moment.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=400,H=224,OX=200,OY=192,LAST=30,HIGH=60,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,imul,PI}=Math,TAU=PI*2;
const GOLD=ramp('#2a1a08 #4a2f0c #6a4410 #8d5f15 #b07a1a #cc9524 #e8b030 #f5c848 #ffe066 #ffeb94 #fff6c4 #fffbe4 #ffffff'),gold=v=>GOLD[clamp(round(v),0,12)];
// the dice of the original, so that a seed keeps its star, its ring and the slant of its blades
const rolls=seed=>{let s=seed>>>0||1;return (a,b)=>{let t=s=s+0x6d2b79f5>>>0;t=imul(t^t>>>15,t|1);t^=t+imul(t^t>>>7,t|61);return a+(b-a)*((t^t>>>14)>>>0)/4294967296;};};

const plan=keep(seed=>{
  const R=rolls(seed),q=dice(seed,5);
  const star=Array.from({length:8},(_,i)=>({a:i*PI/4+R(-.04,.04),L:2*(i%2?R(6,8):i%4?R(14,17):R(19,22)),w:i%2?2.2:4.4}));
  const arcs=Array.from({length:6},(_,i)=>({a:i/6*TAU+R(-.1,.1),gap:R(.55,.8),far:R(.1,.35)}));
  const slant=[-.62+R(-.08,.08),PI+.62+R(-.08,.08)];
  const sparks=Array.from({length:38},(_,i)=>{
    const s=i%2?1:-1,late=i>23;return {a:-PI/2+s*(late?q.in(.55,1.5):q.in(.22,1.3)),far:(late?q.in(40,92):q.in(58,136)),hold:q.in(.24,.36),t0:late?q.in(1.6,2.5):q.in(-.3,.5),life:q.in(4.5,9.5),long:q.in(11,24),x:s*(late?q.in(4,16):q.in(1,5)),y:late?-q.in(10,46):0,sag:q.in(.05,.12),fat:q()<.6};
  });
  // filings that are left when the sparks are spent: they turn as they sink, and show only when a side catches the light
  const flakes=Array.from({length:9},(_,i)=>{const s=i%2?1:-1,a=-PI/2+s*q.in(.3,1.4),d=q.in(34,92);return {x:cos(a)*d,y:sin(a)*d*.8,vx:s*q.in(.1,.5),vy:q.in(.35,.8),t0:q.in(5,9),life:q.in(9,15),beat:q.in(.9,1.6),at:q()*6.28};});
  for(const p of flakes.slice(0,2)){p.life=25.2-p.t0;p.at=-p.life*p.beat;} // the last two go out in the 26th frame, as they did
  return {star,arcs,slant,sparks,flakes};
});

const HILT=72,LONG=148;
export function render(n,seed=11){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const {star,arcs,slant,sparks,flakes}=plan(seed),X=OX,Y=OY-HIGH,heat=new Float32Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const hot=(x,y,v)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&v>heat[y*W+x])heat[y*W+x]=v;};

  // the glare is painted, so that a pale ground turns golden, not white
  const glare=[.5,.42,.36,.22,.13,.08,.045,.02][t]??0;
  if(glare)for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
    const d=hypot((i+.5-X)/104,(j+.5-Y)/84);if(d>=1)continue;const k=(1-d)**1.5*(1-d*d)*smooth(0,14,min(i,W-1-i,j,H-1-j))*glare;
    put(i,j,GOLD[6],k);f.light[j*W+i]=round(74*k)|round(48*k)<<8|round(8*k)<<16;
  }

  // the clang: six thin arcs that are out and gone in a moment, before the blades have come apart
  const u=clamp((t-.9)/3);
  if(t>=1&&u<1){
    const r=17+50*(1-(1-u)**2.2),part=smooth(.05,.7,u);
    for(const s of arcs){
      const span=TAU/12*(1.05-s.gap*(.3+.6*part)),rr=r*(1+s.far*part),m=ceil(rr*span*3)+1;
      for(let j=0;j<=m;j++){const e=2*j/m-1,a=s.a+e*span,w=(3*(1-u)**1.4+.4)*(1-abs(e)**1.6);if(Y+sin(a)*rr>OY-3)continue;
        for(let o=0;o<max(.6,w);o+=.6)hot(X+cos(a)*(rr-o),Y+sin(a)*(rr-o),mix(11,3,u)-1.6*abs(e)-o*.5);}
    }
  }

  // the blades: locked, then knocked back round their hilts, trembling at the free end
  const age=max(0,t-1.7),back=1-exp(-age/1.35);
  if(t<14)slant.forEach((a0,i)=>{
    const s=i?1:-1,base=a0,swing=s*(.86*back+.022*max(0,t-6)*back),hx=X-cos(base)*HILT+s*27*back,hy=Y-sin(base)*HILT+4*back,a=base+swing,c=cos(a),d=sin(a);
    const ghosts=t<2?[0]:t<4?[0,.5]:[0,.45,.9],from=[14,8,18,30,42,54,62,68,74,80,86,92,98,104][t],fade=smooth(4,13.6,t);
    ghosts.forEach((g,k)=>{
      const shake=(t<2?0:9.5*exp(-(age-g)/4.6))*cos((age-g)*2.35+i*.5),half=mix(3.7,.9,smooth(2,8,t))*(k?.55:1),run=HILT+(t-1)*24;
      const bend=u=>shake*(u/LONG)**1.7+shake*.35*sin(u/LONG*PI*2);
      for(let j=2;j<H-2;j++){
        const y=j+.5-hy;for(let q=floor(max(2,min(hx+c*LONG,hx)-14));q<=min(W-3,max(hx+c*LONG,hx)+14);q++){
          const x=q+.5-hx,w=x*c+y*d;if(w<from||w>LONG)continue;
          // `v` counts toward the edge that met the other blade: the upper one
          const v=((x*-d+y*c)-bend(w))*(i?1:-1),h=half*min(1,(LONG-w)/17+.12)*smooth(from-1,from+26,w);if(abs(v)>max(.5,h))continue;
          const near=exp(-(((w-HILT)/30)**2)),glint=t>1&&t<9?exp(-(((w-run)/13)**2))*5.5*(1-fade):0,edge=v>h*.25;
          hot(q,j,(t<2?(edge?12.4:8.4)+3.4*near-(t?.6:0):(edge?mix(9.6,3.4,fade):mix(6.2,2,fade))+glint-k*2.6)-(w<from+18?2.2*(1-(w-from)/18):0));
        }
      }
    });
  });

  // the star on top of the crossing
  if(t<3){
    const [size,fat,v0,cool]=[[1.05,1.25,14,3.4],[1.35,.95,12.8,5],[1.5,.5,10.6,6]][t];
    for(const s of star){
      const L=s.L*size,w=s.w*fat,c=cos(s.a),d=sin(s.a);
      for(let j=floor(-L-3);j<=L+3;j++)for(let i=floor(-L-3);i<=L+3;i++){
        const e=(i+.5)*c+(j+.5)*d;if(e<0||e>L)continue;const k=e/L,h=max(.5,w*(1-k)**1.7),q=abs((j+.5)*c-(i+.5)*d)/h;if(q<=1)hot(X+i,Y+j,v0-cool*k**1.3-(h>1?2*q*q:0));
      }
    }
    if(t<2)for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){const d=hypot(i,j)/(t?7:9);if(d<1)hot(X+i,Y+j,14-2*d*d);}
  }

  // everything that shines, with a dark brown edge
  for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
    const o=j*W+i,v=heat[o];if(v>0){put(i,j,gold(max(2,v)),v<3?.8:1);continue;}
    const near=max(heat[o-1],heat[o+1],heat[o-W],heat[o+W]);if(near>3.6)put(i,j,GOLD[near>9?3:near>6?2:1],t<3?.95:.8);
  }

  // slivers of gold: needles, two dots thick at most, all force and soon spent
  for(const s of sparks){
    const age=t+.7-s.t0;if(age<=0||age>=s.life)continue;
    const k=age/s.life,at=g=>{const d=s.far*(1-exp(-s.hold*max(0,g)));return [X+s.x+cos(s.a)*d,Y+s.y+sin(s.a)*d+s.sag*g*g];},[x,y]=at(age),[x2,y2]=at(age-.9),l=hypot(x-x2,y-y2)||1,L=max(2,s.long*(1-k)**.6),c=(x-x2)/l,d=(y-y2)/l,v=12.8-6.6*k**1.3,steep=abs(d)>abs(c);
    for(let i=0;i<=L;i++){const e=i/L,X=x-c*i,Y=y-d*i,w=v-4.6*e;put(X,Y+1,GOLD[2],.55*(1-k));if(s.fat&&k<.6&&e>.12&&e<.6)put(X+(steep?1:0),Y+(steep?0:1),gold(w-2.4));put(X,Y,gold(w));}
  }
  for(const p of flakes){
    const age=t-p.t0;if(age<0||age>p.life)continue;const turn=cos(p.at+age*p.beat),x=X+p.x+p.vx*age,y=Y+p.y+p.vy*age*(1+age*.03);if(abs(turn)<.3||y>OY-3)continue;
    const v=mix(9.5,5,age/p.life)*abs(turn)+1.5;put(x,y,gold(v));put(x+(p.vx<0?-1:1),y,gold(v-2));if(abs(turn)>.75)put(x,y-1,gold(v-1));put(x,y+1,GOLD[2],.6);
  }
  return f;
}
