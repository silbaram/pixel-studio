// Water in small pieces: what the confirmed drawings of the splash, the acid, the water orb, the geyser, the waterfall, the rain and others
// each had inside themselves. As with the lights of lights.js the sum is written once here, an effect keeps its colours, its paths and its
// moments and gives them from outside, and recompose.mjs puts the pieces back and compares every cell.
//
//   water.drop    a drop, drawn out along its way and pinched behind   splash, acid splash, water orb, life steal, rain splash; the small one of
//                                                                      two by two cells: geyser, waterfall, bleeding, bubbles; the round one
//                                                                      with a tail: water jet, wave crash
//   water.ring    a ring that lies on the water: a broken line         geyser, waterfall, water orb
//                 (also the wave crash) or a swell with a trough       rain, storm, fountain
//   water.crown   a wall of water on an ellipse, with points           drip, bleeding, toxic puddle, rain
//   water.stem    a column that stands on a wide foot, row by row      splash, rain splash, fountain, toxic puddle, bleeding, ripples
//   water.foam    foam that opens into a net on its way outward        geyser, waterfall
//   water.bubble  a disc with a rim of one cell round clear water      splash, water orb, toxic puddle, poisoned, bubbles
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {BOARD} from '../assembly-kit/kit/materials.js';
import {sheet} from './lights.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2,wrap=(v,m)=>((v%m)+m)%m;

// ---- colours: eight tones from the dark of the deep to the glint, as the drawings have them
const liquid=(name,tones,lamp)=>Object.freeze({name,T:ramp(tones),lamp});
export const LIQUIDS={
  water:liquid('푸른 물','#0a1630 #123063 #1b5596 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff',[16,58,82]),
  acid:liquid('산성 연두','#0e140a #1c3010 #2c5214 #457e18 #6aae1c #a0dc2a #dcff6a #f8ffd0',[48,72,12]),
  venom:liquid('독 초록','#0e1d14 #173320 #23552e #318232 #55b92f #8eea3f #cfff63 #f6ffc2',[14,64,12]),
  blood:liquid('핏빛','#14040a #3a0a14 #6a101c #a01824 #d42a30 #ff5a50 #ff9a8a #ffe6de',[84,18,16])
};

// ---- the brushes. `lay` puts one cell and is given what the drawing chooses its tone by; `put(plane,x,y,colour,density)` is that of the drawing.
/** The shape of a drop that moves along (c,s): `rx` long and `ry` wide, narrower behind by `taper`, never less than `least` of its width.
 *  lay(x,y,d,X,Y,h): d is 0 in the middle and 1 at the skin, (X,Y) the way from the middle, h how wide the drop is there. */
export const tear=(lay,x,y,rx,ry,c,s,{taper=.4,least=0,edge=1}={})=>{
  const R=ceil(max(rx,ry)+2);
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
    const X=floor(x)+i+.5-x,Y=floor(y)+j+.5-y,p=(X*c+Y*s)/rx,h=p<0?ry*max(least,1+p*taper):ry,q=(Y*c-X*s)/h,d=p*p+q*q;
    if(d<=(typeof edge==='function'?edge(h):edge))lay(x+i,y+j,d,X,Y,h);
  }
};
// How each drawing paints such a drop. long: how much it is drawn out at a speed, and at most; pinch: how much it narrows behind, in full from the
// speed `full` on; tone(lit,d): its tone. One smaller than `small` is a cell with others behind it: [how far, from which speed, tone, density, fixed]
export const LOOKS={
  // clear in the middle, a dark skin above, the light gathered low, one spark high on the left
  clear:{long:[.045,.8],pinch:.4,full:8,way:[0,1],small:1.15,behind:[[1.2,3,5,.9],[2.4,8,3,.75,true]],still:[.9,4,.8],
    tone:(lit,d)=>lit>.34&&d<.6?7:d>.56?(lit>.3?5:lit>-.35?3:6):lit<-.3?6:lit>.05?3:4,thin:(lit,d)=>d>.56||lit>.34?1:.72,light:[.6,.74]},
  // heavy and coloured through
  thick:{long:[.05,.75],pinch:.34,full:9,way:[0,1],small:1.05,behind:[[1.2,-1,5,1],[2.4,5,4,.9]],
    tone:(lit,d)=>lit>.34&&d<.55?7:d>.62?(lit>.35?6:lit>-.2?4:3):lit<-.34?6:lit>.1?5:4,light:[.62,.74]},
  // thin, with its rim bright on both sides
  bright:{long:[.13,.9],pinch:.35,full:0,way:[1,0],small:.9,behind:[[1.4,1.4,4,.85]],
    tone:(lit,d)=>lit>.42?7:d>.5?(lit>0?5:lit<-.5?5:2):3,thin:(lit,d)=>d>.5||lit>.42?.98:.75,light:[.6,.75]}
};
export const drop=(put,f,x,y,vx,vy,r,T,look,{dim=0,tail=1}={})=>{
  const v=hypot(vx,vy),c=v?vx/v:look.way[0],s=v?vy/v:look.way[1];
  if(r<look.small){
    put(f,x,y,T[6-dim],look.still&&dim?.85:1);let any=false;
    for(const [far,from,tone,k,fixed] of look.behind)if(v>from){any=true;put(f,x-c*far*tail,y-s*far*tail,T[tone-(fixed?0:dim)],k);}
    if(!any&&look.still&&r>look.still[0])put(f,x,y+1,T[look.still[1]],look.still[2]);
    return;
  }
  const long=1+min(look.long[1],v*look.long[0])*tail,[a,b]=look.light;
  tear((X,Y,d,dx,dy)=>{const lit=(-dx*a-dy*b)/r;put(f,X,Y,T[max(1,look.tone(lit,d)-dim)],look.thin?look.thin(lit,d):1);},x,y,r*long,r,c,s,{taper:look.pinch*(look.full?min(1,v/look.full):1)});
};
/** The smallest one with a body: two by two cells, lit from the upper left. lay(x,y,n): n is how many tones a cell is below the first. */
export const pip=(lay,x,y)=>{lay(x,y,0);lay(x+1,y,1);lay(x,y+1,2);lay(x+1,y+1,3);};
/** A drop that is flung off: a cell, two by two of them or a round bead with a spark on its shoulder, and behind it, as long as it is quick, a line of two tones that is dark at
 *  its end. `n` is 1, 2 or 3, `pull` how much of its speed the line is long and `most` how long at most; a single cell that is quicker than `quick` is brighter, and `round` paints
 *  a round one that is larger. lay(x,y,tone) puts a cell, line(x0,y0,x1,y1,tone) is the line of the drawing it works in, and tone(u) that of its part u. */
export const pearl=(lay,line,x,y,vx,vy,n,{pull=.33,most=5,quick=16/3,round}={})=>{
  const v=hypot(vx,vy)||1,c=vx/v,s=vy/v,long=min(most,v*pull);
  if(long>=1)line(x-c*(long+1),y-s*(long+1),x-c*1.2,y-s*1.2,u=>u<.45?3:n>1?5:4);
  if(n>=3){if(round)return round();film((X,Y)=>lay(X,Y,4),x,y,1.75,{exact:true});film((X,Y)=>lay(X,Y,6),x-.25,y-.25,1.15,{exact:true});lay(x-.7,y-.7,7);}
  else if(n>=2)pip((X,Y,m)=>lay(X,Y,7-m),x,y);
  else lay(x,y,v>quick?6:5);
};
/** When something thrown up with the speed `v` from the height `h` is down again, under the pull `g`. */
export const lands=(v,h,g)=>(v+sqrt(max(0,v*v+2*g*h)))/g;

