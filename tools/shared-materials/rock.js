// Stones: blocks that are cut out of rock, with flat sides that keep their thickness while they turn, and the small ones that hop over the floor. The confirmed drawings of the ground slam, the
// blunt blow, the tractor beam and the chipped wall have the first, eighteen of the effects that are laid together from layers the second, each as text of its own.
// As with the other files here the sum is written once. An effect keeps where its stones come from, how they are thrown, what they are coloured with and what they stir up where they land, and
// gives that from outside; recompose.mjs and recompose-layers.mjs put the pieces back and compare every cell.
//
//   hewn       one block on a bench of relief: its flat faces, their grain       ground slam, blunt blow, tractor beam, chipped wall, and the tornado, the vine, the waterfall and the
//              and the chipped edges that catch the light                        pebble of the splash, which were applied before with other materials
//   thrown     up and down again, one low bounce, a last slide, and there it lies ground slam, blunt blow, chipped wall
//   pebble     a small round stone: a lit side, a dark side, a line round it     hammer, heavy cleave, flame pillar, meteor, ground explosion, dirt explosion, smite, homing missile
//   facets     a small stone with corners: every wedge of it takes the light     falling boulder, quake, earth spike, thorns, root snare
//   chip       a small rhombus that turns: four faces and a line round them      ice shatter, ice spikes, spawn portal, summon rise, petrified
//   tumble     how these three fall, hop, lose their spin and lie                all eighteen, and the pebbles of the heavy landing, which are painted in a way of their own
//
// The stones of the assembly kit are none of these: one of them is a box of eight corners whose sides are filled with one tone each, the other a polygon that is lit from its rim inwards. In the place
// of any stone named here they change as many cells as no stone at all does, or more.
//
// What makes a stone that of one effect stays there: the slabs of the slam that tip up round the dent, the way up into the lens and the field that tints them in the tractor beam, the ride round the
// tornado, the dust each of them beats out of its floor, and the crown of light on the pebbles of the heavy landing.
import {Relief,block,dice,keep,turn} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {sheet} from './lights.js';
import {ICES} from './ice.js';

const {sin,cos,sqrt,floor,ceil,round,min,max,abs,hypot,exp,atan2,PI}=Math,TAU=PI*2;
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

// ---- the brushes
/** Cuts one block into a bench of relief. `shape` is what `block` of the bench deals, `at` its middle in the world, `spin` how it is turned, `look` what its faces are made of and how much of it has crumbled. */
export const hewn=(bench,shape,at,spin,look)=>bench.chunk(shape,at,spin,look);
/**
 * Where a stone is `t` pictures after it was thrown: {rise,way,land,air,hop,rest}. It leaves with `up`, `high` above the place it comes to lie at, and falls with `fall`. It comes back once with
 * `back` of the speed it lands with and goes on with `on` of its pace meanwhile; then it slides for `skid` pictures of that pace and stops within about three times `ease`. `way` is in pictures
 * of its pace, for an effect knows how fast that is. One that slides from the moment it touches the floor has `on` 0.
 */
export const thrown=(t,{up,fall,high=0,back,on,skid,ease})=>{
  const land=(up+sqrt(up*up+2*fall*high))/fall,over=t-land;
  if(over<0)return {rise:high+up*t-.5*fall*t*t,way:t,land,air:0,hop:0,rest:0};
  const speed=back*(fall*land-up),air=2*speed/fall,hop=min(over,air),rest=max(0,over-(on?air:0));
  return {rise:over<air?speed*over-.5*fall*over*over:0,way:land+on*hop+skid*(1-exp(-rest/ease)),land,air,hop,rest};
};
/** A small round stone of the radius `r`, turned by `a`: which of its tones a place has, 0 the line round it, 1 dark, 2 plain, 3 lit, and -1 where there is nothing of it. */
export const pebble=(x,y,r,a,{wide=1.15,lit=-.4,dark=.6,rim=.9}={})=>{
  const lx=cos(a)*r*.4,ly=sin(a)*r*.4;
  return (px,py)=>{const dx=px-x,dy=py-y,d=hypot(dx*wide,dy);if(d>r+rim)return -1;if(d>r)return 0;const l=dx*lx+dy*ly;return l<lit?3:l>dark?1:2;};
};
const inside=(V,x,y)=>{let on=false;for(let i=0,j=V.length-1;i<V.length;j=i++){const [a,b]=V[i],[c,d]=V[j];if(b>y!==d>y&&x<((c-a)*(y-b))/(d-b)+a)on=!on;}return on;};
let there=new Uint8Array(0),face=new Int8Array(0);
/**
 * A small stone with corners: `points` round its middle, `s` large and turned by `a`. Every wedge between two corners takes the light by the way its side faces. lay(x,y,tone): of `n` tones the first is
 * the line round it and the last its brightest edge; tone n is white, for one that has just been struck.
 */
