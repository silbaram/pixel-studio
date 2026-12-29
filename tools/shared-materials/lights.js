// Light in small pieces: the glints and motes that the confirmed drawings of the blessing, the respawn beam, the disintegration, the warp and
// others each had inside themselves. The brushes were the same ones, written out again in every drawing. Here each is written once, and
// beside them stand the ways those drawings move them. An effect keeps what is its own: its colours, the place it stands at, its paths and
// the frame it begins with are given to a brush or to a movement from outside. tools/shared-materials/recompose.mjs puts these pieces back
// into the drawings they come from and compares every cell.
//
//   glint.cross   a slender glint, its upright arms the longer ones     blessing, divine shield, halo, heal, sunburst, level up
//   glint.star    four even arms that thin out                          blink in, blink out, disintegrate, respawn beam, soul rise
//   glint.mote    a speck of light with a tail as long as it is quick   disintegrate, respawn beam, soul rise, blink in, warp out
//   glint.broad   eight thick rays, long and short by turns, that turn  the eight transitions, from the iris to the blinds. As thin rays of one cell: the two
//                 fireworks, the mana burst
//   glint.needle  pointed rays, thrown or crossed over a cut            heart lost, health bar hit, confused, combo, crit, four cuts, whip crack
//
// Two more pieces turned out to be what is here already, and are settings of it: the square star of the ripples, the puff and the pickups is
// a form of `glint.star`, and the streak of the beams and sparks is that of `glint.mote`, longer or shorter. Two more ways of having a tail are forms of that one:
// the white tip with a dotted end of what is drawn in (mana burst, spell charge, warp in) and the two halves of what drifts (these and the arcane orb).
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';
import {BOARD} from '../assembly-kit/kit/materials.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2,wrap=(v,m)=>((v%m)+m)%m;

// ---- colours. A light has from seven to fifteen tones, dark to white. Every brush counts in the steps of the drawing it is from, and `inkOf`
// carries that over to a light with another number of them.
/** star: tone of the innermost arm cell and how much each further one loses. `lamp` is the light it throws on what is round it. `own` is for
 *  a drawing that counts in the steps of its own light. */
export const inkOf=(tones,{star=[6.2,.8],lamp=[0,0,0],own=false}={})=>{
  const T=typeof tones==='string'?ramp(tones):tones,top=T.length-1,tone=v=>T[clamp(round(v),0,top)],by=steps=>{const a=own?1:top/steps;return v=>tone(v*a);};
  return Object.freeze({T,top,star,lamp,tone,cross:by(13),trail:by(7),mote:by(6),gem:by(14)});
};
const light=(name,tones,star,lamp)=>Object.freeze({name,...inkOf(tones,{star,lamp})});
export const LIGHTS={
  gold:light('금빛','#3b1d2a #5b2c2b #7a3a2c #9f4f2d #c4652e #da8337 #f0a040 #f8b94f #ffd25e #ffe17f #fff0a0 #fff6c0 #fffbe0 #ffffff',[12.6,1.5],[50,20,2]),
  mint:light('민트빛','#061e1b #0c3e36 #136a5a #1f9c80 #45d1a8 #a8f5d8 #ffffff',[6.2,.8],[20,79,64]),
  blue:light('푸른빛','#0b1030 #152a63 #1d4f9e #2582d2 #36b9ee #8ae8ff #d4fbff #ffffff',[7.2,.8],[16,70,90]),
  violet:light('보랏빛','#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff',[7.2,.9],[55,14,85]),
  pink:light('분홍빛','#3a0a1e #7a1238 #c4245a #f04e86 #ff8ab0 #ffc8da #ffffff',[6,.9],[86,16,46])
};

// ---- the brushes. `put(plane,x,y,colour,density)` is that of the drawing they work in.
/** L: how long its upright arms are, in cells. top: the tone of its middle; it falls by `fall` to the ends. One longer than `full` has a wider core. */
export const cross=(put,f,x,y,L,ink,{top=13,arm=.62,fall=6,shade=.6,core=8,full=4.4}={})=>{
  const arms=[[1,0,arm],[-1,0,arm],[0,1,1],[0,-1,1]];
  if(shade&&L>2.6)for(const [a,b,m] of arms)for(let i=0;i<=L*m-1;i++)put(f,x+a*i+1,y+b*i+1,ink.cross(3),shade);
  for(const [a,b,m] of arms)for(let i=0;i<=L*m;i++)put(f,x+a*i,y+b*i,ink.cross(top-fall*i/max(1,L*m)));
  if(L>full)for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(f,x+a,y+b,ink.cross(core));
};
export const star=(put,f,x,y,s,ink,k=1)=>{
  const [top,step]=ink.star;for(let i=ceil(s);i>0;i--)for(const [a,b] of [[i,0],[-i,0],[0,i],[0,-i]])put(f,x+a,y+b,ink.tone(top-i*step),k*(1-i/(s+1.6)));
  put(f,x,y,ink.tone(ink.top),k);
};
/** The same star in two tones that hardly thins out. tone(d,r): the colour of the d-th cell of an arm of r. */
export const square=(put,f,x,y,s,k,tone,thin=.55)=>{const r=round(s);for(let i=-r;i<=r;i++){const d=abs(i),c=tone(d,r),q=k*(1-d/(r+1)*thin);put(f,x+i,y,c,q);if(i)put(f,x,y+i,c,q);}};
/** The same star as a solid thing: three steps of tone, a white heart, and the corners beside it filled from arms of more than `from` cells on.
 *  The colours are given. Its ends are dark enough to be seen on a pale ground. `beyond`: one of six cells and more has a second corner outside of the first. */
