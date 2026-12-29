// Fire that is one body: what a ball, a breath, a burning ring, a pillar and a meteor carried as text of their own, with what flies off them. As with the other files here the sum is written
// once. An effect keeps where every piece of its fire is and which way it leans, how large and how old it is, its colours and its light, and gives them from outside; recompose-layers.mjs and
// recompose.mjs put the piece back into the confirmed drawings and compare every cell.
//
//   tongues    a list of tongues painted as one body: near ones run into each       fireball, breath, burning ring, pillar, meteor, and the
//              other, and the edge is torn into points of different length          grenade, drum, big and ground explosion, homing missile
//   heat,      how far a piece of fire has cooled and how large it is by then       those ten, and all that is drawn by `puff`
//   girth
//   layers     one tongue in clear steps, the hotter inside the cooler, standing    fireball, breath, tornado, flamethrower, meteor, pillar
//              on a foot or lying along a way
//   puff       a round ball with a dark rim, a lit core and a small tip; the rim    burning ring, tornado, flamethrower, meteor, and what burns on
//              of the hottest can be darker still                                   after the ground explosion, the jetpack and the summoning; the
//                                                                                   drum, the big explosion and the large cloud with the dark rim
//   shred      a small ball that the grain tears and that is eaten away             flying skull, wisp
//   chunk,     something that burns: a spot with a heart that flickers, thrown      meteor, drum, big and ground explosion
//   hurled     in an arc
//   lobe       a round head of a cloud with fire in its heart, and lit from below   big explosion, large cloud
//   whirl,     where such heads are: on a ring that rolls through itself, climbs,   those two
//   rolling,   swells and cools, and on a stem that keeps coming up from the floor
//   stem
//   kindle     what burns on where something landed: how strong it still is         meteor, drum, big and ground explosion
//   merge,     flames on a foot that grow together wherever they come near, and     brazier, campfire, torch
//   rooted     how deep in them a cell lies, with the grain that climbs through it
//   dart       a straight spark: a hot head and a cooler tail along its way         breath, fireball, flamethrower, burning ring, pillar, meteor and more
//   cinder     a glowing speck that blinks before it is gone, the large ones a      those, but for the flamethrower
//              small cross
//   coast      where something is that the air holds back and a pull carries on     fireball, breath, tornado, flamethrower
//   flying     the same, a step at a time: sparks that jump off the floor and       burning ring, pillar, meteor and more
//              embers that wander
//
// The torn and the grain fire of the assembly kit are blots with teeth on their rim, its clean flame stands upright on a foot and goes out from below, and none of them can lean each its own way
// and still be one body. Its embers never blink out as a cross. The straight spark is another matter: it has the length, the shape and the way of the kit's flying sparks and only cools in other
// steps, so it is no material of its own. Its sum is kept here for the drawings that have it.
//
// Below the sums are six materials made of them. The ways they move are written anew, in the pixels and the seconds of those effects: standing, streaming, bursting, rising, running round,
// flaring, tumbling, rolling and burning on. The light of a piece, and the piece itself, are held inside the room the movement has.
//
// What makes a fire that of one effect stays there: how the five lead and follow, the strands of the tornado, the straight core of the pillar and of the jet, the bowl, the logs and the
// wrap, the fire that runs over a body, and when anything strikes, burns and goes out.
import {TINTS} from '../assembly-kit/kit/bench.js';
import {dice,grain,keep} from '../remake-1/relief-forge.js';
import {sheet} from './lights.js';
import {tint} from './fume.js';

const {sin,cos,sqrt,floor,ceil,round,min,max,abs,hypot,exp,pow,imul,PI}=Math,TAU=PI*2;
const unit=v=>v<0?0:v>1?1:v,smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

// ---- tongues that are one body
const N=128,lattice=(()=>Float32Array.from({length:N*N},(_,i)=>{let v=imul(i+211,668265263)^imul(i+37,374761393);v=imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/2147483648-1;}))();
const stir=(x,y)=>{
  const i=floor(x),j=floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),l=i&127,r=(i+1)&127,t=(j&127)*N,d=((j+1)&127)*N;
  return (lattice[l+t]*(1-u)+lattice[r+t]*u)*(1-v)+(lattice[l+d]*(1-u)+lattice[r+d]*u)*v;
};
let body=new Float32Array(0),warmth,heats;
/**
 * `list` are tongues {x,y,ux,uy,len,back,wide,heat,key,run,bend}: the place where one is hottest, the way it licks, how far it reaches ahead of that place and behind it, half its width, its heat from 0, white, to 1, burnt out,
 * what tells it from the others, how far the fire in it has run, and which way its tip bends. `steps` is how many colours the fire has, from white to the last dark red. `rag` is how much its edge is torn, `rim` how
 * much cooler the edge is, `join` from how far they run into each other. What comes back is the box it fills and step(x,y): which colour lies there, or -1.
 */
export const tongues=(list,steps,{rag=1,rim=3.4,join=.42}={})=>{
  if(!list.length)return null;
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  const boxes=list.map(({x,y,ux,uy,len,back,wide})=>{
    const w=wide*1.6+1.5,ax=x+ux*len*1.4,ay=y+uy*len*1.4,bx=x-ux*back*1.3,by=y-uy*back*1.3,box=[floor(min(ax,bx)-w),floor(min(ay,by)-w),ceil(max(ax,bx)+w),ceil(max(ay,by)+w)];
    x0=min(x0,box[0]);y0=min(y0,box[1]);x1=max(x1,box[2]);y1=max(y1,box[3]);return box;
  });
  const W=x1-x0+1,H=y1-y0+1,last=steps-1;
  if(body.length<W*H)[body,warmth,heats]=Array.from({length:3},()=>new Float32Array(W*H));
  body.fill(0,0,W*H);warmth.fill(0,0,W*H);heats.fill(0,0,W*H);
  list.forEach(({x,y,ux,uy,len,back,wide,heat,key,run,bend=0},n)=>{
    const rough=rag*min(1,.45+wide*.12)*(.85+.5*heat),core=heat*last-1,cleft=min(.42,wide*.075),worn=.6+.9*heat;
    for(let cy=boxes[n][1];cy<=boxes[n][3];cy++)for(let cx=boxes[n][0];cx<=boxes[n][2];cx++){
      const gx=cx+.5-x,gy=cy+.5-y,s=gx*ux+gy*uy,side=gy*ux-gx*uy;
      // a wide one ends in several points of different length
      const u=s>0?s/(len*(1+cleft*stir(side*.36+key*2.3,s*.03-run*.8))):-s/back;if(u>1.3)continue;
      const far=s>0?u*u:0;
      // the tip swings, and the two sides of a tongue are never the same
      const q=side-wide*far*(bend+.8*stir(key*3.1+s*.05,run*.5)),tear=stir(q*.25+key,s*.1-run),fine=stir(q*.55-key*1.7,s*.21-run*1.6);
      // full where it is hot, round behind and drawn out ahead
      const v=q/(wide*(s>0?1-.45*u:1)),left=1-v*v-(s>0?.62*far+.3*u:u*u)+rough*(.3+(s>0?.8:.75*heat)*u)*(.8*tear+.42*fine);if(left<=-join)continue;
      // near ones run into each other, and the hotter one counts for more
      const own=(left+join)*(left+join),i=(cy-y0)*W+cx-x0,step=core+(s>0?1.5*far:0)+.95*max(0,-tear)*(.5+wide*.06)*worn+(s>0?wide*.16*far:0)-.35*fine,hot=own*own*(1.6-heat);
      body[i]+=own;warmth[i]+=hot;heats[i]+=hot*step;
    }
  });
  return {x0,y0,x1,y1,step(x,y){
    const cx=x-x0,cy=y-y0;if(cx<0||cy<0||cx>=W||cy>=H)return -1;
    const i=cy*W+cx,left=sqrt(body[i])-join;if(left<=.04)return -1;
    // cooler towards the edge. What has burnt out is gone: the fire gets thinner instead of fading
    const step=heats[i]/warmth[i]+rim*(1-min(1,left*1.12));return step<last+.35?max(0,min(last,floor(step+.5))):-1;
  }};
};
/** How far a piece of fire has cooled, from 0, white, to 1, when `age` of its life from 0 to 1 is gone; `e` is a dice of its own. */
export const heat=(age,e)=>min(.999,pow(age,.62)+e*.1);
/** How large it is by then: it swells at once and shrinks as it burns out. */
export const girth=(size,age)=>size*(.55+.45*min(1,age*7))*(1-age*.55);

// ---- one tongue in clear steps
/** How wide each step is, how long, and its colour from 0, white, on: the red rim, orange, yellow and a white heart; the same for wide ones, for those further back, and for those that die down. */
export const STEPS={clear:[[1,1,6],[.76,.86,4],[.54,.68,2],[.3,.42,0]],big:[[1,1,6],[.8,.9,5],[.62,.78,4],[.44,.6,3],[.26,.4,1],[.12,.22,0]],back:[[1,1,7],[.76,.86,5],[.54,.68,3],[.3,.42,2]],gold:[[1,1,6],[.8,.9,5],[.6,.76,4],[.36,.5,3]]};
/**
 * One tongue, `long` and half `wide` at its foot, its tip swept `bend` to the side, crackling by up to `jit` and wandering by up to `wob`. noise(rate,seed,off) is what stirs it and `n` what tells it from others.
 * visit(r,lean,sway,half,colour) is called every `by` along it: how far along, how far aside it leans and sways there, half its width and its colour, the coolest step first.
 */
export const layers=(visit,{long,wide,bend,by=1},noise,n,steps,jit=.5,wob=1.1)=>{
  if(long<1)return;
  for(const [lw,lh,colour] of steps){
    const L=long*lh;
    for(let r=0;r<=L;r+=by){const u=r/max(1,L),half=wide*lw*pow(1-u,.85)*min(1,(r+1.5)/3.5)+noise(9,n,r*.45)*jit;if(half>=.3)visit(r,bend*u*u*lh,noise(4,n+7,r*.2)*u*wob,half,colour);}
  }
};

// ---- a ball
/**
 * A ball of fire with `k` of its life left, 1 when it is new. disc(x,y,r,colour,density) lays a round spot; `n` is how many colours there are, from white on, and (tx,ty) the way its small tip points. `deep` is how many colours
 * darker the rim of the three hottest is, so that many of them on one heap stay apart; that of the others is two. What comes back is its radius and its colour, for the light it gives, or null when it is only a haze of its last colour.
 */