export const facets=(lay,x,y,s,a,points,n,white=false)=>{
  const top=n-2,ca=cos(a),sa=sin(a);
  if(s<1.4){lay(x,y,top-1);lay(x+1,y,top-3);return;}
  const V=points.map(([u,v])=>[(u*ca-v*sa)*s,(u*sa+v*ca)*s]),ang=V.map(([u,v])=>atan2(v,u));
  const lit=V.map(([ax,ay],i)=>{const [bx,by]=V[(i+1)%V.length],ex=bx-ax,ey=by-ay,l=hypot(ex,ey)||1;let nx=ey/l,ny=-ex/l;if(nx*(ax+bx)+ny*(ay+by)<0){nx=-nx;ny=-ny;}return nx*-.6+ny*-.8;});
  const X0=floor(x)-ceil(s*1.25)-1,Y0=floor(y)-ceil(s*1.25)-1,N=2*ceil(s*1.25)+3;
  if(there.length<N*N){there=new Uint8Array(N*N);face=new Int8Array(N*N);}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const dx=X0+i+.5-x,dy=Y0+j+.5-y,k=j*N+i;there[k]=inside(V,dx,dy)?1:0;if(!there[k])continue;
    const g=atan2(dy,dx);let f=0;
    for(let q=0;q<ang.length;q++){let d=(g-ang[q])%TAU,span=(ang[(q+1)%ang.length]-ang[q])%TAU;if(d<0)d+=TAU;if(span<0)span+=TAU;if(d<=span){f=q;break;}}
    face[k]=f;
  }
  const at=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&there[j*N+i]===1;
  for(let j=-1;j<=N;j++)for(let i=-1;i<=N;i++){
    const beside=at(i-1,j)||at(i+1,j)||at(i,j-1)||at(i,j+1);
    if(!at(i,j)){if(beside)lay(X0+i,Y0+j,0);continue;}
    if(white){lay(X0+i,Y0+j,n);continue;}
    const L=lit[face[j*N+i]],edge=!at(i-1,j)||!at(i+1,j)||!at(i,j-1)||!at(i,j+1);
    let c=L>.55?top:L>.15?top-1:L>-.3?top-2:top-3;if(edge)c=L>.3?top+1:L<-.2?max(1,top-4):c;
    lay(X0+i,Y0+j,c);
  }
};
/**
 * A small rhombus round (x,y), `s` cells to each of its two points and `flat` of that to its sides, turned by `a`: the faces keep their tones while it turns, so that it flashes as it falls.
 * lay(i,j,tone): 0 the line round it, then from its darkest face, 1, to its brightest, 4. The line ends at `rim` of its size.
 */
export const chip=(lay,x,y,s,a,{flat=.62,rim=1.3}={})=>{
  const c=cos(a),n=sin(a),X=round(x),Y=round(y),R=ceil(s)+1;
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
    const u=(i+.5)*c+(j+.5)*n,v=-(i+.5)*n+(j+.5)*c,d=abs(u)/s+abs(v)/(s*flat);
    if(d<=rim)lay(X+i,Y+j,d>1?0:v<0?(u<0?4:3):u<0?2:1);
  }
};
/**
 * One step of a small stone that falls, by `dt` seconds: {x,y,vx,vy,a,va} with `g` of the usual weight, `drag` of the air and `bounce`. One that comes down harder than `hard` hops on with `slow` of its
 * pace and `calm` of its spin, any other lies from then on. What comes back is the speed it met the floor with, 0 while it flies.
 */