export const solid=(put,f,x,y,n,{tip,mid,near,heart,corner,from=2,stout,beyond})=>{
  x=floor(x);y=floor(y);
  for(let d=n;d>0;d--)for(const [i,j] of [[d,0],[-d,0],[0,d],[0,-d]])put(f,x+i,y+j,d>n*.6?tip:d>1?mid:near);
  if(stout&&n>6)for(let d=1;d<n*.45;d++)for(const e of [-1,1])for(const [i,j] of [[d,e],[-d,e],[e,d],[e,-d]])put(f,x+i,y+j,d>1?stout:near);
  if(n>from)for(const [i,j] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(f,x+i,y+j,corner);
  if(beyond&&n>5)for(const [i,j] of [[2,2],[2,-2],[-2,2],[-2,-2]])put(f,x+i,y+j,beyond);
  if(n>0)put(f,x,y,heart);
};
/** Eight rays that taper, long and short by turns, the first of them at the angle `a`. tone(u): their colour from the middle, 0, to the end, 1. */
export const broad=(put,f,x,y,L,a,tone,k=1)=>{
  for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(f,x+c*d-s*e,y+s*d+c*e,tone(u),k*(1-u*.4));}}
};
/** How wide a needle of the width `w` is on its way from the root, 0, to the point, 1. */
export const THORN=(w,k,p=1.5)=>w*(1-k)**p,WEDGE=(w,k)=>w*min(1,k*4)*(1-k)**.8,LEAF=(w,k)=>w*(k>.65?(1-k)/.35:.25+.75*k/.65);
/** A pointed ray along the angle `a`, from `from` to `to` cells away from (x,y). wide(k) is half its width, tone(k,z,h) its colour, and lay(x,y,colour,k)
 *  puts a cell. The drawings find those cells in three ways, and keep their own: 'steps' goes along the ray and lays a row or a column at
 *  each step, 'turned' lays a strip that is turned with it, 'cells' takes every cell that is in it, told by its corner.
 *  With `middle` those cells are told by their middles, as the flashes of a blow do it. Then the ray begins at `from`, wide(k,d,s) also has how far along
 *  it a cell is, and how far to which side, and only what lies no more than `middle` cells beside it is looked at.
 *  `past`: how much further than half its width a turned strip may still lay a row. */
export const needle=(lay,x,y,a,from,to,{wide,tone,fill='steps',step=.7,flat=1,middle,past=.01})=>{
  const c=cos(a),e=sin(a)*flat;
  if(middle){
    const X=[c*from,c*to],Y=[e*from,e*to];
    for(let j=floor(min(...Y)-middle);j<=max(...Y)+middle;j++)for(let i=floor(min(...X)-middle);i<=max(...X)+middle;i++){
      const d=(i+.5)*c+(j+.5)*e;if(d<from||d>to)continue;const s=(j+.5)*c-(i+.5)*e,q=abs(s),k=d/to,h=wide(k,d,s);if(q<=h)lay(x+i,y+j,tone(k,q,h),k);
    }
    return;
  }
  if(fill==='cells'){
    for(let j=floor(-to-2);j<=to+2;j++)for(let i=floor(-to-2);i<=to+2;i++){const d=i*c+j*e,q=abs(j*c-i*e);if(d<-.5||d>to)continue;const k=max(0,d)/to,h=wide(k);if(q<=h)lay(x+i,y+j,tone(k,q,h),k);}
    return;
  }
  const steep=abs(e)>abs(c);
  for(let i=from;i<=to;i+=step){
    const k=(i-from)/(to-from||1);
    if(fill==='turned'){const r=wide(k);for(let z=-r;z<=r+past;z+=step)lay(x+c*i-e*z,y+e*i+c*z,tone(k,z,r),k);continue;}
    const h=round(wide(k));for(let z=-h;z<=h;z++)lay(x+c*i+(steep?z:0),y+e*i+(steep?0:z),tone(k,z,h),k);
  }
};
/** Four needles crossed over the end of a cut, the longest one on in its direction `a`. arms: [angle, length, width] */
const ARMS=[[0,44,2.4],[PI,26,2.4],[PI/2,17,1.6],[-PI/2,20,1.6]];
export const glance=(lay,x,y,a,{long=1,thick=long,more=.3,arms=ARMS,...rest})=>{for(const [o,L,fat] of arms)needle(lay,x,y,a+o,0,L*long,{...rest,wide:k=>(rest.wide??THORN)(fat*thick+more,k)});};
/** The dark line round bright cells: each neighbour of one of them, `cells` in a picture W wide and H high, that is still free. lay(place, whose) draws it. */
export const rim=(cells,W,H,free,lay)=>{for(const o of cells)for(const p of [o-1,o+1,o-W,o+W])if(free(p)&&p%W>1&&p%W<W-2&&p>=2*W&&p<(H-2)*W)lay(p,o);};
/** Eight thin rays, one cell wide, long and short by turns. lens: how long each is, as a part of L, in turn; lay(x,y,u,which): a cell of it, u of the way to its end. */
export const rays=(lay,x,y,L,a,{lens=[1,.42],step=.5}={})=>{
  for(let i=0;i<8;i++){const to=a+i*TAU/8,n=i%lens.length,len=L*lens[n],c=cos(to),s=sin(to);for(let d=0;d<=len;d+=step)lay(x+c*d,y+s*d,d/len,n);}
};
/** A streak from where a thing is to where it was. `ink` can also be a function that gives the colour from the head, 0, to the end, 1, and so can `thin` for how dense it is.
 *  more: cells it is laid closer by, for one that must not skip any. */