export const puff=(disc,x,y,k,size,e,n,tx=0,ty=-1,deep=2)=>{
  const age=1-k,c=min(n-2,floor(heat(age,e)*(n-1))),r=girth(size,age);
  if(c>=n-2){disc(x,y,r,c,min(1,k*3)*.85);return null;}
  disc(x,y,r,min(n-1,c+(c<=2?deep:2)),1);
  if(r>1.6&&ty>-.99)disc(x+tx*r*1.5,y+ty*r*1.5,r*.3,min(n-1,c+1),1);
  disc(x-r*.16,y-r*.22,r*.78,c,1);
  if(r>1.6)disc(x+tx*r*.9,y+ty*r*.9,r*.42,c,1);
  if(c<=3&&r>1.8)disc(x-r*.28,y-r*.34,r*.36,max(0,c-1),1);
  return {r,c};
};
/** How a small ball is torn, for `shred`: how far up and down it is looked for, in radii and in cells; how much its upper half is drawn out; how fine and how strong the grain is; where its heart and its middle end, how hot the three are, and how they cool; how soon it thins. */
export const SHREDS={
  skull:{reach:[2,2,0],tall:.62,rate:12,torn:.75,ends:[.38,.68],hot:[10.5,7.6,4.4],cool:6.4,late:1.2,thin:3.5},
  wisp:{reach:[1.9,1,1],tall:.6,rate:11,torn:.7,ends:[.4,.7],hot:[9.5,7.5,5],cool:4.5,late:1,thin:3}
};
/** A small ball of fire that has come off a flame, with `k` of its life left: it cools from the outside and the grain eats it away. lay(x,y,heat,density) is a cell, its heat counted in the steps of the colours of the drawing, from dark on. `u` tells it from others; one that is thrown `down` is drawn out below. */
export const shred=(lay,x,y,r,k,u,{reach:[up,low,more],tall,rate,torn,ends:[heart,middle],hot,cool,late,thin},down=false)=>{
  for(let j=floor(y-r*up);j<=y+r*low+more;j++)for(let i=floor(x-r-1);i<=x+r+1;i++){
    const a=(i+.5-x)/r,b=(j+.5-y)/r,d=hypot(a,b<0!==down?b*tall:b)+(grain(i*rate+u,j*rate+u)-.5)*torn;if(d>=.95)continue;
    lay(i,j,(d<heart?hot[0]:d<middle?hot[1]:hot[2])-cool*(1-k)**late,min(1,k*thin));
  }
};
/** A thrown thing that burns: a spot of its darkest colour, a heart that flickers between the two hottest, and one more cell of the second beside it. `blink` runs on with the time. Four colours, from hot to dark. */
export const chunk=(disc,px,x,y,blink)=>{disc(x,y,1.6,3);px(x,y,sin(blink)>0?0:1);px(x+1,y,1);};
/** One step of `dt` seconds of its speed: it falls, and the air holds back what goes aside. */
export const hurled=(p,dt,fall)=>{p.vy+=fall*dt;p.vx-=p.vx*.9*dt;};
/** How strongly something still burns that has `k` of its life left: full at first, then lower and lower, but never less than about a third. */
export const kindle=(power,k)=>power*(k>.7?1:.35+k/.7*.65);

// ---- a cloud with fire in it
/**
 * A round head of a cloud: the fire in its heart draws back to the middle as it cools, with a darker band and a seam at the rim, so that many of them stay apart; where there is none, smoke that the sky lights from the upper left,
 * and that the fire tints from below. Of it are `fire` and `under`, how strong either is, from 0 to 1, `a`, how dense it is, `z`, from -1, far, to 1, near, and `dark`, how many tones darker its smoke is. With `cel` the smoke lies in clear steps.
 * `F` are the nine colours of the fire, from white on, `T` those of the smoke, from light to dark. each(x0,y0,x1,y1,visit) walks the cells of a box: visit(x,y,…at) with the middle of a cell; lay(colour,density,light,…at) paints it.
 */
export const lobe=(each,lay,{x,y,r,fire,under,a,z=0,dark=0,cel=false},F,T)=>{
  if(r<.7||a<=.01)return;
  const n=F.length,m=T.length,far=z<-.35?1:0,rim=1-min(.35,1.6/r),seam=1-min(.3,1.3/r),tone=i=>T[min(m-1,i+far+dark)],soft=.55+.4*(1-min(1,a));
  each(x-r,y-r,x+r,y+r,(cx,cy,...at)=>{
    const dx=(cx-x)/r,dy=(cy-y)/r,dd=dx*dx+dy*dy;if(dd>1)return;
    const d=sqrt(dd),front=sqrt(1-dd),sky=-.5*dx-.66*dy+.56*front,v=fire*(1.32-.78*d)+.14*sky*fire;let c,k=0,solid=false;
    if(v>.44){let i=min(n-3,max(0,floor((1.3-v)*(n-1)*.78)));if(d>seam)i=min(6,max(4,i+2));else if(d>seam-.22)i=min(n-3,i+1);c=F[i];k=.05*fire;solid=true;}
    else if(cel){
      const s=-.42*dx-.78*dy+.46*front;
      if(s>.66&&d>.4)c=tone(0);else if(s>.16)c=tone(1);else if(s>-.3)c=tone(2);
      else{c=tone(s<-.64?4:3);const g=under*(.6+.4*dy);if(g>.55){c=F[g>.8?5:6];k=.08*g;}else if(g>.34)c=tint(c,F[6],.6);else if(g>.16)c=tint(c,F[7],.45);}
    }else{
      const g=under*(.82*dy+.3*front),s=sky*.5+.5;
      if(g>.45){c=F[g>.66?4:5];k=.1*under;}else if(g>.3)c=F[6];else if(g>.2)c=F[7];else c=tone(s>.8?0:s>.62?1:s>.42?2:s>.22?3:4);
    }
    lay(c,solid||d<=rim?a:a*soft,k,...at);
  });
};
/** The ring such heads ride on, `t` seconds after it began: its middle, and how thick and how wide it is. It climbs by `rise` and less and less, drifts on, and swells. */
export const whirl=({x,y,rise,tau,drift,tube,ring,grow},t)=>{const u=max(0,t),g=1-exp(-u/grow);return {x,y:y-rise*(1-exp(-u/tau))-drift*u,tube:tube[0]+(tube[1]-tube[0])*g,ring:ring[0]+(ring[1]-ring[0])*g,g};};
/** How much further the ring turns through itself in `dt` seconds, `t` after it began: fast at first, then slower and slower. */
export const turning=({spin,spinTau},t,dt)=>spin*(.12+.88*exp(-t/spinTau))*dt;
/**
 * Where one head of the ring `S` is that has turned by `roll`, or null when it is gone: up through the middle, out over the top, down outside and back in below. The outside cools first, and what is below keeps its heat. `q` is a head: th and ph,
 * where it is on the ring, j, how deep in it, s, its size, h, how much hotter it is than the rest, dx and dy, where it drifts to at the end, and f, how much later that is.
 */
export const rolling=(q,o,S,t,roll)=>{
  const base=o.heat-o.cool*t,span=S.ring+S.tube||1,fade=1-smooth(o.fade[0]+q.f,o.fade[1]+q.f*.5,t),loose=pow(smooth(o.fade[0]-1.8+q.f,o.fade[1],t),1.5)*o.spread;if(fade<=0)return null;
  const th=q.th-roll,rt=S.tube*(1+q.j),rho=S.ring+rt*cos(th),up=sin(th),X=rho*cos(q.ph),Z=rho*sin(q.ph),heat=base+q.h-.18*max(0,cos(th))*unit(t*2)+o.under*max(0,-up)*unit(base+.6),r=q.s*(.5+.5*S.g)*(1+o.swell*unit(1-heat))*(1+.35*(1-fade));
  return {x:S.x+X+q.dx*loose,y:S.y-rt*up*o.squash+Z*o.tilt+q.dy*loose,z:Z/span,up,out:cos(th),heat,q,fade,r,d:hypot(X,Z)/span,c:1-min(1,abs(X)/span)};
};
/** Where one head of a stem is that has come `y` cells up from the floor on its way of `L`: wide at the foot, swaying above, thin at the end. `q` is {x,s,ph,a}: how far aside, its size, its own time, and how much of it is there already. */
export const stem=(q,o,y,L,t)=>{
  const u=unit(y/L),foot=pow(1-u,4),w=o.w+o.foot*foot,r=q.s*(.75+.5*foot+.35*u)*min(1,q.a*1.5);
  return {x:q.x*w*.45+sin(t*1.7+q.ph+u*3)*o.sway*u,y:-y-r*.3*foot,r,u,a:min(1,q.a)*(1-smooth(.85,1,u))*.9,dark:u>.5?0:1};
};
/** How fast it comes up there, for a stem of the speed `v`. */
export const boiling=(v,y)=>v*(.45+.55*min(1,y/24));

// ---- flames on a foot that grow together
/** Two that come nearer than `reach` cells to each other are one, thicker by `fuse` where they meet. `a` and `b` are how deep a cell lies in either. */
export const merge=(a,b,reach,fuse=1)=>{const h=max(0,reach-abs(a-b))/reach;return max(a,b)+h*h*fuse;};
/**
 * How deep a cell still lies in the fire once the grain has torn it, and how hot it is there. `q` is how high it is, 1 at the height of the flames, and coarse, fine and torn are three grains that climb.
 * `look` says how much of each there is: rough by [at the foot, more per height], fine, tear [from, to, how much], hot [at the foot, less per height], swell, fleck [at the foot, less per height] and cool per height.
 */
export const rooted=(deep,q,coarse,fine,torn,{rough,fine:speck,tear:[from,to,tear],hot,swell,fleck,cool},less=0)=>{
  const t=min(1,max(0,(q-from)/(to-from))),d=deep+(coarse-.5)*(rough[0]+rough[1]*q)+(fine-.5)*speck-t*t*(3-2*t)*tear*torn;
  return d<=0?null:[d,d*(hot[0]-hot[1]*q)+(coarse-.5)*swell+(fine-.45)*fleck[0]*(1-fleck[1]*q)-cool*q-less];
};
/** The colour of that, from 0, the darkest, on: `steps` are the heats at which it is the next one, beginning with `first`. */
export const glowing=(heat,steps,first=1)=>{let i=0;while(i<steps.length&&!(heat<steps[i]))i++;return first+i;};

