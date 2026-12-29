// Light that stands: the shafts and the rings that go up round them, which the confirmed drawings of the magic circle, the level up, the respawn beam, the loot beacon, the teleporter pad
// and the holy pillar each had inside themselves.
// As with the other files here the sum is written once, an effect keeps its colours, its widths, its places and its moments and gives them from outside, and recompose.mjs puts the pieces
// back and compares every cell.
//
//   shaft      a shaft filled row by row, each cell by where it lies       magic circle, level up, respawn beam, loot beacon, teleporter pad, holy pillar
//              between the axis and the wall, and what light is past it
//   girth      wider at the blow, then as wide as it is, thin at the end   magic circle, level up, respawn beam
//   shot       up to its full height in two or three pictures              magic circle, level up
//   lifted     the foot leaves the floor, slowly at first                  level up, respawn beam, holy pillar
//   climbing   rings that go up round a shaft one after the other,         magic circle, level up, teleporter pad
//   slowing    and are quick at first                                      magic circle, level up
//
// The rays of the sunburst, the crystal and the side rays of the beacon, the letters of the level up and the sun of the holy pillar stay where they are: each is in one drawing alone.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {BOARD} from '../assembly-kit/kit/materials.js';
import {inkOf,sheet} from './lights.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2,wrap=(v,m)=>((v%m)+m)%m;

// ---- the brushes
/** A shaft of light in the rows `from` to `to`, both of them taken. wide(y) is half its width there, `axis` where its middle runs: a number, or a function of the row for one that leans or sways.
 *  Light does not end at a wall as water does, so lay(x,y,s,w) is asked for the cells up to `past` beyond it as well: s is 0 on the axis, 1 at the right wall and -1 at the left one.
 *  `mid` says which place of a cell is measured, its middle or its left side. */
export const shaft=(lay,from,to,wide,{axis=0,past=0,mid=.5}={})=>{
  for(let y=from;y<=to;y++){
    const w=wide(y),a=typeof axis==='function'?axis(y):axis,more=typeof past==='function'?past(w):past;if(!(w>0))continue;
    for(let x=floor(a-w-more);x<=a+w+more;x++)lay(x,y,(x+mid-a)/w,w);
  }
};
/** How wide a shaft of the width `w` is: by `over` of it wider when it strikes, which goes as `cool` grows, and by `thin` of it narrower the more it has `gone`. */
export const girth=(w,over,cool,thin=0,gone=0)=>w*(1+over*exp(-cool))*(1-thin*gone);
/** How much of its height a shaft has that shoots up. */
export const shot=k=>k>=1?1:1-2**(-10*k);
/** How far the foot of a shaft has left the floor at `t`: it begins at `from` and is gone, `high` up, after so many frames. */
export const lifted=(t,from,over,high,pace=3)=>high*clamp((t-from)/over)**pace;
/** The rings that are on their way up, each `every` later than the one before and there for `life`: [{i,k}], k from 0 at the foot to 1 where it is gone. With `round` they come again and again. */
export const climbing=(age,count,every,life,round)=>{const on=[];for(let i=0;i<count;i++){const a=age-i*every,k=(round?wrap(a,round):a)/life;if(k>=0&&k<1)on.push({i,k});}return on;};
/** How much of its way such a ring has behind it. */
export const slowing=k=>k*(2-k);

// ---- colours: eight tones from the dark side to white, and the light they give. The violet is that of the magic circle, the gold of the holy pillar, the green of the respawn beam,
// the indigo of the teleporter pad; the blue is that of the lights and the ember that of the letters, so that they fit beside those.
const hue=(name,tones,lamp)=>{const T=ramp(tones);return Object.freeze({name,T,lamp,ink:inkOf(T,{star:[7,.8],lamp,own:true})});};
export const BEAMS={
  violet:hue('보랏빛','#291349 #492181 #7734ba #9c51e1 #cc8aff #edc5ff #f9eaff #ffffff',[58,20,84]),
  gold:hue('금빛','#3b1d2a #7a3a2c #c4652e #f0a040 #ffd25e #fff0a0 #fffbe0 #ffffff',[84,50,10]),
  mint:hue('민트빛','#061e1b #0c3e36 #136a5a #1f9c80 #45d1a8 #a8f5d8 #d4fbec #ffffff',[20,79,64]),
  blue:hue('푸른빛','#0b1030 #152a63 #1d4f9e #2582d2 #36b9ee #8ae8ff #d4fbff #ffffff',[16,70,90]),
  indigo:hue('남빛','#120a26 #26145a #3c2296 #5a3ad2 #7f66f0 #b4a2ff #e6deff #ffffff',[36,28,92]),
  ember:hue('불씨빛','#1a0608 #3d0c0c #7a1a10 #c0381a #f06a1e #ffae3a #ffe08a #ffffff',[92,40,8])
};