export const trail=(put,f,x,y,X,Y,hot,ink,k=1,{fall=3.6,thin=.75,square=false,fat=false,more=0}={})=>{
  const n=max(1,ceil(square?max(abs(X-x),abs(Y-y)):hypot(x-X,y-Y))+more),dense=typeof thin==='function'?thin:v=>1-(square?v*thin:thin*v),tone=typeof ink==='function'?ink:v=>ink.trail(hot-(square?v*fall:fall*v));
  for(let i=0;i<=n;i++){const v=i/n,px=mix(x,X,v),py=mix(y,Y,v);put(f,px,py,tone(v),k*dense(v));if(fat&&v<.5)put(f,px,py+1,ink.trail(hot-2.2-3*v),k*(1-v));}
};
/** One that is drawn in, on its way along (ux,uy): a white tip of one cell, a body, and a dark end that thins out. lay(x,y,part,density): part 2 is the tip, 1 the body, 0 the end. */
export const rush=(lay,x,y,ux,uy,L)=>{for(let d=L;d>=0;d-=.5)lay(x-ux*d,y-uy*d,d<1?2:d<L*.5?1:0,d<L*.5?1:1.2-d/L);};
/** One that drifts along (ux,uy): a bright half and a dark one behind it. line(x0,y0,x1,y1,part) is the line of the drawing it works in; one no longer than `least` has no dark half. */
export const halves=(line,x,y,ux,uy,len,{least=1.2}={})=>{if(len>least)line(x-ux*len,y-uy*len,x-ux*len*.35,y-uy*len*.35,0);line(x-ux*len*.4,y-uy*len*.4,x,y,1);};
/** One that drifts: `u` is how far in its life it is. cells: [right, down, tone, tone it loses, density, until] */
const DRIFTS=[[0,0,6.2,2.4,1],[0,1,4.6,2,.8],[0,2,3.4,1.5,.5]];
export const mote=(put,f,x,y,u,ink,k=1,{cells=DRIFTS,way=1}={})=>{for(const [a,b,top,fall,d,until=9] of cells)if(u<until)put(f,x+a,y+b*way,ink.mote(top-fall*u),k*d);};

// ---- what each material makes of one light on its way: a glint, or the speck beside it
//   L, top    length and tone of a slender glint, which is a speck of `speck` [tone, density, density of the cell under it] below one and a half
//   s, k, u   arms, density and age of a star; `lead` says whether it is one of those that shine or one of the many small ones
//   from      where it was a moment ago, if it is so quick that it leaves a streak
//   a, w, fall the angle of a broad glint or a needle; how wide the needle is, and what it loses in tone to its dark end
const heavy=x=>x.k.size>1.4;
const speck=(x,f,p,[tone,k,under])=>{x.put(f,p.x,p.y,x.ink.cross(tone),k);if(under)x.put(f,p.x,p.y+1,x.ink.cross(5),under);if(heavy(x)){x.put(f,p.x+1,p.y,x.ink.cross(tone-1),k);if(under)x.put(f,p.x+1,p.y+1,x.ink.cross(4),under);}};
// and the speck that is too slow for one: two cells of it are bright, or half of it is dark
const TIPPED=[[0,0,6.4,1.6,1],[0,1,5,2,1],[0,2,3.6,1.6,.7],[0,3,3,1.4,.35]],HALVED=[[0,0,6,1.8,1],[0,1,6,1.8,1],[0,2,3.2,1,1]],SLOW={tip:TIPPED,halves:HALVED};
const beside=cells=>[...cells,...cells.slice(0,2).map(([a,b,top,fall,d])=>[a+1,b,top-1,fall,d])],FAT=[...DRIFTS,[1,0,5.2,2.2,1],[1,1,3.8,1.8,.8]];
const drift=(x,f,p)=>{const own=x.material==='glint.mote'&&SLOW[x.form];mote(x.put,f,p.x,p.y,p.u,x.ink,p.k,{cells:own?heavy(x)?beside(own):own:heavy(x)?FAT:DRIFTS,way:p.way??1});};
// the forms of a star: the one that thins out, the square one and the solid one
const starred=(x,f,X,Y,s,k)=>{
  const {ink}=x;
  if(x.form==='square')square(x.put,f,X,Y,s*.8,k,(d,r)=>ink.trail(d*2<=r?7:5));
  else if(x.form==='solid'){const n=round(s*.8*min(1,k*1.6));solid(x.put,f,X,Y,n,{tip:ink.gem(7),mid:ink.gem(9),near:ink.gem(12),heart:ink.gem(14),corner:ink.gem(n>4?11:8)});}
  else star(x.put,f,X,Y,s,ink,k);
};
// a needle by itself, thrown with its point ahead and brightest there, or with a root that is the brighter end
const pointed=(x,f,p)=>{
  const {ink}=x,lay=(X,Y,c)=>x.put(f,X,Y,c,p.k??1);
  if(x.form!=='thorn')needle(lay,p.x,p.y,p.a,0,p.L,{fill:'turned',step:.6,wide:k=>LEAF(p.w,k),tone:k=>ink.cross(p.top-p.fall*(1-k))});
  else needle(lay,p.x,p.y,p.a,0,p.L,{wide:k=>THORN(p.w,k),tone:(k,z)=>ink.cross(p.top-p.fall*k-(z?1.3:0))});
};
const marks={
  'glint.broad':(x,f,p)=>{
    if(p.from&&!p.lead)return streak(x,f,p);const L=p.L*(p.wide??1);if(L<1.5)return;
    const a=(p.a??.3+(p.u??0)*.6)+turned(x),{ink}=x,k=p.k??1;
    if(x.form==='thin'){for(const lower of heavy(x)?[1,0]:[0])rays((X,Y,u,n)=>x.put(f,X,Y+lower,ink.trail((n?u<.5?6:5:u<.3?7:u<.65?6:4)-lower*2),k*(u<.7?1:1-(u-.7)/.35)),p.x,p.y,L,a);}
    else broad(x.put,f,p.x,p.y,L,a,u=>ink.trail(u<.45?7:5),p.k);x.shine(p.x,p.y,6+L*1.5,.8*(p.k??1));
  },
  // one that is thrown is a single needle; where another light would open and close, there are four of them crossed
  'glint.needle':(x,f,p)=>p.w?pointed(x,f,p):glance((X,Y,c)=>x.put(f,X,Y,c,p.k),p.x,p.y,(p.a??-.66)+turned(x),crossed(x,p.long??p.L*.04,p.thick??p.L*.035,p.top??12.5)),
  'glint.cross':(x,f,p)=>{if(p.from&&!p.lead)streak(x,f,p);else if(p.L>=1.5)cross(x.put,f,p.x,p.y,p.L,x.ink,{top:p.top});else speck(x,f,p,p.speck);},
  'glint.star':(x,f,p)=>{if(p.lead)starred(x,f,p.x,p.y,p.s,p.k);else if(p.from)streak(x,f,p);else drift(x,f,p);},
  'glint.mote':(x,f,p)=>{if(p.from)streak(x,f,p);else drift(x,f,p);}
};
// how a streak looks: it thins out, or it has a white tip and a dotted end, or it is in two halves. The last two begin a little brighter, for they have to do with fewer tones
const streak=(x,f,p)=>{
  const {ink,k:{size}}=x,k=p.k??1,rows=heavy(x)?[1,0]:[0],[X,Y]=p.from,long=hypot(p.x-X,p.y-Y),ux=long?(p.x-X)/long:0,uy=long?(p.y-Y)/long:-1;
  if(x.material==='glint.mote'&&x.form==='tip')for(const low of rows)rush((X,Y,part,a)=>x.put(f,X,Y+low,ink.trail([p.hot-3.4,p.hot-1,7][part]-low*2),k*a),p.x,p.y,ux,uy,max(1,long));
  else if(x.material==='glint.mote'&&x.form==='halves')for(const low of rows)halves((X0,Y0,X1,Y1,part)=>trail(x.put,f,X1,Y1,X0,Y0,0,()=>ink.trail((part?p.hot:p.hot-3)-low*2),k,{thin:0,square:true}),p.x,p.y,ux,uy,max(1,long));
  else trail(x.put,f,p.x,p.y,...p.from,p.hot,ink,p.k,{...p.streak,fat:heavy(x)});
};
const mark=(x,f,p)=>marks[x.material](x,f,p),turned=x=>x.turn??0;
const crossed=(x,long,thick,top)=>x.form==='leaf'?{long,thick,wide:LEAF,fill:'turned',step:.6,tone:k=>x.ink.cross(top-4*(1-k))}:{long,thick,more:.4,tone:(k,z)=>x.ink.cross(top-5*k-(z?1.2:0))};

