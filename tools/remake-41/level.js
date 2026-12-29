// A second drawing of ui/level-up, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: gold rushes in to the feet of a body (which is not drawn) and bursts up as a pillar at the ninth
// frame, two rings run out over the floor, four more climb the pillar, LEVEL UP! drops in letter by letter, rays open above
// and below it, a shine sweeps it, the pillar lifts off, and at the sixty-ninth frame the letters go one by one; the place,
// the size, the times, the gold; ninety-six frames.
// New: the force has a direction. What gathers is wound in along the floor and pressed into one spot; what is let go is a
// spear of streams with a white heart, and it swells where a ring rides on it. The letters are cut by hand from gold bars
// with a dark line round them. Each one falls long, lands flat, springs back and rests; the ! is the lightest and jumps
// the highest. `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=352,H=276,LAST=96,CX=176,FEET=228,REL=8.4,RET=30.6,GONE=40.2,TALL=200,BASE=120,MID=106,DROP=15,STEP=1.5,LAND=31.8,SHINE=37.2,EXIT=69,FLAT=.2,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,sqrt,PI}=Math,TAU=PI*2;
const GOLD=ramp('#2a1405 #432207 #5c3008 #7b450b #9a5a0e #b77413 #d48e18 #e5a422 #f5b92c #facc45 #ffde5e #ffe98d #fff4bc #fffade #ffffff'),gold=v=>GOLD[clamp(round(v),0,14)];
const wrap=(v,m)=>((v%m)+m)%m,seg=(v,a,b)=>clamp((v-a)/(b-a)),expo=k=>k>=1?1:1-2**(-10*k);

// the letters on a field 28 high: their width, then their outline and its holes
const CUT={
  L:[18,'0 0 8 0 8 21 18 21 18 28 0 28'],
  E:[18,'0 0 18 0 18 7 8 7 8 11 16 11 16 17 8 17 8 21 18 21 18 28 0 28'],
  V:[22,'0 0 8 0 11 14 14 0 22 0 14.5 28 7.5 28'],
  U:[20,'0 0 8 0 8 19 9.5 21 10.5 21 12 19 12 0 20 0 20 22 14.5 28 5.5 28 0 22'],
  P:[20,'0 0 14.5 0 20 5.5 20 13.5 14.5 19 8 19 8 28 0 28/8 7 8 12.5 11 12.5 12 11.5 12 8 11 7'],
  '!':[8,'0 0 8 0 6.6 17.5 1.4 17.5/0 20.5 8 20.5 8 28 0 28'],
};
const TEXT=(at=>[...'LEVEL UP!'].flatMap(c=>{
  if(c===' '){at+=9;return [];}
  const [w,way]=CUT[c],x=at;at+=w+4;
  return {x:x+w/2,w,light:c==='!',edges:way.split('/').flatMap(one=>{const p=one.split(' ').map(Number);return p.flatMap((_,i)=>i%2?[]:[[p[i],p[i+1],p[(i+2)%p.length],p[(i+3)%p.length]]]);})};
}))(CX-89),X0=CX-89,X1=CX+90;
// one letter as a map of cells, stretched about the middle of its foot: 1 is face, 2 the side below it, 3 the dark line
const cast=(g,sx,sy)=>{
  const m=4,w=ceil(g.w*sx)+m*2,h=ceil(28*sy)+3+m*2,kind=new Uint8Array(w*h);
  for(let j=0;j<h;j++){const v=(j-m+.5)/sy,cut=[];for(const [a,b,c,d] of g.edges)if(b<=v!==d<=v)cut.push((a+(c-a)*(v-b)/(d-b))*sx);cut.sort((a,b)=>a-b);for(let q=0;q<cut.length;q+=2)for(let i=ceil(cut[q]-.5);i<cut[q+1]-.5;i++)kind[j*w+i+m]=1;}
  for(let o=w*h-1;o>=0;o--)if(kind[o]===1)for(let k=1;k<=3;k++)if(o+k*w<w*h&&!kind[o+k*w])kind[o+k*w]=2;
  for(let j=3;j<h-3;j++)for(let i=3;i<w-3;i++)if(kind[j*w+i]===1||kind[j*w+i]===2)for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++)if(a*a+b*b<=6&&!kind[(j+b)*w+i+a])kind[(j+b)*w+i+a]=3;
  return {w,h,m,sx,sy,kind};
};
const REST=TEXT.map(g=>cast(g,1,1));
// how a letter comes down: how far above its place, how wide, how tall, how white
const drop=(a,light)=>{
  const T=3.49,b=a-T,h=light?13:7,L=light?6.4:4.8;
  if(b<0)return [-40+5*a+1.85*a*a,.9,1.16,.55];
  if(b<1)return [0,1.2,.72,.9];
  if(b<1+L){const k=(b-1)/L;return [-4*h*k*(1-k),k<.5?.95:1,k<.5?1.08:1,.5*(1-k)**2];}
  if(b<2+L)return [0,1.08,.9,.1];
  if(b<4.4+L){const k=(b-2-L)/2.4;return [-h*k*(1-k),1,1,0];}
  return [0,1,1,0];
};