/** A ring as a line that has gaps: `count` cells round (x,y), left out where cut(g) says so of the grain at that place. */
export const dashes=(lay,x,y,r,{count,flat,around=256,key=0,row=0,cut})=>{
  for(let i=0;i<count;i++){const a=i/count*TAU;if(!cut?.(grain(i/count*around+key,row)))lay(x+r*cos(a),y+r*flat*sin(a),a);}
};
/** A ring as a swell: every cell from `behind` inside to `before` outside of it. lay(i,j,o,dx,dy,d): o is how far outside of the crest it lies.
 *  `middle` is where in a cell it is measured; `trim` takes only rows and columns whose number lies within. box: [left, top, right, bottom]. */
export const swell=(lay,x,y,r,{flat,before,behind,box:[x0,y0,x1,y1],middle=.5,trim=false})=>{
  const R=r+before,from=trim?ceil:floor;
  for(let j=max(y0,from(y-R*flat));j<=min(y1-1,y+R*flat);j++)for(let i=max(x0,from(x-R));i<=min(x1-1,x+R);i++){
    const dx=i+middle-x,dy=(j+middle-y)/flat,d=sqrt(dx*dx+dy*dy),o=d-r;if(o<=before&&o>=-behind)lay(i,j,o,dx,dy,d);
  }
};
/** What such a swell is across its front: a crest, a trough behind it, and a weaker crest behind that. */
export const CREST=o=>max(0,1-abs(o)/2)-.75*max(0,1-abs(o+3.3)/2)+.4*max(0,1-abs(o+6.6)/2);

/** A wall of water that stands on an ellipse: `steps` columns side by side, each as high as the lip is there and leaning out as it goes up.
 *  tall(a,c,z,n): how high column n is at the angle a; lean(q,h): how far out it is at the part q of its height, `deep` also toward the
 *  eye; wind(q,h): how far it is blown aside. half: 1 the near side, -1 the far one. lay(x,y,q,e,h,c,z,a,n) and, after each column, lip(a,c,z,h,n). */
export const wall=(lay,x,y,{steps,columns=steps,offset=0,from=0,turn=TAU,half=0,rx,ry,flat=1,tall,lean=()=>0,deep=false,wind,step=1,whole=false},lip)=>{
  for(let n=0;n<columns;n++){
    const a=from+(n+offset)/steps*turn,c=cos(a),z=sin(a);if(half&&(z<0)!==(half<0))continue;
    const h=tall(a,c,z,n);
    for(let e=0;whole?e<=h:e<h;e+=step){const q=e/max(.1,h),out=lean(q,h);lay(x+c*(rx+out)+(wind?wind(q,h):0),y+z*(ry+(deep?out*flat:0))-e,q,e,h,c,z,a,n);}
    lip?.(a,c,z,h,n);
  }
};

/** How wide a column is that stands on a broad foot: p goes from the foot, 0, to the top, 1. */
export const foot=(thin,more,p,bend=3)=>thin+more*(1-p)**bend;
/** A column, row by row from its foot up. wide(i), mid(i): half its width and where its middle is in row i. 'cells' takes every cell whose middle
 *  is in it, otherwise whole cells are counted to both sides. lay(x,i,q,w): q goes from -1 at the left side to 1 at the right one. */
export const stem=(lay,h,{from=0,wide,mid=()=>0,fill,whole=false})=>{
  for(let i=from;whole?i<=h:i<h;i++){
    const w=wide(i),m=mid(i);if(!(w>=0))continue;
    if(fill==='cells')for(let x=floor(m-w);x<=m+w;x++){const q=(x+.5-m)/w;if(abs(q)<=1)lay(x,i,q,w);}
    else for(let x=-ceil(w);x<=w;x++)if(abs(x)<=w)lay(m+x,i,w?x/w:0,w,x);
  }
};

/** The grain of foam that runs outward: `a` is how far round it is, from 0 to 1, and r how far out. */
export const veil=(a,r,{turn=0,pitch=2.6,flow=0,around=768}={})=>grain(a*around+turn,r*pitch-flow);
/** A grain of large cells that closes on itself: n of them across and m along, so that it can go round and can run on without an end. */
const woven=(u,v,n,m,key=0)=>{
  const i=floor(u),j=floor(v),a=u-i,b=v-j,p=a*a*(3-2*a),q=b*b*(3-2*b),at=(x,y)=>grain(wrap(x,n)*37+key,wrap(y,m)*59+key*3);
  return mix(mix(at(i,j),at(i+1,j),p),mix(at(i,j+1),at(i+1,j+1),p),q);
};
/** Foam is where that grain crosses its middle. The less `open`, the thinner the threads of the net. */
export const net=(g,open)=>abs(g-.5)<open;

/** A disc by the cells: lay(x,y,d,X,Y,i,j), d is 1 at its skin. `down` is how many rows of it are below its middle. */
export const film=(lay,x,y,r,{off=0,exact=false,squash=1,down=Infinity,edge=1}={})=>{
  const R=ceil(r/min(1,squash))+(exact?1:0),L=ceil(r)+(exact?1:0);
  for(let j=-R;j<=min(R,down);j++)for(let i=-L;i<=L;i++){
    const X=(exact?floor(x)+i+.5-x:i+off)/r,Y=(exact?floor(y)+j+.5-y:j)*squash/r,d=hypot(X,Y);if(d<=edge)lay(x+i,y+j,d,X,Y,i,j);
  }
};
/** Whether a cell of such a disc belongs to its rim. */
export const skin=(d,r,wide=1)=>d>1-wide/r;

