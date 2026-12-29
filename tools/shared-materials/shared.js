// What several effects can use of the assembly kit and the kit itself has no way to give alone. The kit was reviewed as it is and stays
// so; this file stands beside it, takes its brushes, cards and tones, and is packed with it by tools/pack-assembly-kit.mjs.
//
//   earth.crumb   the earth thrown up in single cells. It is one function that the stones of the rocket and of the ground pound share,
//                 and could not be had without those stones: earth.js. It can be the sand of the original effects as well.
//   spark.hop,    two more ways to go, one for the flying sparks of the kit and one for this earth, and the straight spark as another look of
//   crumb.settle  the first: flung.js.
//   scorch.cool   one more way for the pressed floor of the kit, which goes out cell by cell: scorch.js.
//   burst.round   the torn or the grain fire of a blow that goes to all sides. Both blasts of the kit are carried on in the direction of
//                 their flight. It is a movement of the two fires that are there, not a third fire.
//   glint.*       small lights, with ten movements of their own: lights.js.
//   water.*       drops, rings, the crown, the column, foam and bubbles, with ten movements of their own: water.js.
//   volt.*        the stem of a lightning, the short currents that are left, and those that hug a thing, with eight movements of their own: volt.js.
//   ice.*         pieces and splinters that break off, spikes that stand up, flakes, cracks and frost, with thirteen movements of their own: ice.js.
//   drift.*       petals, leaves, feathers and snow, each with the way it takes the air, with six movements of their own: drift.js.
//   glyph.*       letters, a star and the rings round them, written on a floor or in the air, with three movements of their own: glyph.js.
//   beam.*        a shaft of light and the hoops that go up round one or round somebody, with six movements of their own: beam.js.
//   blade.*       what a blade leaves: the cut, its afterimages, and the slivers and sparks that fly off, with three movements of their own: blade.js.
//   blow.*        what flies off a blow, thin sparks that bend on their way, and the warmth it throws on what is round it, with six movements of their own: blow.js.
//   dust.*        dust that a blow drives over the floor, with six movements of its own: dust.js.
//   fume.*        smoke that hangs in the air, a cloud and a line, with seven movements of their own: fume.js.
//   burn.*        fire that is one body, a tongue in clear steps, a ball that cools, flames on a foot, a speck that blinks and a cloud with fire in it, with eighteen movements of their own: flames.js.
//   firework.*    the stars of a firework, which bend down and hang a cooling tail behind them, with two movements of their own: firework.js.
//   rock.*        blocks cut out of rock and the small stones that hop over a floor, with four movements of their own: rock.js.
//   billow.*      dust and cloud cut out of a depth. It goes ten of the ways of the rolling dust and of the smoke in the air, and has none of its own: billow.js.
//   tar.*         drops of something thick and dark that jump out of a pool, with two movements of their own: tar.js.
//   loot.*        a coin, a stone and a heart: things one picks up, each with its own weight, with seven movements of their own: loot.js.
import {bench,layDown,sparePlane,TINTS,FIRE} from '../assembly-kit/kit/bench.js';
import {cards} from '../assembly-kit/kit/cards.js';
import {BOARD,MATERIALS} from '../assembly-kit/kit/materials.js';
import {SLATE,STONE} from '../assembly-kit/kit/modules.js';
import {clamp,dice,keep,smooth} from '../remake-1/relief-forge.js';
import {slow} from '../remake-64/style-a.js';
import {crumbs} from './earth.js';
import {FLUNG_FORMS,FLUNG_MOTIONS,darting,flungReach,throwsDarts,unlit} from './flung.js';
import {SCORCH_MOTIONS,scorchReach} from './scorch.js';
import {LIGHTS,LIGHT_FORMS,LIGHT_KNOBS,LIGHT_MATERIALS,LIGHT_MOTIONS,lightPicture} from './lights.js';
import {LIQUIDS,WATER_FORMS,WATER_KNOBS,WATER_MATERIALS,WATER_MOTIONS,waterPicture} from './water.js';
import {VOLTS,VOLT_FORMS,VOLT_KNOBS,VOLT_MATERIALS,VOLT_MOTIONS,voltPicture} from './volt.js';
import {ICES,ICE_FORMS,ICE_KNOBS,ICE_MATERIALS,ICE_MOTIONS,icePicture} from './ice.js';
import {DRIFTS,DRIFT_FORMS,DRIFT_KNOBS,DRIFT_MATERIALS,DRIFT_MOTIONS,driftPicture} from './drift.js';
import {LOOTS,LOOT_FORMS,LOOT_KNOBS,LOOT_MATERIALS,LOOT_MOTIONS,lootPicture} from './loot.js';
import {GLYPHS,GLYPH_FORMS,GLYPH_KNOBS,GLYPH_MATERIALS,GLYPH_MOTIONS,glyphPicture} from './glyph.js';
import {BEAMS,BEAM_FORMS,BEAM_KNOBS,BEAM_MATERIALS,BEAM_MOTIONS,BEAM_SIDES,beamPicture,beamReach} from './beam.js';
import {BLADES,BLADE_FORMS,BLADE_KNOBS,BLADE_MATERIALS,BLADE_MOTIONS,BLADE_PATHS,bladePicture,bladeReach} from './blade.js';
import {BLOWS,BLOW_FORMS,BLOW_KNOBS,BLOW_MATERIALS,BLOW_MOTIONS,blowPicture,blowReach} from './blow.js';
import {DUSTS,DUST_MATERIALS,DUST_MOTIONS,DUST_PATHS,DUST_SIDES,dustPicture,dustReach} from './dust.js';
import {FUMES,FUME_FORMS,FUME_KNOBS,FUME_MATERIALS,FUME_MOTIONS,FUME_PATHS,fumePicture,fumeReach} from './fume.js';
import {BURNS,BURN_FORMS,BURN_KNOBS,BURN_MATERIALS,BURN_MOTIONS,BURN_PATHS,BURN_SIDES,burnPicture,burnReach} from './flames.js';
import {FIREWORKS,FIREWORK_FORMS,FIREWORK_KNOBS,FIREWORK_MATERIALS,FIREWORK_MOTIONS,fireworkPicture,fireworkReach} from './firework.js';
import {ROCKS,ROCK_FORMS,ROCK_KNOBS,ROCK_MATERIALS,ROCK_MOTIONS,ROCK_PATHS,ROCK_SIDES,rockPicture,rockReach} from './rock.js';
import {TARS,TAR_FORMS,TAR_KNOBS,TAR_MATERIALS,TAR_MOTIONS,tarPicture,tarReach} from './tar.js';
import {BILLOWS,BILLOW_KNOBS,BILLOW_MATERIALS,BILLOW_PATHS,BILLOW_SIDES,BILLOW_WAYS,billowPicture,billowReach} from './billow.js';