export const tumble=(b,dt,ground,{fall=950,hard=70,slow=.7,calm=.6,sink=.01}={})=>{
  const g=b.g??1,drag=b.drag??0;
  b.vy+=fall*g*dt;b.vx-=b.vx*drag*dt;b.vy-=b.vy*drag*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.va*dt;
  const floor=ground(b.x),speed=b.vy;if(g<=0||b.y<floor||speed<=0)return 0;
  b.y=floor-sink;
  if(b.bounce>0&&speed>hard){b.vy=-speed*b.bounce;b.vx*=slow;b.va*=calm;}else{b.rest=true;b.vx=b.vy=b.va=0;}
  return speed;
};

// ---- colours: eight tones from the line round a stone to its brightest edge, and what a blow lights on the sides that are turned to it. The violet is that of the ground slam, the brown of the blunt
// blow, the grey of the falling boulder, the blue one of the tractor beam and the dark one of the clods round the vine. The ice is that
// of the pieces of ice: two of the five drawings that the rhombus is from break ice.
const rock=(name,tones,lamp)=>Object.freeze({name,T:ramp(tones),lamp:ramp(lamp)}),GOLD='#33263f #6b4a55 #b0764f #eaa957 #ffdc92 #fff7de';
export const ROCKS={
  violet:rock('보랏빛 돌','#15111f #251f36 #383050 #4f4470 #6a5d90 #897cae #aea3cb #d6cee6',GOLD),
  brown:rock('흙빛 돌','#18111a #2b2028 #433339 #5f4b4d #7c6562 #9c847b #c0a899 #dfcbb8','#4a3432 #7a5c50 #a98a72 #d2b290 #efd6ae #fff0d4'),
  grey:rock('잿빛 돌','#0e0e12 #1c1c24 #2c2c38 #42424f #5c5c6b #7d7d8c #a4a4b2 #d0d0da','#302a34 #64545a #a07a5c #d8a868 #f8dc9c #fff7de'),
  blue:rock('푸른 돌','#151321 #28243a #3c3954 #575675 #777a9b #94a0bd #a9c1d6 #d8ecf4','#0b2e33 #11505a #1a7f84 #2bb5a8 #7ef0c8 #d6fff0'),
  soil:rock('흙덩이','#120c0c #251917 #3b2a24 #553d31 #715440 #8f6e52 #b8966e #e6d0a8',GOLD),
  ice:Object.freeze({...ICES.ice,lamp:ramp('#1c3f7a #2f6db4 #4ea9e6 #92dcff #d2f7ff #ffffff')})
};

// ---- the ways a layer throws its stones, counted in cells and in pictures of a thirtieth of a second
const PIXEL=2,TILT=.3;
// Of a block: where it sets out, how fast, how large. `still` is the picture by which the last of them has come to rest, `lies` how much longer they stay; the first of each stays longest.
const THROWS={
  // out of the floor under a heavy blow: three that barely clear it, some that go up high, and small ones between them
  heave:{n:30,still:38,lies:[12,32],fly:{fall:1.75,back:.27,on:.45,skid:1.4,ease:3},foot:.42,turns:(p,f)=>p.spin*(f.rest>0||f.hop>0?1+.12*min(1,f.hop/(f.air||1)):f.way/f.land),blow:[0,10,12,150,1.25,4],
    deal:(q,i)=>{const heavy=i<3,big=i<13,size=heavy?q.in(9,11.5):big?4+4.5*q()**1.3:q.in(1.6,3.1),side=i%2?1:-1,up=heavy?q.in(10,15):q.in(big?13:9,big?23.5:24.5),reach=heavy?q.in(34,88):big?q.in(26,150):q.in(14,165);
      return {size,up,high:0,x:side*5,pace:side*reach/(2*up/1.75*1.12+2),z:q.in(-26,34),late:q.in(0,big?1.5:2.6),shape:block(q,size,{thick:q.in(.75,1.2),...big?{}:{sides:4}}),spin:q.in(.7,1.7)*TAU*side};}},
  // off a wall or a body that is struck: they leave it slowly, the largest slowest, and fall in arcs
  spall:{n:13,still:33,lies:[5,18],fly:{fall:.78,back:.3,on:.45,skid:.9,ease:2},foot:.55,turns:(p,f)=>p.spin*(min(f.way,f.land)+.7*f.hop+1.4*(1-exp(-f.rest/2))),blow:[0,48,20,58,1.5,3.5],oneWay:true,
    deal:(q,i)=>{const size=[9,7.2,6,5,4.4,3.8,3.4][i]??q.in(1.6,3),a=([.28,.62,.1,.85,.4,-.1,.66][i]??q.in(-.1,.9))+q.in(-.1,.1),v=([3.4,5.2,7.2,6,8.6,7.8,9.2][i]??q.in(4,9.4))*q.in(.94,1.06);
      return {size,up:sin(a)*v,high:48+q.in(-7,7),x:3,pace:cos(a)*v,z:q.in(-6,18),late:q.in(0,.6),shape:block(q,size,{long:q.in(1,1.4),thick:q.in(.7,1.05),...i<7?{}:{sides:4}}),spin:q.in(.22,.5)*(i%3?1:-1)};}}
};
const names=Object.keys(THROWS),dealt=keep(key=>{const [name,seed]=key.split(' '),w=THROWS[name],q=dice(+seed,2900+names.indexOf(name)*7);
  return Array.from({length:w.n},(_,i)=>({...w.deal(q,i),axis:[q.in(-1,1),q.in(-.5,.5),q.in(-1,1)],at:q()*TAU,tone:q.in(-.06,.07),lies:i?q.in(...w.lies):w.lies[1]}));},12);