// ---- the lists the movements go by. Those of the blessing and of the respawn beam are dealt as there: one seed, one place for every light.
const dealt=(seed,salt,before)=>{const q=dice(seed,salt);while(before-->0)q();return q;};
const ROUND=90,HIGH=216,TALL=76;
const falling=keep(seed=>{
  const q=dealt(seed,71,42);
  return {
    fall:Array.from({length:17},(_,i)=>{const near=i%17<5,s=i&1?1:-1;return {near,t0:(i*7%17+q.in(-.3,.3))/17*ROUND,life:near?q.in(92,112):q.in(118,160),x:near?s*q.in(.58,.86):q.in(-.88,.88),sway:q.in(1.6,4),at:q()*TAU,beat:floor(q.in(3,8)),size:near?q.in(3.4,5.4):q.in(1.4,3.6)};}),
    motes:Array.from({length:22},(_,i)=>({t0:(i*9%22+q.in(-.4,.4))/22*ROUND,life:q.in(40,76),x:q.in(-1,1),y:24+(i+q.in(.1,.9))/22*176,sink:q.in(14,28),at:q()*TAU,big:q()<.3}))
  };
});
const rising=keep(seed=>{const q=dealt(seed,191,1021);return Array.from({length:44},(_,i)=>({x:q.in(-39,39),y:q.in(2,150),up:q.in(1.6,5),at:10+(i+q())/44*40,life:q.in(12,26),star:i%4===0,ph:q()*TAU}));});
// The outline of one who stands there, every second row from the crown down: first and last cell. All drawings of the coming and going of a figure share it.
const EDGES='lnkojpjpjqjqjphrgsgtgtgsfrfrfreqeqeqfrfrfsgshththtisititjtititisisisishuhviu',OUTLINE=(()=>{
  const a=[],at=i=>2*(EDGES.charCodeAt(i)-97)-24;
  for(let y=0;y<TALL;y++){const j=y>>1;a.push([at(j*2)-1,y,-1],[at(j*2+1)+2,y,1]);}
  for(let x=-1;x<3;x++)a.push([x,-1,0]);return a;
})();
const leaving=keep(seed=>{const q=dealt(seed,191,1285);return Array.from({length:18},(_,i)=>{const [x,y,s]=OUTLINE[floor(q()*OUTLINE.length)];return {x,y,vx:s*q.in(.2,1.5),up:q.in(.6,2.4),at:41+q.in(0,3),life:q.in(13,29),star:i%3===0,ph:q()*TAU};});});
const bursting=keep(seed=>{const q=dice(seed,1913);return Array.from({length:18},(_,i)=>{const a=i/18*TAU+q.in(-.15,.15);return {c:cos(a),s:sin(a)*.7,v:q.in(3.4,10),up:q.in(.4,1.6),life:q.in(10,22),star:i%2===0};});});
const gathering=keep(seed=>{const q=dice(seed,1931);return Array.from({length:26},(_,i)=>{const a=q()*TAU,d=q.in(54,96);return {x:cos(a)*d,y:sin(a)*d*.8,at:q.in(-3.5,0)+i*.42,dur:q.in(4.8,7.6),hot:q()<.45,to:q.in(-.25,.25)};});});

