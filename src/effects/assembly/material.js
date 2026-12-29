// The materials of the kit as drawings of their own. A finished effect is a set of modules on a stage; here one material is drawn alone,
// either as the seamless sample of the kit or in one of the ways the modules move it. Nothing of the effect that a module was written for
// comes with it: the same sums run on the module's stage with only that module on it, and the picture begins where the module begins.
// The definitions for the Studio (names, options, length) are in ../kit-materials.js. This file is what a project calls while it draws.
import {ASSEMBLY_SCHEMA,BOARD,GROUPS as KINDS,KNOBS,LIGHT_AT,MATERIALS,MODULES,ORIGINS,ROLES,PHASES,SHARED_MATERIALS,SHARED_MOTIONS,STAGES,
  darting,halvesOf,motionOf,movementOf,prepare,sampleOf,sharedSample,spanOf,throwsDarts,wholeOf} from './generated/kit.js';

export {KNOBS};
export const GROUPS={...KINDS,light:'빛',water:'물',volt:'전기',ice:'얼음',drift:'흩날림',loot:'획득물',glyph:'문양',beam:'빛기둥',blade:'베기',blow:'타격',dust:'먼지',fume:'연기',burn:'불길',rock:'바위',firework:'불꽃놀이',billow:'깎은 먼지',tar:'방울'};
/** The seamless sample, the one movement that every material has. */
export const LOOP='loop';
export const LOOP_FRAMES=BOARD.frames;
/** The cells left free round what was measured of a movement, for what other seeds and settings do. */
export const roomOf=motion=>motion===LOOP?6:20;
/** Every material in the order in which a person looks for one: 17 that were separated before, then those of tools/shared-materials. */
export const kitMaterials=new Map([...MATERIALS,...SHARED_MATERIALS]);
const USUAL={'earth.crumb':2,'glint.mote':1.5,'water.drop':1.4,'water.bubble':1.3,'glyph.rune':1.5,'blade.sliver':1.5,'blow.spark':1.5,'tar.drop':1.5};
/** The size a material starts with. A crumb and a mote are half a pixel wide in the kit, a letter is four pixels high, a drop of tar is from one to two pixels wide, and a sliver off a blade and the spark of a blow are half a pixel wide. Alone they have to be seen. */
export const usualSize=id=>USUAL[id]??1;

// Where a sample is hung up by, in cells of its board: what flies by its middle, what stands on the floor by the place it stands on.
const HANGS={'fire.ball':[154,86],'fire.jet':[182,86],'light.gash':[120,90],'spark.streak':[110,94],'steel.hull':[120,88],'floor.scorch':[120,118],'floor.crack':[120,116],
  ...Object.fromEntries([...SHARED_MATERIALS.values()].filter(m=>m.light||m.hangs).map(m=>[m.id,[BOARD.X,LIGHT_AT]]))};
const STANDS=[BOARD.X,BOARD.floor];

// Two materials of the first ones have another look since, and not every movement of theirs has it.
const LOOKS=['spark.streak','earth.crumb'];
const loopOf=id=>({id:LOOP,name:'제자리에서 이어짐',note:'2초마다 이음새 없이 되풀이됩니다. 보이는 시간을 늘리면 그만큼 이어집니다.',knobs:['size',...kitMaterials.get(id).turns?['turn']:[],...LOOKS.includes(id)?['form']:[]],at:HANGS[id]?'middle':'floor'});
const moduleMotion=m=>({id:m.id,name:m.name,note:m.note,knobs:throwsDarts(m.id)?[...m.knobs,'form']:m.knobs,at:'floor',moment:ROLES[m.role][1],phase:PHASES[ROLES[m.role][0]],usedBy:ORIGINS[m.from]});
/** The movements of a material: the sample, those that several effects can use, then the modules it can be painted on. */
export const motionsOf=id=>{
  const m=kitMaterials.get(id);if(!m)throw Error('모르는 재료입니다. '+id);
  return [loopOf(id),...[...SHARED_MOTIONS.values()].filter(s=>s.materials.includes(id)).map(s=>movementOf(s.id,id)).map(({name,note,knobs,at,id,round})=>({id,name,note,knobs,at,...(round?{round}:{})})),...m.users.map(u=>moduleMotion(MODULES.get(u)))];
};