// how far a block can reach from its middle, however it is turned
const girth=({points,thick,taper})=>hypot(max(...points.map(([a,b])=>hypot(a,b)))*max(1,taper),thick/2);
/** One block on the sheet of a layer, on a small bench of its own: `at` is counted from the place the layer hangs by. */
const carve=(x,plane,shape,[X,Y,Z],spin,{size=1,tone=0,rot=0,lamp})=>{
  const R=ceil(girth(shape)*size)+2,S=2*R+1,c=sqrt(1-TILT*TILT),i0=floor(x.X+X)-R,j0=floor(x.F-Y*c+Z*TILT)-R,bench=new Relief(S,S,x.X-i0,x.F-j0,TILT),cells=new Uint32Array(S*S);
  hewn(bench,shape,[X,Y,Z],spin,{top:1,side:1,tone,size,rot});
  const lamps=[];if(lamp){const [a,b,z,reach,power]=lamp,[lx,ly,lz]=bench.view(a,b,z);lamps.push({x:lx,y:ly,z:lz,reach,power});}
  bench.paint(cells,[null,{ramp:x.ink.T,lamp:x.ink.lamp,base:.17,key:.65,shade:.55,rim:.17,take:.9}],lamps);
  for(let o=0;o<cells.length;o++)if(cells[o])x.put(plane,i0+o%S,j0+floor(o/S),cells[o]);
};
const blocks=name=>x=>{
  const w=THROWS[name],[a,b,z,reach,strong,cool]=w.blow,dir=w.oneWay&&x.path==='left'?-1:1,wide=x.spread,k=x.k.size,power=strong*x.flash*exp(-x.t/cool);
  const list=dealt(name+' '+x.seed).map((p,i)=>({...p,i})).filter(p=>x.keep(p.i)).sort((p,q)=>p.z-q.z);
  for(const p of list){
    const t=x.t+1-p.late,end=w.still+p.lies*x.k.life;if(t<=0||t>=end)continue;
    const f=thrown(t,{...w.fly,up:p.up,high:p.high});
    carve(x,p.z<0?x.back:x.front,p.shape,[dir*(p.x+p.pace*f.way)*wide,f.rise*wide+p.size*k*w.foot,p.z*min(1,t/9)*wide],turn(...p.axis,p.at+dir*w.turns(p,f)),{size:k,tone:p.tone,rot:smooth(end-9,end+1,t)*.64,lamp:power>.05?[dir*a,b*wide,z,reach*wide,power]:null});
  }
};
// a sample: four that hop where they are, each comes round to the side it began with
const TURNING=[[-54,11,0],[-10,7,1],[29,14,0],[66,5,1]];
const hopping=x=>{for(const [i,[at,size,second]] of TURNING.entries()){
  const p=dealt('heave '+(x.seed+i*101))[1],k=size/p.size*x.k.size,t=(x.t+i*17+second*15)%30,f=t*(30-t)/225,n=(x.t+i*17+second*15)%60;
  carve(x,x.front,p.shape,[at,f*(34-size)+size*x.k.size*.5,0],turn(...p.axis,p.at+(i%2?-1:1)*TAU*n/60),{size:k,tone:p.tone});
}};