const plan=keep(seed=>{
  const q=dice(seed,73),R=Array.from;
  return {u:q()*256,
    wind:R({length:24},(_,i)=>({g:(i+q.in(-.35,.35))/24*TAU,far:i%3?q.in(60,112):q.in(110,146),t0:(i*7%24)/24*4.6-.6,life:q.in(3.6,4.8),spin:q.in(.8,1.5),w:q.in(1.4,2.6)})),
    air:R({length:13},(_,i)=>({x:(i%2?1:-1)*q.in(26,92),y:q.in(46,122),t0:(i*5%13)/13*4.4,life:q.in(3.4,4.4),w:q.in(1.2,2.2)})),
    strand:R({length:17},(_,i)=>({x:(i+q.in(.15,.85))/17*1.84-.92,v:q.in(11,22),gap:q.in(34,78),duty:q.in(.42,.74),at:q(),w:q.in(1.6,3.4),end:q.in(.6,.98)})),
    line:R({length:18},(_,i)=>({a:(i+q.in(-.3,.3))/18*TAU,far:q.in(52,96),life:q.in(3.4,6.2),long:q.in(12,26),w:q.in(1.2,2.2)})),
    spark:R({length:22},(_,i)=>({x:q.in(-8,8),vx:((i+.5)/11-1)*q.in(3.4,7),vy:-q.in(6,12.6),g:q.in(.5,.72),life:q.in(11,24),long:q.in(4,8)})),
    side:R({length:18},(_,i)=>({t0:9.4+i*1.22,s:i%2?1:-1,x:q.in(1,1.7),y:q.in(8,90),v:q.in(9.5,16),life:q.in(4.6,8),long:q.in(10,24),far:q()<.5})),
    rise:R({length:30},(_,i)=>({t0:10+i*1.9+q.in(-1,1),x:(i%2?1:-1)*q.in(12,50),y:q.in(0,72),v:q.in(.7,2),sway:q.in(1,4),at:q()*TAU,life:q.in(16,30),size:q()<.4?q.in(3.4,6):q.in(1,2),far:q()<.5})),
    // the lights round the word keep clear of the letters and of the head below
    star:R({length:9},(_,i)=>{const side=i===0||i===5,s=i%2?1:-1,up=i%3!==1;return {x:side?CX+s*q.in(109,120):CX+s*q.in(up?8:36,92),y:side?MID+q.in(-12,12):MID+(up?-q.in(31,40):q.in(35,43)),t0:34+i*3.9+q.in(0,1.4),life:q.in(10,15),size:q.in(7,11.5)};}),
    chip:TEXT.map(()=>R({length:4},(_,i)=>({a:(i+q.in(-.3,.3))/4*TAU+.6,v:q.in(2,3.6),life:q.in(6,10),long:q.in(3.4,5.6),turn:q()*TAU,spin:q.in(-.5,.5)})))};
});
// half the width of the pillar
const girth=t=>t<REL?0:24*(1+.4*exp(-(t-REL)/3))*(1-.82*smooth(RET-3.6,RET+4.8,t));

