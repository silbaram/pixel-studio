// The separate materials as effects of the Studio. Each has a name, an id and settings of its own, and is added, replaced, saved and
// exported like any other layer. What it was separated from is no part of it: neither its name nor its files say so.
// The movements that the modules of the finished effects know are choices inside a material, not further entries of a list.
import {SCHEMA,validateProject} from '../core/runtime.js';
import {BEAMS,BEAM_FORMS,BEAM_KNOBS,BEAM_SIDES,BLADES,BLADE_FORMS,BLADE_KNOBS,BLADE_PATHS,DRIFTS,DRIFT_FORMS,DRIFT_KNOBS,ICES,ICE_FORMS,ICE_KNOBS,LIGHTS,LIGHT_FORMS,LIGHT_KNOBS,LIQUIDS,LOOTS,LOOT_FORMS,LOOT_KNOBS,GLYPHS,GLYPH_FORMS,GLYPH_KNOBS,TINTS,VOLTS,VOLT_FORMS,VOLT_KNOBS,WATER_FORMS,WATER_KNOBS,BLOWS,BLOW_FORMS,BLOW_KNOBS,DUSTS,DUST_PATHS,DUST_SIDES,FUMES,FUME_FORMS,FUME_KNOBS,FUME_PATHS,BURNS,BURN_FORMS,BURN_KNOBS,BURN_PATHS,BURN_SIDES,ROCKS,ROCK_FORMS,ROCK_KNOBS,ROCK_PATHS,ROCK_SIDES,BILLOWS,BILLOW_KNOBS,BILLOW_PATHS,BILLOW_SIDES,FIREWORKS,FIREWORK_FORMS,FIREWORK_KNOBS,TARS,TAR_FORMS,TAR_KNOBS,tarReach,FLUNG_FORMS,flungReach,scorchReach,unlit,beamReach,bladeReach,blowReach,burnReach,dustReach,fumeReach,rockReach,billowReach,fireworkReach} from './assembly/generated/kit.js';
import {RARE,REACH} from './assembly/generated/reach.js';
import {GROUPS,KNOBS,LOOP,LOOP_FRAMES,boardOf,framesOf,kitMaterials,motionsOf,roomOf,seamless,usualSize} from './assembly/material.js';
import {kitMaterialSource} from './material-parts/remakes.js';

export {LOOP,seamless};
const FPS=30,EDGE=512;
/** Those that several finished effects are drawn with: the common set. Why each is in it is written down in docs/SHARED-MATERIALS.md. */
export const SHARED_SET=['fire.grain','fire.torn','flame.grain','flame.clean','spark.streak','spark.ember','smoke.grain','smoke.curl','stone.facet','stone.chip','earth.crumb','glint.cross','glint.star','glint.mote','glint.broad','glint.needle',
  'water.drop','water.ring','water.crown','water.stem','water.foam','water.bubble','volt.bolt','volt.arc','volt.wrap',
  'ice.shard','ice.splinter','ice.spike','ice.flake','ice.crack','ice.frost',
  'drift.petal','drift.leaf','drift.feather','drift.snow',
  'loot.coin','loot.gem','loot.heart',
  'glyph.rune','glyph.star','glyph.ring',
  'beam.shaft','beam.hoop',
  'blade.cut','blade.echo','blade.sliver',
  'blow.spark','light.gash',
  'dust.roll',
  'fume.cloud','fume.band',
  'burn.fork','burn.layer','burn.puff','burn.log','burn.ember',
  'rock.hewn','rock.pebble',
  'blow.warmth','firework.comet',
  'billow.hewn',
  'floor.scorch',
  'burn.cloud',
  'tar.drop'];