// ---- the movements. (X,F) is the place they hang by; `t` runs on the clock of the drawing a movement is from.
/** Glints that sink through a narrow cone of light, the near ones past its sides, and motes that hang in it. */
export const sift=(x,list=falling(x.seed))=>{
  const {t,X,F,k:{size,spread:w}}=x,ph=TAU*t/ROUND,half=y=>mix(10,40,y/HIGH),down=y=>(F-HIGH)+HIGH*(1-w)+y*w;
  for(const [i,s] of list.fall.entries())if(x.keep(i))for(const more of [0,ROUND]){
    const age=wrap(t-s.t0,ROUND)+more;if(age>=s.life)continue;
    const u=age/s.life,y=8+(HIGH-10)*u,k=smooth(0,.07,u)*smooth(1,.95,u),tw=.68+.32*sin(ph*s.beat+s.at),L=s.size*size*tw*k,f=s.near?x.front:x.back;
    if(k<.05)continue;
    const p={x:X+s.x*half(y)*w+s.sway*sin(age*.075+s.at)*w,y:down(y),L,top:(s.near?13:11.4)-(1-tw)*4,speck:[8+3*tw,.4+.6*k,s.size>2?.7*k:0],s:L*.7,k:k*(.45+.55*tw),u:1-tw,lead:L>1.7,way:-1};
    mark(x,f,p);if(s.near||s.size>3)x.shine(p.x,p.y,(s.near?11:8)*size,.4*tw*k);
  }
  for(const [i,s] of list.motes.entries())if(x.keep(i)){
    const u=wrap(t-s.t0,ROUND)/s.life;if(u>=1)continue;
    const y=min(HIGH-3,s.y+s.sink*u),px=X+s.x*half(y)*w+2.4*sin(u*3+s.at)*w,k=sin(PI*u);if(k<.16)continue;
    x.put(x.back,px,down(y),x.ink.cross(6+4*k),.2+.7*k);if(s.big||heavy(x))x.put(x.back,px+1,down(y),x.ink.cross(5),.6*k);
  }
};
// One light that leaves the floor or a body and slows down as it goes: `free` is one that also drifts to its side.
const afloat=(x,s,i)=>{
  const {t,X,F,k:{size,spread:w,life}}=x,e=t-s.at,all=s.life*life;if(e<0||e>all||!x.keep(i))return;
  const k=e/all,free=s.vx!==undefined,px=X+(free?s.x:s.x*w)+(free?s.vx*w*(1-exp(-.12*e))/.12:0)+1.6*sin(e*.25+s.ph),y=(free?F-TALL+s.y:F-s.y*w)-s.up*w*(1-exp(-.05*e))/.05,a=smooth(0,.15,k)*(1-smooth(.6,1,k)),arms=(1.4+2.6*sin(PI*k))*size;
  mark(x,x.front,{x:px,y,L:s.star?arms*1.6*smooth(0,.2,k)*(1-smooth(.72,1,k)):0,top:13-2*k,speck:[11-5*k,(1-k*.6)*a,.8*(1-k)*a],s:arms,k:a,u:k,lead:s.star});
  if(s.star)x.shine(px,y,9*size,.4*a);
};
/** Glints and motes that rise off the floor. */
export const rise=(x,list=rising(x.seed))=>list.forEach((s,i)=>afloat(x,s,i));
/** The same off the outline of one who stands there. */
export const shed=(x,list=leaving(x.seed))=>list.forEach((s,i)=>afloat(x,s,i));
/** Streaks to all sides; every second one opens to a glint. What would sink into a `floor` is gone. */
export const burst=(x,list=bursting(x.seed))=>{
  const {t:b,X,F:Y,k:{size,spread:w,life,tail=1}}=x,back=1.2*tail;
  for(const [i,s] of list.entries()){
    const all=s.life*life;if(b<0||b>all||!x.keep(i))continue;
    const e=(1-exp(-.15*b))/.15,E=(1-exp(-.15*max(0,b-back)))/.15,k=b/all,px=X+s.c*(8+s.v*w*e),y=Y+s.s*(10+s.v*w*e)-s.up*w*b,a=1-smooth(.55,1,k);if(y>x.floor)continue;
    const open=s.star&&b>3,arms=(1+2.4*sin(PI*k))*size;
    mark(x,x.front,{x:px,y,from:[X+s.c*(8+s.v*w*E),Y+s.s*(10+s.v*w*E)-s.up*w*(b-back)],hot:7-2.5*k,L:arms*1.7*(1-smooth(.8,1,k)),wide:1.7,top:13-3*k,speck:[11-5*k,a,.8*a],s:arms,k:a,u:k,lead:open});
  }
};
/** One large glint that is widest at once and draws back. The broad one, as long as those that open and shut a screen, turns a little; the needles
 *  reach their full length one frame after the blow and are thinner in every frame. */
