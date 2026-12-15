import {materialById,usesPattern} from './stage-materials.js';

// Each sample uses a normal material style. Documents keep the actual
// values, so adjusting the samples later cannot change an existing layer.
const sets={
  'part-glow':[
    ['잔광',.72,'#ff973d',{radius:74,glow:1.8,fade:100,shimmer:0}],
    ['서리별',1.2,'#5cd9ff',{radius:78,glow:1.65,fade:25,shimmer:1.7}],
    ['달무리',1.6,'#c195ff',{radius:62,glow:1.2,fade:0,shimmer:.5}]
  ],
  'part-body':[
    ['숨쉬는 불씨',1.4,'#ff7521',{radius:19,pulse:.95,pulseSpeed:.6,motion:.4}],
    ['얼음 쐐기',1.2,'#3bcfff',{radius:18,pulse:.15,pulseSpeed:1.6,motion:.3}],
    ['회전별',1.2,'#d282ff',{radius:17,pulse:.65,pulseSpeed:1.3,motion:2.2}]
  ],
  'part-trail':[
    ['불꽃 꼬리',1.2,'#ff672d',{length:108,width:22,flow:1.4,bend:16}],
    ['혜성비',1.2,'#53dcff',{length:106,width:19,flow:1.7,bend:-32}],
    ['물결 리본',1.6,'#ce83ff',{length:112,width:27,flow:.7,bend:30}]
  ],
  'part-shards':[
    ['솟는 불티',.72,'#ff9231',{count:19,range:71,direction:90,spread:102}],
    ['얼음 부채',.65,'#73dbff',{count:14,range:66,direction:0,spread:72}],
    ['별빛 폭발',.95,'#f9da79',{count:32,range:58,direction:180,spread:360}]
  ],
  'part-smoke':[
    ['잿빛 기둥',1.65,'#b49588',{count:15,rise:50,lifetime:100,drift:12}],
    ['서리 안개',1.25,'#a5dfff',{count:19,rise:10,lifetime:75,drift:-22}],
    ['보랏빛 소용돌이',1.5,'#c28ade',{count:12,rise:28,lifetime:90,drift:0}]
  ]
};

export function materialPresets(id){
  const spec=materialById(id);
  if(!spec||!Object.hasOwn(sets,id))return [];
  return sets[id].map(([name,duration,color,patch],i)=>({
    name,effect:id,duration,options:{style:spec.options[0].values[i],color,...patch,opacity:1}
  }));
}

export function applyMaterialPreset(cue,preset){
  if(preset.effect!==cue.effect)throw Error('같은 종류의 기본 재료를 선택하세요.');
  const seed=cue.options.patternSeed;
  cue.options={...preset.options};
  if(seed!==undefined)cue.options.patternSeed=seed;
  cue.duration=preset.duration;
  return cue;
}

// Preserve the random arrangement when moving to a document with a
// different seed. Unsaved layers continue to follow their scene or group.
export function snapshotMaterial(cue,seed){
  const copy=structuredClone(cue);
  if(usesPattern(copy.effect))copy.options.patternSeed??=copy.group?.seed??seed;
  return copy;
}