export const SHARED_FAMILIES=[
  {id:'blast',label:'폭발',materials:['fire.grain','fire.torn','burn.fork','burn.puff','floor.scorch','burn.cloud']},{id:'flame',label:'불꽃',materials:['flame.grain','flame.clean','spark.streak','spark.ember','burn.layer','burn.log','burn.ember','firework.comet']},
  {id:'smoke',label:'연기',materials:['smoke.grain','smoke.curl','fume.cloud','fume.band']},{id:'debris',label:'파편',materials:['stone.facet','stone.chip','earth.crumb','rock.hewn','rock.pebble']},
  {id:'light',label:'반짝임',materials:['glint.cross','glint.star','glint.mote','glint.broad','glint.needle']},
  {id:'water',label:'물',materials:['water.drop','water.ring','water.crown','water.stem','water.foam','water.bubble','tar.drop']},
  {id:'volt',label:'전기',materials:['volt.bolt','volt.arc','volt.wrap']},
  {id:'ice',label:'얼음',materials:['ice.shard','ice.splinter','ice.spike','ice.flake','ice.crack','ice.frost']},
  {id:'drift',label:'흩날림',materials:['drift.petal','drift.leaf','drift.feather','drift.snow']},
  {id:'loot',label:'획득물',materials:['loot.coin','loot.gem','loot.heart']},
  {id:'glyph',label:'문양',materials:['glyph.rune','glyph.star','glyph.ring']},
  {id:'beam',label:'빛기둥',materials:['beam.shaft','beam.hoop']},
  {id:'blade',label:'베기',materials:['blade.cut','blade.echo','blade.sliver']},
  {id:'blow',label:'타격',materials:['blow.spark','light.gash','blow.warmth']},
  {id:'dust',label:'먼지',materials:['dust.roll','billow.hewn']}];

