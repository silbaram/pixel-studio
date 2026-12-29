// Dust and cloud that are cut out of a depth: heaps with round heads and narrow creases that stand before and behind one another, take one light, throw shade on what lies behind them, and
// are worn through from the rim until nothing is left. The confirmed drawings of the storm cloud, the dark explosion, the ground slam, the geyser, the tornado, the waterfall and the chipped
// wall all have it, as the brush of the bench they are cut on.
// As with the other files here the sum is written once. An effect keeps where every heap is and how large, the way it turns and goes, when it wears through, what it is coloured with and what
// lights it from within, and gives that from outside; recompose.mjs puts the pieces back and compares every cell.
//
//   billow     one heap on a bench of relief: its folded heads, its rim      all seven
//   scroll     heaps so close along a way that they are one long roll        the rings of the tornado, the rags under the storm cloud, the ropes and crests of the geyser, and what is
//                                                                            drawn into the dark explosion and off its sides. It is made of the same heaps, and no material of its own
//
// How it goes is not in this file, for that was here already. What the ground slam and the dark explosion throw out slows down as the rolling dust does: with `run` of dust.js in the place of
// their own sums not one cell of them changes. So this brush goes the ways of the rolling dust and of the smoke that hangs in the air: `laid` of dust.js and of fume.js say where every lump is,
// how large, how thin and how far worn, and here it is cut out of a depth instead of painted.
//
// None of the brushes there were can take its place. The rolling dust and the two smokes that hang together are painted one over the other, thin out as a whole and have no depth, the grain
// smoke and the curled smoke of the assembly kit neither, and a block of cut rock has flat sides. In the place of these heaps they change about as many cells as no heap at all does, or more.
//
// What makes a cloud that of one effect stays there: the eddies that wind the dark explosion into curls and the tails it leaves on them, the ring that rides round the tornado, the heaps of the
// storm and the discharges between them, the ropes of the geyser, and the two puffs that a stone beats out of its floor.
import {Relief,clamp,dice,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';
import {DUSTS,DUST_MOTIONS,dustReach,laid as dustLaid} from './dust.js';
import {FUMES,FUME_KNOBS,FUME_MOTIONS,fumeReach,laid as fumeLaid} from './fume.js';
import {sheet} from './lights.js';

const {sin,cos,floor,ceil,min,max,abs,exp,PI}=Math,TAU=PI*2;

// ---- the brushes
/** Cuts one heap into a bench of relief: its middle (x,y) on the screen and how near it is, its two radii, the way the longer one points, and `look`: what it is made of, how rough, how far worn. */
export const billow=(bench,x,y,z,a,b,way,look)=>bench.lump(x,y,z,a,b,way,look);
/** Heaps along a way, one long roll: `at(k)` says where it is in the world and how thick, for k from 0 to 1. They share one grain, so that it runs on from the one to the next. */
export const scroll=(bench,steps,at,look)=>bench.roll(steps,at,look);

// ---- colours: a ramp from dark to light, the one it has where light falls on it from within, and how it takes both. The ash is that of the ground slam, the earth and the silver those of the
// tornado, the storm that of the thundercloud, the void that of the dark explosion and the foam that of the geyser.
const mass=(name,T,lamp,[base,key,shade,rim,take])=>Object.freeze({name,T:ramp(T),lamp:ramp(lamp),base,key,shade,rim,take});
export const BILLOWS={
  ash:mass('잿빛 흙먼지','#282335 #3a3349 #50475f #696078 #847b92 #a198ab #c1b9c7','#3a3145 #6c5860 #a38070 #d2ab84 #f2d6a8',[.22,.58,.8,.1,.45]),
  earth:mass('마른 흙먼지','#2a2018 #4e3e2e #76624a #a08a6a #cbb894 #e6d9b8','#4e3e2e #8f6a44 #cb9a5e #efcb8c #fff0cc',[.22,.54,.6,.08,.5]),
  silver:mass('은빛 구름','#141221 #231f33 #36314a #4d4762 #68617d #8a839e #b3adc4 #d0cbdf #f1eff8','#4d4762 #7f7899 #b9b3d0 #e6e3f4 #ffffff',[.25,.58,.8,.16,1]),
  storm:mass('먹구름','#09070f #100d1a #171326 #1f1c34 #282a48 #343a5e #434a76 #555d8c #6d75a6','#1b182e #2a1b78 #4630c0 #5a62f0 #58a6ff #9ed8ff #e4f6ff',[.16,.52,1.15,.1,1]),
  void:mass('보랏빛 어둠','#0e0819 #190f2c #271840 #382457 #4b336d #624784 #7f629e','#1e0f38 #34156a #5522a0 #7a3cd0 #a873f0 #d6b4ff',[.18,.56,1,.12,1]),
  foam:mass('부푼 포말','#2a7fc4 #45a9e3 #86d3f5 #b4e6fb #dcf6ff #ffffff','#45a9e3 #86d3f5 #cdf1ff #ffffff',[.36,.6,.6,.12,.4])
};

// ---- the ways a layer can go: those of the rolling dust and those of the smoke that hangs together, two cells to one of their pixels. `lamp` is where the light from within is and how long it lasts,
// in pictures; one that never ends is lit twice in a round. The three movements of the smoke that is one line are not here: a thread cut out of a depth looks like a twig.
const PIXEL=2,SINCE=2.2,FIT=1.3/1.5;
const WAYS={
  'dust.press':{lamp:[0,-9,120,4]},'dust.drive':{lamp:[0,-9,130,4]},'dust.trail':{lamp:[0,-6,120,3]},'dust.heave':{lamp:[0,-14,150,5]},'dust.ring':{lamp:[0,-6,110,3.5]},'dust.sink':{lamp:[0,-5,96,3]},
  'fume.burst':{lamp:[0,-34,150,9]},'fume.rise':{lamp:[0,-16,170,14]},'fume.shove':{lamp:[0,0,110,4]},'fume.stream':{lamp:[0,0,74,0]}
};
const PLAIN=[0,0,0,0],shared=[...DUST_MOTIONS,...FUME_MOTIONS].filter(m=>WAYS[m.id]);
/** Where the lumps of a movement are, back to front: those behind whoever stands there and those before. They are the lumps of the two other materials with nothing changed. */
const lumpsOf=(id,x)=>{
  const [kind,name]=id.split('.');if(kind==='dust')return dustLaid(name,{...x,ink:DUSTS.soil,age:(x.t+SINCE)/30});
  return [[],fumeLaid(name,{...x,ink:FUMES.soot,fire:0,age:(x.t+(name==='stream'?0:SINCE))/30})];
};
/**
 * Cuts a list of lumps out of a bench just large enough and lays it on a plane. A lump that is thin there is a worn one here: it never fades as a whole. The nearer ones stand before the others by the
 * order they come in.
 */
const cut=(x,plane,list,lamp)=>{
  const made=[];let l=1e9,t=1e9,r=-1e9,d=-1e9;
  for(const m of list){
    // the last of one are a few crumbs of it, for as long as there is anything of a painted one
    const a=m.rx*PIXEL*FIT,b=m.ry*PIXEL*FIT,wear=min(min(a,b)<12?.92:1.12,max((m.release??0)*1.2,1.34*(1-min(1,m.a/.8))**1.35));if(m.a<.01||max(a,b)<1.2)continue;
    const far=max(a,b)*1.5+3,X=m.X??x.X+m.x*PIXEL,Y=m.Y??x.F+m.y*PIXEL;made.push({...m,X,Y,a,b,wear});l=min(l,X-far);t=min(t,Y-far);r=max(r,X+far);d=max(d,Y+far);
  }
  if(!made.length)return;
  l=max(0,floor(l));t=max(0,floor(t));r=min(x.W,ceil(r));d=min(x.H,ceil(d));if(r<=l||d<=t)return;
  const W=r-l,H=d-t,bench=new Relief(W,H,0,0,0),cells=new Uint32Array(W*H),ink=x.ink,many=made.length;
  for(const [i,{X,Y,z,a,b,tilt=0,wear,key,turn=0,tone=0,shade=0}] of made.entries())
    billow(bench,X-l,Y-t,z??(i-many/2)*min(1.1,34/many),a,b,tilt,{made:1,tone:tone-.1*shade,rough:.48,torn:max(.05,wear),bump:1.9,puff:.8,scale:1.3,across:1.15,fray:.95,u:key*5.1+turn*7,v:key*3.7+turn*4});
  const lamps=lamp&&lamp.power>.04?[{...lamp,x:lamp.x-l,y:lamp.y-t}]:[];
  bench.paint(cells,[null,{ramp:ink.T,lamp:ink.lamp,base:ink.base,key:ink.key,shade:ink.shade,rim:ink.rim,take:ink.take}],lamps);
  for(let o=0;o<cells.length;o++)if(cells[o])x.put(plane,l+o%W,t+floor(o/W),cells[o],.92);
};
const way=id=>x=>{
  const [dx,dy,reach,cool]=WAYS[id].lamp,[far,near]=lumpsOf(id,x),wide=max(.6,x.spread);
  // one that keeps coming is lit twice in a round, for a moment
  const strong=x.flash*(cool?1.2*exp(-x.t/cool):max(...[8,38].map(at=>[.5,1,.55,.22][x.t-at]??0))*1.1),lamp={x:x.X+dx*PIXEL,y:x.F+dy*PIXEL*wide,z:22,reach:reach*wide,power:strong};
  cut(x,x.back,far,lamp);cut(x,x.front,near,lamp);
};

// ---- a sample: one heap that boils where it hangs. Every lump turns its grain round a small circle and comes back to where it was; of the heads some swell, climb and let go, as over a storm.
const HEAP=keep(seed=>{
  const q=dice(seed,3017),list=[];
  for(let i=0;i<4;i++)list.push({x:[-22,20,0,-4][i]+q.in(-3,3),y:[-24,-26,-40,-18][i]+q.in(-2,2),a:[27,26,26,34][i],b:[21,20,21,16][i],z:-16+i*2,boil:false});
  // heads crowd its upper rim, and fewer and larger ones stand before its middle
  for(let i=0;i<14;i++){const a=-PI/2+(i+q.in(-.3,.3)-6.5)/14*3.8,far=q.in(.76,1);list.push({x:cos(a)*far*44,y:-30+sin(a)*far*27,a:q.in(11,17),b:q.in(10,15),z:q.in(-6,12),boil:i%3===1});}
  for(let i=0;i<7;i++){const a=i*2.4+q.in(-.3,.3),far=q.in(.12,.55);list.push({x:cos(a)*far*44,y:-30+sin(a)*far*24,a:q.in(14,20),b:q.in(12,16),z:q.in(8,18),boil:i%3===2});}
  for(let i=0;i<6;i++)list.push({x:(i-2.5)*16+q.in(-4,4),y:-12+q.in(-2,2),a:q.in(13,18),b:q.in(8,11),z:q.in(6,18),boil:false,low:true});
  return list.map(p=>({...p,key:q()*50,at:q(),go:q.in(1,2.2),tilt:q.in(-.3,.3),tone:q.in(-.04,.04)-(p.low?.1:0)}));
});
const boiling=x=>{
  const ph=x.t/60,k=x.k.size,list=HEAP(x.seed).map(p=>{
    const a=(ph+p.at)*TAU,life=(ph+p.at)%1,grow=p.boil?sin(PI*life)**.55:1+.03*sin(a*3);
    return {X:x.X+(p.x+p.go*1.5*sin(a)+(p.boil?(life-.5)*4:0))*k,Y:x.F+(p.y+p.go*cos(a)*.6-(p.boil?(life-.5)*9:0))*k,rx:p.a*grow*k/PIXEL/FIT,ry:p.b*grow*k/PIXEL/FIT,z:(p.z-(p.boil?(1-grow)*16:0))*k,tilt:p.tilt,
      key:p.key+1.6*cos(a),turn:.9*sin(a),a:1,release:p.boil?.5*smooth(.74,1,life):0,tone:p.tone+.1*clamp((-p.y-20)/40)};
  }).filter(m=>min(m.rx,m.ry)>.8);
  cut(x,x.front,list,{x:x.X-10*k,y:x.F-34*k,z:16*k,reach:70*k,power:max(...[20,24].map((at,i)=>([.8,.4,.16][x.t-at]??0)*(i?.7:1)))});
};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const BILLOW_MATERIALS=[
  {id:'billow.hewn',name:'깎은 먼지',tint:'ash',from:['impacts/ground-slam','lightning/storm-cloud','shadow/dark-explosion','nature/tornado','water/geyser','water/waterfall','impacts/bullet-impact'],
    note:'앞뒤로 겹쳐 선 입체 덩이입니다. 둥근 머리와 깊은 골이 한 빛을 받고, 옅어지는 대신 가장자리부터 해져 사라집니다. 먹구름과 포말의 색도 있습니다.',begins:'dust.heave',draw:boiling}
].map(m=>({group:'billow',users:[],billow:true,...m}));
export const BILLOW_PATHS={'billow.hewn':{name:'향하는 쪽',values:{right:'오른쪽',left:'왼쪽'}}},BILLOW_SIDES={'billow.hewn':{name:'보이는 쪽',values:{both:'앞뒤 모두',near:'앞쪽만',far:'뒤쪽만'}}};
export const BILLOW_KNOBS={flash:{name:'속에서 비치는 빛',min:0,max:1.5,step:.1,value:1,hint:'터지는 순간이나 번개가 덩이 안쪽에서 비치는 세기. 0이면 비치지 않습니다'},turn:FUME_KNOBS.turn};
/** What the movements of the two other materials are for this one: the same movement, drawn with this brush. movement id → what differs. */
export const BILLOW_WAYS=Object.fromEntries(shared.map(m=>[m.id,{dust:false,fume:false,billow:true,draw:way(m.id),knobs:[...m.knobs,'flash'],...(m.id==='fume.burst'?{name:'터져 솟음',note:'폭발이 지나간 자리에서 한꺼번에 솟습니다. 처음에는 터진 빛이 골 사이로 비치고, 솟으면서 가장자리부터 해집니다.'}:{})}]));

// ---- how much room it takes: that of the movement, for no heap reaches further than a lump of the other brush does
export function billowReach(material,motion,o={}){
  if(motion!=='loop')return motion.startsWith('dust.')?dustReach('dust.roll',motion,o):fumeReach('fume.cloud',motion,o);
  const s=o.size??1;return [-ceil(84*s)-3,-ceil(88*s)-3,ceil(84*s)+3,ceil(14*s)+3];
}

// ---- one picture, on a board just large enough for its settings
const PAD=16,even=v=>2*ceil(v/2);
/** One picture of a movement or of a sample, and the cell (X,Y) of it that lies on the place it hangs by. `material` is one of BILLOW_MATERIALS; an unknown `tint` is the colour it starts with. */
export function billowPicture({motion,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,side='both',path='right',turn=0,flash=1}={}){
  const loop=motion==='loop',knobs=shared.find(m=>m.id===motion)?.knobs??PLAIN,ink=BILLOWS[tint]??BILLOWS[BILLOW_MATERIALS.find(m=>m.id===material).tint];
  if(!knobs.includes('path'))path='right';if(!knobs.includes('side'))side='both';if(!knobs.includes('turn'))turn=0;if(loop)spread=life=1;
  const reach=billowReach(material,motion,{size,spread,life,path,turn}),[l,t,r,b]=reach,X=even(-l)+PAD,Y=even(-t)+PAD,W=X+even(r)+PAD,H=Y+even(b)+PAD,on=sheet(W,H,[0,0,0]);
  if(frame!==null)draw({...on,t:frame,seed,material,ink,W,H,X,F:Y,spread,path,dir:path==='left'?-1:1,turn:turn*PI/180,flash,edge:reach.map((v,i)=>(abs(v)-2)/PIXEL),k:{size,spread,amount,life},
    keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});
  const none=side==='near'?on.back:side==='far'?on.front:null;if(none){none.color.fill(0);none.light.fill(0);}
  return {back:on.back,front:on.front,X,Y};
}