// ---- a shaft of a layer. It stands on (0,0) of a board of its own and h is how far up a cell is; all that turns or runs in it does so a whole number of times in ROUND pictures.
const WIDE=22,TALL=320,ROUND=72,PLUMP=.28,FLAT=.29;
const rounds=(x,n)=>x.t/x.round*n,phase=(x,n)=>TAU*rounds(x,n);
/** Light that is unlike from place to place and comes round again after 32 across and 32 along. */
const weave=keep(seed=>{
  const q=dice(seed,3301),A=Float32Array.from({length:32*32},()=>q()),at=(i,j)=>A[(j&31)*32+(i&31)];
  return (u,v)=>{const i=floor(u),j=floor(v),a=u-i,b=v-j,s=a*a*(3-2*a),r=b*b*(3-2*b);return mix(mix(at(i,j),at(i+1,j),s),mix(at(i,j+1),at(i+1,j+1),s),r);};
});
const threads=keep(seed=>{
  const q=dice(seed,3307);
  return {
    ph:q()*TAU,
    strand:Array.from({length:17},(_,i)=>{const gap=q.in(34,78);return {x:(i+q.in(.15,.85))/17*1.84-.92,gap,runs:max(3,round(q.in(11,22)*ROUND/gap)),duty:q.in(.42,.74),at:q(),w:q.in(1.6,3.4),end:q.in(.6,.98)};}),
    line:Array.from({length:17},(_,i)=>({x:(i%2?-1:1)*q.in(.33,1.2),runs:1+floor(q()*2.4),at:(i*7%17+q())/17,long:q.in(7,45),star:i%5===1})),
    shard:Array.from({length:9},(_,i)=>({x:(i%2?-1:1)*q.in(.39,.67),runs:1+floor(q()*2),at:(i*4%9+q())/9,high:q.in(24,46),w:q.in(2,3.2)}))
  };
});
const some=(list,amount)=>list.slice(0,max(1,round(list.length*amount)));
// how much of it is there at a height: it thins out at its upper end
const airy=(S,h)=>(1-smooth(.62*S.H,S.H,h))*(S.spear?mix(1,smooth(0,.25,(S.top-h)/S.top),S.spear):1)*S.hold;
// White that thins out is grey. What fades here goes down the steps of its colour as well, every column at a place of its own, so that there is no line across.
const apart=X=>wrap(X*.6180339887,1)-.5,dim=(c,a,X=0)=>a>.98?c:max(min(c,1),c*(1-.7*(1-a)**.78)-apart(X)*1.8*min(1,(1-a)*9));
// And up a shaft it does so before it thins, first at its sides: a white heart ends in a point and has the colour of what is round it by then.
const cool=(S,X,h)=>1-.55*clamp((h/S.H-.58+.17*min(1,abs(X)/S.w)-.14*apart(X))/.36);
// how wide it is there: the blow widens its foot and sends a swell along it, a point leads it, and the end that leaves the floor is thinner
const half=(S,h)=>{
  let w=S.w+S.splay*exp(-max(0,h-S.foot)/(6*S.k))+S.force*2.6*S.k*exp(-(((h-S.wave)/(10*S.k))**2));
  if(S.spear)w*=mix(1,clamp((S.top-h)/S.top*1.35)**.8,S.spear);
  if(S.falls)w*=sqrt(clamp((h-S.foot+1)/(34*S.k)));else if(S.foot>0)w*=clamp((h-S.foot)/(70*S.k))**.6;
  return w;
};
/** All rows of it, from its upper end to the round end it stands with. each(h,w) is told of a row before its cells, and cell(x,h,s,w) lays one. */
const rows=(S,each,cell,past=0,wide=h=>half(S,h))=>{
  const low=S.foot>0?S.foot:-PLUMP*wide(0);let h=0,a=0;
  shaft((x,y,s,w)=>{if(a>.02&&!(h<0&&-h>sqrt(max(0,1-s*s))*PLUMP*w))cell(x,h,s,w,a);},ceil(-min(S.top,S.H)),floor(-low),y=>{h=-y;const w=wide(max(0,h));a=airy(S,h);each?.(h,w,a);return w;},{past});
};
const LOOKS={
  // solid light: a white heart, five steps of colour to a dark wall and a bright rim, with filaments that keep their columns
  solid(x,S){
    const {T,back:f,seed}=x,own=threads(seed),k=S.k,put=(X,h,c,a,there=a)=>x.put(f,x.X+X,x.F-h,T[clamp(round(dim(c*cool(S,X,h),there,X)),0,7)],a);let neck=0;
    rows(S,h=>{neck=.04*(sin(.038*h+phase(x,6)*S.way+own.ph)+.7*sin(.073*h+phase(x,4)*S.way));},(X,h,s,w,a)=>{
      const q=abs(s),e=q+(q<.82?neck:0);if(q>1.06)return;
      let c=e<.18?7:e<.28?6:e<.41?5:e<.6?4:e<.79?3:q<.9?2:q<.98?5:1;
      if(S.hot>.3&&q>.16&&q<.82)c=min(7,c+1);
      if(q>.16&&q<.75&&sin((X+.5)*.93/k+own.ph)>.62)c=max(2,c-1);
      if(q>.82&&q<.93&&wrap(h*S.way-rounds(x,3)*71,71)<9)c=4;
      if(S.hold<1&&S.hold+sin(.11*h+.6*x.t+.21*X)*.12<.21)return;
      put(X,h,c,a*(q>.98?.93:1),a);
    },w=>.06*w+1);
    for(const s of some(own.shard,x.k.amount)){
      const m=S.H*wrap(s.at+rounds(x,s.runs),1),h=S.way>0?m:S.H-m,w=half(S,h),X=s.x*w;if(h<S.foot+20||h>S.top-40||w<8*k)continue;
      for(let j=-s.high*.44;j<=s.high;j++){const r=s.w*k*(j<4?(j+s.high*.44)/(s.high*.44+4):(s.high-j)/(s.high-4)),b=airy(S,h+j);for(let i=-r;i<=r;i++)put(X+i,h+j,5,b*.7,b);if(j>0)put(X,h+j,6,b*.7,b);}
    }
    for(const s of some(own.line,x.k.amount)){
      const m=S.H*wrap(s.at+rounds(x,s.runs),1),h=S.way>0?m:S.H-m,X=round(s.x*half(S,h));
      for(let j=0;j<=s.long;j++)if(h+j>S.foot+2&&h+j<S.top){const b=airy(S,h+j);put(X,h+j,s.star?4:6,b*.77,b);}
      if(s.star&&h>S.foot+4&&h<S.top)for(const [i,j,c] of [[0,0,7],[1,0,5],[-1,0,5],[0,1,5],[0,-1,5]])put(X+i,h+j,c,airy(S,h));
    }
  },
  // one can see through it: two bright walls, little between them but grains that stream along, so that who stands there stays readable
  clear(x,S){
    const {T,back:f,seed}=x,flow=weave(seed),k=S.k,wall=max(1.2,2.6*k**.5),run=rounds(x,32)*S.way,core=S.falls?.8:.82*S.fresh;
    rows(S,null,(X,h,s,w,a)=>{
      const q=abs(s),d=(q-1)*w,hit=S.force*exp(-(((h-S.wave)/(12*k))**2)),put=(c,b)=>x.put(f,x.X+X,x.F-h,T[clamp(round(dim(c,a,X)),0,7)],b);
      if(d>0)return x.edge?d<1.4&&put(0,a*x.edge):put(d<1?3:2,(d<1?.6:.28)*a*min(1,w/6));
      const g=.7*flow(X*.3/k+40.35,h*.034/k-run)+.3*flow(X*.9+9.5,h*.06/k-run*2),spark=flow(s<0?9:20,h*.12/k-run*4);
      if(d>-(w>7?wall:1))return put(spark>.62||hit>.5?6:5,a);
      if(d>-wall-1.2&&w>9)return put(4,.75*a);
      if(q<core)return put(clamp(2.6+4.6*g+1.6*(core-q),0,7),a*(.75+.25*g));
      const b=(.1+.2*q*q+(g>.68?.4:g>.56?.2:0)*(.3+.7*x.k.amount)+.5*hit)*a;put(g>.68||hit>.4?5:g>.4?4:3,b);
    },3);
  },
  // strands with pointed heads that run one past the other in a thin veil, round a white heart
  woven(x,S){
    const {T,back:f,seed}=x,flow=weave(seed),k=S.k,own=threads(seed),put=(X,h,c,a,there=1)=>x.put(f,x.X+X,x.F-h,T[clamp(round(dim(c*cool(S,X,h),there,X)),0,7)],a);
    const wide=h=>half(S,h)*(1-.3*h/S.H)+1.6*k*(flow(3.5,h*.35/k-rounds(x,3*64)*S.way)-.5),sides=h=>{const v=wide(h);return v>.6?v:0;};
    rows(S,(h,w,a)=>{
      if(w<=.6||h<S.foot)return;
      for(const s of [-1,1]){const on=wrap(-h*.021*S.way+rounds(x,17)+(s>0?.5:0),1)<.74-.5*smooth(.5,.95,h/S.H),X=s*w;put(X+s,h,2,a*(on?.85:.4),a);put(X,h,on?5:4,a,a);if(on)put(X-s,h,4,a*.9,a);}
    },(X,h,s,w,a)=>{const q=abs(s);if(q<=1)put(X,h,q>.72?3:4,((q>.72?.28:.19)+.5*S.hot)*a,a);},0,sides);
    for(const s of some(own.strand,x.k.amount))for(let h=ceil(S.foot);h<min(S.top,S.H*s.end);h++){
      const u=wrap(-h*S.way/s.gap+rounds(x,s.runs)+s.at,1)/s.duty,w=wide(h),a=airy(S,h);if(u>1||w<3||a<.03)continue;
      const r=min(s.w*k,w*.24)*(u<.16?u/.16:1-(u-.16)/.84)**.8,b=(1-u*.5)*min(1,(S.H*s.end-h)/22+.15)*a;for(let i=-r/2;i<=r/2+.01;i+=.8)put(s.x*w*.92+i,h,6.8-3.2*u-1.8*abs(s.x)+1.5*S.hot,b,a);
    }
    for(let h=ceil(S.foot);h<min(S.top,S.H);h++){const a=airy(S,h),r=min(wide(h)*.3,(2.2+1.5*flow(17.5,h*.5/k-rounds(x,4*64)*S.way))*k*(S.foot>0?.6:1)*min(1,(S.top-h)/70+.12));for(let i=-r;i<=r+.01;i+=.8)put(i,h,abs(i)>r-1?5.3:6.6,min(1,(S.top-h)/16)*a,a);}
  },
  // a thin one on a broad foot. Twice in a round it draws in, and a beat goes up it
  pulse(x,S){
    const {T,back:f}=x,k=S.k,bump=(v,r)=>max(0,1-(v/r)**2)**2,T0=x.t+3,beat=t=>wrap(t+4.24,36)-10,answer=t=>{const u=beat(t);return .92*bump(u-2.65,5.6)+.42*bump(u-5,8.5)-.37*bump(u+3,4.5)-.18*bump(u-13,6)+.12*bump(u-18,7);};
    const own=h=>{const v=clamp(h/S.H),lag=31*(sqrt(v+.055)-sqrt(.055)),far=S.way>0?lag:14-lag,wave=answer(T0-far),base=exp(-h/(30*k));return {v,wave,after:max(0,answer(T0-far-2)),base,w:half(S,h)*(.5+.48*base-.24*v)*(1+.34*wave),band:bump(beat(T0-far)-1.8,3.1)};};
    let o=null,core=0,sway=0;
    rows(S,(h,w,a)=>{
      o=own(max(0,h));core=(1.96-o.v*1.12+o.base*.68)*(1+.55*o.wave)*k;sway=sin(h*.087-phase(x,4)*S.way)+.52*sin(h*.14-phase(x,6)*S.way);
      if(h>S.foot+2)for(const s of [-1,1]){const X=s*round(w*1.19+(2+o.after*5)*k*sin(PI*o.v)+.88*sway*s);x.put(f,x.X+X,x.F-h,T[round(dim(3,a))],.73*a);if(o.band>.15)x.put(f,x.X+X+s,x.F-h,T[round(dim(4,a))],o.band*.86*a);}
    },(X,h,s,w,a)=>{
      const r=abs(X+.5),q=abs(s+.44*sway/w);if(q>1.24)return;
      const back=bump(q-.66-.06*sway*Math.sign(s),.12),tone=r<core?(r<core*.66||o.band>.5?11:9):q<.38?8:q<.55?6:q<.82?4:3;
      x.put(f,x.X+X,x.F-h,T[clamp(round(dim(min(7,(tone+back*2.65+o.band*.81+2*S.hot)*7/11)*cool(S,X,h),a,X)),0,7)],a*(1-smooth(.84,1.24,q)));
    },w=>.3*w+2,h=>own(h).w);
  }
};
/** One shaft as it is now, with the light that hugs it and the plate it stands on. */
const stands=(x,{w=WIDE*x.k.size,top=TALL*x.k.tall,foot=0,way=1,splay=0,wave=0,force=0,hot=0,fresh=0,spear=0,hold=1,falls=false,plate=1}={})=>{
  const S={k:x.k.size,H:TALL*x.k.tall,w,top,foot,way,splay,wave,force,hot,fresh,spear,hold,falls};
  if(w<.7||hold<=.02)return;
  plate*=x.plate*hold;
  if(plate>.03){const rx=(.75+.7*plate)*w*(1+.4*hot),ry=FLAT*rx;for(let j=ceil(-ry);j<=ry;j++)for(let i=ceil(-rx);i<=rx;i++){const d=hypot((i+.5)/rx,(j+.5)/ry);if(d<1)x.put(x.back,x.X+i,x.F+j,x.T[clamp(round(6.8-4*d),2,7)],plate*(d>.8?.45:d>.6?.75:1));}x.shine(x.X,x.F-2,w*1.9,.6*plate);}
  LOOKS[x.form](x,S);
  const reach=.95*WIDE*x.k.size*(x.form==='solid'?1:.85),thin=x.form==='pulse'?.62:1;
  for(let y=ceil(-min(top,S.H));y<=-foot;y++){const h=-y,a=airy(S,h)*min(1,(h-foot+6)/20,(top-h)/16)*min(1,w/(14*S.k)),b=half(S,h)*thin,v=.42*a*(1+.9*force);if(v>.012)for(let i=floor(-b-reach);i<=b+reach;i++)x.lit(x.X+i,x.F+y,v*(1-max(0,abs(i+.5)-b)/(reach+1))**2);}
};
const DOWN=2,STAY=30,LEAVE=12,SHOOT=4,HOLD=26,THIN=16;
/** It comes down in two pictures, strikes the floor, stands and is drawn up again. */
export const striking=x=>{
  const {t,k:{size,life,tall}}=x,W=WIDE*size,H=TALL*tall,b=t-DOWN,stay=STAY*life;
  if(b<0)return stands(x,{w:W*.6,foot:H*(t<1?.7:.3),way:-1,falls:true,plate:0});
  const off=b-stay;
  stands(x,{way:-1,w:off<0?girth(W,.42,b*.33)*(.975+.025*sin(t*1.9)):W*max(0,1-off/13.5)**1.6,foot:lifted(b,stay,LEAVE,H),splay:.8*W*exp(-b*.3),wave:(10+25*b)*max(1,size),force:exp(-b*.12),hot:exp(-b/1.6),fresh:1-smooth(1,5.5,b),plate:off<0?1:1-smooth(0,8,off)});
  if(b<9)x.shine(x.X,x.F-4,W*2.7*min(1,.7+b*.1),exp(-b*.3));
};
/** It shoots up out of the floor as a spear, stands, grows thin and falls apart. */
export const bursting=x=>{
  const {t,k:{size,life,tall}}=x,u=t+.4,off=t-SHOOT-HOLD*life,gone=1-(1-clamp(off/13.5))**3;
  stands(x,{w:girth(WIDE*size,.4,u/3,.85,gone),top:TALL*tall*shot(u/3.6),hot:exp(-u/1.6),fresh:1-smooth(1,6,u),spear:1-smooth(1,4.6,u),hold:1-smooth(3,THIN,off),plate:1-smooth(0,THIN-2,off)});
  if(t<9)x.shine(x.X,x.F-4,WIDE*size*2.6,exp(-u*.28));
};
/** It stands and streams. */
export const steady=x=>stands(x,{w:WIDE*x.k.size*(1+.03*sin(phase(x,6)))});