const number=(key,label,min,max,step,value,rest={})=>({key,label,type:'number',min,max,step,default:value,...rest});
const knob=(key,label,value)=>number(key,label,KNOBS[key].min,KNOBS[key].max,KNOBS[key].step,value??KNOBS[key].value,{hint:KNOBS[key].hint});
// What a family of materials is painted with and asks for: its colours, what its size is the size of, and settings that only it has.
const FAMILIES={
  light:{colours:LIGHTS,tint:'빛색',size:'반짝임 크기',forms:LIGHT_FORMS,knobs:LIGHT_KNOBS},
  water:{colours:LIQUIDS,tint:'물색',size:'물의 굵기',forms:WATER_FORMS,knobs:WATER_KNOBS},
  volt:{colours:VOLTS,tint:'전류색',size:'전류의 굵기',forms:VOLT_FORMS,knobs:VOLT_KNOBS},
  ice:{colours:ICES,tint:'얼음색',size:'얼음 크기',forms:ICE_FORMS,knobs:ICE_KNOBS},
  // a leaf, a petal, a feather and snow are not of one colour: one that nobody chose stays with the material
  drift:{colours:DRIFTS,tint:'색',size:'조각 크기',forms:DRIFT_FORMS,knobs:DRIFT_KNOBS,ownTint:true},
  loot:{colours:LOOTS,tint:'색',size:'크기',forms:LOOT_FORMS,knobs:LOOT_KNOBS,ownTint:true},
  glyph:{colours:GLYPHS,tint:'문양색',size:'획의 굵기와 글자 크기',forms:GLYPH_FORMS,knobs:GLYPH_KNOBS},
  // one that is long: its picture is as large as its settings say, and nothing has to be measured
  beam:{colours:BEAMS,tint:'빛색',size:'굵기',forms:BEAM_FORMS,knobs:BEAM_KNOBS,sides:BEAM_SIDES,reach:beamReach},
  blade:{colours:BLADES,tint:'날빛',size:'굵기',forms:BLADE_FORMS,knobs:BLADE_KNOBS,paths:BLADE_PATHS,reach:bladeReach},
  blow:{colours:BLOWS,tint:'불티색',tints:{'blow.warmth':'온기색'},size:'불티 굵기',sizes:{'blow.warmth':'번지는 크기'},
    // what has no rim gets no dark line round it
    without:{'blow.warmth':['edge']},forms:BLOW_FORMS,knobs:BLOW_KNOBS,reach:blowReach},
  dust:{colours:DUSTS,tint:'흙빛',size:'덩이 굵기',forms:{},knobs:{},sides:DUST_SIDES,paths:DUST_PATHS,reach:dustReach,
    // only some of its movements have a direction or a far side
    asked:['side','path']},
  fume:{colours:FUMES,tint:'연기색',size:'덩이 굵기',forms:FUME_FORMS,knobs:FUME_KNOBS,paths:FUME_PATHS,reach:fumeReach,asked:['path']},
  burn:{colours:BURNS,tint:'불색',size:'덩어리 굵기',forms:BURN_FORMS,knobs:BURN_KNOBS,sides:BURN_SIDES,paths:BURN_PATHS,reach:burnReach,asked:['side','path']},
  rock:{colours:ROCKS,tint:'돌색',size:'돌 크기',forms:ROCK_FORMS,knobs:ROCK_KNOBS,sides:ROCK_SIDES,paths:ROCK_PATHS,reach:rockReach,asked:['side','path']},
  // it goes the ways of the dust and of the smoke, and asks for what they ask for
  billow:{colours:BILLOWS,tint:'구름색',size:'덩이 굵기',forms:{},knobs:BILLOW_KNOBS,sides:BILLOW_SIDES,paths:BILLOW_PATHS,reach:billowReach,asked:['side','path']},
  firework:{colours:FIREWORKS,tint:'불꽃색',size:'줄기 굵기',forms:FIREWORK_FORMS,knobs:FIREWORK_KNOBS,reach:fireworkReach},
  // it has the colours of the water and one of its own: a blue that nobody chose for it is not carried over from the water
  tar:{colours:TARS,tint:'방울색',size:'방울 크기',forms:TAR_FORMS,knobs:TAR_KNOBS,reach:tarReach,ownTint:true}
};
// Two of the plain ones have another look, which the movements that do not throw anything are not asked for, and three a movement whose room follows from its settings.
const PLAIN={colours:TINTS,tint:'불색',size:'덩어리 굵기',forms:FLUNG_FORMS,knobs:{},reach:(...of)=>flungReach(...of)??scorchReach(...of),asked:['form'],dark:unlit};
const familyOf=group=>FAMILIES[group]??PLAIN;
// The settings that came later. A layer without one of them, as saved before, has the usual value and the same picture.
const laterOf=knobs=>Object.entries(knobs).map(([key,k])=>number(key,k.name,k.min,k.max,k.step,k.value,{hint:k.hint,optional:true,...(k.unit?{unit:k.unit}:{})}));
const formOf=(f,key='form')=>f?[{key,label:f.name,type:'select',values:Object.keys(f.values),labels:f.values,default:Object.keys(f.values)[0],optional:true}]:[];
const travels=['fire.ball','steel.hull'];
// The finished effects a material was only later put back into (tools/shared-materials/recompose.mjs), for who looks for it by their names. The ones it was taken from it says itself.
const FOUND=Object.fromEntries(Object.entries({'smoke.grain':'earth-stomp','smoke.curl':'dash-strike pistol-shots arrow-shot sword-combo','stone.chip':'earth-stomp','earth.crumb':'earth-stomp meteor-call explosions/barrel-explosion explosions/big-explosion explosions/grenade explosions/nuke explosions/small-explosion explosions/smoke-bomb fire/flame-pillar fire/meteor holy/smite impacts/heavy-landing lightning/lightning-strike lightning/thunderclap melee/hammer-smash melee/heavy-cleave melee/spear-sweep nature/boulder nature/earth-spike nature/quake nature/root-snare nature/thorns projectiles/homing-missile spawn/summon-rise status/petrified spawn/dissolve-burn',
  'stone.facet':'meteor-call dash-strike pistol-shots arrow-shot sword-combo holy-smite lightning-call arcane/arcane-missiles','fire.torn':'meteor-call pistol-shots','flame.clean':'meteor-call sword-combo',
  'spark.streak':'dash-strike pistol-shots arrow-shot sword-combo arcane/mana-burst explosions/barrel-explosion explosions/big-explosion explosions/dirt-explosion explosions/firework-burst explosions/firework-rocket explosions/grenade explosions/nuke explosions/small-explosion explosions/smoke-bomb fire/fire-ring fire/flame-pillar fire/meteor holy/smite ice/ice-shatter impacts/shield-block lightning/chain-lightning lightning/charge-up lightning/lightning-strike lightning/thunderclap melee/hammer-smash melee/heavy-cleave melee/spear-sweep nature/boulder nature/earth-spike nature/quake projectiles/cannonball projectiles/flare projectiles/homing-missile projectiles/muzzle-pistol projectiles/muzzle-shotgun scifi/emp-blast scifi/jetpack scifi/warp-in spawn/dissolve-burn spawn/spawn-portal spawn/summon-rise lightning/tesla-coil lightning/spark-arc lightning/ball-lightning','light.gash':'dash-strike pistol-shots arrow-shot sword-combo','floor.crack':'meteor-call sword-combo holy-smite lightning-call',
  'glint.star':'melee/hammer-smash nature/boulder melee/heavy-cleave melee/spear-sweep nature/earth-spike nature/thorns nature/root-snare holy/smite projectiles/flare spawn/spawn-portal arcane/arcane-orb arcane/mana-burst arcane/spell-charge explosions/firework-burst explosions/firework-rocket scifi/warp-in weather/fireflies weather/shooting-stars nature/spore-burst water/wave-crash status/petrified ice/freeze lightning/lightning-strike lightning/thunderclap impacts/shield-block ice/frost-nova lightning/chain-lightning lightning/charge-up spawn/shatter-death ice/ice-shatter explosions/plasma-explosion scifi/emp-blast scifi/teleporter-pad ice/ice-spikes','glint.mote':'arcane/arcane-orb arcane/mana-burst arcane/spell-charge scifi/warp-in projectiles/magic-missile weather/fireflies weather/shooting-stars nature/spore-burst holy/smite melee/hammer-smash status/petrified lightning/lightning-strike explosions/grenade melee/spear-sweep lightning/charge-up nature/root-snare explosions/plasma-explosion scifi/emp-blast scifi/teleporter-pad nature/thorns spawn/spawn-portal melee/heavy-cleave ice/freeze lightning/thunderclap ice/frost-nova lightning/chain-lightning fire/fire-ring ice/ice-spikes','glint.broad':'arcane/mana-burst explosions/firework-burst explosions/firework-rocket explosions/smoke-bomb fire/meteor ice/freeze lightning/thunderclap explosions/grenade ice/frost-nova lightning/charge-up explosions/big-explosion projectiles/flare ice/ice-shatter explosions/barrel-explosion explosions/plasma-explosion spawn/spawn-portal','drift.leaf':'nature/thorns nature/root-snare','beam.shaft':'holy/smite scifi/tractor-beam holy/heal-aoe scifi/warp-in','beam.hoop':'scifi/tractor-beam','glint.needle':'impacts/ground-slam projectiles/magic-missile',
  'floor.scorch':'explosions/barrel-explosion explosions/big-explosion explosions/grenade explosions/small-explosion fire/meteor lightning/chain-lightning lightning/lightning-strike lightning/tesla-coil lightning/thunderclap projectiles/homing-missile',
  'dust.roll':'explosions/grenade explosions/barrel-explosion explosions/big-explosion explosions/nuke projectiles/homing-missile fire/flame-pillar fire/meteor explosions/firework-burst explosions/firework-rocket scifi/warp-in',
  'burn.puff':'explosions/barrel-explosion explosions/big-explosion explosions/nuke critters/flying-skull critters/wisp spawn/dissolve-burn',
  'fume.cloud':'fire/fire-breath fire/fire-tornado fire/flamethrower fire/flame-pillar fire/meteor',
  'water.drop':'water/bubbles water/water-jet water/wave-crash','water.bubble':'water/bubbles','water.ring':'water/wave-crash','drift.snow':'water/wave-crash spawn/dissolve-burn ice/freeze ice/frost-nova explosions/big-explosion ice/ice-shatter explosions/plasma-explosion ice/ice-spikes',
  'rock.pebble':'ice/ice-shatter ice/ice-spikes spawn/spawn-portal spawn/summon-rise status/petrified explosions/big-explosion',
  'burn.ember':'holy/smite spawn/dissolve-burn melee/heavy-cleave projectiles/muzzle-pistol lightning/lightning-strike projectiles/muzzle-shotgun projectiles/cannonball nature/quake explosions/nuke',
  'ice.splinter':'status/petrified explosions/grenade',
  'rock.hewn':'impacts/crit-hit'
}).map(([id,list])=>[id,list.split(' ').map(name=>name.includes('/')?name:'moves/'+name)]));
export const kitEffectId=id=>'kit-'+id.replace('.','-');
export const kitEffects=[...kitMaterials.values()].map(({id,name,note,group,from=[],tint='fire',begins=LOOP})=>{
  const also=FOUND[id]??[],motions=motionsOf(id),family=familyOf(group),{colours,knobs}=family,later=laterOf(knobs);
  return Object.freeze({
    id:kitEffectId(id),label:name,description:note,category:'kit-materials',implementationStatus:'kit-material',
    suggestedPhase:travels.includes(id)?'travel':'impact',minDuration:1/FPS,durationLimit:8.5,
    kit:Object.freeze({id,group,groupLabel:GROUPS[group],shared:SHARED_SET.includes(id),from:[...from,...also],also,motions}),
    // what the editors ask for: see visibleOptions and setOption in material-options.js
    visible:options=>kitOptions(byId.get(kitEffectId(id)),options),apply:setKitOption,
    options:[
      {key:'motion',label:'움직임',type:'select',values:motions.map(m=>m.id),labels:Object.fromEntries(motions.map(m=>[m.id,m.name])),default:begins},
      {key:'tint',label:family.tints?.[id]??family.tint,type:'select',values:Object.keys(colours),labels:Object.fromEntries(Object.entries(colours).map(([k,t])=>[k,t.name])),default:tint},...formOf(family.forms[id]),...formOf(family.sides?.[id],'side'),...formOf(family.paths?.[id],'path'),
      number('studioScale','전체 크기 (배)',.5,2,.05,1),
      knob('size',family.sizes?.[id]??family.size,usualSize(id)),knob('spread','퍼짐'),knob('amount','양'),knob('life','머무는 길이'),...(family===PLAIN?[knob('warm','불빛 물듦')]:later.filter(o=>!family.without?.[id]?.includes(o.key)&&(knobs[o.key].always||motions.some(m=>m.knobs.includes(o.key))))),
      number('opacity','불투명도',0,1,.05,1),number('seed','재료 시드',0,999999,1,1,{integer:true})
    ]
  });
});
const byId=new Map(kitEffects.map(e=>[e.id,e]));
export const kitEffect=id=>byId.get(id);