// ---- what flies off
/** A straight spark with `k` of its life left that is at (x,y) and goes (vx,vy) a second. line(x,y,X,Y,colour): from there to here; colours are 0, 1 and 2 from hot to cool, and 3 the tail. What comes back is the colour of its head. */
export const dart=(line,x,y,vx,vy,k)=>{
  const sp=hypot(vx,vy)||1,ux=vx/sp,uy=vy/sp,len=min(9,1+sp*.022),head=k>.6?0:k>.3?1:2;
  line(x-ux*len,y-uy*len,x-ux*len*.4,y-uy*len*.4,k>.5?head:3);line(x-ux*len*.45,y-uy*len*.45,x,y,head);return head;
};
/** A glowing speck. px(x,y,colour) lays a cell; `cross` says that it is a large one, with a darker rim, and `low` that it has a dark cell under it. What comes back is its colour, or -1 while it is out. */
export const cinder=(px,x,y,k,blink,{cross,low})=>{
  if(k<.25&&sin(blink)<0)return -1;const c=k>.6?0:k>.3?1:2;
  if(cross){const rim=k>.45?2:3;px(x-1,y,rim);px(x+1,y,rim);px(x,y-1,rim);px(x,y+1,rim);px(x,y,c);return c;}
  px(x,y,c);if(low)px(x,y+1,3);return c;
};
/** Where something is and how fast, `t` seconds after it left x at speed v, when a pull `a` carries it on and the air holds it back by `k`. */
export const coast=(x,v,a,k,t)=>{if(k<=0)return [x+v*t+.5*a*t*t,v+a*t];const e=exp(-k*t),vt=a/k;return [x+vt*t+((v-vt)*(1-e))/k,vt+(v-vt)*e];};
/** One step of `dt` seconds of a spark {x,y,vx,vy}: it falls, the air holds it back, and off the floor at `ground` it jumps again, less than half as fast. */
export const leap=(p,dt,ground,fall=427.5)=>{
  p.vy+=fall*dt;p.vx-=p.vx*2.2*dt;p.vy-=p.vy*2.2*dt;const ny=p.y+p.vy*dt;p.x+=p.vx*dt;
  if(p.vy>0&&p.y<=ground&&ny>=ground){p.vy=-p.vy*.45;p.vx*=.7;p.y=ground-.25;}else p.y=ny;
};
/** What the air does to the speed of an ember in such a step, `t` seconds after it all began: it carries it up and to and fro. `seed` tells it from others. */
export const waft=(p,dt,t,seed)=>{p.vy+=(-30+sin(t*3+seed)*20)*dt;p.vx+=cos(t*2.3+seed)*45*dt;p.vx-=p.vx*1.6*dt;p.vy-=p.vy*1.6*dt;};
/** And to that of a piece of fire: it climbs fast and flutters. */
export const rush=(p,dt,t,seed)=>{p.vy-=95*dt;p.vx+=sin(t*17+seed)*30*dt;p.vx-=p.vx*5*dt;p.vy-=p.vy*3.2*dt;};

// ---- its colours, from white to the last dark red, and its light: those of the other fires of the kit
const colour=h=>{const n=parseInt(h.slice(1),16);return (0xff000000|(n&255)<<16|n&0xff00|n>>>16)>>>0;};
const FLAME='#ffffff #fff3a6 #ffe26b #ffc23d #ff8a2a #f2561d #c9281f #8a1f17 #4a1712'.split(' ').map(colour);
// what the fire leaves in a cloud, from light to dark: the smoke of the big explosion, with a little of the colour of any other fire in it
const SOOT='#83777f #6e6470 #575060 #3f3947 #29242f'.split(' ').map(colour);
export const BURNS=Object.fromEntries(Object.entries(TINTS).map(([id,t])=>{const H=t.tones?[...t.tones].map(c=>c>>>0).reverse():FLAME;return [id,Object.freeze({name:t.name,H,T:t.tones?SOOT.map((c,i)=>tint(c,H[6+(i>1)],.16)):SOOT,lamp:t.ink??[255,118,16]})];}));

// ---- the ways it moves, counted in the pixels and the seconds of the effects they are from; two cells of a layer are one of those pixels.
const PIXEL=2,EVEN=[.6180339887,.7548776662,.569840291],part=x=>x-floor(x);
const go=(v,k,t,a=0)=>coast(0,v,a,k,t)[0];
// what stirs a flame that stays: it is the same again after `T` seconds
const stirring=(T,t)=>{const a=t/T*TAU,c=cos(a),s=sin(a);return (rate,n,off=0)=>{const r=rate*T/TAU;return stir(n*3.17+off+r*c,n*1.91+r*s);};};
const aim=(x,vx,vy)=>{const c=cos(x.turn),s=sin(x.turn);return [vx*c-vy*s,vx*s+vy*c];};
// what a burning chunk falls with, and the numbers of the clouds: those of the big explosion, three fifths as large and twice as fast; the one that hangs neither climbs nor cools
const {log}=Math,THROWN=760,ROLL={x:0,y:-20,rise:70,tau:.62,drift:7,tube:[5.4,12.6],ring:[1.2,11.4],grow:.5,swell:.9,spin:5.2,spinTau:.85,heat:1.2,cool:.84,under:.5,tilt:.22,squash:.72,fade:[2.2,3.2],spread:13},
  CHURN={...ROLL,y:-22,rise:0,drift:0,tube:[11,11],ring:[10,10],heat:.62,cool:0,swell:.5,fade:[9,10],spread:0},STEM={w:4,foot:11,sway:1.6,long:84};
const headOf=(q,i,n,size)=>({th:TAU*((i*.618034+q.in(-.08,.08))%1),ph:TAU*(i+q.in(-.35,.35))/n,j:q.in(-.55,.12),s:q.in(...size),h:q.in(-.22,.08),dx:q.in(-1,1),dy:q.in(-1,.4),f:q.in(-.45,.25),gv:q.in(.55,1.15),life:ROLL.fade[1],t0:0});
const put=(p,o,t,roll,x,add,under,dark)=>{
  const e=rolling(p,o,whirl(o,t),t,roll);if(!e)return;const fire=unit((e.heat-.2)/.75);
  add(e.z<0?-1:0,{x:e.x*x.spread,y:e.y*x.spread,r:e.r*x.size,fire,under:under(e),a:e.fade*(.82+.18*fire),z:e.z,dark,glow:.12*fire});
};
/** A chunk that is thrown to a side, from -1.25 to 1.25, where nought is straight up: how fast it goes both ways and how long it takes to come down again. */
const thrown=(a,v)=>({chunk:true,vx:sin(a)*v,vy:-cos(a)*v,life:2*cos(a)*v/THROWN,size:1.6});
/**
 * A way: how many pieces it has, deal(q,i,n,e) one of them, where e(0), e(1) and e(2) are dealt evenly over all of them, and set(p,m,x,add) what is drawn of it, `m` being {t,age,o,heat,r}: seconds since the movement began, since the piece did, the share of its life that is gone.
 * add(body,piece) takes a tongue, a layered tongue, a ball or a speck with its place; bodies are painted in the order of their numbers, those below nought behind whoever stands there.
 * `most` are pieces that go as far as any can, for the room of a way whose own are too few to tell. `round` is the time after which it is the same again. `low` keeps it above the floor. Where a way has no end of its own, its last piece lives as long as any can, so that no movement ends in bare pictures.
 */
