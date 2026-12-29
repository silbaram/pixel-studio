import {materialById,materialDefaults,usesPattern} from './material-options.js';
import {REDRAWN} from './basic-materials/edition.js';

// Each sample uses a normal material style. Documents keep the actual
// values, so adjusting the samples later cannot change an existing layer.
const sets={
  'part-beam':[
    ['섬광선',.48,'#ff493d',{coreColor:'#fff6ad',length:204,count:1,startWidth:9,endWidth:2,
      wobble:0,glow:1.45,speed:2.4,ending:'즉시 꺼짐'}],
    ['서리 곡선',1.15,'#16b9ff',{coreColor:'#d6fcff',length:182,count:3,startWidth:11,endWidth:5,
      wobble:2,glow:.75,speed:.7,ending:'끝으로 수축'}],
    ['별빛 나선',1.4,'#b063ff',{coreColor:'#ffe3ff',length:192,count:2,startWidth:16,endWidth:9,
      wobble:3,glow:1.1,speed:1.2,ending:'서서히 사라짐'}]
  ],
  'part-glow':[
    ['잔광',.72,'#ff713d',{accentColor:'#ffdf73',radius:74,glow:1.8,fade:100,shimmer:0,coreSize:140,ending:'서서히 사라짐'}],
    ['서리별',1.2,'#38b4ff',{accentColor:'#baffff',radius:78,glow:1.65,fade:25,shimmer:1.7,coreSize:70,rays:8,pulse:25,ending:'중심으로 수축'}],
    ['달무리',1.6,'#9166ff',{accentColor:'#ff8ab9',radius:76,glow:1.35,fade:0,shimmer:.75,coreSize:105,pulse:30}]
  ],
  'part-body':[
    ['숨쉬는 불씨',1.4,'#f84b15',{accentColor:'#ffe281',radius:19,pulse:.95,pulseSpeed:.6,motion:.4,coreSize:65,glow:.95,ending:'서서히 사라짐'}],
    ['얼음 쐐기',1.2,'#239fff',{accentColor:'#8effff',radius:21,pulse:.15,pulseSpeed:1.6,motion:.3,coreSize:80,glow:.4}],
    ['회전별',1.2,'#9550e7',{accentColor:'#ffbae2',radius:19,pulse:.65,pulseSpeed:1.3,motion:1.6,satellites:3,glow:.85,ending:'중심으로 수축'}]
  ],
  'part-trail':[
    ['불꽃 꼬리',1.2,'#ff5418',{accentColor:'#ffea54',length:108,width:22,flow:1.4,bend:16,sway:5,density:130,glow:1.3,ending:'서서히 사라짐'}],
    ['혜성비',1.2,'#53dcff',{accentColor:'#eee2ff',length:106,width:19,flow:1.7,bend:-32,density:170,glow:.35}],
    ['물결 리본',1.6,'#954ff5',{accentColor:'#76edff',length:112,width:21,flow:.7,bend:24,density:150,sway:10,glow:.6,ending:'중심으로 수축'}]
  ],
  'part-shards':[
    ['솟는 불티',.72,'#ff7824',{accentColor:'#fff567',count:19,range:71,direction:90,spread:102,gravity:20,size:115,glow:1.3,ending:'서서히 사라짐'}],
    ['얼음 부채',.65,'#358fea',{accentColor:'#afffff',count:14,range:66,direction:0,spread:72,size:140,gravity:0,glow:.45}],
    ['별빛 폭발',.95,'#f29545',{accentColor:'#fff0a4',count:32,range:58,direction:180,spread:360,gravity:0,twist:110,glow:.95,ending:'중심으로 수축'}]
  ],
  'part-smoke':[
    ['잿빛 기둥',1.65,'#b49588',{accentColor:'#ffd395',count:15,rise:50,drift:12,startSize:10,spread:40,turbulence:6,ending:'서서히 사라짐'}],
    ['서리 안개',1.25,'#72aeff',{accentColor:'#a8fcff',count:19,rise:10,lifetime:75,drift:-22,startSize:9,glow:.55,turbulence:4}],
    ['보랏빛 소용돌이',1.5,'#aa6dff',{accentColor:'#ffa7db',count:12,rise:28,lifetime:90,startSize:7,turbulence:11,glow:1.25,ending:'중심으로 수축'}]
  ],
  'part-ring':[
    ['삼중 파문',1.2,'#409bff',{accentColor:'#a5ffff',radius:118,width:6,count:3,spacing:13,ease:2,aspect:28,glow:.75,ending:'서서히 사라짐'}],
    ['흡수 고리',1.05,'#a54bf2',{accentColor:'#ffbcdf',radius:108,width:10,count:2,spacing:24,ease:1.1,aspect:32,glow:1.1,expansion:'안쪽으로'}],
    ['되돌이 파동',1.45,'#ff7829',{accentColor:'#ffff89',radius:123,width:9,count:2,spacing:15,ease:1.6,aspect:24,glow:.9,expansion:'퍼졌다 모이기',ending:'중심으로 수축'}]
  ]
};

export function materialPresets(id){
  const spec=materialById(id);
  if(!spec||!Object.hasOwn(sets,id))return [];
  return sets[id].map(([name,duration,color,patch],i)=>{
    const style=spec.options[0].values[spec.material==='ring'?0:i];
    return {name,effect:id,duration,options:materialDefaults(spec,{style,color,...patch,opacity:1})};
  });
}

// Other colours for a preset, still under review. They are not in the list
// above, so nothing that counts or offers the presets includes them. Everything
// but the two colours is read from the original preset.
const drafts={
  // The smoke mixes orange into its two light tones. This accent takes it back
  // out, so the top is #c0b7b7 where the original has #f9ce93.
  'part-smoke':[{id:'ash-column-gray',base:'잿빛 기둥',name:'잿빛 기둥 · 회색 윗면',colors:{color:'#8a8083',accentColor:'#9eaad5'},
    hint:'‘잿빛 기둥’과 색만 다릅니다. 노란 윗면을 회색으로 바꿨고 모양, 움직임과 길이는 같습니다.'}]
};
export const draftPresets=id=>(Object.hasOwn(drafts,id)?drafts[id]:[]).map(({base,colors,...draft})=>{
  const original=materialPresets(id).find(p=>p.name===base);
  return {...original,...draft,base,options:{...original.options,...colors}};
});

export function applyMaterialPreset(cue,preset){
  if(preset.effect!==cue.effect)throw Error('같은 종류의 기본 재료를 선택하세요.');
  const {patternSeed:seed,style,edition}=cue.options;
  cue.options={...preset.options};
  // A preset is a set of values. Only a layer from before the versions keeps the drawing it was saved with.
  if(edition)cue.options.edition=REDRAWN;
  if(cue.effect==='part-ring')cue.options.style=style;
  if(seed!==undefined)cue.options.patternSeed=seed;
  // A layer that fills the flight is as long as that.
  if(cue.link!=='flight')cue.duration=preset.duration;
  return cue;
}

// Preserve the random arrangement when moving to a document with a
// different seed. Unsaved layers continue to follow their scene or group.
export function snapshotMaterial(cue,seed){
  const copy=structuredClone(cue);
  if(usesPattern(copy.effect))copy.options.patternSeed??=copy.group?.seed??seed;
  return copy;
}