export {LIGHTS,LIGHT_FORMS,LIGHT_KNOBS,LIQUIDS,WATER_FORMS,WATER_KNOBS,VOLTS,VOLT_FORMS,VOLT_KNOBS,ICES,ICE_FORMS,ICE_KNOBS,DRIFTS,DRIFT_FORMS,DRIFT_KNOBS,LOOTS,LOOT_FORMS,LOOT_KNOBS,GLYPHS,GLYPH_FORMS,GLYPH_KNOBS,BEAMS,BEAM_FORMS,BEAM_KNOBS,BEAM_SIDES,beamReach,BLADES,BLADE_FORMS,BLADE_KNOBS,BLADE_PATHS,bladeReach,FIREWORKS,FIREWORK_FORMS,FIREWORK_KNOBS,fireworkReach,BLOWS,BLOW_FORMS,BLOW_KNOBS,blowReach,DUSTS,DUST_PATHS,DUST_SIDES,dustReach,FUMES,FUME_FORMS,FUME_KNOBS,FUME_PATHS,fumeReach,BURNS,BURN_FORMS,BURN_KNOBS,BURN_PATHS,BURN_SIDES,burnReach,ROCKS,ROCK_FORMS,ROCK_KNOBS,ROCK_PATHS,ROCK_SIDES,rockReach,BILLOWS,BILLOW_KNOBS,BILLOW_PATHS,BILLOW_SIDES,billowReach,TARS,TAR_FORMS,TAR_KNOBS,tarReach,FLUNG_FORMS,flungReach,darting,throwsDarts,unlit,scorchReach};