const WAYS={
  // ---- tongues that are one body
  stand:{on:'fork',n:60,round:2,low:1,how:{rag:1.1,rim:3,join:.46},
    deal:(q,i,n,e)=>({x:18*e(0)-9,up:q.in(34,74),size:q.in(3.4,5.8),life:q.in(.55,.95),t0:(i+q())/n*2,e:q(),e2:q(),e3:q(),key:q()*90}),
    set:(p,m,x,add)=>{const X=p.x*(1-.45*m.o)*x.spread,Y=-2-go(p.up,2.4,m.age,42)*x.spread,led=p.e2<.34,r=girth(p.size,m.o)*x.size,sway=.32*x.N(1.6,p.e3*3,m.o*2),n=hypot(sway,1);
      add(m.o>.45?0:1,{x:X,y:Y,ux:sway/n,uy:-1/n,wide:max(1,r*(led?1.05:.8)*(1-.3*m.o)),len:max(2,r*(led?2.9:1.7+.7*p.e3)*(1+.5*m.o)),back:max(1,r*1.1),heat:min(.985,heat(m.o,p.e)*.95+(led?0:.05)),key:p.key,run:m.age*6,bend:(p.e2<.5?-1:1)*(.4+p.e3),glow:.2*(1-m.o)});}},
  trail:{on:'fork',n:84,round:1,turns:true,how:{rag:1.1,rim:2.9,join:.44},
    deal:(q,i,n,e)=>{const x=q.in(1,19);return {x,y:(2*e(0)-1)*(5.4-.12*x),v:120*q.in(.3,.6),up:q.in(-16,16),size:q.in(1.7,3.4),life:q.in(.24,.58),t0:(i+q())/n,e:min(.99,q()*.5+.5*x/24),e2:q(),key:q()*90};},
    set:(p,m,x,add)=>{const far=(p.x+120*m.age-go(p.v,4.5,m.age))*x.spread,off=(p.y*(1-.35*m.o)+go(p.up,3,m.age))*x.spread,[X,Y]=aim(x,-far,off),lift=go(0,3,m.age,-70)*x.spread;
      const led=part(p.e*7.7)<.34,side=-off*.045+(p.e2-.5)*.34*(.4+m.o),[a,b]=aim(x,-1,side),uy=b-.05-.3*m.o*m.o,sp=hypot(a,uy),out=1-.72*max(0,(m.o-.45)/.55),r=girth(p.size*(1+1.3*m.o),m.o)*x.size;
      add(m.o>.42?0:1,{x:X,y:Y+lift,ux:a/sp,uy:uy/sp,wide:max(.9,r*(led?1.12:.8)*(1-.4*m.o)*out),len:max(1.6,r*(led?3.1+p.e2:1.7+.9*p.e2)*(.8+.55*m.o)*(.4+.6*out)),back:max(.9,r*1.25*out),heat:min(.985,heat(m.o,p.e)*.95+(led?-.03:.05)),key:p.key,run:m.age*9,bend:(p.e2<.5?-1:1)*(.35+.7*p.e),glow:.3*(1-m.o)});}},
  gush:{on:'fork',n:128,round:1,turns:true,how:{},tops:{rim:2.2},
    deal:(q,i,n,o)=>{const e=2*o(0)-1;return {side:e,v:240*q.in(.75,1.1),x:q.in(3,9),size:q.in(2.8,4.9),life:q.in(.42,.78)*(1-.3*abs(e)),t0:(i+q())/n,e:q(),e2:q(),e3:q(),key:q()*90};},
    set:(p,m,x,add)=>{const a=p.side*.3-.04,edge=abs(p.side),d=go(p.v,2,m.age)*x.spread,[X,Y]=aim(x,p.x*x.spread+cos(a)*d,p.side*1.5*x.spread+sin(a)*d),lift=go(0,2.4,m.age,-100)*x.spread,o=m.o;
      const hot=min(.999,pow(o,1.5)*(.85+.2*edge)+.3*edge*edge),h=heat(hot,p.e),r=girth(p.size*(.75+1.6*o)*(1-.55*min(1,max(0,(o-.32)/.2))),hot)*x.size,[c,s]=aim(x,1-.7*o*o,p.side*(.5-.2*o)),uy=s-.1-.9*o*o,sp=hypot(c,uy),lead=p.e2<.24?1.25:.62+.25*p.e3;
      const make=(wide,len,warm)=>({x:X-c/sp*len*.2*min(1,o*3),y:Y+lift-uy/sp*len*.2*min(1,o*3),ux:c/sp,uy:uy/sp,wide:max(1,wide),len:max(1.9,len),back:max(1,wide*1.3),heat:warm,key:p.key,run:m.age*7,bend:-(p.e2-.35)*1.1,glow:.34*(1-hot)});
      add(0,make(r*lead*(.86-.3*edge),r*lead*(1.9+2*p.e3)*(1+.7*o+.5*edge),min(.999,h+.1)));if(edge<.5&&o<.62)add(1,make(r*lead*.62,r*lead*(1.7+1.4*p.e3),max(0,h-.07)));}},
  burst:{on:'fork',n:43,low:1,last:5,how:{},
    deal:(q,i,n,e)=>{const up=i>=34,a=(e(0)-.5)*2.6+(up?0:.1),v=60+150*e(1);return {...up?{x:12*e(1)-6,y:-6,vx:q.in(-14,14),vy:-q.in(130,215),size:q.in(6,8.5),life:q.in(.8,1.15),t0:q.in(0,.1)}:{x:q.in(-6,6),y:-q.in(2,9),vx:sin(a)*v,vy:-cos(a)*v*.75-30,size:q.in(4.6,8.4),life:q.in(.5,1.05),t0:0},e:q(),e2:q(),e3:q(),key:q()*90};},
    long:{life:1.15,t0:.1,e:.05},
    set:(p,m,x,add)=>{const o=m.o,X=(p.x+go(p.vx,5,m.age))*x.spread,Y=(p.y+go(p.vy,3.2,m.age,-95))*x.spread,r=girth(p.size,o)*x.size,ux=p.vx*exp(-5*m.age)*.6+(p.e2-.5)*22*o,uy=coast(0,p.vy,-95,3.2,m.age)[1]*.6-24,sp=hypot(ux,uy)||1,big=p.e2<.34?1.3:(.78+.3*p.e3)*(1-.4*o);
      add(0,{x:X,y:Y,ux:ux/sp,uy:uy/sp,wide:max(1,r*big*(.95-.25*o)),len:max(1.8,r*big*(1.3+1.05*p.e3)*(1+.7*o)*(1-.55*max(0,uy/sp))),back:max(1,r*1.05*big),heat:heat(o,p.e),key:p.key,run:m.age*(3.2+2*p.e),bend:(p.e2-.5)*1.3,glow:.4*(1-o)});}},
  tower:{on:'fork',n:74,low:1,last:73,how:{rag:1.1,rim:3.1,join:.5},
    // the first ones stand up at once, the foot feeds on for a while, and what stands sheds fire from its sides
    deal:(q,i,n,e)=>{const first=i<24,u=first?i/23:(i-24)/49,s=(i>>1)%2?1:-1,foot=first||i%2===0;return {...foot?{x:9*e(0)-4.5,y:-2,vx:q.in(-9,9),vy:-(first?130+270*u:215-120*u)*q.in(.9,1.08),size:q.in(5,7.6)*(1-.3*u),life:q.in(.5,.85)*(first?1:1-.25*u),t0:first?.05*q():.06+.74*u}:
      {x:s*q.in(1,6),y:-q.in(6,74)*(1-.5*u),vx:s*q.in(10,34),vy:-q.in(46,120),size:q.in(2.4,5.2),life:q.in(.35,.7),t0:.1+.72*u},e:q(),e2:q(),e3:q(),key:q()*90};},
    long:{life:.7,t0:.82,e:.05,size:4.6},
    set:(p,m,x,add)=>{const o=m.o,X=(p.x+go(p.vx,5,m.age))*x.spread,Y=(p.y+go(p.vy,3.2,m.age,-95))*x.spread,led=p.e2<.32,r=girth(p.size,o)*x.size,ux=p.vx*exp(-5*m.age)*.5+(p.e3-.5)*16*o,uy=min(-12,coast(0,p.vy,-95,3.2,m.age)[1]*.55)-22,sp=hypot(ux,uy),big=led?1.2:.7+.3*p.e3;
      add(o>.45?0:1,{x:X,y:Y,ux:ux/sp,uy:uy/sp,wide:max(1,r*big*1.02*(1-.34*o)),len:max(1.9,r*big*(led?2.5:1.7+.5*p.e)*(1+.75*o)),back:max(1,r*big*1.15*(1+.35*o)),heat:min(.985,heat(o,p.e)*.94+(led?0:.05)),key:p.key,run:m.age*(3.4+2*p.e),bend:(p.e2<.5?-1:1)*(.5+p.e3),glow:.36*(1-o)});}},
  ring:{on:'fork',n:92,last:91,sides:true,how:{rag:1.2,rim:3.4,join:.46},
    // on circles nine pixels apart, each lit when the front reaches it
    deal:(()=>{const at=[];for(let row=0;row<6;row++)for(let k=0,n=[8,11,14,17,20,22][row];k<n;k++)at.push([row,k/n]);return (q,i)=>{const [row,g]=at[i],a=(g+q.in(.15,.85)/[8,11,14,17,20,22][row])*TAU,far=10+9*row+q.in(-3,3),k=far/58;
      return {a,row,q:min(1,far/58),x:cos(a)*far,y:sin(a)*far*.2,h:q.in(9,15)*(.6+.55*k),w:q.in(1.8,2.7)*(.7+.3*k),life:(.3+.85*k*k)*q.in(.85,1.2),t0:.6*(1-Math.cbrt(max(0,1-k)))+q.in(-.05,0),e:q(),e2:q(),e3:q(),key:q()*90};};})(),
    long:{life:1.38,t0:.58,e:.1},
    set:(p,m,x,add)=>{const o=m.o,wave=stir(p.a*2.6/TAU*4+m.t*.9,31.4+x.seed%89)*.6+stir(p.a*6.1/TAU*4-m.t*1.7,57.2)*.4,led=p.e<.3,lead=led?1.12+.38*p.e2:.46+.42*p.e2,burn=min(1,o*(1.12-.22*p.e3)),low=1-pow(burn,2.2),up=min(1,m.age/.08),h=p.h*(1+.5*up*(1-up)*2)*up*lead*(1+.34*wave)*low*x.size;if(h<1)return;
      const fresh=1-min(1,m.age/.3),lean=cos(p.a)*(.5*fresh*(1-p.q*p.q)-.3*p.q*p.q)+(.3*stir(m.t*1.9+p.e3*9,p.key)+.22*wave)*(1-.45*p.q*p.q),n=hypot(lean,1),far=sin(p.a)<0;
      add(far?-1-p.row:p.row,{x:p.x*x.spread,y:p.y*x.spread-.5,ux:lean/n,uy:-1/n,wide:max(1.3,p.w*(led?1.75:2.05)*(.5+.5*low)*x.size),len:h,back:max(.9,p.w*.5*x.size),heat:min(.97,.2+.16*p.e2*(1-p.q)+(led?.05:0)+.64*pow(burn,.9)),key:p.e*97+p.row*7,run:m.t*(2.8+p.e3),bend:(p.e2<.5?-1:1)*(.7+1.1*p.e3)+lean*.6,glow:.34*(1-o)});}},
  // ---- one tongue in clear steps
  sway:{on:'layer',n:5,round:2,low:1,stays:true,
    deal:(q,i)=>({x:[0,-6.5,6.8,-3.4,3.6][i]+q.in(-.6,.6),h:[27,16,17.5,11,10][i]*q.in(.92,1.08),w:[5.2,3.5,3.7,2.6,2.5][i],back:i<3&&i>0,key:floor(q()*90)}),
    set:(p,m,x,add)=>{const f=.84+.2*x.N(4,p.key),L=p.h*f*x.size;add(p.back?0:1,{x:p.x*x.spread,y:0,ux:0,uy:-1,long:L,wide:p.w*x.size,bend:x.N(1.4,p.key+5)*6*x.spread+p.x*-.12,n:p.key,steps:p.back?STEPS.back:p.w>4?STEPS.big:STEPS.clear,jit:.5,wob:1.1+L*.04,glow:p.back?0:.4});}},
  flare:{on:'layer',n:10,round:1,turns:true,stays:true,
    // four that lie one over the other and stream away, and six thin ones that peel off round the place
    deal:(q,i)=>({k:i,long:[30,23,22,15][i]??q.in(6,8.4),wide:[4.2,4.4,4.4,4.6][i]??1.15,off:[0,-1.6,1.6,0][i]??0,a:[-1.3,-1.8,-2.3,1.3,1.8,2.3][i-4]??0,key:floor(q()*90)}),
    set:(p,m,x,add)=>{const main=p.k<4,L=(main?p.long*(.82+.25*x.N(4,p.key))*(1+.3*max(0,x.N(2.4,p.key+3))):p.long*(.7+.4*(.5+.5*x.N(6,p.key))))*x.size;let dx=-1,dy=p.off*.02,ox=0,oy=p.off;if(!main){dx=cos(p.a)*.55-1;dy=sin(p.a)*.55;const n=hypot(dx,dy);dx/=n;dy/=n;ox=cos(p.a)*4.2;oy=sin(p.a)*4.2;}
      const [X,Y]=aim(x,ox*x.spread,oy*x.spread),[a,b]=aim(x,dx,dy);add(main?0:1,{x:X,y:Y,ux:a,uy:b,long:L,wide:p.wide*x.size,bend:main?(x.N(3,p.key+5)*3+p.off)*x.spread:(p.a<0?1:-1)*1.5,n:p.key,steps:STEPS.clear,jit:.5,wob:1.1+(main?L*.05:0),lies:true,glow:.32});}},
  skirt:{on:'layer',n:12,round:1,sides:true,stays:true,
    deal:(q,i)=>({g:i/12*TAU,key:floor(q()*90)}),
    set:(p,m,x,add)=>{const a=p.g+m.t*TAU,z=sin(a),R=(12+2*x.N(2,p.key))*x.spread,h=(5+5*(.5+.5*x.N(5,p.key+1)))*(z<0?.8:1)*x.size;add(z<0?-1:1,{x:cos(a)*R,y:z*R*.25,ux:0,uy:-1,long:h,wide:1.6*x.size,bend:sin(a)*3*x.size,n:p.key,steps:z<0?STEPS.back:STEPS.clear,jit:.5,wob:1.1,glow:z<0?.12:.3});}},
  lick:{on:'layer',n:13,round:1,path:true,stays:true,
    deal:(()=>{const lead=[1.25,.9,1.15,.85,1.05];return (q,i)=>{const g=i%5,role=floor(i/5);return {at:g/5+q.in(-.045,.045)+(role===1?(q()<.7?1:-1)*q.in(.03,.055):role===2?.1+q.in(-.025,.025):0),tall:role===2?q.in(.85,1.1):lead[g]*(role?q.in(.7,.95):1),role,swept:q.in(.4,.75),key:floor(q()*90)};};})(),
    set:(p,m,x,add)=>{const u=part(p.at+1+m.t),grown=min(1,(1-u)*6)*min(1,u*9),h=p.tall*(2+11*u)*(.55+.6*(.5+.5*x.N(5,p.key+1)))*grown*x.size;if(h<1.6)return;
      add(0,{x:x.dir*(u*84-42)*x.spread,y:5*u*u*x.spread,ux:0,uy:-1,long:h,wide:(1.1+1.6*u)*(p.role?1.4:1.9)*(.35+.65*grown)*x.size,bend:-x.dir*h*p.swept,n:p.key,steps:STEPS.gold,jit:.5,wob:1.1,glow:.3});}},
  // ---- a ball that cools
  simmer:{on:'puff',n:34,round:2,low:1,
    deal:(q,i,n,e)=>({x:16*e(0)-8,vx:q.in(-7,7),up:q.in(16,38),size:q.in(2.6,4.8),life:q.in(.6,1.05),t0:(i+q())/n*2,e:q()}),
    set:(p,m,x,add)=>add(0,{x:(p.x+go(p.vx,3,m.age))*x.spread,y:-3+(go(-p.up,3,m.age,-60))*x.spread,k:1-m.o,size:p.size*x.size,e:p.e,ux:p.vx*.02,uy:-1,glow:.34*(1-m.o)})},
  fling:{on:'puff',n:58,round:1,low:1,
    deal:(q,i,n)=>({v:q.in(.05,.95),s:i%2?1:-1,sp:q.in(20,50),size:q.in(1.6,3),life:q.in(.27,.52),t0:(i+q())/n,e:q(),g:q()*TAU}),
    set:(p,m,x,add)=>{const X=p.s*(3.5+15*pow(p.v,1.35)+go(p.sp,3,m.age)),Y=-p.v*62+go(-p.sp*.6,3,m.age,-60);add(0,{x:X*x.spread,y:(Y-3)*x.spread,k:1-m.o,size:p.size*x.size,e:p.e,ux:-p.s*.6,uy:-.8,glow:.3*(1-m.o)});}},
  curl:{on:'puff',n:50,round:1,path:true,
    deal:(q,i,n)=>({x:q.in(-6,2),a:q.in(-.3,.5),R:q.in(9,15),w:q.in(5,7.5),up:q.in(4,12),size:q.in(2.4,4.4),life:q.in(.38,.62),t0:(i+q())/n,e:q()}),
    set:(p,m,x,add)=>{const a=m.age*p.w+p.a,X=p.x-6+p.R*sin(a),Y=6-p.R*(1-cos(a))-p.up*m.age;add(0,{x:x.dir*X*x.spread,y:Y*x.spread,k:1-m.o,size:p.size*(.8+1.1*m.o)*x.size,e:p.e,ux:x.dir*.1,uy:-1,glow:.34*(1-m.o)});}},
  linger:{on:'puff',n:84,low:1,last:83,
    // five places where something landed; each feeds its own small fire for as long as it has something to burn
    deal:(()=>{const at=[[-34,.62],[-15,.9],[3,1],[21,.78],[38,.55]];return (q,i,n)=>{const [x,power]=at[i%5],long=1.1+1.05*power,t0=floor(i/5)/16*long,strong=kindle(power,1-t0/long*.96);return {x:x+q.in(-1.5,1.5),place:i%5,vx:q.in(-6,6),up:q.in(12,30),size:q.in(1.5,3)*strong,life:q.in(.3,.6)*(.7+.3*strong),t0,e:q()};};})(),
    long:{life:.55,t0:2.05,e:.05,size:1.9},
    set:(p,m,x,add)=>add(0,{x:p.x*x.spread+go(p.vx,5,m.age),y:(-1.2-p.size*.5)*x.size+go(-p.up,3.2,m.age,-95),k:1-m.o,size:p.size*x.size*1.15,e:p.e,ux:0,uy:-1,glow:.34*(1-m.o)})},
  // ---- a glowing speck
  hover:{on:'ember',n:26,round:2,low:1,
    deal:(q,i,n,e)=>({x:32*e(0)-16,up:q.in(20,44),life:q.in(.9,1.7),t0:(i+q())/n*2,ph:q()*TAU,m:q.in(3,8),big:q()<.7}),
    set:(p,m,x,add)=>add(0,{x:(p.x+p.m*(sin(m.age*3+p.ph)-sin(p.ph)))*x.spread,y:-3-(p.up*m.age-6*m.age*m.age)*x.spread,k:1-m.o,blink:m.age*40+p.ph,big:p.big,glow:.4*(1-m.o)})},
  waft:{on:'ember',n:40,last:7,
    deal:(q,i,n,e)=>{const a=e(0)*TAU,v=12+126*q()**1.1,d=q.in(1,8);return {x:cos(a)*d,y:sin(a)*d*.75-4,vx:cos(a)*v,vy:sin(a)*v-70,life:q.in(1.1,2.3),t0:0,seed:q()*90,big:q()<.6};},
    // counted from its end: what is left last is lit when it goes
    long:{life:2.3,seed:.5},
    set:(p,m,x,add)=>{const [X,Y]=walked(p,m.age);add(0,{x:X*x.spread,y:Y*x.spread,k:1-m.o,blink:(p.life*x.life-m.age)*40+p.seed,big:p.big,glow:.4*(1-m.o)});}},
  shed:{on:'ember',n:34,round:1,turns:true,
    deal:(q,i,n)=>({x:q.in(2,16),y:q.in(-4,4),v:120*q.in(.3,.8),up:q.in(-22,22),life:q.in(.35,.8),t0:(i+q())/n,ph:q()*TAU,big:q()<.6}),
    set:(p,m,x,add)=>{const [X,Y]=aim(x,-(p.x+120*m.age-go(p.v,3,m.age))*x.spread,(p.y+go(p.up,2,m.age))*x.spread);add(0,{x:X,y:Y+go(0,2,m.age,50)*x.spread,k:1-m.o,blink:m.age*40+p.ph,big:p.big,glow:.4*(1-m.o)});}},
  // ---- a ball that is thrown, and a cloud with fire in it. Where a way stands in this list is its dice: a new one goes to the end, or those behind it would be dealt anew in works that are saved.
  toss:{on:'puff',n:126,low:1,last:125,
    // seven chunks are thrown up and come down, and each sheds fire on its way: the first seven pieces are the chunks themselves
    deal:(q,i,n,e)=>{const list=q.thrown??=[];if(i<7)return list[i]={...thrown((e(0)-.5)*2.5,q.in(150,260)),c:i,t0:.02*i,ph:q()*TAU};
      const c=i%7,own=list[c],at=(floor(i/7)-1+q())/17*own.life;return {c,own,at,t0:own.t0+at,vx:q.in(-7,7),vy:-10,size:q.in(1.3,2.3)*(1.1-.5*at/own.life),life:q.in(.18,.34),e:q(),u:q()*250};},
    long:{t0:.72,life:.34},
    // a thousand pieces hold few chunks: how far those go is said by the fastest there can be, to every side
    most:[-1.25,-1,-.7,-.4,0,.4,.7,1,1.25].flatMap(a=>Array(5).fill({...thrown(a,260),t0:0,ph:0})),
    set:(p,m,x,add)=>{const way=(o,t)=>{const [X,vx]=coast(0,o.vx,0,.9,t);return [X,o.vy*t+.5*THROWN*t*t,vx,o.vy+THROWN*t];};
      if(p.chunk){const [X,Y]=way(p,min(m.age,p.life));add(1,{x:X*x.spread,y:(Y-2)*x.spread,k:1,size:p.size*x.size,chunk:true,blink:m.age*40+p.ph,ux:0,uy:-1,glow:.4});return;}
      const [X,Y,vx,vy]=way(p.own,p.at);add(0,{x:(X+go(vx*.1+p.vx,5,m.age))*x.spread,y:(Y-2+go(vy*.1+p.vy,3.2,m.age,-95))*x.spread,k:1-m.o,size:p.size*x.size,e:p.e,u:p.u,ux:0,uy:-1,glow:.3*(1-m.o)});}},
  roll:{on:'lobe',n:42,last:41,sides:true,low:1,
    deal:(q,i,n)=>headOf(q,i,n,[4,7]),long:{life:ROLL.fade[1],t0:0},
    // its own time runs as fast as its life says, so that it cools, turns and climbs together
    set:(p,m,x,add)=>{const t=m.o*ROLL.fade[1],base=ROLL.heat-ROLL.cool*t;put(p,ROLL,t,ROLL.spin*(.12*t+.88*ROLL.spinTau*(1-exp(-t/ROLL.spinTau))),x,add,e=>unit((base+.45)/.85)*(.4+.35*max(0,-e.up)+.4*e.c)*p.gv,t/ROLL.fade[1]>.72?1:0);}},
  stem:{on:'lobe',n:58,round:2,low:1,
    deal:(q,i,n)=>{const v=62*q.in(.8,1.2),k=v*.55/24,t1=log(1/.45)/k,L=STEM.long;return {x:q.in(-1,1),s:q.in(4.6,7),ph:q()*TAU,v,k,t1,life:t1+(L-24)/v,t0:(i+q())/n*2};},
    set:(p,m,x,add)=>{const t=m.o*p.life,y=t<p.t1?24*.45/.55*(exp(p.k*t)-1):24+(t-p.t1)*p.v,e=stem({...p,a:min(1,t*9)},STEM,y,STEM.long,m.t*PI/1.7);
      add(0,{x:e.x*x.spread,y:e.y*x.spread,r:e.r*x.size,fire:unit(.58*(1.1-e.u*1.25)),under:.55*smooth(.55,1,e.u),a:e.a,z:0,dark:e.dark,glow:.1*unit(.58*(1.1-e.u*1.25))});}},
  churn:{on:'lobe',n:36,round:2,sides:true,stays:true,
    deal:(q,i,n)=>headOf(q,i,n,[5,8.4]),
    set:(p,m,x,add)=>put(p,CHURN,.7,m.t*PI,x,add,e=>.75*(.4+.35*max(0,-e.up)+.4*e.c)*p.gv,0)}
};
// an ember is walked a hundredth of a second at a time, for the air that carries it is no sum of its own; every step is kept with it
const walked=(p,t)=>{
  const at=p.walk??=[{x:p.x,y:p.y,vx:p.vx,vy:p.vy}],i=floor(t*100),k=t*100-i;
  while(at.length<i+2){const n={...at.at(-1)};waft(n,.01,at.length*.01,p.seed);n.x+=n.vx*.01;n.y+=n.vy*.01;at.push(n);}
  const a=at[i],b=at[i+1];return [a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k];
};
const order=Object.keys(WAYS),dealt=keep(key=>{const [name,seed]=key.split(' ');return pieces(name,dice(+seed,2600+order.indexOf(name)*7));},16);