// ---- a hoop round a shaft or round somebody. Its far half is drawn behind and its near half in front.
const RING=36,CLIMB=160,EVERY=5,LIVES=24,SCAN=28,LAST=6,PERSON=88;
const oval=(x,R,far,draw)=>{const bow=i=>sqrt(max(0,1-(i/R)**2))*R*FLAT,way=far?-1:1;for(let i=-floor(R);i<=R;i++){const y=bow(i),g=Math.atan2(way*y/FLAT,i);draw(i,way*y,min(9,floor(abs(bow(i-1)-bow(i+1))/2)),g);}};
const BANDS={
  // a fine bright line on a dark one, the far half hardly there
  line(x,{y,R,k,a},far,put){
    const r=R*(1+.32*k),w=max(1,round(x.k.size)),lay=(c,b,from,to)=>oval(x,r,far,(i,j,run)=>{for(let m=from-(far?0:run);m<=to+(far?run:0);m++)put(i,y+j+m,c,b);});
    if(far)lay(4,a*.45,0,w-1);else{lay(1,a*.78,-1,w);lay(6,a*.96,-1,w-2);}
  },
  // broad in front and thin behind, torn into strokes as it goes
  band(x,{y,R,k,a,i:n},far,put){
    const r=R*(1.18-.42*k),w=3.4*(1-k)*x.k.size,flow=weave(x.seed),torn=k*1.05;
    oval(x,r,far,(i,j,run,g)=>{
      if(torn>.35&&flow(g*9+n*3,far?9.5:3.5)<(torn-.35)*1.5)return;
      const thick=far?w*.35:w*(.5+.5*abs(sin(g))),b=a*(1-torn*.4);put(i,y+j-1,far?2:4,.8*b);
      for(let m=0;m<=thick+run*.6;m++)put(i,y+j+m,(far?5.4:6.8)-1.3*m/max(1,x.k.size)-1.5*torn,min(1,b*1.2));if(!far)put(i,y+j+floor(thick+run*.6)+1,1,.8*b);
    });
  },
  // a hem of light with strands that hang from it and lean the way it turns
  veil(x,{y,R,k,a,i:n,spin},far,put){
    const r=R*(1+.08*k),torn=max(0,k-.6)*1.25,part=v=>v-floor(v),s=x.k.size;
    oval(x,r,far,(i,j,run,g)=>{
      const w=g-spin,f=.5+.27*cos(w)+.15*sin(3*w+n*1.7)+.08*sin(7*w+n*2.9);if(f<torn)return;
      const up=j-3*sin(2*g+n*1.3)*min(1,k*6),long=round((6+22*f)*s*(far?.5:1)*(1-k)**.6*min(1,k*8+.2)),hot=cos(w)>.95&&k<.8;
      for(let m=-(run>>1);m<=long;m++){
        const v=y+up+m,e=m/(long+1);if(v>j+1)break;
        const strand=part(i*.125+m*.085);if(m>2+f*4.8&&(strand>.5||e>.7&&strand>.25))continue;
        put(i,v,far?m>1?2:k<.5?4:3:m<2?hot||k<.1?7:k<.65?6:5:e<.22?5:e<.66?4:3,min(1,a*1.6));
      }
    });
  }
};
/** One hoop `up` cells above the floor. k: how much of its way it has behind it, a: how much of it is there. */
const hoop=(x,ring)=>{
  const R=RING*x.k.spread,y=-ring.up;if(ring.a<=.02)return;
  for(const far of [true,false])if(x.side==='both'||x.side===(far?'far':'near'))BANDS[x.form](x,{R,y,...ring},far,(i,v,c,b)=>x.put(far?x.back:x.front,x.X+i,x.F+v,x.T[clamp(round(dim(c,ring.a,.8)),0,7)],b));
  // the light of the hoop lies along it, not in its middle, where somebody may stand
  for(let i=0;i<10;i++){const g=(i+.5)/10*TAU,near=sin(g)>0;if(x.side==='both'||x.side===(near?'near':'far'))x.shine(x.X+cos(g)*R,x.F+y+sin(g)*R*FLAT,12+7*x.k.spread,.34*ring.a);}
};
const spun=(x,i,k)=>(i*.37+k*1.5+threads(x.seed).ph/TAU)%1*TAU;
const above=(x,k)=>4+(CLIMB*x.k.tall-4)*k;
/** Five hoops leave the floor one after the other, quick at first, and thin out on their way. */
export const mounting=x=>{for(const {i,k} of climbing(x.t+.6,max(1,round(5*x.k.amount)),EVERY,LIVES*x.k.life))hoop(x,{i,k,up:above(x,slowing(k)),a:min(1,(1-k)*1.4),spin:spun(x,i,k)});};
/** They come again and again. */
export const streaming=x=>{const n=max(1,round(4*x.k.amount));for(const {i,k} of climbing(x.t,n,x.round/n,x.round*.52,x.round))hoop(x,{i,k,up:above(x,k**.85),a:min(1,k*9+.3,(1-k)*1.6),spin:spun(x,i,k)});};
/** One hoop goes over a body from the feet to above the head, gently at both ends, and opens there. */
export const scanning=x=>{
  const all=SCAN*x.k.life,k=clamp(x.t/all),out=clamp((x.t-all)/LAST);if(out>=1)return;
  hoop(x,{i:0,k:.12+.3*k+.5*out,up:4+PERSON*x.k.tall*(.5-.5*cos(PI*k)),a:min(1,(x.t+1)/3)*(1-out),spin:k*TAU*1.5+threads(x.seed).ph});
};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const BEAM_MATERIALS=[
  {id:'beam.shaft',name:'빛기둥',tint:'violet',from:['arcane/magic-circle-cast','ui/level-up','spawn/respawn-beam','pickups/loot-beam','scifi/teleporter-pad','holy/holy-pillar'],
    note:'바닥에 서는 굵은 빛입니다. 단단하게 꽉 찬 것, 안이 비치는 것, 빛줄기로 짠 것, 맥박처럼 뛰는 것이 있습니다. 휘거나 꼬이는 광선은 같은 카드의 「곡선」과 「나선」입니다.',begins:'beam.burst',
    draw:x=>steady({...x,k:{...x.k,tall:.4}})},
  {id:'beam.hoop',name:'오르는 고리',tint:'violet',from:['arcane/magic-circle-cast','ui/level-up','scifi/teleporter-pad'],
    note:'빛기둥이나 사람을 두르고 올라가는 고리입니다. 뒤쪽 절반과 앞쪽 절반을 따로 놓을 수 있어 사이에 인물이 섭니다. 바닥에 퍼지는 고리는 「지면 고리」에 있습니다.',begins:'beam.climb',
    draw:x=>streaming({...x,k:{...x.k,tall:.62}})}
].map(m=>({group:'beam',users:[],beam:true,...m}));
export const BEAM_FORMS={
  'beam.shaft':{name:'기둥 모양',values:{solid:'곧은 기둥',clear:'속이 비치는 기둥',woven:'줄기로 짠 기둥',pulse:'맥동하는 기둥'}},
  'beam.hoop':{name:'고리 모양',values:{line:'가는 고리',band:'굵은 고리',veil:'휘장 고리'}}
};
/** Which half of a hoop is there. */
export const BEAM_SIDES={'beam.hoop':{name:'보이는 쪽',values:{both:'앞뒤 모두',near:'앞쪽만',far:'뒤쪽만'}}};
export const BEAM_KNOBS={
  tall:{name:'높이',min:.5,max:2,step:.05,value:1,hint:'기둥의 길이와 고리가 올라가는 거리. 굵기는 그대로입니다'},
  turn:{name:'방향',min:-180,max:180,step:5,value:0,unit:'°',hint:'0이면 위로, 90이면 오른쪽으로 뻗습니다. 기둥의 밑이 제자리에 남습니다'},
  plate:{name:'바닥 빛',min:0,max:1,step:.1,value:1,hint:'기둥이 선 자리의 둥근 빛. 허공에서 뻗는 광선이면 0으로 둡니다'},
  edge:{name:'어두운 테',min:0,max:1,step:.1,value:0,always:true,hint:'밝은 배경이나 겹친 빛 위에서 모양이 보이게 두르는 어두운 선'}
};
// How far each of them reaches from the place it stands on, in cells: to both sides, up and down. It goes with the settings and not with the seed, for all that a seed changes lies inside.
const column=(side,low=.62)=>k=>[side*WIDE*k.size+4,TALL*k.tall+2,low*WIDE*k.size+6],rings=(high,more=0)=>k=>{const R=RING*k.spread;return [max(R*1.34+4,R+14+7*k.spread),high*k.tall+R*FLAT*1.34+18+more,R*FLAT*1.34+16+8*k.spread+5*k.size];};
const SHAFT=['size','tall','amount','life','turn','plate'],HOOP=['size','spread','tall','amount','life','turn'],still=list=>list.filter(k=>k!=='life');
export const BEAM_MOTIONS=[
  {id:'beam.strike',name:'내리꽂힘',note:'위에서 두 장 만에 떨어져 바닥을 치고, 서 있다가 밑에서부터 끌려 올라갑니다. 빛은 아래로 흐릅니다. 셋째 장이 바닥에 닿는 순간입니다.',materials:['beam.shaft'],knobs:SHAFT,shows:8,frames:life=>ceil(DOWN+STAY*life+LEAVE),box:column(3.05,2.7),draw:striking},
  {id:'beam.burst',name:'바닥에서 솟음',note:'첫 장부터 뾰족한 끝이 솟구치고, 서 있다가 가늘어지며 흩어집니다. 빛은 위로 흐릅니다.',materials:['beam.shaft'],knobs:SHAFT,shows:12,frames:life=>ceil(SHOOT+HOLD*life+THIN),box:column(2.65,2.65),draw:bursting},
  {id:'beam.stand',name:'서서 흐름',note:'제자리에 서서 위로 흐릅니다. 2.4초마다 이음새 없이 되풀이됩니다.',materials:['beam.shaft'],knobs:still(SHAFT),round:true,shows:12,frames:()=>ROUND,box:column(2,1.95),draw:steady},
  {id:'beam.climb',name:'차례로 올라감',note:'고리 다섯이 잇달아 바닥을 떠나 올라가며 옅어집니다. 처음이 빠릅니다.',materials:['beam.hoop'],knobs:HOOP,shows:16,frames:life=>ceil(4*EVERY+LIVES*life-1.5),box:rings(CLIMB),draw:mounting},
  {id:'beam.flow',name:'끊임없이 올라감',note:'고리 넷이 고른 사이를 두고 올라갑니다. 2.4초마다 이음새 없이 되풀이됩니다.',materials:['beam.hoop'],knobs:still(HOOP),round:true,shows:12,frames:()=>ROUND,box:rings(CLIMB),draw:streaming},
  {id:'beam.scan',name:'몸을 훑고 지나감',note:'고리 하나가 발밑에서 머리 위까지 천천히 지나가고 거기서 풀립니다. 높이를 인물의 키에 맞춥니다.',materials:['beam.hoop'],knobs:HOOP.filter(k=>k!=='amount'),shows:14,frames:life=>ceil(SCAN*life+LAST),box:rings(PERSON,4),draw:scanning}
].map(m=>({at:'floor',X:680,Y:680,W:1360,H:1360,beam:true,...m}));
const SAMPLES={'beam.shaft':k=>[2*WIDE*k.size,TALL*.4+2,1.8*WIDE*k.size+6],'beam.hoop':k=>rings(CLIMB*.62)({...k,spread:1,tall:1})};
const boxOf=(material,motion)=>motion==='loop'?SAMPLES[material]:BEAM_MOTIONS.find(m=>m.id===motion).box;
/** How far a layer reaches from the place it hangs by, in cells, whatever its seed is: [left, top, right, bottom]. The Studio takes the size of its picture from it. */
export function beamReach(material,motion,{size=1,spread=1,tall=1,turn=0}={}){
  const [side,up,down]=boxOf(material,motion)({size,spread,tall}),a=motion==='loop'?0:turn*PI/180,c=cos(a),s=sin(a),at=[[-side,-up],[side,-up],[-side,down],[side,down]].map(([x,y])=>[x*c-y*s,x*s+y*c]);
  return [min(...at.map(p=>p[0])),min(...at.map(p=>p[1])),max(...at.map(p=>p[0])),max(...at.map(p=>p[1]))];
}