export const flash=(x,{span=10}={})=>{
  const {t,X,F:Y,k:{size,life}}=x,k=t/(span*life);if(k<0||k>=1)return;
  if(x.material==='glint.broad')return mark(x,x.front,{x:X,y:Y,L:58*(1-k)**1.4*size,a:.3-t*.1,lead:true});
  if(x.material==='glint.needle'){
    const e=t/life,g=e<1?.72+.28*e:(1-(e-1)/(span-1))**2.2;
    mark(x,x.front,{x:X,y:Y,a:0,long:g*size,thick:(.3+1.1*max(0,1-e/4)**1.3)*size**.5,top:13.5-2*k});return x.shine(X,Y,56*size,.8*(1-k)**2);
  }
  mark(x,x.front,{x:X,y:Y,L:15*(1-k)*size,top:13,speck:[12,1,.8],s:13*(1-k)*size,k:1-k*.6,u:k,lead:true});x.shine(X,Y,22*size,.8*(1-k));
};
/** Light drawn in from all round, quicker the nearer it is. */
export const gather=(x,list=gathering(x.seed))=>{
  const {t,X,F:Y,k:{size,spread:w,life,tail=1}}=x;
  for(const [i,p] of list.entries()){
    const u=(t-p.at)/(p.dur*life);if(u<0||u>=1||!x.keep(i))continue;
    const go=v=>{const e=1-v*v*(.35+.65*v);return [X+p.x*w*e+p.y*w*p.to*v*(1-v),Y+p.y*w*e];},[px,y]=go(u),a=smooth(0,.25,u),hot=p.hot?7:6;
    streak(x,x.front,{x:px,y,from:go(max(0,u-.2*tail)),hot,k:a,streak:{fall:3,thin:.65,square:true}});
    if(x.material==='glint.star'&&p.hot)starred(x,x.front,px,y,(1.2+2*u)*size,a);
  }
};
// Needles thrown to all sides, a long and a short one by turns, and the fan of them off the upper side of what was struck.
const darting=keep(seed=>{const q=dice(seed,2003);return Array.from({length:14},(_,i)=>({a:(i+q.in(-.25,.25))/14*TAU+.3,far:i%2?q.in(24,36):q.in(12,20),long:i%2?q.in(15,22):q.in(9,13),life:i%2?q.in(6,7.5):q.in(4.5,6)}));});
const fanning=keep(seed=>{const q=dice(seed,2011);return Array.from({length:8},(_,i)=>({a:-PI/2+(i-3.5+q.in(-.3,.3))*.38,far:i%2?q.in(12,18):q.in(6,10),long:i%2?q.in(13,18):q.in(7,10),life:q.in(4,6)}));});
/** They slow down, shorten and thin out on their way. place(s,d): where one is after `d` cells, if that is not straight out from (X,F). */
export const dart=(x,list=darting(x.seed),{late=.4,start=9,ease=2.4,w=1.9,thin=.6,top=13.6,cool=4.6,fall=3,place}={})=>{
  const {t,X,F:Y,k:{size,spread,life}}=x;if(t<0)return;
  for(const [i,s] of list.entries()){
    const k=(t+late)/(s.life*life);if(k>=1||!x.keep(i))continue;
    const a=s.a+turned(x),d=(start+s.far*(1-(1-k)**ease))*spread,[px,y]=place?place(s,d):[X+cos(a)*d,Y+sin(a)*d];
    mark(x,x.front,{x:px,y,a,L:s.long*(1-k)**.7*size,w:w*(1-k*thin)*size**.5,top:top-cool*k,fall});
  }
  if(!place)x.shine(X,Y,30*size,.6*max(0,1-t/(5*life)));
};
export const fan=(x,list=fanning(x.seed),how)=>dart(x,list,how);
const striking=keep(seed=>{const q=dice(seed,2017);return Array.from({length:13},(_,i)=>({a:(i+q.in(-.32,.32))/13*TAU,long:q.in(44,62)*[1.25,.86,1.05,.8][i%4],fat:q.in(3,5.4)}));});
/** Wedges of light behind a blow, there at once with a dark edge round them, then away from the middle and gone: three pictures. */
export const strike=(x,list=striking(x.seed),{flat=1}={})=>{
  const {t,X,F:Y,ink,k:{size,spread,life}}=x,n=floor(t/life);if(n<0||n>2)return;
  const [from,to,fat,v]=[[0,1,1,14],[.55,1.2,.5,11.5],[.95,1.3,.2,8.6]][n],shape=x.form==='leaf'?LEAF:x.form==='thorn'?THORN:WEDGE;
  const lay=(X,Y,c)=>x.put(x.front,X,Y,c),ray=(s,from,to,fat,v,fall)=>needle(lay,X,Y,s.a+turned(x),from*spread,to*spread,{flat,wide:k=>shape(fat*size,k),tone:(k,z)=>ink.gem(v-fall*(1-k)-(z?1.4:0))});
  if(!n)for(const [i,s] of list.entries())if(x.keep(i))ray(s,0,s.long+3,s.fat+2.4,6,0);
  for(const [i,s] of list.entries())if(x.keep(i))ray(s,s.long*from,s.long*to,s.fat*fat,v,n?4:-4);
  x.shine(X,Y,70*spread,[.8,.45,.2][n]);
};
/** One glint that runs along a straight line and is largest in the middle of it. place(u): where it is, if that is another line. */
export const sweep=(x,{u=x.t/(13*x.k.life),place}={})=>{
  const {X,F:Y,k:{size,spread}}=x;if(u<0||u>1)return;
  const d=(u-.5)*120*spread,a=turned(x),[px,y]=place?place(u):[X+cos(a)*d,Y+sin(a)*d],k=sin(PI*u);
  mark(x,x.front,{x:px,y,L:15*k*size,a:u*3-a,top:12.5,speck:[9+3*k,1,.5],s:12*k*size,k:1,u:1-k,lead:true});if(x.material!=='glint.broad')x.shine(px,y,20*size,.7*k);
};