const motionOf=(effect,options)=>effect.kit.motions.find(m=>m.id===options.motion)??effect.kit.motions[0];
export const kitMotion=cue=>motionOf(kitEffect(cue.effect),cue.options);
/** The settings that do something with the movement of a layer. The others keep their value and are not offered. */
export function kitOptions(effect,options){
  const {id,knobs}=motionOf(effect,options),{knobs:own,asked=[],dark}=familyOf(effect.kit.group);
  return effect.options.filter(o=>o.key==='tint'&&dark?.(id,options?.form)?false:asked.includes(o.key)?knobs.includes(o.key):!Object.hasOwn(KNOBS,o.key)&&(own[o.key]?.always??!Object.hasOwn(own,o.key))||knobs.includes(o.key));
}
const seconds=frames=>Math.floor(frames/FPS*1e4+1e-6)/1e4;
/** How long a movement lasts by itself, in seconds. The seamless one: one round. */
export const kitLength=options=>options.motion===LOOP?seconds(LOOP_FRAMES):seconds(framesOf(options.motion,options.life));

export function kitCue(effect,id=effect.id+'-1'){
  const travel=effect.suggestedPhase==='travel',options=Object.fromEntries(effect.options.map(o=>[o.key,o.default]));
  return {id,effect:effect.id,phase:effect.suggestedPhase,trigger:travel?'shot':'contact',attachment:travel?'follow':'snapshot',
    delay:0,duration:kitLength(options),offsetX:0,offsetY:0,enabled:true,options};
}
/** Changes one setting of a layer. Its time follows as long as it is the length of its movement. Any other time was chosen by somebody and stays. */
export function setKitOption(cue,key,value){
  const before=kitLength(cue.options),whole=cue.duration===before;
  cue.options[key]=value;
  const after=kitLength(cue.options);
  if(cue.cycle===before)cue.cycle=after;
  if(whole)cue.duration=after;
  return cue;
}
/** The settings of one material on another: what both have stays, also the movement if the other one can move that way. */
export function carryKit(options,effect,before){
  const next=Object.fromEntries(effect.options.map(o=>[o.key,o.default]));
  const usual=key=>before.options.find(o=>o.key===key)?.default;
  for(const o of effect.options){
    // the size of a crumb means something else than that of a cloud, and a colour nobody chose is no colour for a leaf
    const from=options[o.key];if(o.key==='tint'&&familyOf(effect.kit.group).ownTint&&from===usual('tint'))continue;
    if(from===undefined||o.type==='select'&&!o.values.includes(from)||o.key==='size'&&usual('size')!==o.default)continue;
    next[o.key]=from;
  }
  return next;
}