const {sin,cos,floor,round,min,max,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const LAMP=[255,118,16];
/** How high on its board the sample of a light hangs: by its middle. */
export const LIGHT_AT=88;

// ---- fire to all sides. The lumps swell in three frames, tear at their outer ends and cool as in the blast of the rocket.
const COOL=[1.04,1.02,.96,.86,.76,.68,.61,.55,.51,.48,.45,.42,.39,.36,.33],CAP=[.84,.84,.74,.63,.56,.5,.44,.38,.34,.31,.28,.25,.22,.19,.16];
const rounds=keep(seed=>{
  const q=dice(seed,1907),own=q()*TAU;
  // unlike lengths, dealt so that a long and a short tongue lie side by side; the last two are the heart
  return [22,13,18,24,12,20,15,23,14,19,11,21].map((v,i)=>({a:own+(i+q.in(-.32,.32))/12*TAU,v:v*q.in(.92,1.08),r:[25,20,24,21,19,26,20,23,22,24,18,22][i]*q.in(.93,1.07),key:q()*60,heat:q.in(.94,1.1),late:q.in(0,.9)}))
    .concat([0,1].map(i=>({a:own+i*PI,v:q.in(5,8),r:q.in(28,33),key:q()*60,heat:q.in(1,1.12),late:0})));
},6);
const round_=(x,h)=>{
  const {b,k,X,F:Y}=x,grain=x.material==='fire.grain',L=[],n=min(COOL.length-1,floor(h));
  for(const [i,p] of rounds(x.seed).entries()){
    if(!x.keep(i))continue;const s=h+.5-p.late;if(s<=0)continue;
    const e=slow(s,.26)*k.spread,u=s/((17+p.r*.12)*k.life);if(u>=1.08)continue;
    const r=p.r*(.5+.74*(1-(1-min(1,s/3.6))**2))*(u>.5?max(0,1-(u-.5)*1.7):1)*k.size,px=X+cos(p.a)*p.v*e,py=Y+sin(p.a)*p.v*e*.94-s*.55-s*s*.02;
    L.push(grain?[px,py,r*1.08,max(0,u*1.3-.4),p.key*4+s*1.2,p.key*2.3+s*.5,round(255*clamp(p.heat*(1.02-u)))]:
      {x:px,y:py,r,heat:p.heat*COOL[n],ux:cos(p.a)*.9,uy:sin(p.a)*.9-.16,long:min(1,.74+.03*s),key:p.key,hole:.8*smooth(4,17,s)});
  }
  if(!L.length)return;
  if(!grain)b.blaze(L,{f:x.front,flow:x.t*2.4,cap:CAP[n]});
  else{
    const core=3.1*exp(-h/3.4),reach=34+6*h;b.lit(X,Y,146,h<1?.54:.56*exp(-h/9));
    b.grainFire(L,(px,py,l,q,p,r,fold)=>{const e=q/255+(l-.45)*.46,far=hypot(px-X,(py-Y)*.9)/reach,face=(.45*p+.72*r+.55*3)/sqrt(p*p+r*r+9);
      b.put(x.front,px,py,b.tone(px,py,min(8,q/255*(6.3+.6*exp(-h/3))+(.58*face+.42*l-.5)*4.6-max(0,fold)*2.8-min(0,fold)*.5+core*max(-.35,.8-far*1.5)),h<12?1:0),e<.15?.7:1);},.58,3,.36);
  }
  x.shine('rings',LAMP,X,Y,136,h<2?.66:.56*exp(-(h-1)/3.4));
};

/**
 * id → {id,name,note,materials,knobs,frames(life),W,H,X,Y,draw(x)}: a way to move that is no module of the kit. (X,Y) is the place it is
 * hung up by on a board of its own; `at` says what that place is.
 */
export const SHARED_MOTIONS=new Map([
  {id:'burst.round',name:'사방으로 터짐',note:'한 점에서 모든 방향으로 고르게 터져 노랑 · 주황 · 진홍으로 식습니다. 날아온 방향이 없는 폭발에 씁니다.',
    materials:['fire.torn','fire.grain'],knobs:['size','spread','amount','life'],at:'middle',W:480,H:440,X:240,Y:220,frames:life=>Math.ceil(21*max(1,life))+1,draw:x=>round_(x,x.t)},
  {id:'crumb.ground',name:'곧게 솟는 흙',note:'위로 곧게 솟았다가 제자리에 떨어지고 한 번 더 튑니다.',
    materials:['earth.crumb'],knobs:['size','spread','amount','life','form'],at:'floor',W:608,H:408,X:304,Y:336,frames:life=>91+Math.ceil(88*max(0,life-1)),
    draw:x=>crumbs(x,cards.ground(x.seed).grit,x.t+.6,{high:0,G:.9,bounce:.32,tones:STONE,drift:(p,s,tx)=>tx,wide:p=>p.c>2,gone:(h,life)=>1-smooth(84,95,h/life)})},
  {id:'crumb.rocket',name:'앞으로 날리는 흙',note:'오른쪽으로 더 멀리 날고 바람에 밀리며 느려집니다.',
    materials:['earth.crumb'],knobs:['size','spread','amount','life','form'],at:'floor',W:760,H:488,X:300,Y:396,frames:life=>99+Math.ceil(97*max(0,life-1)),
    draw:x=>crumbs(x,cards.rocket(x.seed).dirt,x.t,{high:2,G:.88,bounce:.3,tones:SLATE,drift:(p,s,tx,w)=>p.vx*slow(s,.09)*w,wide:p=>p.wide,gone:()=>1})},
  ...FLUNG_MOTIONS,...SCORCH_MOTIONS,
  ...LIGHT_MOTIONS,...WATER_MOTIONS,...VOLT_MOTIONS,...ICE_MOTIONS,...DRIFT_MOTIONS,...LOOT_MOTIONS,...GLYPH_MOTIONS,...BEAM_MOTIONS,...BLADE_MOTIONS,...BLOW_MOTIONS,...[...DUST_MOTIONS,...FUME_MOTIONS].map(m=>BILLOW_WAYS[m.id]?{...m,materials:[...m.materials,'billow.hewn'],own:{'billow.hewn':BILLOW_WAYS[m.id]}}:m),...BURN_MOTIONS,...ROCK_MOTIONS,...FIREWORK_MOTIONS,...TAR_MOTIONS
].map(m=>[m.id,Object.freeze(m)]));

/** Materials that the kit does not have as such, in the form of its own ones. */
export const SHARED_MATERIALS=new Map([
  {id:'earth.crumb',group:'hard',name:'흙 알갱이',note:'한 칸짜리 흙과 모래입니다. 튀어 오를 때 잠깐 달아올랐다가 흙빛으로 돌아옵니다.',users:[],
    // four handfuls that follow each other, so that the loop has no seam
    draw:x=>{for(let i=0;i<4;i++){const h=(x.t+i*15)%60;crumbs({...x,keep:n=>n%4!==i,k:{...x.k,spread:.62,life:1}},cards.ground(x.seed+i).grit.map(p=>({...p,life:min(p.life,54)})),h,{high:0,G:.9,bounce:.32,tones:STONE,drift:(p,s,tx)=>tx,wide:p=>p.c>2,gone:()=>1,hot:x.form==='grit'?0:4});}}},
  ...LIGHT_MATERIALS,...WATER_MATERIALS,...VOLT_MATERIALS,...ICE_MATERIALS,...DRIFT_MATERIALS,...LOOT_MATERIALS,...GLYPH_MATERIALS,...BEAM_MATERIALS,...BLADE_MATERIALS,...BLOW_MATERIALS,...DUST_MATERIALS,...FUME_MATERIALS,...BURN_MATERIALS,...ROCK_MATERIALS,...FIREWORK_MATERIALS,...BILLOW_MATERIALS,...TAR_MATERIALS
].map(m=>[m.id,Object.freeze(m)]));

const planes=(W,H,tint,opacity,paint)=>{
  const b=bench(W,H),ink=TINTS[tint]?.ink,own=tint!=='fire'||opacity<1,back=own?sparePlane(W,H):b.back,front=own?sparePlane(W,H):b.front;
  paint({b,back,front,shine:(kind,lamp,x,y,r,power,wide)=>b.shine(kind,ink??lamp,x,y,r,power*opacity,wide)});
  if(own){layDown(back,b.back,{tint,opacity});layDown(front,b.front,{tint,opacity});}
  b.develop();
  return {back:b.back,front:b.front};
};
/** A movement as one of its materials has it: its board and its settings can be others than usual. */
export const movementOf=(id,material)=>{const m=SHARED_MOTIONS.get(id),own=m?.own?.[material];return own?{...m,...own}:m;};
/** One frame of such a movement, or an empty picture outside of its time. */
export function motionOf(id,n,{seed=1,material,tint='fire',opacity=1,size=1,spread=1,amount=1,life=1,form,tail,turn,edge,land,tilt,tall,side,plate,path,flash}={}){
  const m=movementOf(id,material);if(!m)throw Error('모르는 움직임입니다. '+id);
  let t=floor(n);
  if(m.round)t=((t%m.frames())+m.frames())%m.frames();
  const on=t>=0&&t<m.frames(life);
  if(m.light)return lightPicture({...m,frame:on?t+(m.since??0):null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,tail,turn,edge});
  if(m.water)return waterPicture({...m,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,tail,turn,edge,land});
  if(m.volt)return voltPicture({...m,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,turn,edge,land});
  if(m.ice)return icePicture({...m,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,turn,edge,land});
  if(m.drift)return driftPicture({...m,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,turn,edge,land});
  if(m.loot)return lootPicture({...m,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,turn,edge,land});
  if(m.glyph)return glyphPicture({...m,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,tilt,edge});
  if(m.beam)return beamPicture({motion:id,draw:m.draw,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,turn,edge,tall,side,plate});
  if(m.blade)return bladePicture({motion:id,draw:m.draw,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,path,turn,edge});
  if(m.blow)return blowPicture({motion:id,draw:m.draw,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,tail,turn,edge,form});
  if(m.dust)return dustPicture({motion:id,draw:m.draw,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,side,path});
  if(m.fume)return fumePicture({motion:id,draw:m.draw,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,path,turn});
  if(m.burn)return burnPicture({motion:id,draw:m.draw,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,side,path,turn});
  if(m.rock)return rockPicture({motion:id,draw:m.draw,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,side,path,flash});
  if(m.billow)return billowPicture({motion:id,draw:m.draw,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,side,path,turn,flash});
  if(m.firework)return fireworkPicture({motion:id,draw:m.draw,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,life,form,tail,edge});
  if(m.tar)return tarPicture({motion:id,draw:m.draw,frame:on?t:null},material??m.materials[0],{seed,tint,size,spread,amount,form,tail,land,turn});
  // one with a board as large as its settings say tells where its middle is
  const at=m.board?.({size,spread,life,form})??m,made=planes(at.W,at.H,tint,opacity,bench=>{if(on)m.draw({...bench,t,seed,material:material??m.materials[0],form,X:at.X,F:at.Y,k:{size,spread,amount,life},
    keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});});
  return m.board?{...made,X:at.X,Y:at.Y}:made;
}
/** One frame of the seamless sample of such a material, on the board of the kit's samples. */
export function sharedSample(id,n,{seed=1,size=1,tint='fire',opacity=1,form,turn,edge,side,path}={}){
  const t=((floor(n)%BOARD.frames)+BOARD.frames)%BOARD.frames;
  // the sparks of the kit in the look that it does not know, on the bench its own sample has
  if(id==='spark.streak')return planes(BOARD.W,BOARD.H,tint,opacity,on=>{const x={...on,t,own:dice(seed,97)()*40,X:BOARD.X,F:BOARD.floor,k:{size},cards:{get rocket(){return cards.rocket(seed);}}};MATERIALS.get(id).draw(form==='dart'?darting(x,'loop'):x);});
  const m=SHARED_MATERIALS.get(id);if(!m)throw Error('모르는 재료입니다. '+id);
  if(m.light)return lightPicture({W:BOARD.W,H:BOARD.H,X:BOARD.X,Y:LIGHT_AT,frame:t,draw:m.draw},id,{seed,tint,size,form,turn,edge});
  if(m.water)return waterPicture({W:BOARD.W,H:BOARD.H,X:BOARD.X,Y:BOARD.floor,frame:t,draw:m.draw},id,{seed,tint,size,form,edge});
  if(m.volt)return voltPicture({W:BOARD.W,H:BOARD.H,X:BOARD.X,Y:m.hangs?LIGHT_AT:BOARD.floor,frame:t,draw:m.draw},id,{seed,tint,size,form,edge});
  if(m.ice)return icePicture({W:BOARD.W,H:BOARD.H,X:BOARD.X,Y:m.hangs?LIGHT_AT:BOARD.floor,frame:t,draw:m.draw},id,{seed,tint,size,form,edge});
  if(m.drift)return driftPicture({W:BOARD.W,H:BOARD.H,X:BOARD.X,Y:BOARD.floor,frame:t,draw:m.draw},id,{seed,tint,size,form,edge});
  if(m.loot)return lootPicture({W:BOARD.W,H:BOARD.H,X:BOARD.X,Y:BOARD.floor,frame:t,draw:m.draw},id,{seed,tint,size,form,edge});
  if(m.glyph)return glyphPicture({W:BOARD.W,H:BOARD.H,X:BOARD.X,Y:LIGHT_AT,frame:t,draw:m.draw},id,{seed,tint,size,form,edge});
  if(m.beam)return beamPicture({motion:'loop',draw:m.draw,frame:t,round:BOARD.frames},id,{seed,tint,size,form,edge,side});
  if(m.blade)return bladePicture({motion:'loop',draw:m.draw,frame:t},id,{seed,tint,size,form,path,edge});
  if(m.blow)return blowPicture({motion:'loop',draw:m.draw,frame:t},id,{seed,tint,size,edge,form});
  if(m.dust)return dustPicture({motion:'loop',draw:m.draw,frame:t},id,{seed,tint,size});
  if(m.fume)return fumePicture({motion:'loop',draw:m.draw,frame:t},id,{seed,tint,size,form});
  if(m.burn)return burnPicture({motion:'loop',draw:m.draw,frame:t},id,{seed,tint,size,form});
  if(m.rock)return rockPicture({motion:'loop',draw:m.draw,frame:t},id,{seed,tint,size,form});
  if(m.billow)return billowPicture({motion:'loop',draw:m.draw,frame:t},id,{seed,tint,size});
  if(m.firework)return fireworkPicture({motion:'loop',draw:m.draw,frame:t},id,{seed,tint,size,form,edge});
  if(m.tar)return tarPicture({motion:'loop',draw:m.draw,frame:t},id,{seed,tint,size,form});
  return planes(BOARD.W,BOARD.H,tint,opacity,on=>m.draw({...on,t,seed,form,X:BOARD.X,F:BOARD.floor,k:{size}}));
}