// ---- how far a piece reaches from its own place, in pixels: [left, up, right, down]
const SPAN={
  fork:({ux,uy,len,back,wide})=>{const w=wide*1.6+1.5,a=ux*len*1.4,b=uy*len*1.4,c=-ux*back*1.3,d=-uy*back*1.3;return [min(a,c)-w,min(b,d)-w,max(a,c)+w,max(b,d)+w];},
  layer:({ux,uy,long,wide,bend,jit,wob,lies})=>{const w=wide+jit+wob+1,p=lies?[-uy*bend,ux*bend]:[bend,0],a=ux*long+p[0],b=uy*long+p[1];return [min(0,a)-w,min(0,b)-(lies?w:1),max(0,a)+w,max(0,b)+(lies?w:1)];},
  puff:({k,size,ux,uy})=>{const r=girth(size,1-k)+.5,a=ux*r*1.8,b=uy*r*1.8;return [min(-r,a-r*.3),min(-r,b-r*.3),max(r,a+r*.3),max(r,b+r*.3)];},
  ember:(s,size)=>[-2*size-1,-2*size-1,3*size+1,3*size+1],
  lobe:({r})=>[-r-.5,-r-.5,r+.5,r+.5]
};
// the light of a piece, in pixels from its place: where it is and how far it goes
const LAMP={fork:s=>[0,0,s.wide*2.6+3],layer:s=>[s.ux*s.long*.5,s.uy*s.long*.5,s.long*.6+4],puff:s=>[0,0,girth(s.size,1-s.k)*2.4+2],ember:(s,size)=>[size*.5,size*.5,(s.big?8:4.5)*size],lobe:s=>[0,0,s.r*1.25+2]};
/** The pieces of one picture of a movement, body by body, in pixels round the place it hangs by. `box` is the room it has: whatever would lie past it is held at its edge. */
const laid=(name,x,box,list)=>{
  const w=WAYS[name],bodies=new Map(),span=SPAN[w.on],own={...x,N:stirring(w.round??2,x.age)};
  (list??dealt(name+' '+x.seed)).forEach((p,i)=>{
    if(!x.keep(i))return;const life=w.stays?w.round:p.life*x.life;
    const add=(body,s)=>{
      const [l,t,r,b]=span(s,x.size);if(box){s.x=l-r+box[2]-box[0]<0?(box[0]+box[2]-l-r)/2:min(box[2]-r,max(box[0]-l,s.x));s.y=max(box[1]-t,s.y);s.y=min((w.low??box[3])-(w.low===undefined?b:0),s.y);}
      // of its light what is seen counts, and that is gone at four fifths of the way
      else{const [lx,ly,lr]=LAMP[w.on](s,x.size),far=own.far,d=lr*.8;far[0]=min(far[0],s.x+l,s.x+lx-d);far[1]=min(far[1],s.y+t,s.y+ly-d);far[2]=max(far[2],s.x+r,s.x+lx+d);far[3]=max(far[3],s.y+b,s.y+ly+d);}
      if(!bodies.has(body))bodies.set(body,[]);bodies.get(body).push(s);
    };
    if(w.stays)return w.set(p,{t:x.age,age:x.age,o:0},own,add);
    for(let age=w.round?((x.age-p.t0)%w.round+w.round)%w.round:x.age-p.t0;age>=0&&age<life;age+=w.round??Infinity)w.set(p,{t:x.age,age,o:age/life},own,add);
  });
  return [...bodies].sort(([a],[b])=>a-b);
};
// How far a movement gets, in pixels: the furthest of a thousand pieces and more, of seeds that are always the same ones, and a little on top. What another seed throws further is held there.
const rooms=new Map(),pieces=(name,q)=>{const w=WAYS[name],from=EVEN.map(()=>q());return Array.from({length:w.n},(_,i)=>{const p=w.deal(q,i,w.n,k=>part(from[k]+i*EVEN[k]));return i===w.last?{...p,...w.long}:p;});};
const roomOf=(name,{size,spread,life,dir,turn})=>{
  const key=[name,size,spread,life,dir,turn].join(' '),known=rooms.get(key);if(known)return known;
  const w=WAYS[name],far=[-2,-2,2,2],x={size,spread,life,dir,turn,seed:1,far,keep:()=>true};
  for(let j=0,many=ceil(1000/w.n);j<many;j++){const list=[...pieces(name,dice(901+j*37,2600+order.indexOf(name)*7)),...j?[]:w.most??[]];
    if(w.stays)for(let k=0;k<4;k++)laid(name,{...x,age:(k+j/many)/4*w.round},null,list);
    else for(let k=0;k<6;k++)laid(name,{...x,age:0},null,list.map((p,i)=>({...p,t0:-(k+(i%5+.5)/5)/6*p.life*life})));}
  const more=[far[2]-far[0],far[3]-far[1]].map(v=>v*.03+1);for(let i=0;i<4;i++)far[i]+=(i<2?-1:1)*more[i%2];
  if(rooms.size>64)rooms.clear();rooms.set(key,far);return far;
};