// ---- room for every seed
// Of 58 movements some seeds throw a piece past the room that is left free round the others, and a few go too far once their spread is widened.
// A layer that is added from now on has room for these too, and says so with `margin`, as the smoke of the cannon does: see
// material-parts/margin.js. One without it was saved before. Its size, its place and its sheet are part of what was saved, so nothing but a
// person who asks for it gives it the word.
//
// What is thrown up higher also flies longer, so with a wide spread a few of them go further than the spread itself says. Those were measured
// at one and a half times the usual spread and at twice of it, and between them the way is straight.
// A dark rim is one cell more all round, and that alone can be too much for a movement that has just enough room.
// A few movements throw a piece further still with a few seeds in a thousand. Works were saved with 'full' before that was known, so theirs is
// another word, 'wide', and RARE has how far the furthest of 2,000 seeds go.
function farOf(material,motion,wide=1,edge=0,margin='full'){
  if(margin==='wide'&&RARE[material+' '+motion])return RARE[material+' '+motion];
  const row=REACH[material+' '+motion],far=row[7]??(edge>0?row.slice(0,4):undefined),ends=row[8];if(!far||!ends||wide<=1)return far;
  const [half,full]=ends,[from,to,at]=wide<1.5?[far,half,wide*2-2]:[half,full,wide*2-3];
  return far.map((side,i)=>Math[i<2?'min':'max'](side,(from[i]+(to[i]-from[i])*at)/wide));
}
const strayed=new Set(Object.keys(REACH).filter(key=>REACH[key][7]).map(key=>key.split(' ')[0])),rare=new Set(Object.keys(RARE).map(key=>key.split(' ')[0]));
/** What a new layer of a material begins with. It stays when the movement is changed, for that may be one of those. */
export const kitMargin=id=>rare.has(byId.get(id)?.kit.id)?'wide':strayed.has(byId.get(id)?.kit.id)?'full':undefined;
/** The words that a layer of a material can have: its own, and that of a layer saved before the furthest seeds were known. */
export const kitMargins=id=>[rare,strayed].flatMap((marked,i)=>marked.has(byId.get(id)?.kit.id)?[['wide','full'][i]]:[]);
/** Whether the word makes a difference to the movement that a layer has now. */
export const kitStrays=cue=>!!kitMargin(cue.effect)&&!!farOf(kitEffect(cue.effect).kit.id,cue.options.motion,1,cue.options.edge,kitMargin(cue.effect));
/** Whether a sheet that cannot hold all of a layer is a question before it is made: for a layer with that room, and for the materials that came after the question, of which no layer was saved before. */
export const kitRoomy=cue=>byId.has(cue.effect)&&(!!cue.options.margin||['glyph','beam','blade','blow','dust','fume','burn','rock','firework','billow','tar'].includes(byId.get(cue.effect).kit.group));