// ---- one picture. It is drawn upright on a board just large enough for its settings, and turned after that.
const PAD=16,even=v=>2*ceil(v/2);
const turnedBy=(from,X,Y,a,[l,t,r,b],lamp)=>{
  const x0=even(-l)+PAD,y0=even(-t)+PAD,W=x0+even(r)+PAD,H=y0+even(b)+PAD,to=sheet(W,H,lamp),c=cos(a),s=sin(a),{w,h}=from.back;
  const A=from.back.color,B=from.front.color,L=from.front.light,a_=to.back.color,b_=to.front.color,l_=to.front.light;
  for(let j=0,o=0;j<H;j++){
    const dy=j+.5-y0;let u=X+c*(.5-x0)+s*dy,v=Y-s*(.5-x0)+c*dy;
    for(let i=0;i<W;i++,o++,u+=c,v-=s)if(u>=0&&v>=0&&u<w&&v<h){const p=(v|0)*w+(u|0);if(A[p])a_[o]=A[p];if(B[p])b_[o]=B[p];if(L[p])l_[o]=L[p];}
  }
  return {plane:to,X:x0,Y:y0};
};
/** One picture of a movement or of a sample, and the cell (X,Y) of it that lies on the place it hangs by. `material` is one of BEAM_MATERIALS; an unknown `tint` is the colour it starts with. */
export function beamPicture({motion,draw,frame,round=ROUND},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,tall=1,form,side,turn=0,plate=1,edge=0}={}){
  const {T,lamp,ink}=BEAMS[tint]??BEAMS[BEAM_MATERIALS.find(m=>m.id===material).tint],k={size,spread,amount,life,tall},[across,up,down]=boxOf(material,motion)(k);
  let X=even(across)+PAD,Y=even(up)+PAD,on=sheet(2*X,Y+even(down)+PAD,lamp);
  if(frame!==null)draw({...on,t:frame,round,seed,material,T,ink,form:form??Object.keys(BEAM_FORMS[material].values)[0],side:side??'both',plate,edge,X,F:Y,k});
  on.develop();
  if(turn&&motion!=='loop')({plane:on,X,Y}=turnedBy(on,X,Y,turn*PI/180,beamReach(material,motion,{size,spread,tall,turn}),lamp));
  if(edge>0)on.outline(T[0],edge);
  return {back:on.back,front:on.front,X,Y};
}