// Of a small one: the same, in pixels and seconds of the effects it is from.
const HOPS={
  fling:{n:22,b:{drag:.4,bounce:.3},life:[1.55,2.3],deal:(q,i)=>({x:q.in(-6,6),y:-2,vx:(i%2?1:-1)*q.in(8,110),vy:-q.in(140,320),va:q.in(-16,16),s:[3,2,1.6,2.4,1.2,1,1.8][i%7]*q.in(.9,1.1)})},
  skip:{n:15,b:{drag:.5,bounce:.55},life:[1,1.5],deal:(q,i)=>{const side=i%2?1:-1;return {x:side*q.in(3,8),y:-1,vx:side*q.in(45,135),vy:-q.in(120,230),va:side*q.in(8,16),s:[2.2,1.2,1.6,1,1.9][i%5]*q.in(.9,1.1)};}}
};
const kinds=Object.keys(HOPS),STEP=1/120;
const corners=q=>{const n=5+floor(q()*3),from=q()*TAU,flat=q.in(.74,1);return Array.from({length:n},(_,i)=>{const a=from+(i+q.in(-.28,.28))/n*TAU,r=q.in(.76,1.12);return [cos(a)*r,sin(a)*r*flat];});};
const small=keep(key=>{const [name,seed]=key.split(' '),w=HOPS[name],q=dice(+seed,2960+kinds.indexOf(name)*7);
  return Array.from({length:w.n},(_,i)=>({...w.b,...w.deal(q,i),a:q()*TAU,points:corners(q),life:i?q.in(...w.life):w.life[1]}));},12);
