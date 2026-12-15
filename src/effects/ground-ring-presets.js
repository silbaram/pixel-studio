import {materialById,materialDefaults} from './material-options.js';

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

export const ringPresets=Object.freeze(definitions.map(d=>Object.freeze({
  ...d,ramp:Object.freeze(d.ramp),lateRamp:d.lateRamp&&Object.freeze(d.lateRamp)
})));
export const ringPreset=id=>ringPresets.find(d=>d.id===id);
// Opt in only after comparing both planes, both sides and actor occlusion.
// The shadow profile differs at the tips, so keep its source independent.
export const verifiedRings=Object.freeze(ringPresets.filter(d=>['blast-v1','frost-v1','slam-v1'].includes(d.id)));
export const conversionFor=partId=>verifiedRings.find(d=>d.reference===partId);

// Copy settings into the cue. Placement, event binding, visibility, the
// selected half and the prior work's extra timing controls belong to the layer.
export function applyRingPreset(cue,id){
  const preset=ringPreset(id);
  if(cue.effect!=='part-ring'||!preset)throw Error('지면 고리 프리셋을 확인하세요.');
  cue.options={style:cue.options.style,profile:preset.id,color:preset.color,
    radius:preset.reach,width:preset.width,aspect:16,count:1,ease:3,glow:preset.glow??0,opacity:1};
  materialDefaults(materialById(cue.effect),cue.options);
  cue.duration=preset.frames/30;
  return cue;
}