// ---- flames on a foot: where they stand, [aside, up, height, half its width], in cells, and how the grain tears them; the pit, the bowl and the stick
const LOGS={
  pit:{list:[[-15,14,.42,3.8],[15,14,.46,3.8],[-6,18,.8,4.4],[6.4,18,.84,4.4],[-24,8,.17,3],[25,8,.19,3],[-19,10,.32,4],[19,10,.36,4],[-10,13,.62,5.6],[10.4,13,.68,5.6],[0,14,1.02,7.2]],down:12,tall:44,more:1.5,wide:1.24,parts:.3,sway:1,
    fuse:[3.4,.85],torn:{rough:[2.8,5.4],fine:2,tear:[.42,1.4,3.9],hot:[1.12,.36],swell:2.8,fleck:[1.8,0],cool:1.3},steps:[-.7,.5,1.7,3.3,5.4],heart:[.72,.68]},
  bowl:{list:[[-14,4,.5,4],[14.4,4,.55,4],[-6,5,.84,4.6],[6.6,5,.86,4.6],[-22,0,.2,3.2],[22,0,.22,3.2],[-16.6,0,.36,4.2],[17,0,.4,4.2],[-9.4,1,.62,5.8],[9.8,1,.66,5.8],[0,2,1,7.4]],down:0,tall:66,more:1.3,wide:1.15,parts:9,sway:1.15,
    fuse:[4,1],torn:{rough:[3.4,5],fine:2.2,tear:[.38,1.25,5.4],hot:[1.05,.34],swell:2.6,fleck:[1.7,.4],cool:2.1},steps:[-.6,.9,2.7,5],first:2,heart:[.6,.5]},
  stick:{list:[[-6.2,0,.62,4.1],[6.3,0,.68,4],[0,0,1.12,8.2]],down:0,tall:45,more:1.1,wide:1.1,parts:.7,sway:.6,
    fuse:[3,.7],torn:{rough:[1.9,4.2],fine:1.5,tear:[.45,1.25,2.6],hot:[1.16,.3],swell:2,fleck:[1.3,0],cool:1.2},steps:[-.5,.6,1.7,3.2,5],heart:[.66,.6]}
};
const LIT=60,cast=keep(key=>{const [name,seed]=key.split(' '),q=dice(+seed,2700+Object.keys(LOGS).indexOf(name)*7);return {list:LOGS[name].list.map(([x,y,share,wide])=>({x,y,share:share*q.in(.95,1.06),wide,p:q()*TAU,q:q()*TAU,r:q()*TAU,k:3+floor(q()*2),m:5+floor(q()*4),b:4+floor(q()*4),part:q.in(.36,.56),side:q()<.5?-1:1})),p:q()*TAU,u:q()*256,v:q()*256};},12);
let deep=new Float32Array(0),core;
const logs=(name,x)=>{
  const g=LOGS[name],S=cast(name+' '+x.seed),{W,H}=x,ph=x.t/LIT*TAU,up=x.t*256/LIT,tallest=g.tall*x.k.spread,k=x.k.size,wind=(1.5*sin(ph+S.p)+1.1*sin(ph*2+1.3))*g.sway,beat=(.07*sin(ph*7+S.p)+.05*sin(ph*11+1)+.06*sin(ph*4+S.p*2))/.18;
  if(deep.length<W*H)[deep,core]=[0,1].map(()=>new Float32Array(W*H));deep.fill(-99,0,W*H);core.fill(-99,0,W*H);
  // what sways too far is held at the edge of its room
  const free=-x.room[0]*PIXEL-5,sink=(y,at,half,to=deep)=>{const c=max(x.X-free+half,min(x.X+free-half,at));for(let i=max(2,floor(c-half-5));i<=min(W-3,c+half+5);i++){const at=y*W+i;to[at]=merge(half-abs(i+.5-c),to[at],...g.fuse);}};
  for(const [i,t] of S.list.entries()){
    if(!x.keep(i))continue;const tall=tallest*t.share*g.more*(.92+.15*sin(ph*t.b+t.p)+.1*sin(ph*(t.b+3)+t.q)+.12*max(0,sin(ph*2+t.r)))+2,foot=x.F-(t.y-g.down)*k,big=t.share>.3,X=x.X+t.x*k,wide=t.wide*k;
    for(let r=-2;r<=tall;r++){
      // bends and necks run up with the flame; near the tip a neck closes and the piece above is on its own
      const u=max(0,r/tall),q=max(0,r)/tallest,y=floor(foot-r);if(y<2||y>H-3)continue;
      const neck=.08+.8*u*u,left=neck*sin(r*.2-ph*t.m+t.q),right=neck*sin(r*.2-ph*t.m+t.q+1.7*t.side),full=wide*g.wide*(.62+.55*smooth(0,.22,u))*pow(1-u,.74),half=full*(1+(left+right)/2)-.5*u;
      const c=X-(X-x.X)*.34*smooth(0,.8,u)+(sin(r*.115-ph*t.k+t.p)*4.6+sin(r*.06-ph*2+t.r)*3.8)*q*(.35+u)*g.sway+wind*2.1*q*q+wind*q+full*(right-left)*.5;
      if(big&&u>t.part&&g.parts<1){const s=(u-t.part)*tall*(.2+.09*sin(ph*2+t.q)),less=1-.26*smooth(0,.16,u-t.part)-.2*(u-t.part);sink(y,c-s,half*less+(t.side<0?.5:-2.4*(u-t.part)));sink(y,c+s,half*less+(t.side>0?.5:-2.4*(u-t.part)));}
      else sink(y,c,half);
      if(x.heart&&big){const v=u/(g.heart[1]+.19*beat);if(v<1)sink(y,c-.4*t.side*v,wide*g.heart[0]*smooth(-.12,.3,v)*pow(1-v,.95)*(1+.2*beat+.4*sin(r*.17-ph*t.m+t.r)),core);}
    }
  }
  for(let y=2;y<H-2;y++)for(let i=2;i<W-2;i++){
    const at=y*W+i;if(deep[at]<-4)continue;
    const r=x.F-y,q=max(0,r)/tallest,X=i-x.X-wind*2*q*q,lap=13*sin(X*.46+S.p),a=grain(X*4.4+S.u,r*1.9+lap-up*2),b=grain(X*9.6+S.v,r*3.9-up*4),made=rooted(deep[at],q,a,b,grain(X*6.4+S.v,r*1.6+lap-up*2),g.torn);if(!made)continue;
    let c=glowing(made[1],g.steps,g.first);
    if(x.heart){const e=core[at]+(a-.5)*4.4+(b-.5)*1.7;if(e<=-.6)c=min(c,a+b>1.1?5:4);else c=e>1.5?6:5;if(e>4.3&&b>.5)c=7;}
    x.put(x.front,i,y,x.ink.H[8-c],q<.16?.8+.15*(c>3):.96);
  }
  const [side,top]=x.room;x.shine(x.X,x.F-tallest*.5,logLight(-side,-top)*PIXEL,.34+.05*beat);
};
/** How far the light of such a fire goes from half its height, in pixels. */
const logLight=(side,top)=>min(side,top*.6)*1.2;
const logRoom=(name,{size,spread})=>{const g=LOGS[name],side=max(...g.list.map(([a,,s,w])=>(abs(a)+w*1.4)*size+21*g.sway*s*g.more*1.2*(.6+.4*spread)+3)),top=max(...g.list.map(([,b,s])=>g.tall*spread*s*1.06*g.more*1.3+(b-g.down)*size+8)),wide=side/PIXEL+4;
  // below the feet there is only their light
  return [wide,top/PIXEL,wide,max((g.down+4)*size/PIXEL+4,logLight(wide,top/PIXEL)*.9-g.tall*spread*.5/PIXEL)];};