// a stone is walked in the steps the effects take, four to a picture; every one of them is kept with it
const walked=(p,n)=>{const all=p.walk??=[{...p,walk:null}];while(all.length<=n){const b={...all.at(-1)};if(!b.rest)tumble(b,STEP,()=>0);all.push(b);}return all[n];};
const radius=s=>.6+s*.75,CHIP=[1,3,4,6,7];
/** One small stone: its middle in cells, its radius in cells, the way it is turned and how much of it is there. */
const grain=(x,X,Y,r,a,points,k)=>{
  if(k<=0)return;const T=x.ink.T;
  // it goes out cell by cell, in an order of its own
  const lay=(i,j,c)=>{if(k<1&&((i*7+j*13)%16+16)%16/16>=k)return;x.put(x.front,i,j,c);};
  if(x.form==='cornered')facets((i,j,c)=>lay(floor(i),floor(j),T[c]),X,Y,r,a,points,8);
  else if(x.form==='chip')chip((i,j,c)=>lay(i,j,T[CHIP[c]]),X,Y,r,a);
  else{const tone=pebble(X,Y,r,a,{lit:-.17*r,dark:.24*r,rim:1.2}),C=[T[0],T[2],T[4],T[6]],R=ceil(r)+2;for(let j=floor(Y-R);j<=Y+R;j++)for(let i=floor(X-R);i<=X+R;i++){const c=tone(i+.5,j+.5);if(c>=0)lay(i,j,C[c]);}}
};
const hops=name=>x=>{for(const [i,p] of small(name+' '+x.seed).entries()){
  if(!x.keep(i))continue;const n=round((x.t+1)*4),left=p.life*x.k.life-n*STEP;if(left<=0)continue;
  const b=walked(p,n),r=radius(p.s)*PIXEL*x.k.size;grain(x,x.X+b.x*PIXEL*x.spread,x.F+b.y*PIXEL*x.spread-r*.72,r,b.a,p.points,min(1,left/.4));
}};
// a sample: six of them, hopping lower and lower and then thrown anew by whatever shakes the floor
const shaken=x=>{for(let i=0;i<6;i++){
  const p=small('fling '+(x.seed+7))[i],n=(x.t+i*10)%60,r=radius([3,1.7,2.4,1.2,2,1.5][i])*PIXEL*x.k.size,at=(i-2.5)*24+((i*7)%5-2)*3,u=n<26?n/26:n<42?(n-26)/16:n<51?(n-42)/9:1,h=(n<26?46:n<42?16:n<51?4:0)*4*u*(1-u);
  grain(x,x.X+at,x.F-h*(1-.08*i)-r*.72,r,p.a+(i%2?-1:1)*TAU*smooth(0,51,n),p.points,1);
}};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const ROCK_MATERIALS=[
  {id:'rock.hewn',name:'깎은 바위',tint:'violet',from:['impacts/ground-slam','impacts/blunt-hit','scifi/tractor-beam','impacts/bullet-impact','nature/tornado','nature/vine-whip','water/waterfall','water/splash'],
    note:'두께가 있는 돌덩이입니다. 평평한 면마다 결과 금이 있고, 깨진 모서리가 빛을 받습니다. 돌면서도 면과 무게가 그대로입니다.',begins:'rock.heave',draw:hopping},
  {id:'rock.pebble',name:'튀는 돌멩이',tint:'grey',from:['melee/hammer-smash','melee/heavy-cleave','fire/flame-pillar','fire/meteor','explosions/small-explosion','explosions/dirt-explosion','holy/smite','projectiles/homing-missile','nature/boulder','nature/quake','nature/earth-spike','nature/thorns','nature/root-snare','impacts/heavy-landing'],
    note:'어두운 테를 두른 작은 돌입니다. 던져지면 바닥에서 튀며 도는 힘을 잃고, 마지막에는 그 자리에 놓입니다.',begins:'rock.fling',draw:shaken}
].map(m=>({group:'rock',users:[],rock:true,...m}));
export const ROCK_FORMS={'rock.pebble':{name:'돌 모양',values:{round:'둥근 돌',cornered:'모난 돌',chip:'마름모 조각'}}};
export const ROCK_PATHS={'rock.hewn':{name:'향하는 쪽',values:{right:'오른쪽',left:'왼쪽'}}},ROCK_SIDES={'rock.hewn':{name:'보이는 쪽',values:{both:'앞뒤 모두',near:'앞쪽만',far:'뒤쪽만'}}};
export const ROCK_KNOBS={flash:{name:'맞은 빛',min:0,max:1.5,step:.1,value:1,hint:'맞는 순간의 빛이 돌의 옆면에 비치는 세기. 0이면 비치지 않습니다'}};
const KNOB=['size','spread','amount','life'];
export const ROCK_MOTIONS=[
  {id:'rock.heave',on:'rock.hewn',name:'솟구쳤다 떨어져 누움',note:'바닥을 내리친 자리에서 솟은 돌입니다. 무거운 것은 낮게, 작은 것은 높이 날고, 떨어지면 한 번 낮게 튄 뒤 눕습니다.',shows:13,knobs:[...KNOB,'side','flash']},
  {id:'rock.spall',on:'rock.hewn',name:'맞은 곳에서 떨어져 나옴',note:'벽이나 몸에서 깨져 나온 돌입니다. 큰 것일수록 느리게 떠나 포물선으로 떨어지고, 바닥에서 한 번 튄 뒤 눕습니다.',shows:11,knobs:[...KNOB,'path','side','flash']},
  {id:'rock.fling',on:'rock.pebble',name:'흩어져 튐',note:'터진 자리에서 사방으로 던져진 돌입니다. 높이 떴다가 떨어져 낮게 튀고, 제각기 멈춥니다.',shows:12,knobs:KNOB},
  {id:'rock.skip',on:'rock.pebble',name:'바닥을 따라 튀어 감',note:'무거운 것이 내려앉은 자리에서 양옆으로 밀려난 돌입니다. 낮게 여러 번 튀며 멀어집니다.',shows:9,knobs:KNOB}
].map(({on,...m})=>{const name=m.id.slice(5),w=THROWS[name],h=HOPS[name];return {at:'floor',X:512,Y:512,W:1024,H:1024,rock:true,materials:[on],draw:w?blocks(name):hops(name),
  // the last picture is the last one with something on it: of a block nothing is left in the end, of a small stone the last sixteenth goes at once
  frames:w?life=>ceil(w.still+w.lies[1]*life)-1:life=>ceil(30*h.life[1]*life)-1,...m};});