// ---- the seamless samples: glints that open and close, each at a time and a place of its own; motes that hang in the air
const winks=keep(seed=>{
  const q=dice(seed,1951);
  // five at a time, dealt over twelve places, so that no two that are open lie side by side
  return Array.from({length:12},(_,i)=>{const c=i*5%12;return {t0:(i+q.in(-.3,.3))/12*BOARD.frames,life:q.in(24,32),x:(c%4-1.5)*26+q.in(-7,7),y:(floor(c/4)-1)*27+q.in(-7,7),size:i%3?q.in(4.6,7):q.in(10.5,13.5)};});
});
const hanging=keep(seed=>{const q=dice(seed,1973);return Array.from({length:28},(_,i)=>({t0:(i*11%28+q.in(-.3,.3))/28*BOARD.frames,life:q.in(42,57),x:(i*9%28+q.in(.1,.9))/28*92-46,y:(i+q.in(0,1))/28*62-20,up:q.in(12,26),sway:q.in(1.6,4),at:q()*TAU,lit:i%4===0}));});
const wink=x=>{for(const s of winks(x.seed)){
  const k=wrap(x.t-s.t0,BOARD.frames)/s.life;if(k>=1)continue;const a=sin(PI*k),L=s.size*a*x.k.size,px=x.X+s.x,y=x.F+s.y;if(L<1)continue;
  mark(x,x.front,{x:px,y,L,wide:1.3,top:12.5,speck:[9+3*a,1,.5],s:L*.72,k:.4+.6*a,u:1-a,lead:true});x.shine(px,y,(7+s.size)*x.k.size,.5*a);
}};
const hang=x=>{for(const s of hanging(x.seed)){
  const u=wrap(x.t-s.t0,BOARD.frames)/s.life;if(u>=1)continue;const px=x.X+s.x+s.sway*sin(u*5+s.at),y=x.F+s.y-s.up*u,k=smooth(0,.2,u)*(1-smooth(.6,1,u));
  drift(x,x.front,{x:px,y,u,k});if(s.lit)x.shine(px,y,9*x.k.size,.4*k);
}};

/** id → {name,note,tint,draw(x)}: `tint` is the light it starts with. */
// `begins`: the movement a new layer starts with, and the one on its card, where the usual one looks like that of another light.
export const LIGHT_MATERIALS=[
  {id:'glint.cross',group:'light',name:'십자 빛',note:'위아래가 긴 네 갈래 반짝임입니다. 한가운데가 희고 끝으로 갈수록 짙어집니다.',tint:'gold',users:[],light:true,draw:wink},
  {id:'glint.star',group:'light',name:'별빛',note:'네 갈래가 고르게 뻗고 끝이 옅어지는 작은 십자 모양 반짝임입니다. 더 작은 빛이 함께 움직입니다.',tint:'violet',users:[],light:true,draw:wink},
  {id:'glint.mote',group:'light',name:'꼬리 끄는 빛',note:'한두 칸짜리 작은 빛입니다. 천천히 뜰 때는 꼬리가 짧고, 빠를 때는 지나온 길만큼 빛줄기가 길어집니다.',tint:'mint',users:[],light:true,draw:hang},
  {id:'glint.broad',group:'light',name:'굵은 반짝임',note:'긴 빛살과 짧은 빛살이 번갈아 뻗는 여덟 갈래 반짝임입니다. 끝으로 갈수록 가늘어지고 조금씩 돕니다.',tint:'gold',begins:'glint.flash',users:[],light:true,turns:true,draw:wink},
  {id:'glint.needle',group:'light',name:'바늘빛',note:'끝이 뾰족한 빛살입니다. 맞은 자리에서 튀어 나가거나 벤 자리에 네 갈래로 엇갈립니다.',tint:'gold',begins:'glint.dart',users:[],light:true,turns:true,draw:wink}
];
/** The settings that only lights have. `form` is told by the material, `tail` and `turn` by the movement, and `edge` is for all of them. */
export const LIGHT_FORMS={
  'glint.star':{name:'별 모양',values:{fade:'끝이 옅은 별',square:'네모 별',solid:'속이 찬 별'}},
  'glint.mote':{name:'꼬리 모양',values:{fade:'옅어지는 꼬리',tip:'흰 촉과 점선',halves:'두 토막'}},
  'glint.broad':{name:'빛살 모양',values:{broad:'굵은 빛살',thin:'가는 빛살'}},
  'glint.needle':{name:'바늘 모양',values:{auto:'움직임에 맞춤',thorn:'뿌리를 굵게',leaf:'가운데를 굵게'}}
};
export const LIGHT_KNOBS={
  tail:{name:'꼬리 길이',min:.5,max:3,step:.1,value:1,hint:'빛이 지나온 길에 남기는 빛줄기의 길이'},
  turn:{name:'방향',min:-180,max:180,step:5,value:0,unit:'°',hint:'빛살이 뻗거나 지나가는 방향'},
  edge:{name:'어두운 테',min:0,max:1,step:.1,value:0,always:true,hint:'밝은 배경이나 겹친 빛 위에서 모양이 보이게 두르는 어두운 선'}
};
const ALL=['glint.cross','glint.star','glint.mote'],WAYS=['size','spread','amount','life'],STREAKS=[...WAYS,'tail'];
// Those that point somewhere need more room than the board of the other lights, and can be turned.
const wide=(W,...knobs)=>({W,H:W,X:W/2,Y:W/2,knobs});
/** `own`: the board and the settings that a movement has with one of the materials. `since` is the frame of its own clock that a movement begins with. A `round` one has no end: it repeats without a seam. */
export const LIGHT_MOTIONS=[
  {id:'glint.sift',name:'천천히 내려앉음',note:'위에서 흔들리며 내려와 바닥에서 사라집니다. 3초마다 이음새 없이 되풀이됩니다.',materials:ALL,knobs:['size','spread','amount'],at:'floor',round:true,W:240,H:476,X:120,Y:450,frames:()=>ROUND,draw:x=>sift(x)},
  {id:'glint.rise',name:'떠올라 사라짐',note:'바닥에서 떠오르다 느려지며 하나씩 사라집니다.',materials:ALL,knobs:WAYS,at:'floor',since:10,W:220,H:620,X:110,Y:596,frames:life=>41+ceil(26*life),draw:x=>rise(x)},
  {id:'glint.shed',name:'몸에서 흩어져 나옴',note:'서 있는 사람의 윤곽에서 떨어져 나와 위로 흩어집니다.',materials:ALL,knobs:WAYS,at:'floor',since:41,W:220,H:300,X:110,Y:276,frames:life=>4+ceil(29*life),draw:x=>shed(x)},
  {id:'glint.burst',name:'사방으로 튀어 반짝임',note:'한 점에서 선을 그으며 튀어 나가다 반짝이고 사라집니다.',materials:[...ALL,'glint.broad'],knobs:STREAKS,at:'middle',since:.4,W:400,H:340,X:200,Y:190,frames:life=>ceil(22*life)+1,draw:x=>burst(x)},
  {id:'glint.flash',name:'한 번 번쩍임',note:'한 점에서 가장 크게 켜졌다가 곧 오므라듭니다.',materials:['glint.cross','glint.star','glint.broad','glint.needle'],knobs:['size','life'],at:'middle',W:140,H:140,X:70,Y:70,
    own:{'glint.broad':wide(380,'size','life','turn'),'glint.needle':wide(240,'size','life','turn')},frames:life=>ceil(10*life),draw:x=>flash(x)},
  {id:'glint.gather',name:'한 점으로 모여듦',note:'사방에서 선을 그으며 모여듭니다. 가까울수록 빨라집니다.',materials:['glint.star','glint.mote'],knobs:STREAKS,at:'middle',since:-3,W:440,H:360,X:220,Y:180,frames:life=>15+ceil(7.6*life),draw:x=>gather(x)},
  {id:'glint.sweep',name:'선을 따라 스침',note:'곧은 선을 따라 지나가며 한가운데에서 가장 커집니다. 칼날이나 테두리에 맞춰 돌립니다.',materials:['glint.cross','glint.star','glint.broad'],knobs:['size','spread','life','turn'],at:'middle',W:360,H:360,X:180,Y:180,frames:life=>ceil(13*life),draw:x=>sweep(x)},
  {id:'glint.dart',name:'바늘이 사방으로 튐',note:'맞은 자리에서 길고 짧은 바늘이 번갈아 튀어 나가며 가늘어집니다.',materials:['glint.needle'],knobs:WAYS,at:'middle',W:300,H:300,X:150,Y:150,frames:life=>ceil(7.5*life),draw:x=>dart(x)},
  {id:'glint.fan',name:'바늘이 한쪽으로 튐',note:'맞은 자리에서 위쪽 부채꼴로 튀어 나갑니다. 맞은 방향에 맞춰 돌립니다.',materials:['glint.needle'],knobs:[...WAYS,'turn'],at:'middle',W:240,H:240,X:120,Y:120,frames:life=>ceil(6*life),draw:x=>fan(x)},
  {id:'glint.strike',name:'한순간 뻗는 빛살',note:'큰 타격 뒤에 어두운 테를 두른 굵은 빛살이 단번에 뻗고 세 장 만에 사라집니다.',materials:['glint.needle'],knobs:WAYS,at:'middle',W:420,H:420,X:210,Y:210,frames:life=>max(1,ceil(3*life)),draw:x=>strike(x)}
].map(m=>({...m,light:true}));