// ---- what a piece is on a board of its own. S is how much of the depth of the floor is seen, G the pull of the earth in cells a frame.
// `spread` makes an arc larger as if it were looked at from nearer: it takes the same time, so what is heavy stays heavy.
const S=.24,G=1.82,out3=k=>1-(1-clamp(k))**3,in2=k=>clamp(k)**2,ROUND=BOARD.frames,LONG=90;
/** The one with a tail, of any size. The line behind it is one cell wide, and behind a large one it is as wide as that where it leaves it and runs out to a point. */
const strung=(x,f,px,py,vx,vy,r)=>{
  const {T,put,k:{size,tail=1}}=x,long=tail*max(1,size**.8),lay=(X,Y,c)=>put(f,X,Y,T[c]);
  // from three cells across on it has a shaded side, and its spark is a spot
  const round=r<2.2?undefined:()=>{film((X,Y,d,u,v)=>{const lit=-u*.62-v*.78;lay(X,Y,d>1-1.1/r?(lit<-.45?3:4):lit>.05&&hypot(u+.2,v+.25)<.52?6:lit<-.42?4:5);},px,py,r,{exact:true});film((X,Y)=>lay(X,Y,7),px-r*.36,py-r*.42,max(.8,r*.2),{exact:true});};
  pearl(lay,(x0,y0,x1,y1,tone)=>{
    const n=ceil(max(abs(x1-x0),abs(y1-y0),1)),d=hypot(x1-x0,y1-y0)||1,ux=(y0-y1)/d,uy=(x1-x0)/d;
    for(let i=0;i<=n;i++){const u=i/n,X=x0+(x1-x0)*u,Y=y0+(y1-y0)*u,h=r<2?0:(r*.62-.5)*u;for(let q=-h;q<=h+1e-6;q+=.5)put(f,X+ux*q,Y+uy*q,T[tone(u)-(q>h*.4&&h>1?1:0)]);if(!h)put(f,X,Y,T[tone(u)]);}
  },px,py,vx,vy,r<.9?1:r<1.3?2:3,{round,pull:.33*long,most:5*long});
};
const bead=(x,f,px,py,vx,vy,r)=>{
  const {T,put,k:{size,tail=1}}=x,look=LOOKS[x.form]??LOOKS.clear;r*=size;if(x.form==='pearl')return strung(x,f,px,py,vx,vy,r);
  // between a cell and a body there is the one of two by two, with the cell that follows it
  if(r>=.9&&r<1.3){const v=hypot(vx,vy);if(v>3)put(f,px-vx/v*1.6*tail,py-vy/v*1.6*tail,T[4],.85);return pip((X,Y,n)=>put(f,X,Y,T[(look===LOOKS.thick?6:7)-n]),px,py);}
  drop(put,f,px,py,vx,vy,r,T,look,{tail});
};
/** Where a drop came down, `s` frames ago: the water gives, spits up three points and sends out a ring with gaps. */
const landing=(x,f,px,py,r,s)=>{
  const {T,put,k:{size,land=1}}=x;r*=size;if(s<0||land<=0)return;
  if(s<5){
    if(r<1.15){if(s<2)put(f,px,py-(s<1?0:1),T[s<1?7:6]);}
    else{const up=r*1.9*sin(PI*min(1,(s+.7)/5)),w=r*(1+s*.42);for(const [q,k] of [[-1.05,.6],[-.2,1.1],[.95,.5]])for(let j=0;j<up*k;j++){const end=j>up*k-1.2;put(f,px+q*w*(.7+.5*j/(up*k)),py-j,T[end?(s<2?7:6):q<0?5:4],.95);if(r>2&&!end&&j<up*k*.5)put(f,px+q*w*.7+(q<0?1:-1),py-j,T[4],.8);}}
  }
  const body=min(3.4,max(.7,r)),u=s/(6+body*2.4);if(u>=1||r<1)return;
  const R=(1.5+(4+body*3.4)*(1-(1-u)**2))*land;
  dashes((X,Y)=>put(f,X,Y,T[u<.4?6:5],u<.4?1:.9),px,py,R,{count:ceil(R*5)+6,flat:S,around:512,key:px*37%256,row:3,cut:g=>g<.06+.84*u});
};
/** Drops that are thrown: p.x, p.z and p.h are where one starts, p.vx, p.vz and p.vh how fast, p.r how large it is. `turn` tilts only how they are
 *  thrown; they come down as heavy as ever. A heavy one throws up its `kids` where it falls. */
const flight=(x,list,{t=x.t,span,keep=x.keep}={})=>{
  const {X,F,k:{spread:w}}=x,c=cos(x.turn??0),s0=sin(x.turn??0);
  for(const [i,p] of list.entries()){
    if(!keep(i))continue;let s=t-p.at;if(span)s=wrap(s,span);if(s<0)continue;
    const vx=p.vx*c+p.vh*s0,vh=p.vh*c-p.vx*s0,T=lands(vh,p.h,G),z=p.z+p.vz*min(s,T),f=z>=0?x.front:x.back,px=X+(p.x+vx*min(s,T))*w;
    if(s<T){const y=F+z*S*w-(p.h+vh*s-G*s*s/2)*w;bead(x,f,px,y,vx*w,(p.vz*S-vh+G*s)*w,p.r*(1+.06*sin(s*1.7+i)));if(p.r>1.7)x.shine(px,y,8*x.k.size,.3);continue;}
    landing(x,f,px,F+z*S*w,p.r,s-T);
    if(p.kids)flight({...x,turn:0},p.kids.map(q=>({...q,at:0,x:p.x+vx*T,z:p.z+p.vz*T})),{t:s-T-.4,keep:()=>true});
  }
};
const few=(q,r)=>r<1.7?undefined:Array.from({length:floor(r)},()=>{const a=q()*TAU,s=q.in(.6,1.9);return {vx:cos(a)*s,vz:sin(a)*s,h:.5,vh:q.in(3.2,6),r:q.in(.6,1.05)};});
const thrown=keep(seed=>{
  const q=dice(seed,2203),one=(a,s,vh,r,late,d)=>({at:late,x:cos(a)*d,z:sin(a)*d,h:q.in(1,5),vx:cos(a)*s,vz:sin(a)*s,vh,r,kids:few(q,r)});
  return Array.from({length:18},()=>one(q()*TAU,q.in(1.6,6.2),q.in(9.5,16.6),q()<.3?q.in(1.3,1.8):q.in(.7,1.1),q.in(0,1.3),4))
    .concat(Array.from({length:11},(_,i)=>one((i+q.in(-.3,.3))/11*TAU,q.in(1.6,4.4),q.in(7.6,13),i%3?q.in(1.5,2.3):q.in(2.4,3.2),q.in(.2,2.2),5)));
});
const welling=keep(seed=>{const q=dice(seed,2207);return Array.from({length:17},(_,i)=>{const side=i&1?1:-1;return {at:(i*7%17+q.in(-.3,.3))/17*ROUND,x:q.in(-3,3),z:q.in(-3,3),h:1,vx:side*q.in(.5,3),vz:q.in(-2.4,2.4),vh:q.in(7.6,12.6),r:i%4===0?q.in(2.4,3):i%2?q.in(1.4,2):q.in(.8,1.15)};});});
/** It is a blow, so its first picture has drops in it already: the clock is one frame ahead. */
export const burst=(x,list=thrown(x.seed))=>flight(x,list,{t:x.t+1});
/** One drop: it swells where it hangs, its neck gives way, it falls, opens the water and throws up a few small ones. */
const letting=keep(seed=>{const q=dice(seed,2213);return {side:q()<.5?-1:1,kids:Array.from({length:5},(_,i)=>{const a=(i+q.in(-.3,.3))/5*TAU,s=q.in(.7,2.1);return {vx:cos(a)*s,vz:sin(a)*s,h:.5,vh:q.in(4,8.2),r:q.in(.7,1.35),at:0};})};});
const HIGH=104,HANG=19;
export const fall=(x,own=letting(x.seed))=>{
  const {t,X,F,T,put,front,k:{size,spread:w}}=x,top=F-HIGH*w,R=3.1,k=clamp(t/HANG),sag=k**2.6*5,y0=top+R*.7*size+sag,s=t-HANG,down=sqrt(2*(F-y0)/w/G);
  // the thread it hangs by, and what springs back of it
  const line=s<0?sag-1:max(0,4-s*1.6);if(s<4)for(let j=0;j<line+1;j++)put(front,X,top+j,T[j<line*.5?5:6]);if(s<0||line)for(const e of [-1,1])put(front,X+e,top,T[4],.9);
  if(s<0)return bead(x,front,X,y0+.35*sin(t*1.5)*(1-k),0,k*9,R*(.35+.65*k));
  if(s<down){const v=G*s;bead(x,front,X,y0+G*s*s/2*w,0,v*w,R);x.shine(X,y0+G*s*s/2*w,9*size,.4);if(s>1.8)put(front,X+own.side,top+4+G*(s-1.8)**2/2*w,T[6]);return;}
  landing(x,front,X,F,R*1.25,s-down);landing({...x,k:{...x.k,land:(x.k.land??1)*.62}},front,X,F,R*1.25,s-down-5);
  flight(x,own.kids.map(p=>({...p,x:0,z:0})),{t:s-down-.8,keep:()=>true});
};

