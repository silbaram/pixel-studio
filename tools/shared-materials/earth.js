// The earth that is thrown up in single cells. The rocket and the ground pound of the assembly kit have it among their stones, and two
// finished effects had written the same out for themselves: recompose.mjs puts this one back into them. The numbers a drawing has of its
// own (how long a crumb glows, how it goes out, which tone the second cell has, the way it flies) are given; without them they are those of the kit.
// The original effects throw up sand of their own: grains of one cell or of two by two, that stay lying where they come down. How a grain looks is `grit`, how it goes is `settle`,
// and recompose-layers.mjs puts both back. The four cells are the small drop of water.js, so nothing is written twice.
import {FIRE,toss} from '../remake-64/style-a.js';
import {pip} from './water.js';

const {min,max,floor,round}=Math;
/** A grain of sand: one cell, or two by two of them that are darker below. lay(x,y,n): 0 and 1 are the two upper cells, 2 and 3 the lower ones. */
export const grit=(lay,x,y,large)=>large?pip(lay,x,y):lay(x,y,0);
/** How much of its colour a cell of a grain has. */
export const GRIT_TONES=[1,1,.8,.7];
/** One step of `dt` seconds of a grain {x,y,vx,vy,life}: it falls with all its weight and the air hardly holds it. Where it comes down on `ground` it lies for `rest` seconds at most, but of those that
 *  come down hard some, `hops()` says which, jump once more, low, and `aside()` is how far they are turned off their way. */
export const settle=(p,dt,ground,hops,aside,{fall=950,rest=.5}={})=>{
  p.vy+=fall*dt;p.vx-=p.vx*.8*dt;const ny=p.y+p.vy*dt;p.x+=p.vx*dt;
  if(p.vy>0&&p.y<=ground&&ny>=ground){p.y=ground-.25;if(p.vy>130&&hops()){p.vy=-p.vy*.25;p.vx=p.vx*.5+aside();}else{p.vx=p.vy=0;p.life=min(p.life,rest);}}else p.y=ny;
};
const dimmed=(c,k)=>k===1?c:((c&0xff000000)|round((c>>>16&255)*k)<<16|round((c>>>8&255)*k)<<8|round((c&255)*k))>>>0;
/**
 * One crumb whose lowest cell lies `y` above the floor, `hot` in the two colours of `glow`, else of the tone `c` of `tones`; `pair` is one of two cells. The kit draws one cell, or two side by
 * side; what is asked to be larger is a clod with a lit upper side. As sand (`x.form`) it is `grit`, and its cells are as large as it is asked to be.
 */
export const crumb=(x,X,y,q,{c,pair,hot,tones,glow=[FIRE[5],FIRE[3]],step=1})=>{
  const {k,F}=x,put=(X,Y,c)=>x.b.put(x.front,X,Y,c,q);
  if(x.form==='grit'){
    const n=max(1,round(k.size)),X0=floor(X),Y0=floor(F-y)-(pair?2:1)*n,own=hot?glow[0]:tones[c];
    return grit((i,j,m)=>{for(let v=0;v<n;v++)for(let u=0;u<n;u++)put(X0+i*n+u,Y0+j*n+v,dimmed(own,GRIT_TONES[m]));},0,0,pair);
  }
  const big=k.size>1.4;
  put(X,F-1-y,hot?glow[0]:tones[c]);if(pair||big)put(X+1,F-1-y,hot?glow[1]:tones[max(0,c-step)]);
  if(!big)return;
  if(pair)put(X-1,F-1-y,hot?FIRE[4]:tones[max(0,c-step)]);
  for(let i=pair?-1:0;i<(pair&&k.size<1.8?1:2);i++)put(X+i,F-2-y,hot?FIRE[6]:tones[min(4,c+(i<1?1:0))]);
};
/**
 * `list` are the crumbs of a drawing: {vx,vy,x,life,c} and, if one starts later, `late` or `at`. `h` is the time since the blow. `way`
 * throws one (toss of style A), `hot` is how many frames it glows in the two colours of `glow`, `fade` over how many it goes out at the
 * end, `step` how much darker the second cell is. The sums are those of `crumbs` in the kit, so that a crumb lies where it lies there.
 */
export const crumbs=(x,list,h,{high,G,bounce,tones,drift=(p,s,tx)=>tx,wide,gone=()=>1,way=toss,hot=4,glow=[FIRE[5],FIRE[3]],fade=9,step=1})=>{
  const {k,F}=x;
  for(const [i,p] of list.entries()){
    if(!x.keep(i))continue;const s=h-(p.late??p.at??0),life=p.life*k.life;if(s<=0||s>=life)continue;
    const [tx,y]=way(p.vx*k.spread,p.vy*k.spread,high,G,bounce,s),q=(fade?min(1,(life-s)/fade):1)*gone(h,k.life),X=x.X+p.x+drift(p,s,tx,k.spread);
    crumb(x,X,y,q,{c:p.c,pair:wide(p),hot:s<hot,tones,glow,step});
  }
};
