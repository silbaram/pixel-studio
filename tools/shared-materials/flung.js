// What a blow flings off and the floor gets back, as the original effects throw it: straight sparks that jump off the floor, and sand that stays lying on it. Neither is a material of its own.
// The brushes and the steps were here before, `dart` and `leap` in flames.js and `grit` and `settle` in earth.js, and the materials are those of the assembly kit and of earth.js. This file gives
// them the other look and one more way to go. recompose-layers.mjs puts both pieces back into the confirmed drawings.
//
//   spark.streak   looks:  a line that thins out, as in the kit, or the straight spark with a hot head and a cooler tail       37 effects
//   spark.hop      goes:   thrown up, held back by the air, and off the floor again, less than half as fast                     the same, but for the shape of their throw
//   earth.crumb    looks:  a crumb of the kit, or a grain of sand of one cell or two by two                                     23 effects
//   crumb.settle   goes:   down with all its weight; some jump once more, and all of them lie for a while                       the same and the dirt explosion
import {STONE} from '../assembly-kit/kit/modules.js';
import {clamp,dice,keep} from '../remake-1/relief-forge.js';
import {crumb,settle} from './earth.js';
import {BURNS,dart,leap} from './flames.js';

const {sin,cos,ceil,floor,round,min,max,abs,hypot}=Math;
// Two cells to a pixel of the effects these are from. They are walked in the steps the effects take; what is kept of them is every second one, two to a picture.
const PIXEL=2,STEP=1/120,FPS=30;
export const FLUNG_FORMS={'spark.streak':{name:'불티 모양',values:{streak:'얇아지는 선',dart:'곧은 불티'}},'earth.crumb':{name:'알갱이 모양',values:{crumb:'흙 알갱이',grit:'모래 알갱이'}}};

// ---- the straight spark in the cells of the kit: its four colours, and the small light round its head
const HOT=[1,2,4,5].map(i=>BURNS.fire.H[i]),LAMPS=HOT.map(c=>[c&255,c>>>8&255,c>>>16&255]),GLOW=3*PIXEL;
/** One that is at (X,Y) and goes (vx,vy) cells a picture, with `k` of its life left. What of its tail would lie under the floor is not there. */
const straight=(x,f,X,Y,vx,vy,k)=>{
  const w=max(1,round(PIXEL*x.k.size)),low=min(Y,x.F-w),per=FPS/PIXEL;
  const head=dart((x0,y0,x1,y1,c)=>{
    // no shorter than it is wide
    const p=(x1-x0)*PIXEL,q=(y1-y0)*PIXEL,s=max(1,(w-1)/(hypot(p,q)||1)),n=ceil(max(abs(p),abs(q))*s),flat=abs(p)>abs(q);
    for(let i=0;i<=n;i++){const u=(n?i/n-1:0)*s;for(let d=0;d<w;d++){const j=low+y1*PIXEL+q*u+(flat?d:0);if(j<x.F)x.b.put(f,X+x1*PIXEL+p*u+(flat?0:d),j,HOT[c]);}}
  },0,0,vx*per,vy*per,k);
  x.shine('rings',LAMPS[head],X,low,GLOW,.45*k);
};
// What the sparks of the kit say of themselves: how many pictures ago one was at the far end of its line, how hot it is at first, and how much of that it loses.
const SPARKS={loop:[1.5,7,4.6],'sparks.fireball':[1.3,8,4.8],'sparks.rocket':[1.5,7,4.6],'sparks.ground':[1.5,7,4]};
/** Whether a layer has no colour of fire, whatever its settings say: sand glows only where the kit blasts it out of the ground. */
export const unlit=(motion,form)=>form==='grit'&&(motion==='loop'||motion==='crumb.settle');
/** Whether a movement of the kit can throw straight sparks: the two others of that material are lines of air. */
export const throwsDarts=motion=>Object.hasOwn(SPARKS,motion);
/** The same drawing with straight sparks in the place of its lines. They fly and cool as before. */
export const darting=(x,motion)=>{
  const [back,hot,cools]=SPARKS[motion];
  return {...x,b:{...x.b,streak:(f,X,Y,X0,Y0,ink)=>straight(x,f,X,Y,(X-X0)/back,(Y-Y0)/back,1-(hot-ink(0))/cools)}};
};

// ---- the two ways, in pixels and seconds of the effects. `lean` is how far from upright one is thrown, `speed` how fast.
const UPWARD=(q,{lean,speed})=>{const a=lean*q.in(-1,1),v=q.in(...speed);return {vx:sin(a)*v,vy:-cos(a)*v};};
const FLINGS={
  'spark.hop':{n:44,lean:1.3,speed:[110,300],life:[.25,.75],from:[3,-2],step:b=>leap(b,STEP,0),deal:()=>({})},
  'crumb.settle':{n:44,lean:1,speed:[60,230],life:[1,1.5],from:[4,-1],step:b=>settle(b,STEP,0,()=>b.hops,()=>b.aside),
    // of light, plain, plain and dark earth; four in ten are of four cells, and four in ten of those that come down hard jump again
    deal:q=>({c:[4,3,3,2][floor(q()*4)],pair:q()<.4,hops:q()<.4,aside:q.in(-10,10)})}
};
const names=Object.keys(FLINGS),dealt=keep(key=>{const [name,seed]=key.split(' '),w=FLINGS[name],q=dice(+seed,3100+names.indexOf(name)*7);
  return Array.from({length:w.n},(_,i)=>{const p={x:w.from[0]*q.in(-1,1),y:w.from[1],...UPWARD(q,w),life:q.in(...w.life),...w.deal(q)};
    // the first of them stays longest, whatever the seed is
    return i?p:{...p,life:w.life[1],...name==='crumb.settle'?{vx:0,vy:-w.speed[1],hops:true}:{}};});},12);