// ---- rings. The one that is a swell is gathered as a height first, so that rings which cross each other add up, and is lit afterwards.
const HEIGHTS={};
const pond=x=>{if(x.form!=='swell')return null;const n=x.W*x.H;return HEIGHTS[n]??={high:new Float32Array(n),lean:new Float32Array(n)};};
const heave=(x,sea,px,py,r,power,wide)=>swell((i,j,o,dx,dy,d)=>{
  const u=o/wide,o_=j*x.W+i,l=d||1;sea.high[o_]+=power*CREST(u);sea.lean[o_]+=power*(CREST(u-.6)-CREST(u+.6))*(-dx*.42+dy*.72)/l*1.5;
},px,py,r,{flat:S,before:2*wide,behind:8.6*wide,box:[0,0,x.W,x.H]});
const lit=(x,{high,lean})=>{
  const {T,put,W,H}=x;
  for(let j=0,o=0;j<H;j++)for(let i=0;i<W;i++,o++){
    const v=high[o]*.62+lean[o]*.72;if(!v)continue;high[o]=lean[o]=0;
    const g=grain(i*5.5+x.seed,j*13+x.t*1.3),f=j<x.F?x.back:x.front;
    if(v>.8)put(f,i,j,T[g>.7?7:6]);else if(v>.52)put(f,i,j,T[g>.35?6:5],.95);else if(v>.32)put(f,i,j,T[5],.85);else if(v>.18)put(f,i,j,T[4],.7);else if(v>.1)put(f,i,j,T[3],.42);
    else if(v<-.42)put(f,i,j,T[1],.6);else if(v<-.2)put(f,i,j,T[2],.42);else if(v<-.1)put(f,i,j,T[2],.2);
  }
};
const lined=(x,px,py,r,tone,k,gap,key)=>dashes((X,Y,a)=>{const f=sin(a)<0?x.back:x.front;x.put(f,X,Y,x.T[tone],k);if(x.k.size>1.3)x.put(f,X,Y+1,x.T[max(1,tone-2)],k*.9);},px,py,r,{count:ceil(r*6.4)+6,flat:S,around:512,key,row:key,cut:g=>g<gap});
/** One ring at the part u of its life that opens to R cells: three lines behind one another, or one train of waves. */
const opening=(x,sea,px,py,R,u,key,start=3)=>{
  if(u<=0||u>=1)return;
  if(x.form==='swell')return heave(x,sea,px,py,start+(R-start)*(1-(1-u)**2.4),1.35*(1-u)**1.35*min(1,.45+u*8),(.8+.8*u)*x.k.size*min(1.5,.75+R/90));
  const gap=.1+.82*u**1.5;
  for(const [lag,tone] of [[0,u<.35?7:6],[.12,5],[.26,4]]){const q=u-lag;if(q<=0)continue;const r=start+(R-start)*out3(q);if(!lag&&R>20)lined(x,px,py+1.2,r,3,.8,gap,key);lined(x,px,py,r,tone,1,gap,key+lag*90);}
};
export const spreading=x=>{const sea=pond(x),{t,X,F,k:{spread:w,life}}=x;opening(x,sea,X,F,76*w,(t+.6)/(24*life),x.seed*31%200);if(x.form==='swell'){opening(x,sea,X,F,50*w,(t-4.4)/(22*life),0);lit(x,sea);}x.shine(X,F,60*w,.3*(1-t/(24*life)));};
// Where drops keep falling: dealt over the floor so that no two that are open lie on each other.
const places=keep(seed=>{const q=dice(seed,2221);return Array.from({length:24},(_,i)=>{const c=i*7%24;return {t0:(i+q.in(-.4,.4))/24*LONG,life:q.in(20,32),x:(c%6-2.5)*31+q.in(-10,10),z:(floor(c/6)-1.5)*46+q.in(-14,14),R:q.in(9,21),key:q()*256};});});
export const patter=(x,list=places(x.seed))=>{
  const sea=pond(x),{t,X,F,T,put,k:{spread:w}}=x;
  for(const [i,p] of list.entries()){
    if(!x.keep(i))continue;const s=wrap(t-p.t0,LONG),px=X+p.x*w,py=F+p.z*S*w;if(s>=p.life)continue;opening(x,sea,px,py,p.R*(.8+.3*w),(s+.5)/p.life,p.key,1.5);
    if(s<3){const f=py<F?x.back:x.front;for(let j=0;j<[3,4,2][floor(s)];j++)put(f,px,py-j,T[j>1?7:5]);}
  }
  if(x.form==='swell')lit(x,sea);
};
const dripping=x=>{const sea=pond(x);for(let i=0;i<3;i++)opening(x,sea,x.X,x.F,46,(wrap(x.t-i*20,ROUND)+.5)/36,(x.seed*31+i*71)%200);if(x.form==='swell')lit(x,sea);};