const slotOf=(motion,{material,tint,size,spread,amount,life,warm})=>{
  const m=MODULES.get(motion),given={size,spread,amount,life,warm};
  return {id:'alone',module:motion,on:m.on,...(material&&material!==m.materials[0]?{material}:{}),...(tint&&tint!=='fire'?{tint}:{}),
    knobs:Object.fromEntries(m.knobs.filter(k=>Number.isFinite(given[k])).map(k=>[k,given[k]]))};
};
// The picture of a finished effect ends a little way behind its target, and in the ground pound at both sides. What is thrown farther is
// not seen there. Alone it must not vanish in the air, so the board has room to the right, and that of the ground pound to the left too.
// The slabs rise where they lie and never come near its sides. They keep their place, for they take their grain from it.
const ROOM=320,LIES=new Set(['plates.ground']);
const partOf=motion=>{
  const m=MODULES.get(motion),stage=STAGES[m.from],{events,floor}=stage,way=m.on==='path',begin=(way?events.launch:events[m.on]).frame+m.since;
  const right=way||LIES.has(motion)?0:ROOM,left=stage.path?0:right;
  // what flies along the way is hung up by where it arrives: the same place as the blow that follows it
  return {m,begin,left,x:(way?events.hit:events[m.on]).x+left,y:floor,w:stage.W+left+right,h:stage.H};
};
/** Whether a movement repeats without a seam: the sample, and a few that are made that way. */
export const seamless=motion=>motion===LOOP||!!SHARED_MOTIONS.get(motion)?.round;
/** How many frames a movement lasts. A seamless one has no end; its number is that of one round. */
export function framesOf(motion,life=1){
  if(motion===LOOP)return LOOP_FRAMES;
  const shared=SHARED_MOTIONS.get(motion);if(shared)return shared.frames(life);
  const {m,begin}=partOf(motion);
  return spanOf({module:motion,on:m.on,knobs:{life}},m.from).to-begin+1;
}
/** The place a drawing is hung up by, and the size of its board, in cells: two to a pixel of the Studio. */
export function boardOf(material,motion){
  if(motion===LOOP){const [x,y]=HANGS[material]??STANDS;return {x,y,w:BOARD.W,h:BOARD.H};}
  const shared=movementOf(motion,material);if(shared)return {x:shared.X,y:shared.Y,w:shared.W,h:shared.H};
  const {x,y,w,h}=partOf(motion);return {x,y,w,h};
}

// ---- drawing. The settings come anew with every picture, so what is prepared is known by what it says.
const plans=new Map(),MANY=16;
function planOf(motion,o,seed){
  const {m,left,w}=partOf(motion),slot=slotOf(motion,o),dart=o.form==='dart'&&throwsDarts(motion),key=seed+(dart?'dart':'')+JSON.stringify(slot);let plan=plans.get(key);
  if(plan){plans.delete(key);plans.set(key,plan);return plan;}
  plan=prepare({schema:ASSEMBLY_SCHEMA,name:m.name,stage:m.from,seed,slots:[slot]},{only:'alone'});
  plan.stage={...plan.stage,W:w,events:Object.fromEntries(Object.entries(plan.stage.events).map(([k,e])=>[k,{...e,x:e.x+left}]))};
  for(const p of plan.parts)p.X+=left;
  if(dart)plan.steps=plan.steps.map(s=>({...s,draw:x=>s.draw(darting(x,motion))}));
  plans.set(key,plan);
  if(plans.size>MANY)plans.delete(plans.keys().next().value);
  return plan;
}
const nothing={w:2,h:2,color:new Uint32Array(4),light:new Uint32Array(4),left:0,top:0};
/** One picture at twice the density of the Studio. Project source calls it as `fx.drawKitMaterial` with the settings of the layer. */
export function drawKitMaterial(n,seed,o){
  const {material,motion,tint,size,spread,amount,life,form,tail,land,turn,tilt,edge,tall,side,plate,path,flash}=o,frame=seamless(motion)||n<framesOf(motion,life)?n:-1;
  if(frame<0)return nothing;
  const planes=motion===LOOP?(SHARED_MATERIALS.has(material)||form==='dart'?sharedSample:sampleOf)(material,frame,{seed,size,tint,form,turn,edge,side,path}):
    SHARED_MOTIONS.has(motion)?motionOf(motion,frame,{seed,material,tint,size,spread,amount,life,form,tail,land,turn,tilt,edge,tall,side,plate,path,flash}):
    halvesOf(planOf(motion,o,seed),frame+partOf(motion).begin);
  // most are drawn on the board of their movement; a shaft of light, what a blade leaves, the sparks and the warmth of a blow, the dust of one, smoke in the air and the stars of a firework, and sparks and sand that come back to the floor on one of their own, just large enough, and that is told by where its middle is
  const {X,Y}=planes;if(X===undefined)return {...wholeOf(planes),left:0,top:0};
  const board=boardOf(material,motion);return {...wholeOf(planes),left:(X-board.x)/2,top:(Y-board.y)/2};
}