// ---- how much room it takes
const reaches=new Map();
/** How far a layer reaches from the place it hangs by, in cells, whatever its seed is: [left, top, right, bottom]. The Studio takes the size of its picture from it, and no stone goes past it: each is
 *  thrown with numbers between two ends, and here are the ends. A large rhombus that turns on the spot has a point lower than a stone. */
export function rockReach(material,motion,{size=1,spread=1,life=1,path='right',form}={}){
  if(motion==='loop'){const s=1.35*size;return material==='rock.hewn'?[floor(-54-11*s)-3,floor(-34-14*s)-2,ceil(66+14*s)+3,ceil(8*size)+3]:[floor(-68-12*size)-3,floor(-48-13*size)-2,ceil(68+12*size)+3,form==='chip'?max(5,ceil(3.3*size)+1):5];}
  const name=motion.slice(5),w=THROWS[name],id=[name,size,spread,w?1:life,w?.oneWay?path:''].join(' ');let box=reaches.get(id);if(box)return box;
  box=[0,0,0,0];const add=(l,t,r,b)=>{box[0]=min(box[0],l);box[1]=min(box[1],t);box[2]=max(box[2],r);box[3]=max(box[3],b);};
  if(w){
    // dice that always fall on one of their ends, or in the middle, in every order that matters
    for(let i=0;i<w.n;i++)for(let s=0;s<48;s++){const q=dice(4001+s,i),ends=()=>q()<.5?0:.999999;ends.in=(a,b)=>q()<.5?a:b;const p=w.deal(ends,i),R=girth({...p.shape,points:[[p.size*1.12*1.4,0]]})*size+1.5;
      let far=0,top=0;for(let t=0;t<=w.still+3;t+=.5){const f=thrown(t,{...w.fly,up:p.up,high:p.high});far=max(far,abs(p.x+p.pace*f.way));top=max(top,f.rise);}
      const X=far*spread,lift=p.size*size*w.foot,sides=w.oneWay?path==='left'?[-X,0]:[0,X]:[-X,X];add(sides[0]-R,-(top*spread+lift)-R-.3*26*spread,sides[1]+R,.3*34*spread+R*.6);}
  }else{
    const h=HOPS[name];for(let i=0;i<h.n;i++)for(let s=0;s<24;s++){const q=dice(4401+s,i),ends=()=>q()<.5?0:.999999;ends.in=(a,b)=>q()<.5?a:b;const p={...h.b,...h.deal(ends,i),a:0},R=radius(p.s*1.1)*PIXEL*size*1.15+2.5;
      for(let n=0;n<h.life[1]*life*120;n+=4){const b=walked(p,n);add(b.x*PIXEL*spread-R,b.y*PIXEL*spread-R*1.8,b.x*PIXEL*spread+R,R*.6);if(b.rest)break;}}
  }
  box=box.map((v,i)=>i<2?floor(v)-2:ceil(v)+2);if(reaches.size>64)reaches.clear();reaches.set(id,box);return box;
}

// ---- one picture, on a board just large enough for its settings
const PAD=16,even=v=>2*ceil(v/2);
/** One picture of a movement or of a sample, and the cell (X,Y) of it that lies on the place it hangs by. `material` is one of ROCK_MATERIALS; an unknown `tint` is the colour it starts with. */
export function rockPicture({motion,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,form,side='both',path='right',flash=1}={}){
  const ink=ROCKS[tint]??ROCKS[ROCK_MATERIALS.find(m=>m.id===material).tint],[l,t,r,b]=rockReach(material,motion,{size,spread,life,path}),X=even(-l)+PAD,Y=even(-t)+PAD,W=X+even(r)+PAD,H=Y+even(b)+PAD,on=sheet(W,H,[0,0,0]);
  if(motion==='loop'){spread=life=1;side='both';}if(material!=='rock.hewn')side='both';
  if(frame!==null)draw({...on,t:frame,seed,material,ink,form:Object.hasOwn(ROCK_FORMS['rock.pebble'].values,form)?form:'round',W,H,X,F:Y,spread,path,flash,k:{size,spread,amount,life},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});
  const none=side==='near'?on.back:side==='far'?on.front:null;if(none){none.color.fill(0);none.light.fill(0);}
  return {back:on.back,front:on.front,X,Y};
}