// ---- the crown. One looks through the near wall at the far one; its lip runs up to points, and these let go of beads.
const pointed=keep(seed=>{const q=dice(seed,2237),n=9,own=q()*TAU;return {n,own,u:q()*256,v:q()*256,tips:Array.from({length:n},(_,i)=>({a:own+(i+q.in(-.22,.22))/n*TAU,l:i%3===1?q.in(.25,.45):q.in(.6,1),out:q.in(1.4,3),vh:q.in(3.6,7),r:i%3?q.in(1,1.7):q.in(1.9,2.6)}))};});
const crowned=(x,{X,F,k,R,tall,own=pointed(x.seed)})=>{
  const {T,put}=x,torn=x.form==='torn',W=x.W,tilt=sin(x.turn??0)*.8;
  const lip=a=>{let h=0;for(const p of own.tips){const d=wrap(a-p.a+PI,TAU)-PI;h=max(h,exp(-((d/.17)**2))*p.l);}return h;};
  for(const half of [-1,1]){
    const cells=new Map();
    wall((px,py,q,e,h,c,z,a)=>{
      const edge=e>h-1.3,hole=torn?grain(a/TAU*512+own.u,e*3.4/x.k.size+own.v-k*20):1,rip=.18+.42*k;if(torn&&q>.26&&!edge&&hole<rip)return;
      const streak=grain(a/TAU*1024+own.v,q*30+own.u-k*30),side=abs(c),lace=torn&&q>.26&&hole<rip+.08;let tone,al;
      if(half<0)[tone,al]=(edge||lace)&&side<.94?[5,.95]:[q>.66?3:2,streak>.68?.86:.7];
      else [tone,al]=edge&&side<.86?[side<.8&&c<.4?7:6,1]:lace?[6,.95]:side>.9?[c<0?6:4,.92]:q<.1?[5,.9]:streak>.74?[c<.1?6:5,.85]:streak>.56?[5,.5]:streak<.2?[3,.5]:[c<0?5:4,.32];
      const o=floor(py)*W+floor(px),was=cells.get(o);if(!was||was[1]*20+was[0]<al*20+tone)cells.set(o,[tone,al]);
    },X,F,{steps:ceil(R*9),half,rx:R,ry:R*S,flat:S,tall:a=>tall*(.5+.62*lip(a)),lean:q=>R*q**1.7*.42,deep:true,wind:(q,h)=>tilt*h*q*q,step:.6});
    // where two columns part from each other nothing is left open between them
    for(const [o,c] of [...cells])for(const step of [1,W])if(!cells.has(o+step)&&cells.has(o+2*step))cells.set(o+step,torn?c:[min(c[0],cells.get(o+2*step)[0]),c[1]]);
    for(const [o,[tone,al]] of cells)put(half<0?x.back:x.front,o%W,floor(o/W),T[tone],al);
  }
};
export const crown=(x,{t=x.t,span=17*x.k.life,wide=1,X=x.X,F=x.F,own=pointed(x.seed),keep=x.keep}={})=>{
  const {k:{size,spread:w}}=x,k=(t+.6)/span,R=(6+19*(1-(1-clamp(k))**1.9))*w*wide,tallest=30*size*wide,at=span*.26;
  const falls=span*.84,since=(t-falls)/(span*.62);if(t>=0&&t<falls)crowned(x,{X,F,k,R,tall:tallest*sin(min(1,k*1.02+.1)*PI)**.8*(1-.2*k),own});
  // it comes down all round at once and sends that on as a ring
  else if(since>=0&&since<1)for(const [lag,tone] of [[0,since<.4?7:6],[.22,5]])if(since>=lag)lined(x,X,F,R*(1.02+.34*(1-(1-since+lag)**2)),tone,1,.12+.8*since,own.u+lag*90);
  if(t>=at){const r0=(6+19*(1-.74**1.9))*wide*1.3;flight({...x,X,F,turn:(x.turn??0)*.4},own.tips.map(p=>({at,x:cos(p.a)*r0,z:sin(p.a)*r0,h:tallest/w*(.45+.5*p.l),vx:cos(p.a)*p.out*wide,vz:sin(p.a)*p.out*wide,vh:p.vh*sqrt(wide),r:p.r*min(1,wide+.15)})),{t,keep});}
  x.shine(X,F-tallest*.4,(24+R),.42*max(0,1-k));
};
const crowns=x=>{for(const [i,[px,py,wide]] of [[-30,-8,.66],[27,2,.74],[-4,12,.7]].entries())crown(x,{t:wrap(x.t-i*20,ROUND),span:17,wide,X:x.X+px*(.6+.4*x.k.size),F:x.F+py,own:pointed(x.seed+i*13),keep:()=>true});};

// ---- the column. It necks as it climbs, throws off its bead, thins, and comes down upon its own foot.
const watery=(q,g,low)=>q<-.6?6:q<-.22?(g>.72?7:5):q<.2?(g>.55?4:3):q<.6?(g>.4?5:4):low?5:g>.6?6:3;
const spout=u=>54*(out3(u/.12)-in2((u-.15)/.28));
export const rebound=(x,own=letting(x.seed))=>{
  const {t,X,F,T,put,front,k:{size,spread:w,life}}=x,u=(t+.8)/30/life,tall=spout(u)*w,side=own.side,pinch=3.6*life,thick=size**.8;
  if(tall>1.5){
    const gone=smooth(.13,.4,u),bulb=t<pinch,up=r=>clamp(1-r/tall),v=x.seed%97;
    stem((px,r,q)=>put(front,px,F-r,T[watery(q,grain((px-X)*8/thick+v,r*3.4-t*7),r<5)],q>-.22&&q<.6?.86:.97),tall+(bulb?4*thick:0),{from:-1,fill:'cells',mid:r=>X+side*(1.5*sin(r*.055+.4)+.6*sin(r*.2-t*.7)*(1-up(r))),wide:r=>{
      const neck=1+(.2+.62*gone)*sin(r*.44-t*1.25+v)*(1-up(r)*.8),tip=bulb&&r>tall-4.6*thick?sqrt(max(0,1-((r-tall+thick)/(4.2*thick))**2))*3.9:0,half=max(tip,foot(1.5,3.4,1-up(r),2.6)*neck)+9*exp(-max(0,r)/2.6)*(1-.3*gone);return half*thick<.62?-1:half*thick;}});
    x.shine(X,F-tall*.5,14+tall*.4,.32);
  }
  if(t<pinch)return;
  const from=spout(pinch/30/life),beads=[[0,3,3.7,3.4,.3],[1.2,-5,1.6,1.7,-.45],[2.4,-7,.6,1.2,.5]];
  flight(x,beads.map(([late,h,vh,r,vx],i)=>({at:pinch+late*life,x:side*1.2,z:.4,h:from+h,vx:side*vx,vz:0,vh,r,kids:i?undefined:own.kids})),{keep:()=>true});
};
// What has turned over at the head comes down in strands: nine ways out, and along each of them the water leaves in lumps that part as they fall.
const spilling=keep(seed=>{const q=dice(seed,2239),n=9;return Array.from({length:n},(_,i)=>{const a=(i*4%n+q.in(-.25,.25))/n*TAU+.35,s=q.in(2.1,3);return {vx:cos(a)*s,vz:sin(a)*s,vh:q.in(1.6,3.4),late:q(),every:ROUND/round(q.in(13,18)),r:q.in(.95,1.35),loose:q.in(1.2,2.6)};});});
/** A column that goes on rising: streaks run up in it and slow down with the water, and at its head it turns over and falls. high(t): how tall it is then. */
const standing=(x,high,{on=1,first=-1e9}={})=>{
  const {t,X,F,T,put,front,back,seed,k:{size,spread:w}}=x,tall=high(t),ph=TAU*t/ROUND,thick=size**.8,pull=1.3,list=spilling(seed);
  const strands=near=>{for(const [i,p] of list.entries()){
    if((p.vz>=0)!==near||!x.keep(i))continue;const f=near?front:back,n=max(1,round(p.r*1.5*thick)),dim=near?0:1;
    for(let m=floor((t-24)/p.every);m<=t/p.every+1;m++){
      const at=(m-p.late)*p.every,s=t-at,h=high(at)/w;if(s<-p.every||at<first||h<12)continue;
      const T1=lands(p.vh,h,G),z=p.vz*T1*S,o=grain(m*17+i*5,seed),long=p.every*mix(1.02,.34,smooth(.1,.75,s/T1))*(.8+.4*o);
      // a lump is as long as the water that left in its time; it stretches with its speed and draws together at its ends
      if(s<T1)for(let q=max(0,s-long);q<=min(s,T1);){
        const v=p.vh-G*q,k=long?(s-q)/long:0,px=X+(p.vx*q+Math.sign(p.vx)*1.5)*w,py=F+p.vz*q*S*w-(h+p.vh*q-G*q*q/2)*w,wide=k>.25&&k<.85||s<2.5?n:max(1,n-1);
        for(let e=0;e<wide;e++)put(f,px+e-(wide>>1),py,T[max(2,(e?e===wide-1&&wide>1?4:5:q<1.6?7:k<.3?7:6)-dim)],.96);
        q+=.8/max(1,hypot(p.vx,v)*w);
      }
      else if(o>.4)landing(x,f,X+p.vx*T1*w,F+z*w,o>.7?p.r*1.35:.8,s-T1);
    }
  }};
  strands(false);
  if(tall>=2){
    const rise=sqrt(2*pull*tall/w),went=r=>(rise-sqrt(max(0,rise*rise-2*pull*r/w)))/pull,mid=r=>X+sin(ph*2+r/tall*4)*.9*(r/tall)*thick;
    // the streaks are as old as the water that carries them: 1.5 cells of grain a frame, ninety to a round
    const streak=(u,r,key)=>woven(u,(went(r)-t)*1.5,64,90,key+seed%40);
    stem((px,r,q)=>{const u=(px-mid(r))/thick,g=streak(u*.9+40,r,3),e=streak(u*1.7+20,r,71),up=r/tall;
      put(front,px,F-r,T[q<-.62?(g>.6?6:5):q<-.1?(g>.3?7:6):q<.3?(g>.58?7:g>.3?6:5):q<.68?(e>.62?6:e>.3?4:5):e>.55?4:3],q>.62?.94:.98);},tall,
      {from:-1,fill:'cells',mid,wide:r=>(2.5+1.3*(r/tall)**3+(streak(12,r,9)-.5)*1.1+6.5*exp(-max(0,r)/2.4))*thick*on});
    // the head: a low dome of the water that has stopped and is turning over
    const m=mid(tall),Y=F-tall,R=6.4*thick*on;
    for(let j=-ceil(R*.62);j<=R*.5;j++)for(let i=-ceil(R);i<=R;i++){
      const u=(i+.5)/R,v=(j+.5)/(R*(j<0?.6:.5)),d=hypot(u,v),g=woven(atan2(v,u)/TAU*18,d*2.4-t*.2,18,12,31);if(d>.8+.36*g||v>.12&&abs(u)<.6)continue;
      const L=-u*.42-v*.62+(g-.5)*.9;put(front,m+i,Y+j,T[L>.24?7:L>-.12?6:L>-.5?5:4],.98);
    }
    x.shine(m,Y,26*thick,.36);x.shine(X,F-tall*.4,24,.22);
  }
  strands(true);
};
const RISE=8,HOLD=30,SINK=13;
export const gush=x=>{
  const {t,k:{spread:w,life}}=x,hold=RISE+HOLD*life;
  // it has to have risen before anything can fall from it, and what is in the air when it sinks still comes down
  standing(x,t=>94*w*(out3((t+.7)/RISE)*(1-in2((t-hold)/SINK)))*(t<-.7?0:1),{first:RISE*.5,on:1-.35*smooth(hold,hold+SINK,t)});
};

