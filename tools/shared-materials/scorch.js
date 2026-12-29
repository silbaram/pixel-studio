// The burn that a blast or a bolt leaves on a floor. Every cell of it cools by itself, from white through the fire down to soot. Three texts of the original effects and two that are written out have the
// same sum in them; it is here once, each share of it by itself, and recompose-layers.mjs puts it back into the ten confirmed drawings that have such a floor. Where it lies, how wide and how deep it is, when it was struck,
// how long it glows, its colours and what it is drawn under stay in the drawing.
//
//   scorch.cool   one more way for `floor.scorch` of the assembly kit: over the floor in a blink, white-hot, out cell by cell, down to soot, and gone      10 effects
import {clamp,smooth} from '../remake-1/relief-forge.js';
import {BURNS} from './flames.js';

const {sqrt,floor,ceil,min,max,round,imul}=Math;
/** The cells of it: `fn(i,j,d,n)` with the way from the middle, 1 at the rim, and the grain of the cell, which it keeps for good. The floor is seen from the side, so of an oval only the rows in front are there. */
export function burnt(fn,{x=0,y=0,rx,ry,from=y,to,grain}){
  for(let j=floor(from);j<=to;j++)for(let i=floor(x-rx);i<=ceil(x+rx);i++){
    const u=(i+.5-x)/rx,v=(j+.5-y)/ry,d=sqrt(u*u+v*v);if(d<=1)fn(i,j,d,grain(i,j));
  }
}
/** How hot it still is `t` seconds after the blow, from 1 to 0 in `long` seconds. */
export const cooled=(t,long,bend=1.4)=>Math.pow(clamp(1-t/long),bend);
/** How hot one cell is: most in the middle, and each a little less than that by its own grain, so they go out one by one. */
export const warmth=(heat,d,n)=>heat*(1.25-d)-n*.35;
/** The few that hold the glow twice as long, as cracks do: one in eight, or as many as `share` says. */
export const ember=(t,long,d,n,share=.12)=>n>1-share&&d<.85?cooled(t,long*2,1.2)*(1.15-d)*.8:0;
/** Below this a cell is soot. */
export const COLD=.06;
/** Which of `count` colours a cell has, the hottest first. */
export const shadeOf=(T,count)=>min(count-1,floor((1-min(1,T))*(count-1)));
/** How dense soot lies: whole, and frayed at the rim. */
export const sooty=(d,n)=>d<.95-n*.3?1:1-d;
/**
 * All of it on a painter `p` that has `dot` and `glow`. `ramp` are its colours from white-hot to cinders and `soot` the two of the cold floor, inside of `near` and outside.
 * `held` is the glow that a cell keeps longer, and every fourth cell of a row throws a light, `radius` wide and `power` strong.
 */
export function scorched(p,{ramp,soot,fade=1,heat,held,near=.5,radius=6,power=.18,...place}){
  if(fade<=0)return;
  burnt((i,j,d,n)=>{
    const T=warmth(heat,d,n),kept=held?held(d,n):0,H=max(T,kept);
    if(H>COLD){
      const c=ramp[shadeOf(H,ramp.length)];p.dot(i,j,c,fade);
      if((i&3)===0||kept>T)p.glow(i+.5,j,radius,c,power*H*fade);
    }else p.dot(i,j,soot[d<near?0:1],sooty(d,n)*fade);
  },place);
}

// ---- in the cells of the kit, two to a pixel of the effects
const PIXEL=2,FPS=30,SOOT=[0xff120a0d,0xff1d1217],FIRE=BURNS.fire.H;
const between=(a,b,k)=>[0,8,16].reduce((c,s)=>c|round((a>>>s&255)*(1-k)+(b>>>s&255)*k)<<s,0xff000000)>>>0;
// the last of the fire goes over into soot in two steps
const EMBERS=[...FIRE.slice(0,8),between(FIRE[8],SOOT[0],.3),between(FIRE[8],SOOT[0],.65)],LAMPS=EMBERS.map(c=>[c&255,c>>>8&255,c>>>16&255]);
// How large it is in pixels, how long it glows and when the soot goes, in seconds, and in how much of a second it runs out over the floor. Lamps of the kit do not add up as those of the
// effects do, so each is as strong as the five that would lie over each other there.
const WIDE=30,ROWS=3,GLOWS=2.2,LEAVES=[2.5,3.3],OPENS=.08,LIGHT=6,POWER=.42;
// a grain of its own for every cell, from 0 to 1: two neighbours have nothing in common, so they go out one by one
const speck=(i,j,own)=>{let v=imul(i+137,668265263)^imul(j+71,374761393)^imul(own+1,2147483647);v=imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967296;};
// how much of it is there yet, and the last picture on which that can be seen
const leaving=(t,life)=>1-smooth(LEAVES[0]*life,LEAVES[1]*life,t),FAINT=.025;
const seen=life=>{let n=ceil(FPS*LEAVES[1]*life);while(n>1&&leaving(n/FPS,life)<FAINT)n--;return n;};
const measures=({size=1,spread=1}={})=>({rx:WIDE*size*spread,rows:max(1,round(ROWS*size))});
const cooling=x=>{
  const {amount,life}=x.k,{rx,rows}=measures(x.k),t=(x.t+1)/FPS,long=GLOWS*life;
  scorched({
    dot:(i,j,c,k)=>{for(let v=0;v<PIXEL;v++)for(let u=0;u<PIXEL;u++)x.b.put(x.back,x.X+i*PIXEL+u,x.F+j*PIXEL+v,c,k);},
    glow:(i,j,r,c,k)=>x.shine('rings',LAMPS[EMBERS.indexOf(c)],x.X+i*PIXEL,x.F+j*PIXEL+1,r*PIXEL,k)
  },{rx:rx*min(1,t/OPENS),ry:rows+1.5,to:rows-1,grain:(i,j)=>speck(i,j,x.seed),heat:cooled(t,long),held:(d,n)=>ember(t,long,d,n,.12*amount),
    ramp:EMBERS,soot:SOOT,fade:leaving(t,life),radius:LIGHT,power:POWER});
};
/** How far a layer reaches from the place it hangs by, in cells: [left, top, right, bottom]. */
export function scorchReach(material,motion,options){
  if(motion!=='scorch.cool')return;
  const {rx,rows}=measures(options),light=LIGHT*PIXEL+1,side=(ceil(rx)+1)*PIXEL+light;return [-side,-light,side,rows*PIXEL+light];
}
const PAD=16,even=v=>2*ceil(v/2);
export const SCORCH_MOTIONS=[
  {id:'scorch.cool',name:'알알이 식음',note:'맞은 자리에서 순식간에 번져 하얗게 달았다가 칸마다 따로 식습니다. 몇 칸은 오래 달아 있고, 그을음으로 남았다가 옅어집니다.',materials:['floor.scorch'],draw:cooling,frames:seen,
    at:'floor',knobs:['size','spread','amount','life'],W:1024,H:512,X:512,Y:256,board:o=>{const [l,t,r,b]=scorchReach(null,'scorch.cool',o),X=even(-l)+PAD,Y=even(-t)+PAD;return {X,Y,W:X+even(r)+PAD,H:Y+even(b)+PAD};}}
];