// ---- a sheet of its own to draw on, as those drawings have it: two planes, and one light that does not add up
export function sheet(W,H,lamp){
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();let glow=null;
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const shine=(x,y,r,power)=>{
    if(power<=0)return;glow??=new Float32Array(W*H);
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r));i<=min(W-2,ceil(x+r));i++){const q=(i+.5-x)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  // the same light cell by cell, for what is no spot: the glow along a shaft
  const lit=(x,y,v)=>{if(x>0&&y>0&&x<W-1&&y<H-1){glow??=new Float32Array(W*H);const o=y*W+x;if(v>glow[o])glow[o]=v;}};
  const develop=()=>{if(glow)for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,14,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(lamp[0]*v)|round(lamp[1]*v)<<8|round(lamp[2]*v)<<16;}};
  const outline=(ink,k)=>{for(const {color} of [back,front]){
    const cells=[];for(let o=0;o<color.length;o++)if(color[o]>>>24>40)cells.push(o);
    const dark=new Map();rim(cells,W,H,p=>!color[p],(p,o)=>dark.set(p,max(dark.get(p)??0,(color[o]>>>24)/255)));
    for(const [p,a] of dark)over(color,p,ink,min(1,a*1.2)*k);
  }};
  return {back,front,put,shine,lit,develop,outline};
}
/** One picture of a movement or of a sample. `material` is one of LIGHT_MATERIALS; an unknown `tint` is the light it starts with. */
export function lightPicture({W,H,X,Y,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,form,tail=1,turn=0,edge=0}={}){
  const ink=LIGHTS[tint]??LIGHTS[LIGHT_MATERIALS.find(m=>m.id===material).tint],on=sheet(W,H,ink.lamp);
  if(frame!==null)draw({...on,t:frame,seed,material,ink,form,turn:turn*PI/180,X,F:Y,floor:Infinity,k:{size,spread,amount,life,tail},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});
  if(edge>0)on.outline(ink.T[0],edge);
  on.develop();
  return {back:on.back,front:on.front};
}