export function halves(n,seed=5){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),glow=new Float32Array(W*H),hit=t-REL,G=girth(t);
  const put=(f,x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const cross=(f,x,y,L,top,arm=.7)=>{
    if(L>2.6)for(const [a,b,m] of [[1,0,arm],[-1,0,arm],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m-1;i++)put(f,x+a*i+1,y+b*i+1,GOLD[3],.65);
    for(const [a,b,m] of [[1,0,arm],[-1,0,arm],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m;i++)put(f,x+a*i,y+b*i,gold(top-7.5*i/max(1,L*m)));
    if(L>4.4)for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(f,x+a,y+b,GOLD[9]);
  };
  // a needle from its thin tail to its head
  const needle=(f,x,y,a,L,w,top,fall=6)=>{const p=cos(a),q=sin(a);for(let i=0;i<=L;i+=.6){const k=i/L,r=w*(k>.7?1-(k-.7)/.42:.2+.8*k/.7)/2;for(let z=-r;z<=r+.01;z+=.6)put(f,x+p*i-q*z,y+q*i+p*z,gold(top-fall*(1-k)-(z>.3?2.2:0)),.35+.65*k);}};
  // half a ring that lies flat: broad and bright in front, thin behind, torn into strokes as it dies
  const ring=(f,x,y,R,ry,w,die,top)=>{
    const s=f===back?-1:1;if(R<2)return;
    for(let g=0;g<=PI;g+=.42/R){
      const k=sin(g);if(die>.35&&grain(g*22+P.u+R*.02,s*9)<(die-.35)*1.5)continue;
      const X=x+cos(g)*R,Y=y+s*k*ry,thick=s<0?w*.35:w*(.5+.5*k);
      put(f,X,Y-1,GOLD[s<0?4:7],.8*(1-die*.6));for(let i=0;i<=thick;i++)put(f,X,Y+i,gold(top-(s<0?3:0)-2.6*i-3*die));if(s>0)put(f,X,Y+floor(thick)+1,GOLD[3],.8*(1-die*.6));
    }
  };

  // ---- before: everything winds in along the floor, or bends down through the air, to one spot
  if(t<REL+1){
    const k=seg(t,.6,REL),late=t>=REL?.5:1;
    for(const s of P.wind){
      const a=(t+.6-s.t0)/s.life;if(a<=0||a>1.02)continue;
      for(let j=0;j<=70;j++){const z=j/70,b=a-.3*(1-z);if(b<0)continue;const m=b**1.7,r=s.far*(1-m)+5,g=s.g+s.spin*m;for(let i=0;i<=s.w*z;i++)put(sin(g)<0?back:front,CX+cos(g)*r,FEET+sin(g)*r*FLAT+i,gold(4.4+9*z**1.4-2*i),(.25+.75*z)*late);}
    }
    for(const s of P.air){
      const a=(t+.6-s.t0)/s.life;if(a<=0||a>1)continue;
      for(let j=0;j<=60;j++){const z=j/60,b=a-.26*(1-z);if(b<0)continue;const m=b**1.6;for(let i=0;i<=s.w*z;i++)put(front,CX+s.x*(1-m)**.7+i*.7,FEET-4-s.y*(1-m**1.5),gold(4.4+9*z**1.4-2*i),(.25+.75*z)*late);}
    }
    if(t<REL){
      for(const f of [back,front])ring(f,CX,FEET,8+106*(1-k*k),(8+106*(1-k*k))*FLAT,1+1.6*k,max(0,.72-k),8+5*k);
      const L=2+11*k**2;cross(front,CX,FEET-3,L,13,1.3);
      for(let y=-4;y<=3;y++)for(let x=-26;x<=26;x++){const d=hypot(x/(6+15*k),y/(1.4+2.4*k));if(d<1)put(back,CX+x,FEET+y,gold(13.4-7*d));}
      shine(CX,FEET-3,16+34*k,.35+.55*k,1.5);
    }
  }

  // ---- let go: rings over the floor
  if(hit>0)for(const [d,far,w] of [[0,144,6],[2.4,92,4]]){
    const k=(hit-d)/16.5;if(k<=0||k>=1)continue;const R=10+far*(1-(1-k)**3);
    for(const f of [back,front]){
      if(!d&&k<.7)for(let i=0;i<54;i++){const g=(i+.5)/54*PI*(f===back?-1:1),L=(5+15*grain(i*7.7+P.u,3))*(1-k/.7);for(let j=1;j<L;j++)put(f,CX+cos(g)*(R-j),FEET+sin(g)*(R-j)*FLAT,gold(9-6*j/L),.8*(1-j/L));}
      ring(f,CX,FEET,R,R*FLAT,w*(1-k),k,13.4);
    }
  }
  // rings that climb the pillar, one after another
  const climb=[0,1,2,3].flatMap(i=>{const a=t-REL-.9-i*4.8,k=a/18;return k>0&&k<1&&REL+.9+i*4.8<RET-3?[{y:FEET-4-146*(1-(1-k)**2),R:(G*1.45+8)*(1-.4*k),k}]:[];});

  // ---- the pillar: a spear of streams with a white heart
  if(hit>0&&t<GONE-1){
    const top=FEET-TALL*expo(hit/3.6),lift=seg(t,RET,GONE),foot=FEET-TALL*lift**3,hot=exp(-hit/1.1),spear=1-smooth(1,4.6,hit);
    const wide=y=>{const h=(FEET-y)/TALL;let w=G*(1-.3*h)+1.6*(grain(y*.35+t*5,P.u)-.5);for(const c of climb)w+=3.4*(1-c.k)*exp(-(((y-c.y)/10)**2));return w*mix(1,clamp((y-top)/(FEET-top)*1.35)**.8,spear)*(lift?clamp((foot-y)/70)**.6:1);};
    for(let y=ceil(top);y<foot;y++){
      const w=wide(y),h=(FEET-y)/TALL,high=smooth(1,.58,h)*(1-spear)+spear*smooth(0,.4,(y-top)/(FEET-top));if(w<.6)continue;
      for(let x=-ceil(w);x<=w;x++){const e=abs(x)/w;if(e<=1)put(back,CX+x,y,GOLD[e>.72?7:9],(e>.72?.28:.19)*high+.5*hot);}
      // the walls run upward in long strokes
      for(const s of [-1,1]){const run=wrap(y*.021+t*.24+(s>0?.5:0),1)<.74-.5*smooth(.5,.95,h)*(1-spear),x=CX+s*w;put(back,x+s,y,GOLD[4],high*(run?.85:.4));put(back,x,y,GOLD[run?11:8],high);if(run)put(back,x-s,y,GOLD[9],high*.9);}
      if(w<4)for(let x=-w;x<=w;x++)put(back,CX+x,y,GOLD[12],min(1,(y-top)/(lift?60:12)));
    }
    for(const s of P.strand)for(let y=ceil(max(top,FEET-TALL*s.end));y<foot;y++){
      const u=wrap((y+t*s.v)/s.gap+s.at,1)/s.duty;if(u>1)continue;
      const w=wide(y),r=min(s.w,w*.24)*(u<.16?u/.16:1-(u-.16)/.84)**.8,x=CX+s.x*w*.92;if(w<3)continue;
      for(let i=-r/2;i<=r/2+.01;i+=.8)put(back,x+i,y,gold(13.6-6.4*u-3.6*abs(s.x)+3*hot),(1-u*.5)*min(1,(y-FEET+TALL*s.end)/22+.15));
    }
    // the heart
    for(let y=ceil(top);y<foot;y++){const r=min(wide(y)*.3,(2.2+1.5*grain(y*.5+t*9,P.u+40))*(1-.4*lift)*min(1,(y-top)/70+.12));for(let i=-r;i<=r+.01;i+=.8)put(back,CX+i,y,gold(abs(i)>r-1?10.6:13),min(1,(y-top)/(lift?60:16)));}
    for(let y=max(2,ceil(top)-14);y<=min(H-3,foot+10);y++){const w=wide(clamp(y,top+1,foot-1))+30,near=min(1,(foot+10-y)/20,(y-top+15)/20);for(let x=-ceil(w);x<=w;x++){const o=y*W+CX+x,e=1-abs(x)/w;glow[o]=max(glow[o],e*e*near*(.95+hot));}}
  }
  // the plate of light it stands on
  const plate=hit>0?1-smooth(RET-3,GONE+6,t):0;
  if(plate>.03){const rx=(18+18*plate)*(1+.5*exp(-hit/2)),ry=4.6;for(let y=-5;y<=5;y++)for(let x=-ceil(rx);x<=rx;x++){const d=hypot((x+.5)/rx,(y+.5)/ry);if(d<plate)put(back,CX+x,FEET+y,gold(13.6-8*d/plate),d/plate>.8?.75:1);}shine(CX,FEET-2,62,.8*plate,1.35);}
  for(const c of climb){for(const f of [back,front])ring(f,CX,c.y,c.R,c.R*.3,3.2*(1-c.k),c.k*1.05,13.6-2*c.k);if(c.k<.8)shine(CX,c.y,c.R+12,.5*(1-c.k),1);}

  // ---- what the burst throws out
  if(hit>0){
    for(const s of P.line){const k=(hit-.1)/s.life;if(k<=0||k>=1)continue;const d=12+s.far*(1-(1-k)**2),L=s.long*(1-k)**.8,y=FEET-40+sin(s.a)*d*.86;if(y+sin(s.a)*L<FEET+20)needle(sin(s.a)>.2?back:front,CX+cos(s.a)*(d+14),y,s.a,L,s.w+.8,13.4-4*k);}
    if(hit<7)for(let i=0;i<12;i++){const a=(i+.5)/12*TAU;if(abs(cos(a))<.5)continue;const L=(i%2?32:54)*(1-hit/7)**1.4,g=atan2(sin(a)*.24,cos(a));needle(front,CX+cos(a)*(8+L*.86),FEET-3+sin(a)*(3+L*.2),g+PI,L*.86,2.7*(1-hit/8),9.4-hit*.5,-4.4);}
    for(const s of P.spark){
      const a=hit,k=a/s.life,x=CX+s.x+s.vx*a*(1-a*.012),y=FEET-6+s.vy*a+s.g*a*a/2;if(k>=1||y>FEET+2)continue;
      const g=atan2(s.vy+s.g*a,s.vx),L=s.long*(1-k*.6);needle(abs(s.vx)<2.8?back:front,x-cos(g)*L,y-sin(g)*L,g,L,1.9*(1-k*.4),13.4-6*k,5);
    }
    for(const s of P.side){
      const a=t-s.t0,k=a/s.life;if(a<0||k>=1)continue;const y=FEET-s.y-s.v*a,x=CX+s.s*s.x*max(16,G);if(y<34)continue;
      needle(s.far?back:front,x,y+s.long,-PI/2,s.long*(1-k*.6),1.8,12.6-3*k,7);
    }
    if(hit<11)shine(CX,FEET-44,118,.95*exp(-hit/4),1);
  }
  for(const s of P.rise){
    const a=t-s.t0,k=a/s.life;if(a<0||k>=1)continue;const x=CX+s.x+s.sway*sin(a*.16+s.at),y=FEET-3-s.y-s.v*a,f=s.far?back:front;if(y<BASE+14)continue;
    const L=s.size*sin(PI*min(1,k*.85+.15))*(.75+.25*sin(a*.8+s.at));if(L>1.5)cross(f,x,y,L,13-2*k);else{put(f,x,y,gold(11-5*k),1-k*.6);put(f,x,y+1,GOLD[5],.8*(1-k));}
  }

  // ---- rays above and below the word, never across it
  const open=expo(seg(t,LAND,LAND+6))*(1-seg(t,EXIT-4.5,EXIT+3)**2);
  if(open>.02)for(let i=0;i<20;i++){
    const a=i/20*TAU+.08,ca=cos(a),sa=sin(a);if(abs(sa)<.4)continue;
    const r0=1/sqrt((ca/104)**2+(sa/25)**2)+4*open,L=(i%2?15+7*sin(i*5.3):33+9*sin(i*3.7))*open*(.86+.14*sin(t*.23+i*2.1));if(L<2)continue;
    for(let j=0;j<=L;j+=.6){const k=j/L,r=(i%2?1:1.5)*(k<.25?.5+2*k:1-(k-.25)/.75);for(let z=-r;z<=r+.01;z+=.7)put(back,CX+ca*(r0+j)-sa*z,MID+sa*(r0+j)+ca*z,gold(12.6-7*k-(z>.4?2:0)));}
  }

  // ---- the word
  const pos=t>=SHINE&&t<SHINE+11.4?mix(X0-24,X1+30,smooth(SHINE-1,SHINE+11,t)):null,gleam=(x,y)=>{if(pos===null)return 0;const d=x+(y-BASE)*.55-pos;return abs(d)<5.4?1:abs(d)<8.4?.55:abs(d+14)<1.8?.6:0;};
  const done=t>=LAND&&t<LAND+4?1-(t-LAND)/4:0;
  TEXT.forEach((g,i)=>{
    const a=t-DROP-i*STEP,p=t-EXIT-i*1.2;if(a<0||p>=2)return;
    let [off,sx,sy,hot]=drop(a,g.light);
    if(p>-3.4&&p<0){const k=1+p/3.4;off=-6*k*k;sx=1-.1*k;sy=1+.16*k;}else if(p>=0){sx=sy=1.1+.12*p;off=-5+3*p;hot=.85;}
    hot=max(hot,.7*done);
    const S=sx===1&&sy===1?REST[i]:cast(g,sx,sy),x0=round(g.x-g.w*sx/2)-S.m,y0=round(BASE+off-28*sy)-S.m;
    for(let j=0;j<S.h;j++)for(let k=0;k<S.w;k++){
      const o=j*S.w+k,q=S.kind[o],x=x0+k,y=y0+j;if(!q)continue;
      if(q===3){if(x>1&&y>1&&x<W-2&&y<H-2&&(front.color[y*W+x]>>>0)!==GOLD[1])put(front,x,y,GOLD[0]);continue;}
      const m=(j-S.m+.5)/(28*sy),up=S.kind[o-S.w]!==1,low=S.kind[o+S.w]!==1,shone=gleam(x,y);
      if(q===2){put(front,x,y,GOLD[S.kind[o-S.w]===1?4:3]);continue;}
      // a bar of gold: bright above, deep below, a lit upper edge, a shaded lower and right one
      let v=12.4-5.2*m+(m>.46&&m<.54?-1:0)+(up?2.4:0)-(low?2.4:0)+(S.kind[o-1]!==1?1.1:S.kind[o+1]!==1?-1.6:0)+shone*(low?3:4.6);
      if(hot)v=mix(v,low?11.4:13.6,hot);
      put(front,x,y,gold(v));
    }
    // it strikes the line: two flat strokes and a little gold thrown to both sides
    const b=a-3.49;if(b>=0&&b<4.4){const k=b/4.4;for(const s of [-1,1]){needle(front,g.x+s*(g.w/2+3+6*k),BASE+5,s>0?0:PI,9*(1-k)+2,2*(1-k*.4),13.4-4*k,4);}shine(g.x,MID+4,34,.8*(1-k));}
    if(p>=-1&&p<2)shine(g.x,MID,30,.8);
  });
  // where a letter goes, a star and a handful of chips
  TEXT.forEach((g,i)=>{
    const a=t-EXIT-i*1.2-2;if(a<0)return;
    if(a<5){cross(front,g.x,MID-4,13*(1-a/5)**1.3,14,.9);shine(g.x,MID-4,30,.7*(1-a/5));}
    for(const c of P.chip[i]){const k=(a+.6)/c.life;if(k>=1||t>LAST-2)continue;const e=a+.6,d=5+c.v*e*(1-.4*k),x=g.x+cos(c.a)*d,y=MID-4+sin(c.a)*d*.8+.14*e*e,r=c.turn+c.spin*e,L=c.long*(1-k*.7);for(let j=-L;j<=L;j+=.6)for(let z=-L*.4;z<=L*.4;z+=.6)if(abs(j)/L+abs(z)/(L*.4)<=1)put(front,x+cos(r)*j-sin(r)*z,y+sin(r)*j+cos(r)*z,gold(12.6-5*k-(z>0?3:0)));}
  });
  // the glint where the shine leaves it, and lights that answer round it
  const e=(t-SHINE-9)/8;if(e>0&&e<1){cross(front,X1-3,BASE-25,15*sin(PI*e),14,.9);shine(X1-3,BASE-25,26,.8*sin(PI*e));}
  for(const s of P.star){const k=(t-s.t0)/s.life;if(k<=0||k>=1)continue;const L=s.size*sin(PI*k)**.7;cross(front,s.x,s.y,L,14,.75);shine(s.x,s.y,17,.6*sin(PI*k));}
  const hold=smooth(27,36,t)*(1-smooth(EXIT,EXIT+12,t));if(hold>.02)shine(CX,MID,54,(.5+.4*done)*hold,2.3);
  const warm=hit>0?1-smooth(RET,72,t):0;if(warm>.02)shine(CX,FEET-30,52,.42*warm);

  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&(front.color[o]>>>24)<120&&min(.92,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(50*v)|round(20*v)<<8|round(2*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=5){
  const {back,front}=halves(n,seed),color=back.color;
  for(let o=0;o<W*H;o++){const c=front.color[o];if(c)over(color,o,(c|0xff000000)>>>0,(c>>>24)/255);}
  return {w:W,h:H,color,light:front.light};
}