// ---- the canvas: as large as the picture gets, measured for each movement, with room for what other seeds and settings do
function canvasOf(options,material){
  const {motion,studioScale:zoom,size,spread,life,turn=0,tilt=0,edge=0,margin}=options,board=boardOf(material,motion),room=roomOf(motion);
  const own=familyOf(kitMaterials.get(material).group).reach?.(material,motion,options),bulk=Math.max(1,size/usualSize(material)),reach=motion===LOOP?1:Math.max(1,spread);
  const grow=reach*(motion===LOOP?1:Math.max(1,life))*bulk,box=REACH[material+' '+motion],wider=motion===LOOP?bulk:reach,far=margin&&farOf(material,motion,wider,edge,margin);
  // never larger than the board it is drawn on: beyond that there is nothing
  const pixels=(ranges,whole)=>ranges.map(range=>range.map((v,i)=>(whole?i?Math.ceil:Math.floor:Number)(v/2*zoom)));
  const sides=([l,t,r,b],free,whole=true)=>{
    if(own){const more=edge>0&&free?1:0;return pixels([[own[0]-more,own[2]+more],[own[1]-more,own[3]+more]],whole);}
    // the room was measured of crumbs, and a large grain of sand of the same size is that much higher
    if(options.form==='grit')t-=Math.round(size);
    // one that is turned takes the room of every direction
    if(turn){const all=Math.hypot(Math.max(-l,r),Math.max(-t,b));[l,t,r,b]=[-all,-all,all,all];}
    // a ring on the floor is measured at three tenths of its width. One that is raised gets as much higher, up to a full circle.
    if(tilt){const more=Math.max(-l,r)*.7*tilt;t-=more;b+=more;}
    const [L,T,R,B]=[l,t,r,b].map((side,i)=>side*grow+(i<2?-1:1)*(free[i]??free));
    return pixels([[Math.max(-board.x,L),Math.min(board.w-board.x,R)],[Math.max(-board.y,T),Math.min(board.h-board.y,B)]],whole);
  };
  // Where the furthest seeds go past the room of before, there is as much left free after them. On the other sides they only have to fit in: with
  // a larger size they too can go past a room that stays the same, by a cell or two more than the size says, for pieces are drawn in whole cells.
  const usual=box[7]??box,rim=edge>0?2:0,frees=far&&far.map((side,i)=>rim+(turn||Math.abs(usual[i]-box[i])>room||Math.abs(side)>Math.abs(usual[i])?room:grow>1?4:0));
  const outer=(a,b)=>a.map(([from,to],i)=>[Math.min(from,b[i][0]),Math.max(to,b[i][1])]);
  const wide=far&&outer(sides(box,room+rim),sides(far,frees)),bare=far&&sides(far,0),known=sides(farOf(material,motion,wider,edge,'wide')??box,0,false);let cropped=false,lost=0;
  const [width,height]=sides(box,room).map(([a,z],i)=>{
    let full=z-a;full+=full%2;
    // too large for a picture of the Studio: the place it hangs by stays in it, and each side loses its share
    if(full>EDGE){cropped=true;const start=Math.round(a*EDGE/full);lost=Math.max(lost,start-known[i][0],known[i][1]-start-EDGE);return {length:EDGE,shift:-(start+EDGE/2)};}
    // what the furthest seeds need is added to this, as much of it as a picture of the Studio can take
    if(far){
      const before=a-wide[i][0],after=Math.max(0,wide[i][1]-a-full),all=full+before+after;
      if(all<=EDGE){full=all+all%2;a-=before;}
      else{
        // with what the furthest seeds reach in its middle. Two pixels too few are the last of what fades there, and not worth a warning. That is
        // known of the usual settings alone: with more of anything fewer seeds were measured.
        const [from,to]=bare[i];cropped=to-from>EDGE+(grow>1?0:2)||cropped;
        // One whose furthest seeds are known gives up the room of before for them, which was left empty at its far side.
        const mid=Math.round((from+to-EDGE)/2);a=Math.min(a,margin==='wide'&&RARE[material+' '+motion]?mid:Math.max(a+full-EDGE,mid));full=EDGE;
      }
    }
    lost=Math.max(lost,a-known[i][0],known[i][1]-a-full);
    return {length:Math.max(16,full),shift:-(a+full/2)};
  });
  return {width:width.length,height:height.length,x:width.shift||0,y:height.shift||0,origin:[board.x/2,board.y/2],cropped,lost};
}
/** Whether something of a layer may lie outside of the largest picture there is, 512 pixels wide and high. This is an estimate that leaves
 *  room for other seeds: the picture of one seed can still be whole. */