// ---- painting
const lamp=(x,on,s)=>{if(!s.glow)return;const [lx,ly,r]=LAMP[on](s,x.k.size);x.shine(x.X+(s.x+lx)*PIXEL,x.F+(s.y+ly)*PIXEL,r*PIXEL,s.glow);};
const spot=(put,a,b,r)=>{for(let j=floor(b-r);j<=ceil(b+r);j++)for(let i=floor(a-r);i<=ceil(a+r);i++)if((i+.5-a)**2+(j+.5-b)**2<=r*r)put(i,j);};
// a burning chunk, a pixel of which is `n` cells wide: its spot is round, and its heart two pixels side by side
const lump=(x,X,Y,n,blink)=>{const tone=c=>x.ink.H[[1,2,4,5][c]];chunk((a,b,r,c)=>spot((i,j)=>x.put(x.front,i,j,tone(c)),X+(a+.5)*n,Y+(b+.5)*n,r*n),(i,j,c)=>{for(let b=0;b<n;b++)for(let a=0;a<n;a++)x.put(x.front,X+i*n+a,Y+j*n+b,tone(c));},0,0,blink);};
const paint={
  fork:(x,bodies,way)=>{for(const [body,list] of bodies){
    const f=body<0?x.back:x.front;for(const s of list)lamp(x,'fork',s);
    const made=tongues(list.map(s=>({...s,x:x.X+s.x*PIXEL,y:x.F+s.y*PIXEL,len:s.len*PIXEL,back:s.back*PIXEL,wide:s.wide*PIXEL})),9,body>0&&way.tops?way.tops:way.how);if(!made)continue;
    for(let j=max(0,made.y0);j<=min(x.H-1,made.y1);j++)for(let i=max(0,made.x0);i<=min(x.W-1,made.x1);i++){const c=made.step(i,j);if(c>=0)x.put(f,i,j,x.ink.H[c]);}
  }},
  layer:(x,bodies)=>{for(const [body,list] of bodies)for(const s of list){
    const f=body<0?x.back:x.front,X=x.X+s.x*PIXEL,Y=x.F+s.y*PIXEL;lamp(x,'layer',s);
    layers((r,lean,sway,half,c)=>{
      if(s.lies){const off=lean+sway,cx=X+s.ux*r-s.uy*off,cy=Y+s.uy*r+s.ux*off;for(let q=-half;q<=half;q+=.5)x.put(f,cx-s.uy*q,cy+s.ux*q,x.ink.H[c]);}
      else{const cx=X+lean+sway,y=round(Y-r);for(let i=round(cx-half);i<=round(cx+half);i++)x.put(f,i,y,x.ink.H[c]);}
    },{long:s.long*PIXEL,wide:s.wide*PIXEL,bend:s.bend*PIXEL,by:s.lies?.5:1},x.noise,s.n,s.steps,s.jit*PIXEL,s.wob*PIXEL);
  }},
  puff:(x,bodies)=>{for(const [,list] of bodies)for(const s of list.sort((a,b)=>a.k-b.k)){
    const X=x.X+s.x*PIXEL,Y=x.F+s.y*PIXEL;if(s.chunk){lump(x,round(X),round(Y),max(1,round(s.size/1.6*PIXEL)),s.blink);lamp(x,'puff',s);continue;}
    if(x.shape==='shred'){
      // the grain is as coarse as a pixel of the Studio, and its eleven heats are laid over the nine colours
      const r=girth(s.size,1-s.k)*PIXEL*1.15;shred((i,j,h,a)=>{const c=8-round(min(10.5,h)/10.5*8);if(c<9)x.put(x.front,i,j,x.ink.H[c],a);},X,Y,r,s.k,s.u??s.e*250,{...SHREDS.skull,rate:12/PIXEL});if(s.k>.3)lamp(x,'puff',s);continue;}
    const made=puff((a,b,r,c,k)=>spot((i,j)=>x.put(x.front,i,j,x.ink.H[c],k),a,b,r),X,Y,s.k,s.size*PIXEL,s.e,9,s.ux,s.uy,x.shape==='rimmed'?3:2);
    if(made&&made.c<6)lamp(x,'puff',s);
  }},
  // the far heads first, and those that a head stands before
  lobe:(x,bodies)=>{for(const [body,list] of bodies){const f=body<0?x.back:x.front;for(const s of list.sort((a,b)=>a.z-b.z||a.y-b.y)){
    lobe((x0,y0,x1,y1,visit)=>{for(let j=max(0,floor(y0));j<=min(x.H-1,ceil(y1));j++)for(let i=max(0,floor(x0));i<=min(x.W-1,ceil(x1));i++)visit(i+.5,j+.5,i,j);},(c,a,k,i,j)=>x.put(f,i,j,c,a),
      {...s,x:x.X+s.x*PIXEL,y:x.F+s.y*PIXEL,r:s.r*PIXEL,cel:x.shape==='cel'},x.ink.H,x.ink.T);lamp(x,'lobe',s);
  }}},
  // one cell of such a speck is as large as a pixel of the Studio
  ember:(x,bodies)=>{const n=max(1,round(PIXEL*x.k.size));for(const [,list] of bodies)for(const s of list){
    const X=round(x.X+s.x*PIXEL),Y=round(x.F+s.y*PIXEL);if(x.shape==='chunk'){lump(x,X,Y,n,s.blink);lamp(x,'ember',s);continue;}
    const c=cinder((a,b,i)=>{for(let j=0;j<n;j++)for(let l=0;l<n;l++)x.put(x.front,X+a*n+l,Y+b*n+j,x.ink.H[[1,2,4,6][i]]);},0,0,s.k,s.blink,{cross:x.cross&&s.big,low:!x.cross&&s.big});
    if(c>=0)lamp(x,'ember',s);
  }}
};
const SINCE=1.4,since=name=>WAYS[name].round?0:SINCE,way=name=>x=>{const w=WAYS[name],age=(x.t+since(name))/30;paint[w.on]({...x,noise:stirring(w.round??2,age)},laid(name,{...x,age,size:x.k.size,life:x.k.life},x.room),w);};
const LOOPS={'burn.fork':['stand',{spread:1,life:1}],'burn.layer':['sway',{spread:1,life:1}],'burn.puff':['simmer',{spread:1,life:1}],'burn.log':['pit',{spread:1,life:1}],'burn.ember':['hover',{spread:1,life:1}],'burn.cloud':['churn',{spread:1,life:1}]};
const drawOf=name=>LOGS[name]?x=>logs(name,x):way(name);

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const BURN_MATERIALS=[
  {id:'burn.fork',name:'갈래 불길',from:['fire/fireball','fire/fire-breath','fire/fire-ring','fire/flame-pillar','fire/meteor','explosions/grenade','explosions/barrel-explosion','explosions/small-explosion','projectiles/homing-missile','explosions/big-explosion'],
    note:'가까운 불혀끼리 한 몸으로 붙고 끝이 길이가 다른 갈래로 찢기는 불길입니다. 노랑에서 주황, 검붉은색으로 식으면서 가늘어집니다.',begins:'burn.trail'},
  {id:'burn.layer',name:'겹불꽃',from:['fire/fireball','fire/fire-breath','fire/fire-tornado','fire/flamethrower','fire/meteor','fire/flame-pillar'],
    note:'검붉은 테 안에 주황, 노랑, 흰색이 차례로 겹친 뾰족한 불혀입니다. 뿌리는 제자리에 있고 끝만 휘며 일렁입니다.',begins:'burn.flare'},
  {id:'burn.puff',name:'식는 불방울',from:['fire/fire-ring','fire/fire-tornado','fire/flamethrower','fire/meteor','explosions/small-explosion','scifi/jetpack','spawn/summon-rise'],
    note:'어두운 테와 밝은 속을 가진 둥근 불방울입니다. 부풀었다가 흰색에서 붉은색으로 식으며 작아집니다.',begins:'burn.fling'},
  {id:'burn.log',name:'장작불',from:['fire/brazier','fire/campfire','fire/torch'],
    note:'장작이나 심지에 뿌리를 두고 타는 불입니다. 가까운 불혀끼리 이어져 붙었다 떨어지고, 위로 갈수록 결이 찢겨 끊깁니다.',begins:'loop'},
  {id:'burn.ember',name:'깜박이는 불씨',from:['fire/fireball','fire/fire-breath','fire/fire-ring','fire/flame-pillar','fire/meteor','explosions/grenade','explosions/barrel-explosion','explosions/big-explosion','explosions/small-explosion','projectiles/homing-missile','scifi/jetpack','spawn/summon-rise'],
    note:'어두운 테를 두른 작은 십자 불씨입니다. 공기에 실려 떠돌고, 꺼지기 전에 깜박입니다.',begins:'burn.waft'},
  {id:'burn.cloud',name:'불 품은 구름',from:['explosions/big-explosion','explosions/nuke'],
    note:'둥근 머리마다 속에 불을 품은 구름입니다. 불이 가운데로 졸아들며 잿빛으로 식고, 밑면은 불빛에 오래 붉습니다. 큰 폭발의 불덩이와 버섯구름에 씁니다.',begins:'burn.roll'}
].map(m=>({group:'burn',tint:'fire',users:[],burn:true,draw:drawOf(LOOPS[m.id][0]),...m}));
export const BURN_FORMS={'burn.puff':{name:'불방울 모양',values:{round:'둥근 덩이',rimmed:'테가 짙은 덩이',shred:'뜯긴 덩이'}},'burn.cloud':{name:'연기 명암',values:{soft:'부드럽게',cel:'층으로 나눠'}},'burn.log':{name:'속불',values:{heart:'속불 있음',plain:'속불 없음'}},'burn.ember':{name:'불씨 모양',values:{cross:'십자',dot:'작은 점',chunk:'불붙은 조각'}}};
export const BURN_PATHS=Object.fromEntries(['burn.layer','burn.puff'].map(id=>[id,{name:'향하는 쪽',values:{right:'오른쪽',left:'왼쪽'}}]));
export const BURN_SIDES=Object.fromEntries(['burn.fork','burn.layer','burn.cloud'].map(id=>[id,{name:'보이는 쪽',values:{both:'앞뒤 모두',near:'앞쪽만',far:'뒤쪽만'}}]));
export const BURN_KNOBS={turn:{name:'방향',min:-180,max:180,step:5,value:0,unit:'°',hint:'날아가거나 뿜는 쪽. 0이면 오른쪽, 90이면 아래입니다. 불길은 어느 쪽에서나 식으면서 떠오릅니다'}};
// the last picture is the last one with something on it: `gone` is the share of its life after which nothing is seen of the piece that stays longest
const gone={burst:.97,tower:.95,ring:.86,linger:.96,waft:1,toss:.97,roll:.97},ends=name=>{const w=WAYS[name];if(!w||w.round)return ()=>w?w.round*30:LIT;return life=>1+floor(30*((w.long.t0??0)+w.long.life*life*gone[name])-SINCE-(name==='waft'?.5:0));};
export const BURN_MOTIONS=[
  {id:'burn.trail',on:'burn.fork',name:'뒤로 길게 흘림',at:'middle',shows:15,note:'날아가는 불덩이의 꼬리입니다. 뒤로 갈수록 식고 가늘어지며 조금씩 떠오릅니다. 끝과 처음이 이어집니다.'},
  {id:'burn.gush',on:'burn.fork',name:'앞으로 넓게 뿜음',at:'middle',shows:15,note:'한 점에서 앞으로 뿜는 불길입니다. 갈수록 넓어지고 느려지다가 위로 말려 식습니다. 끝과 처음이 이어집니다.'},
  {id:'burn.burst',on:'burn.fork',name:'터져 솟으며 찢김',at:'floor',shows:6,note:'바닥에서 한꺼번에 터진 불입니다. 위와 옆으로 갈라져 솟고, 식을수록 가는 갈래로 찢깁니다.'},
  {id:'burn.tower',on:'burn.fork',name:'기둥으로 치솟음',at:'floor',shows:12,note:'좁은 기둥으로 치솟고, 둘레에서 불길이 벗겨져 떠오릅니다.'},
  {id:'burn.ring',on:'burn.fork',name:'발밑에서 고리로 번짐',at:'floor',shows:14,note:'발밑에서 바깥으로 번지는 불 고리입니다. 앞선이 지나간 자리는 곧 꺼지고 바깥 자리가 오래 탑니다.'},
  {id:'burn.flare',on:'burn.layer',name:'한쪽으로 뻗어 펄럭임',at:'middle',shows:15,note:'날아가는 것의 뒤로 뻗는 불혀입니다. 네 가닥이 겹쳐 펄럭이고 둘레에서 가는 불혀가 벗겨집니다.'},
  {id:'burn.skirt',on:'burn.layer',name:'발밑을 빙 두름',at:'floor',shows:7,note:'발밑을 도는 작은 불혀 열둘입니다. 뒤쪽 절반은 어둡고 낮습니다.'},
  {id:'burn.lick',on:'burn.layer',name:'줄기를 타고 일어남',at:'middle',shows:7,note:'곧은 불줄기 위로 일어나는 불혀입니다. 흐르는 쪽으로 실려 가며 점점 커지고 뒤로 눕습니다.'},
  {id:'burn.fling',on:'burn.puff',name:'돌다가 튕겨 나감',at:'floor',shows:15,note:'도는 불기둥의 옆에서 떨어져 나간 불방울입니다. 양옆으로 튀었다가 떠오르며 식습니다.'},
  {id:'burn.curl',on:'burn.puff',name:'끝에서 말려 오름',at:'middle',shows:15,note:'뿜은 불의 끝입니다. 앞으로 밀리다가 위로 말려 되돌아오며 식습니다.'},
  {id:'burn.linger',on:'burn.puff',name:'바닥에 남아 탐',at:'floor',shows:14,note:'떨어진 자리 다섯 곳에 남은 잔불입니다. 자리마다 세기가 다르고 작아지다가 꺼집니다.'},
  {id:'burn.toss',on:'burn.puff',name:'날아가는 조각에서 흘림',at:'floor',shows:12,note:'터진 자리에서 튀어 오른 불붙은 조각 일곱 개입니다. 포물선을 그리며 지나간 길에 불방울을 흘리고 바닥에서 사라집니다.'},
  {id:'burn.bowl',on:'burn.log',name:'넓게 모여 탐',at:'floor',shows:20,note:'화로처럼 넓은 바닥에서 타는 불입니다. 여러 갈래가 한 덩이로 모여 오릅니다.'},
  {id:'burn.stick',on:'burn.log',name:'좁고 길게 탐',at:'floor',shows:20,note:'횃불처럼 좁은 끝에서 타는 불입니다. 가는 허리로 올라 끝이 둘로 갈라집니다.'},
  {id:'burn.waft',on:'burn.ember',name:'솟구쳐 떠돎',at:'middle',shows:9,note:'사방으로 튄 불씨가 곧 느려져 공기에 실려 떠돕니다. 꺼지기 전에 깜박입니다.'},
  {id:'burn.shed',on:'burn.ember',name:'지나간 길에 흘림',at:'middle',shows:15,note:'날아가는 것이 뒤로 흘린 불씨입니다. 식으면서 조금씩 떨어집니다. 끝과 처음이 이어집니다.'},
  {id:'burn.roll',on:'burn.cloud',name:'말려 오르며 식음',at:'floor',shows:30,note:'터진 불덩이가 안에서 밖으로 말리며 솟습니다. 흰 불에서 잿빛 연기로 식고, 넓게 퍼진 뒤 흩어집니다.'},
  {id:'burn.stem',on:'burn.cloud',name:'기둥으로 이어 오름',at:'floor',shows:20,note:'바닥에서 계속 부풀어 오르는 구름 기둥입니다. 밑동은 넓고 붉으며 위로 갈수록 가늘고 어둡습니다. 끝과 처음이 이어집니다.'}
].map(({on,...m})=>{const name=m.id.slice(5),w=WAYS[name];return {X:512,Y:512,W:1024,H:1024,burn:true,materials:[on],knobs:['size','spread','amount',...w&&!w.stays?['life']:[],...w?.path?['path']:[],...w?.sides?['side']:[],...w?.turns?['turn']:[]],frames:ends(name),draw:drawOf(name),...!w||w.round?{round:true}:{},...m};});