// ---- foam: bubbles that lie side by side on the water. Seen from above their walls are a net; it runs outward from where it was made, its cells
// grow with the way round, the walls thin out, and one after another they give way.
const lace=(x,{from,to,out,worn=0,k=1})=>{
  const {X,F,T,put,k:{size},seed}=x,n=max(12,round(26/size)),deep=13*size,m=6,key=seed*7%97,low=floor((from-out)/deep)-1,rows=ceil((to-from)/deep)+3,at=[];
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const J=wrap(j+low,m)*59+key,a=(i+(j&1)*.5+(grain(i*37,J)-.5)*1.3)/n*TAU,r=max(.5,(j+low+.5+(grain(i*41+99,J)-.5)*1.1)*deep+out);at.push([r*cos(a),r*sin(a),i*37+J,r<from]);
  }
  const wall=(dx,dy)=>{
    const r=hypot(dx,dy);if(r>to||r<from-deep)return null;
    const J=floor((r-out)/deep)-low,A=atan2(dy,dx)/TAU*n;let one=1e9,two=1e9,p,q;
    for(let j=max(0,J-1);j<=min(rows-1,J+1);j++){const I=floor(A-(j&1)*.5);for(let i=I-2;i<=I+2;i++){const c=at[j*n+wrap(i,n)],d=(c[0]-dx)**2+(c[1]-dy)**2;if(d<one){two=one;q=p;one=d;p=c;}else if(d<two){two=d;q=c;}}}
    // how far it is to the wall between the two, as it is seen: the floor is looked at from low, so a wall that lies across looks nearer
    const nx=q[0]-p[0],ny=q[1]-p[1],far=(two-one)/2/hypot(nx,ny/S),u=r/to;if(p[3])return null;
    return {u,far,g:.5+far*.1,gone:grain((p[2]+q[2])*13+7,(p[2]*q[2])%251)<max(0,u-.25)*.62+worn*.75};
  };
  const young=max(0,1-from/deep*.6);
  for(let y=-ceil(to*S);y<=to*S;y++)for(let i=-ceil(to);i<=to;i++){
    const dx=i+.5,dy=(y+.5)/S,c=wall(dx,dy);if(!c)continue;const f=dy<0?x.back:x.front,{u,g,far}=c;
    if(!c.gone&&net(g,(.085-.035*u)*(1-.35*worn)+.06*smooth(.3,0,u)*young))put(f,X+i,F+y,T[u<.34?7:u<.7?6:5],(1-.35*u)*k*(1-.3*worn));
    // each wall throws a little shade before itself, and there is a skin of milk between those that are still young
    else if(!c.gone&&far<1.9&&dy>0)put(f,X+i,F+y,T[3],.5*(1-.6*u)*k*(1-worn));
    else if(u<.6)put(f,X+i,F+y,T[4],.42*(1-u/.6)*k*(1-worn));
  }
};
export const froth=x=>{const {t,X,F,k:{spread:w,life}}=x,k=(t+.6)/(42*life);if(k>=1)return;const to=(12+58*out3(k*2.4))*w;lace(x,{from:to*.72*smooth(.12,.95,k),to,out:to*.7+t*.3,worn:smooth(.4,1,k)});x.shine(X,F,to,.26*(1-k));};
const milling=x=>{lace(x,{from:0,to:62,out:x.t*6*13*x.k.size/ROUND});x.shine(x.X,x.F,60,.2);};