/** Where one is after `n` half pictures: {x,y,vx,vy} and, once it lies, since when. */
const walked=(p,w,n)=>{
  const all=p.walk??=[{...p,life:Infinity,walk:null}];
  while(all.length<=n){const last=all.at(-1);if(last.lies){all.push(last);continue;}const b={...last};w.step(b);w.step(b);if(b.life<Infinity)b.lies=all.length;all.push(b);}
  return all[n];
};
const hopping=x=>{const w=FLINGS['spark.hop'],{size,spread,life}=x.k,far=PIXEL*spread,n=2*(x.t+1);for(const [i,p] of dealt('spark.hop '+x.seed).entries()){
  if(!x.keep(i))continue;const u=n/2/FPS/(p.life*life);if(u>=1)continue;
  const b=walked(p,w,n),X=x.X+b.x*far,Y=x.F+b.y*far;
  if(x.form==='dart')straight(x,x.front,X,Y,b.vx*far/FPS,b.vy*far/FPS,1-u);
  else{const a=walked(p,w,max(0,n-3));x.b.streak(x.front,X,min(x.F-1,Y),x.X+a.x*far,min(x.F-1,x.F+a.y*far),v=>7-u*4.6-v*2.4,(u<.4?2:1)*size);}
}};
// A grain is gone with the last eighth of its life, and one that lies has half a second left. So the one that comes down last is seen longest if it lives neither too short nor too long.
const LAST=.125,REST=.5,longest=(land,life)=>clamp(land/life+REST,...FLINGS['crumb.settle'].life);
const settling=x=>{const w=FLINGS['crumb.settle'],{spread,life}=x.k,far=PIXEL*spread,n=2*(x.t+1);for(const [i,p] of dealt('crumb.settle '+x.seed).entries()){
  if(!x.keep(i))continue;const b=walked(p,w,n),all=(i?p.life:longest(LANDS,life))*life,left=min(all-n/2/FPS,b.lies?REST*life-(n-b.lies)/2/FPS:Infinity)-LAST*all;if(left<=0)continue;
  // sand goes at once and never glows, as in the effects, and a crumb does both as those of the kit do
  crumb(x,x.X+b.x*far,max(0,-b.y-.25)*far,x.form==='grit'?1:min(1,left*FPS/6),{c:p.c,pair:p.pair,hot:x.form!=='grit'&&x.t<4,tones:STONE});
}};
// when the one that is thrown highest lies at last
const LANDS=(()=>{const w=FLINGS['crumb.settle'],p={x:0,y:w.from[1],vx:0,vy:-w.speed[1],hops:true,aside:0};let n=0;while(!walked(p,w,n).lies)n++;return n/2/FPS;})();

// ---- how much room they take
const reaches=new Map();
/** How far a layer reaches from the place it hangs by, in cells, whatever its seed is: [left, top, right, bottom]. Undefined for the movements that have a board of their own size. */
export function flungReach(material,motion,{size=1,spread=1,life=1,form}={}){
  const w=FLINGS[motion];if(!w)return;
  const id=[motion,size,spread,life,form==='dart'].join(' ');let box=reaches.get(id);if(box)return box;
  // every way one can be thrown, from upright to as far as it leans and from slow to fast
  let far=0,top=0;for(let i=0;i<=26;i++)for(let j=0;j<=4;j++)for(const aside of motion==='crumb.settle'?[-10,10]:[0]){
    const a=i/26*w.lean,v=w.speed[0]+(w.speed[1]-w.speed[0])*j/4,p={x:w.from[0],y:w.from[1],vx:sin(a)*v,vy:-cos(a)*v,hops:true,aside};
    for(let n=0;n<=ceil(2*FPS*w.life[1]*life);n++){const b=walked(p,w,n);far=max(far,abs(b.x));top=max(top,-b.y);if(b.lies)break;}
  }
  const wide=motion==='spark.hop'?ceil(PIXEL*size)+1:2*max(1,round(size))+1,glow=motion==='spark.hop'&&form==='dart'?GLOW+1:0,side=far*PIXEL*spread+max(wide,glow)+1;
  // a line that thins out is laid round the floor and not on it, by its width
  box=[-ceil(side),-ceil(top*PIXEL*spread+max(wide,glow)+1),ceil(side),motion==='spark.hop'?glow||wide:0];if(reaches.size>64)reaches.clear();reaches.set(id,box);return box;
}
const PAD=16,even=v=>2*ceil(v/2);
const boardFor=motion=>o=>{const [l,t,r,b]=flungReach(null,motion,o),X=even(-l)+PAD,Y=even(-t)+PAD;return {X,Y,W:X+even(r)+PAD,H:Y+even(b)+PAD};};
export const FLUNG_MOTIONS=[
  {id:'spark.hop',name:'바닥에서 되튐',note:'맞은 자리에서 솟은 불티가 식으며 떨어지고, 바닥에 닿으면 낮게 다시 튑니다.',materials:['spark.streak'],draw:hopping,frames:life=>ceil(FPS*FLINGS['spark.hop'].life[1]*life)-1},
  {id:'crumb.settle',name:'흩어져 바닥에 남음',note:'던져진 알갱이가 제 무게로 떨어집니다. 몇은 한 번 낮게 튀고, 모두 떨어진 자리에 잠시 남습니다.',materials:['earth.crumb'],draw:settling,
    frames:life=>{const all=longest(LANDS,life)*life;return ceil(FPS*(min(all,LANDS+REST*life)-LAST*all))-1;}}
].map(m=>({at:'floor',knobs:['size','spread','amount','life','form'],W:1024,H:1024,X:512,Y:512,board:boardFor(m.id),...m}));