/** What a movement is asked with: those of the settings that it has. */
const askedOf=(material,motion,{size=1,spread=1,life=1,path='right',turn=0}={})=>{
  const loop=motion==='loop'?LOOPS[material]:null,name=loop?loop[0]:motion.slice(5),w=WAYS[name];if(loop){({spread,life}=loop[1]);turn=0;path='right';}
  return [name,{size,spread,life:w&&!w.stays?life:1,dir:w?.path&&path==='left'?-1:1,turn:w?.turns?turn*PI/180:0}];
};
const roomFor=(name,s)=>{if(LOGS[name]){const [l,t,r,b]=logRoom(name,s);return [-l,-t,r,b];}return roomOf(name,s);};
/** How far a layer reaches from the place it hangs by, in cells, whatever its seed is: [left, top, right, bottom]. The Studio takes the size of its picture from it, and nothing of a movement goes past it. */
export function burnReach(material,motion,o={}){return roomFor(...askedOf(material,motion,o)).map((v,i)=>i<2?floor(v*PIXEL)-2:ceil(v*PIXEL)+2);}

// ---- one picture, on a board just large enough for its settings
const PAD=16,even=v=>2*ceil(v/2);
/** One picture of a movement or of a sample, and the cell (X,Y) of it that lies on the place it hangs by. `material` is one of BURN_MATERIALS; an unknown `tint` is the usual fire. */
export function burnPicture({motion,draw,frame},material,o={}){
  const {seed=1,tint,amount=1,form,side='both'}=o,[name,s]=askedOf(material,motion,o),ink=BURNS[tint]??BURNS.fire,forms=Object.keys(BURN_FORMS[material]?.values??{}),shape=forms.includes(form)?form:forms[0],[l,t,r,b]=burnReach(material,motion,o);
  const X=even(-l)+PAD,Y=even(-t)+PAD,W=X+even(r)+PAD,H=Y+even(b)+PAD,on=sheet(W,H,ink.lamp);
  if(frame!==null)draw({...on,t:frame,seed,ink,W,H,X,F:Y,spread:s.spread,dir:s.dir,turn:s.turn,room:roomFor(name,s),heart:shape==='heart',cross:shape==='cross',shape,k:{...s,amount},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});
  on.develop();const none=!WAYS[name]?.sides?null:side==='near'?on.back:side==='far'?on.front:null;if(none){none.color.fill(0);if(side==='far')on.front.light.fill(0);}
  return {back:on.back,front:on.front,X,Y};
}