// ---- bubbles
const bubble=(x,f,px,py,r,{dome=false,squash=1}={})=>{
  const {T,put}=x;if(r<.5)return;
  if(r<1.2){put(f,px,py,T[6]);if(r>.8)put(f,px+1,py+1,T[3],.8);return;}
  // four by four without its corners is the smallest one that is hollow
  if(r<2.1){for(let j=0;j<4;j++)for(let i=0;i<4;i++){const rim=i===0||i===3||j===0||j===3;if((i===0||i===3)&&(j===0||j===3))continue;put(f,px-1+i,py-1+j,T[!rim?3:i+j<3?7:i+j<4?5:4],rim?.95:.3);}return;}
  if(x.form==='slime')return film((X,Y,d,u,v)=>{if(dome&&v>.18)return;const lit=-.6*u-.7*v,thru=max(0,.45*u+.8*v);put(f,X,Y,T[skin(d,r,1.05)?(lit>.35?3:2):lit>.42&&d<.78&&hypot(u+.36,v+.42)<.27+.12/r?7:clamp(round(3.6+1.1*lit+4.4*thru*thru),0,7)]);},px,py,r,{exact:true,squash});
  film((X,Y,d,u,v,i,j)=>{
    if(dome&&j>0&&d>.8)return;
    if(skin(d,r,1.15))put(f,X,Y,T[dome?(i<0?6:5):i+j<-r*.3?6:i+j>r*.5?5:4],.95);else put(f,X,Y,T[u+v>.62?6:4],u+v>.62?.55:.24);
  },px,py,r,{off:dome?.5:0,down:dome?1:Infinity,squash});
  put(f,px-r*.42,py-r*.5,T[7]);if(r>3.2){put(f,px-r*.42+1,py-r*.5-1,T[7]);put(f,px-r*.42,py-r*.5+1,T[6],.9);}
};
/** It is gone in one frame: a ring of cells, and a few drops that are flung off and fall. */
const pop=(x,f,px,py,r,s)=>{
  const {T,put}=x;if(s<1.8)for(let i=0;i<14;i++){const a=i/14*TAU,d=r+.8+s*1.6;put(f,px+cos(a)*d,py+sin(a)*d*.9,T[i&1?7:6]);}
  if(r>1.6)for(let i=0;i<7;i++){const a=-PI/2+(i-3)*.5+.2*sin(px+i*9),v=1.1+.9*grain(px*7+i*40,9),m=(1-exp(-s*.16))/.16,k=s/8;if(k<1){const X=px+cos(a)*(r+v*m),Y=py+sin(a)*(r+v*m)+.14*s*s;put(f,X,Y,T[k<.4?7:k<.7?6:5]);if(r>3&&k<.6)put(f,X,Y+1,T[4]);}}
};
const climbing=(seed,n,salt)=>{const q=dice(seed,salt);return Array.from({length:n},(_,i)=>{const r=i%4===0?q.in(3.6,5):i%2?q.in(1.9,3):q.in(.9,1.5);return {at:(i*5%n+q.in(-.3,.3))/n,x:q.in(-15,15),r,v:(60+9*r+q.in(-8,8))/30,w:q.in(.1,.2),ph:q()*TAU,swing:r<2?.8:(1.2+r*1.1)*(1-.25*smooth(4,5.2,r)),lag:2+r*.9,near:q()<.6};});};
const quick=keep(seed=>climbing(seed,24,2243)),steady=keep(seed=>climbing(seed,16,2251));
// Its way up, which the bubbles of the sea take too: how far it has come `s` frames after it let go, for it gathers speed; how far it has swung aside by the part k of the way;
// how large it is there; and how large it is while it swells at its mouth, at the part k of that.
export const risen=({v,lag},s)=>v*(s-lag*(1-exp(-s/lag))),swung=({swing,ph},turn,k)=>(sin(turn)-sin(ph))*swing*smooth(0,.25,k),turned=({w,ph},s)=>s*w*1.25+ph,grown=(r,k)=>r*(1+.45*k),swollen=(r,k)=>r*sqrt(k);
/** One bubble on its way up: it swells where it is made, lets go, gathers speed, grows and swings, and bursts at the top. */
const rising=(x,p,age,high)=>{
  const {X,F,k:{size,spread:w}}=x,f=p.near?x.front:x.back,grow=4+p.r;if(age<0)return;
  if(age<grow)return bubble(x,f,X+p.x*w,F-p.r*size*.6,swollen(p.r*size,age/grow));
  const s=age-grow,k=risen(p,s)/high,turn=turned(p,s);
  const at=k=>[X+p.x*w*(1+.5*k)+swung(p,turn,k)*w,F-(p.r*.6*size+k*high*w),grown(p.r,k)*size];
  if(k<1){const [px,y,r]=at(k),big=smooth(3.4,5.4,r);bubble(x,f,px,y,r,{squash:1+big*(.12+.08*sin(age*.6+p.ph))});if(r>2.4)x.shine(px,y,r*2+4,.22);return;}
  const [px,y,r]=at(1),since=s-p.lag-high/p.v;pop(x,f,px,y,r,since);
};
export const climb=(x,list=quick(x.seed))=>{for(const [i,p] of list.entries())if(x.keep(i))rising(x,p,x.t/x.k.life-p.at*30,92);};
const fizz=x=>{for(const p of steady(x.seed))rising(x,p,wrap(x.t-p.at*ROUND,ROUND),80);};
const blisters=keep(seed=>{const q=dice(seed,2267);return Array.from({length:26},(_,i)=>{const c=i*11%26;return {t0:(i+q.in(-.4,.4))/26*LONG,life:q.in(15,30),x:(c%7-3)*17+q.in(-6,6),z:(floor(c/7)-1.4)*30+q.in(-11,11),r:i%3===0?q.in(5.4,8.6):q.in(1.8,4.2),ph:q()*TAU};}).sort((a,b)=>a.z-b.z);});
/** Bubbles that heave up the surface, tremble, and burst one after another. */
export const simmer=(x,list=blisters(x.seed))=>{
  const {t,X,F,k:{size,spread:w}}=x;
  for(const [i,p] of list.entries()){
    if(!x.keep(i))continue;const s=wrap(t-p.t0,LONG),k=s/p.life,px=X+p.x*w,py=F+p.z*S*w,f=p.z<0?x.back:x.front;
    if(k<1){const r=p.r*size*(.2+.8*k**.6)*(k>.82?1.06+.06*(floor(s)&1?1:-1):1);bubble(x,f,px,py-(x.form==='slime'?r*.2:0),r,{dome:true,squash:1-.06*sin(s*1.1+p.ph)});if(r>3)x.shine(px,py-r*.4,r*1.8+4,.3*k);}
    else if(s<p.life+8){const r=p.r*size,e=s-p.life;pop(x,f,px,py-r*.4,r,e);if(r>2.4&&e<7)lined(x,px,py,r*(1+e*.34),e<3?6:5,1-e/9,.1+e*.1,p.ph*30);}
  }
};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. All of
 *  them stand on the floor. */