export const kitCropped=cue=>canvasOf(cue.options,kitEffect(cue.effect).kit.id).cropped;
/** How many pixels of the furthest seed that was measured lie outside of the picture of a layer. */
export const kitLost=cue=>canvasOf(cue.options,kitEffect(cue.effect).kit.id).lost;

export function kitProject(cue){
  const effect=kitEffect(cue.effect),{id}=effect.kit,o=cue.options,motion=motionOf(effect,o),length=kitLength(o);
  const {width,height,x,y,origin}=canvasOf(o,id),{seed,size,spread,amount,life,warm,tint}=o;
  const added=Object.fromEntries(effect.options.filter(x=>x.optional&&Object.hasOwn(o,x.key)&&o[x.key]!==x.default).map(x=>[x.key,o[x.key]]));
  return validateProject({
    schema:SCHEMA,id:effect.id,name:effect.label+(o.motion===LOOP?'':' · '+motion.name),width,height,duration:cue.duration,fps:FPS,seed,preserveSeed:true,loop:false,
    // `upstream` is where the drawings of double density find their settings
    params:{upstream:{seed,material:id,motion:o.motion,tint,size,spread,amount,life,warm,...added},intensity:1,scale:o.studioScale,angle:0},
    layers:{upstream:{opacity:o.opacity,...(x||y?{x,y}:{})}},
    source:kitMaterialSource({name:effect.label,duration:length,origin}),
    provenance:{kitMaterial:id,motion:o.motion,sourceClock:'30 frames a second from the first frame of the movement',license:'MIT',...(x||y?{renderOffset:{x,y}}:{})}
  });
}
/** The fullest frame of the movement of a layer. */
export const kitPoster=cue=>REACH[kitEffect(cue.effect).kit.id+' '+cue.options.motion][6];
/** A moment that shows what a layer is: its fullest frame, or the middle of what is left of it. */
export function kitFocusTime(cue,period=cue.duration){
  const at=(kitPoster(cue)+.5)/FPS;
  return (at<cue.duration?at:cue.duration*.4)*(period/cue.duration);
}
