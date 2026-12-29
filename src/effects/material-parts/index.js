import {createFx,createFrame} from '../../../upstream/src/core/fx.js';
import * as strike from './generated/lightning-strike.js';
import * as blast from './generated/big-explosion.js';
import * as fire from './generated/fireball.js';
import * as ice from './generated/ice-lance.js';
import * as hit from './generated/hit-spark.js';
import {expanded,revision} from './generated/expanded.js';
import {passList} from './generated/passes.js';

const modules=new Map([strike,blast,fire,ice,hit].map(m=>[m.source.id,m]));
// The same helper has different meanings in different effects.
const descriptions={
  'fire/campfire#lick':['솟는 불꽃','body'],
  'fire/campfire#flame-tongue':['일렁이는 불꽃','body'],
  'fire/campfire#pixels':['불티 섬광','light'],
  'holy/heal#heart':['치유 하트','shape'],
  'water/waterfall#sheet':['쏟아지는 물줄기','body'],
  'water/waterfall#pool':['폭포 아래 물웅덩이','shape'],
  'water/fountain#pool':['물웅덩이','light'],
  'water/waterfall#mist':['물안개','smoke'],
  'arcane/portal#paint':['차원문 내부','body'],
  'nature/boulder#surface':['지면','shape']
};
for(const {meta,create,splits,source:{id,title,mode,sha256}} of expanded){
  if(modules.has(id)||!passList[id]?.length)throw Error('Invalid material source '+id);
  const note=passList[id][0].key.startsWith('plane-')?'색상과 투명도, 가산 발광을 각각 선택합니다. 원본 화면의 좌표와 그리기 순서를 유지합니다.':
    mode==='chain'?'하위 효과의 원본 시점과 이동을 유지합니다. 같은 종류의 반복 동작은 함께 표시합니다.':
    '원본의 계산을 유지하고 같은 그리기 함수 또는 입자 종류의 출력을 묶어 표시합니다.';
  const parts=passList[id].map(p=>{
    const info=descriptions[id+'#'+p.key];
    return info?{...p,label:info[0],role:info[1]}:p;
  });
  modules.set(id,{meta,create,splits,parts,source:{id,title,mode,sha256,note,commit:revision}});
}
export const materialSources=Array.from(modules.values(),m=>({...m.source,meta:m.meta,parts:m.parts}));

function getModule(id){
  const mod=modules.get(id);
  if(!mod)throw RangeError('Unknown material source: '+id);
  return mod;
}

// These take longer to draw than a frame is shown, and are drawn with the operations of
// quick-painter.js. The picture is the same to the last bit.
const quick=new Set(['explosions/nuke']);

export function materialFrame(id,{size,origin}=getModule(id).meta){
  return createFrame(...size,-origin[0],-origin[1]);
}

// One simulation per instance. Selection only changes what draw emits. The
// caller can draw back/front separately, including around another effect.
export function createParts(id,options={},keys){
  const mod=getModule(id);
  const all=new Set(mod.parts.map(p=>p.key));
  let enabled,particles;
  function selection(next){
    if(next!==undefined&&!Array.isArray(next))throw TypeError('Expected an array of part keys');
    const set=new Set(next??all);
    for(const key of set)if(!all.has(key))throw RangeError('Unknown part in '+id+': '+key);
    return set;
  }
  // A ground fire emits particles behind the column and a source of light
  // in front of it. Ordinary callers enable both with one selection.
  function select(next,particleKeys){
    const chosen=selection(next);
    particles=particleKeys===undefined?chosen:selection(particleKeys);
    enabled=chosen;
  }
  select(keys);
  const show=(key,particle=false)=>{
    if(key===undefined)throw Error('Unclassified particle in '+id);
    // A variant can emit a kind absent from the default cycle.
    const set=particle?particles:enabled;
    return set.has(key)||(!all.has(key)&&set.size===all.size);
  };
  const fx=createFx(mod,{...options,show,quick:quick.has(id)});
  fx.select=select;
  Object.defineProperty(fx,'selected',{get:()=>[...enabled]});
  return fx;
}

// Use the smaller renderer when possible. A shared part still needs a private
// copy of its parent's state to reproduce its seed, physics and timing.
export function createPart(id,key,options={}){
  const mod=getModule(id);
  const single=mod.single?.(key);
  return single?createFx(single,options):createParts(id,options,[key]);
}

// Several layers of one source that share its seed, palette and clock, from one
// run of it. `draw` fills the buffers of `layers` and says whether that worked.
// See `split` in passes.js. Not every source can: `splits` tells which may try.
export const splits=id=>!!getModule(id).splits;
export function createSplit(id,options={}){
  const split={layers:new Map(),direct:false,inside:null};
  const show=()=>{throw Error('No single selection in '+id);};
  const fx=createFx(getModule(id),{...options,show,layersApart:split,quick:quick.has(id)});
  return {update:fx.update,draw({w,h,ox,oy},layers){
    Object.assign(split,{layers,direct:false,inside:null});
    fx.draw({w,h,ox,oy,color:new Uint32Array(),light:new Uint32Array()});
    return !split.direct;
  }};
}
