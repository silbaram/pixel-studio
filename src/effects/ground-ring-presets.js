import {materialById,materialDefaults} from './material-options.js';
import {REDRAWN} from './basic-materials/edition.js';

// The comparison tool and reversible conversion use the source ID.
// The renderer uses the preset data without running the source simulation.
const definitions=[
  {
    id:'blast-v1',name:'대폭발',reference:'explosions/big-explosion#wave',
    first:1,frames:17,life:.6,reach:132,width:6,color:'#ff8a2a',
    ramp:['#4a3f69','#6f6296','#ff8a2a','#fff3a6'],
    fadeAt:0,fadeEnd:1.15,fadeLength:1,warm:true
  },
  {
    id:'frost-v1',name:'서리 폭발',reference:'ice/frost-nova#ring',
    first:13,frames:23,delay:.42,life:.77,spread:.62,start:2,reach:106,width:10,color:'#a6ecff',
    ramp:['#62c8f4','#a6ecff','#dcfbff','#ffffff'],y:0,
    taper:.7,minWidth:2,flash:.1,fadeAt:.75,glow:.55,halo:22
  },
  {
    id:'slam-v1',name:'지면 강타',reference:'impacts/ground-slam#ring',
    first:1,frames:19,delay:.015,life:.7,spread:.6,start:8,reach:105,width:4,color:'#ffc764',
    ramp:['#e8893a','#ffc764','#fff0b4','#ffffff'],
    changeAt:.35,lateRamp:['#4a3f69','#6f6296','#ffc764','#fff0b4'],
    taper:.8,flash:.075,fadeAt:.55,fadeEnd:.9,initialAlpha:1.1
  },
  {
    id:'shadow-v1',name:'암흑 폭발',reference:'shadow/dark-explosion#floor-ring',
    first:18,frames:12,life:.46,releaseTick:62,start:16,reach:89,altitude:54,outer:104,
    width:3,color:'#9d5cec',ramp:['#461a84','#6f2cc0','#9d5cec','#cfa6ff'],
    fadeAt:1/3,glow:.4,halo:16
  }
];

// The ring that a blow sends over the floor, as the confirmed drawings have it. Twenty-one of them draw it with the band and the sum of this
// material: from the blow to its reach along 1-(1-k)³, thinner and weaker in a straight line. It is a set of values like the four above, but
// it was taken from a drawing and not from a separate part, so there is nothing to convert or to restore. `steady` goes with the time of the
// layer, `plain` leaves the band as it was drawn, and `floor` are how many of its tones are the stone of the floor and stay with it when
// another colour is picked. `from` are the finished effects that have it in them, first those with these very colours.
const taken=[
  {
    id:'floor-v1',name:'바닥 충격',model:'explosions/small-explosion',
    note:'내려치거나 터진 자리에서 바닥을 따라 곧게 퍼지는 띠입니다. 앞끝이 밝고 안쪽은 바닥의 돌 빛으로 어두워집니다.',
    from:['explosions/small-explosion','explosions/barrel-explosion','explosions/grenade','fire/flame-pillar','fire/meteor','projectiles/homing-missile','melee/heavy-cleave',
      'melee/hammer-smash','nature/boulder','impacts/heavy-landing','explosions/dirt-explosion','explosions/plasma-explosion','fire/fire-ring','holy/smite','ice/frost-nova','scifi/emp-blast','spawn/spawn-portal',
      'explosions/big-explosion','explosions/nuke','lightning/thunderclap','scifi/warp-in'],
    first:0,frames:15,life:.5,reach:80,width:4,color:'#ff8a2a',ramp:['#4a3f69','#6f6296','#ff8a2a','#fff3a6'],
    fadeAt:0,fadeEnd:1.15,fadeLength:1,flash:0,steady:true,plain:true,floor:2
  }
];
const settled=list=>Object.freeze(list.map(d=>Object.freeze({
  ...d,ramp:Object.freeze(d.ramp),lateRamp:d.lateRamp&&Object.freeze(d.lateRamp),...d.from&&{from:Object.freeze(d.from)}
})));
/** The rings that were converted from a separate part, each with its reference. */
export const ringPresets=settled(definitions);
/** Those that were taken from the confirmed drawings. */
export const floorRings=settled(taken);
const every=[...ringPresets,...floorRings];
export const ringPreset=id=>every.find(d=>d.id===id);
// Opt in only after comparing both planes, both sides and actor occlusion.
// The shadow profile differs at the tips, so keep its source independent.
export const verifiedRings=Object.freeze(ringPresets.filter(d=>['blast-v1','frost-v1','slam-v1'].includes(d.id)));
export const conversionFor=partId=>verifiedRings.find(d=>d.reference===partId);

// Copy settings into the cue. Placement, event binding, visibility, the
// selected half and the prior work's extra timing controls belong to the layer.
export function applyRingPreset(cue,id){
  const preset=ringPreset(id);
  if(cue.effect!=='part-ring'||!preset)throw Error('지면 고리 프리셋을 확인하세요.');
  const redrawn=cue.options.edition===REDRAWN;
  cue.options={style:cue.options.style,...(redrawn?{edition:REDRAWN}:{}),profile:preset.id,color:preset.color,
    radius:preset.reach,width:preset.width,aspect:16,count:1,ease:3,glow:preset.glow??0,opacity:1};
  materialDefaults(materialById(cue.effect),cue.options);
  // A layer that fills the flight is as long as that.
  if(cue.link!=='flight')cue.duration=preset.frames/30;
  return cue;
}