export const WATER_MATERIALS=[
  {id:'water.drop',name:'물방울',from:['water/splash','nature/acid-splash','water/water-orb','shadow/life-steal','water/rain-splash','water/geyser','water/waterfall','status/bleeding'],note:'빠를수록 지나온 쪽으로 길게 늘어나는 물방울입니다. 떨어진 자리에는 잔물결이 번집니다.',begins:'water.burst',draw:x=>flight(x,welling(x.seed),{span:ROUND})},
  {id:'water.ring',name:'파문',from:['water/geyser','water/waterfall','water/water-orb','weather/rain','weather/storm','water/fountain'],note:'물 위에 납작하게 누워 퍼지는 물결입니다. 바깥으로 갈수록 선이 끊어지며 사라집니다.',begins:'water.spread',draw:dripping},
  {id:'water.crown',name:'물 왕관',from:['water/drip','status/bleeding','nature/toxic-puddle','weather/rain'],note:'부딪친 자리에서 둥글게 일어서는 얇은 물막입니다. 뾰족한 끝에서 방울이 떨어져 나갑니다.',begins:'water.splash',draw:crowns},
  {id:'water.stem',name:'물기둥',from:['water/splash','water/rain-splash','water/fountain','nature/toxic-puddle','status/bleeding','water/ripples'],note:'넓은 밑동에서 가늘게 솟는 물입니다. 꼭대기에서 방울이 떨어져 나와 다시 내려옵니다.',draw:x=>{const tall=84*min(1.2,x.k.size**.3);standing(x,()=>tall);}},
  {id:'water.foam',name:'포말 그물',from:['water/geyser','water/waterfall'],note:'물 위에 퍼지는 흰 거품 막입니다. 바깥으로 밀려가며 그물처럼 구멍이 나고 풀립니다.',draw:milling},
  {id:'water.bubble',name:'맑은 거품',from:['water/splash','water/water-orb','nature/toxic-puddle','status/poisoned'],note:'가장자리만 밝고 속이 비치는 거품입니다. 부풀다가 한순간에 터집니다.',draw:fizz}
].map(m=>({group:'water',tint:'water',users:[],water:true,...m}));
export const WATER_FORMS={
  'water.drop':{name:'방울 모양',values:{clear:'맑은 방울',thick:'걸쭉한 방울',bright:'테가 밝은 방울',pearl:'꼬리 달린 구슬'}},
  'water.ring':{name:'물결 모양',values:{line:'끊어진 물결선',swell:'빛 받는 물결'}},
  'water.crown':{name:'물막 모양',values:{points:'이어진 물막',torn:'구멍 난 물막'}},
  'water.bubble':{name:'거품 모양',values:{film:'맑은 거품',slime:'걸쭉한 거품'}}
};
export const WATER_KNOBS={
  tail:{name:'늘어짐',min:0,max:2,step:.1,value:1,hint:'빠른 방울이 지나온 쪽으로 늘어나는 정도'},
  land:{name:'떨어진 자리',min:0,max:2,step:.1,value:1,hint:'방울이 바닥에 닿은 자리에 번지는 잔물결. 0이면 남기지 않습니다'},
  turn:{name:'방향',min:-90,max:90,step:5,value:0,unit:'°',hint:'물이 튀거나 기우는 쪽. 떨어지는 방향은 바뀌지 않습니다'},
  edge:{name:'어두운 테',min:0,max:1,step:.1,value:0,always:true,hint:'밝은 배경이나 겹친 빛 위에서 모양이 보이게 두르는 어두운 선'}
};
/** `shows` is the frame that a still picture is taken from, where the fullest one is not what it is about. */
export const WATER_MOTIONS=[
  {id:'water.burst',name:'위로 튀어 흩어짐',note:'부딪친 자리에서 크고 작은 방울이 솟았다가 저마다 떨어져 잔물결을 남깁니다.',materials:['water.drop'],knobs:['size','spread','amount','tail','land','turn'],W:480,H:290,X:240,Y:232,shows:8,frames:()=>37,draw:x=>burst(x)},
  {id:'water.fall',name:'맺혔다가 떨어짐',note:'위에서 방울 하나가 맺혀 늘어지다가 떨어지고, 바닥에서 작은 방울이 튑니다.',materials:['water.drop'],knobs:['size','spread','tail','land'],W:220,H:290,X:110,Y:250,frames:()=>58,draw:x=>fall(x)},
  {id:'water.spread',name:'한 번 퍼짐',note:'한 자리에서 물결이 빠르게 열리다 느려지며 끊어집니다.',materials:['water.ring'],knobs:['size','spread','life'],W:360,H:140,X:180,Y:70,frames:life=>ceil(27*life),draw:x=>spreading(x)},
  {id:'water.patter',name:'여기저기 번짐',note:'비가 듣듯 곳곳에 작은 물결이 번집니다. 3초마다 이음새 없이 되풀이됩니다.',materials:['water.ring'],knobs:['size','spread','amount'],round:true,W:440,H:160,X:220,Y:84,frames:()=>LONG,draw:x=>patter(x)},
  {id:'water.splash',name:'솟았다가 무너짐',note:'물막이 둥글게 일어서 벌어지고, 끝에서 방울을 놓은 뒤 무너집니다.',materials:['water.crown'],knobs:['size','spread','amount','life','land','turn'],W:360,H:240,X:180,Y:190,frames:life=>ceil(max(17*life,4.5*life+15))+13,draw:x=>crown(x)},
  {id:'water.rebound',name:'되튀어 솟음',note:'물기둥이 단번에 솟아 끝에서 방울을 놓고 제 밑동으로 내려앉습니다.',materials:['water.stem'],knobs:['size','spread','life','land'],W:260,H:260,X:130,Y:222,frames:life=>ceil(max(13*life,3.6*life+12)+22),draw:x=>rebound(x)},
  {id:'water.gush',name:'솟구쳤다 가라앉음',note:'물기둥이 솟아 한동안 서 있다가 힘이 빠지며 가라앉습니다.',materials:['water.stem'],knobs:['size','spread','amount','life','land'],W:320,H:330,X:160,Y:290,frames:life=>ceil(RISE+HOLD*life+SINK)+15,draw:x=>gush(x)},
  {id:'water.froth',name:'번졌다가 풀림',note:'한 자리에서 거품 막이 밀려 나가며 구멍이 나고 풀려 사라집니다.',materials:['water.foam'],knobs:['size','spread','life'],W:360,H:140,X:180,Y:70,frames:life=>ceil(42*life),draw:x=>froth(x)},
  {id:'water.climb',name:'떠오르다 터짐',note:'바닥에서 거품이 잇달아 생겨 흔들리며 떠오르고, 커지다가 터집니다.',materials:['water.bubble'],knobs:['size','spread','amount','life'],W:240,H:270,X:120,Y:238,frames:life=>ceil(94*life),draw:x=>climb(x)},
  {id:'water.simmer',name:'수면에서 부풀어 터짐',note:'물 위로 거품이 부풀어 떨다가 하나씩 터집니다. 3초마다 이음새 없이 되풀이됩니다.',materials:['water.bubble'],knobs:['size','spread','amount'],round:true,W:360,H:170,X:180,Y:110,frames:()=>LONG,draw:x=>simmer(x)}
].map(m=>({at:'floor',water:true,...m}));

/** One picture of a movement or of a sample. `material` is one of WATER_MATERIALS; an unknown `tint` is the blue of water. */
export function waterPicture({W,H,X,Y,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,form,tail=1,land=1,turn=0,edge=0}={}){
  const {T,lamp}=LIQUIDS[tint]??LIQUIDS.water,on=sheet(W,H,lamp);
  if(frame!==null)draw({...on,W,H,t:frame,seed,material,T,form,turn:turn*PI/180,X,F:Y,k:{size,spread,amount,life,tail,land},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});
  if(edge>0)on.outline(T[0],edge);
  on.develop();
  return {back:on.back,front:on.front};
}
