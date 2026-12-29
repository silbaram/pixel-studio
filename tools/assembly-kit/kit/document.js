// An assembly as plain data: a stage, a seed and up to sixteen modules with their settings. This is all that is saved, sent and opened
// again; it holds no code and no picture. What a module may be set to is checked here in one place, for the page, the worker and files.
import {MODULES} from './modules.js';
import {STAGES} from './stages.js';
import {TINTS} from './bench.js';

export const ASSEMBLY_SCHEMA='vfx-studio/assembly-trial@1';
// The studio lays at most sixteen layers over each other. The kit keeps to that number and does not raise it.
export const MOST=16;
export const KNOBS={
  size:{name:'크기',min:.4,max:2,step:.05,value:1,hint:'덩어리와 획의 굵기'},
  spread:{name:'퍼짐',min:.3,max:2,step:.05,value:1,hint:'나아가는 거리와 높이'},
  amount:{name:'양',min:.1,max:1,step:.05,value:1,hint:'남기는 조각의 비율'},
  life:{name:'머무는 길이',min:.4,max:1.6,step:.05,value:1,hint:'한 조각이 남아 있는 시간'},
  warm:{name:'불빛 물듦',min:0,max:1,step:.05,value:1,hint:'가까운 불이 연기를 물들이는 정도'}
};
// These work on every module, for they move or recolour what it draws.
export const COMMON={
  delay:{name:'늦추기',min:-15,max:45,step:1,value:0,unit:'장',hint:'제 사건보다 몇 장 뒤에'},
  dx:{name:'좌우',min:-240,max:240,step:2,value:0,unit:'칸',hint:'오른쪽이 +'},
  dy:{name:'위아래',min:-160,max:160,step:2,value:0,unit:'칸',hint:'위쪽이 +'},
  opacity:{name:'진하기',min:.1,max:1,step:.05,value:1,hint:'칸의 불투명도'}
};
const PLAIN=[Object.prototype,null],safe=/^[a-z0-9][a-z0-9-]{0,39}$/i;
const fail=text=>{throw Error(text);};
const strict=(o,keys,what)=>{
  if(!o||typeof o!=='object'||Array.isArray(o)||!PLAIN.includes(Object.getPrototypeOf(o)))fail(what+'의 형식이 다릅니다.');
  for(const k of Reflect.ownKeys(o))if(typeof k!=='string'||!keys.includes(k))fail(what+'에 모르는 항목이 있습니다. '+String(k));
};
const seedOk=n=>Number.isInteger(n)&&n>=0&&n<=4294967295;
/** Which event of a stage a module can hang on, its own first. Nothing if the stage has no place for it. */
export function placesFor(module,stage){
  const S=STAGES[stage]??fail('모르는 무대입니다.');
  if(module.needs==='jump'&&!S.jump)return [];
  if(module.on==='path')return S.path?['path']:[];
  const names=Object.keys(S.events),own=names.includes(module.on)?[module.on]:[];
  return [...own,...names.filter(n=>!own.includes(n))];
}
export function validateAssembly(d){
  strict(d,['schema','name','stage','seed','slots'],'조립 문서');
  if(d.schema!==ASSEMBLY_SCHEMA)fail('지원하지 않는 조립 문서입니다.');
  if(typeof d.name!=='string'||!d.name.trim()||d.name.length>80)fail('조립 이름은 1~80자입니다.');
  if(!Object.hasOwn(STAGES,d.stage))fail('모르는 무대입니다. '+String(d.stage));
  if(!seedOk(d.seed))fail('시드는 0 이상의 정수입니다.');
  if(!Array.isArray(d.slots)||d.slots.length>MOST)fail('모듈은 '+MOST+'개까지 넣을 수 있습니다.');
  const ids=new Set();
  for(const s of d.slots){
    strict(s,['id','module','on','off','material','tint','seed','knobs'],'모듈');
    if(typeof s.id!=='string'||!safe.test(s.id)||ids.has(s.id))fail('모듈의 이름표가 겹치거나 올바르지 않습니다.');
    ids.add(s.id);
    const m=MODULES.get(s.module);if(!m)fail('모르는 모듈입니다. '+String(s.module));
    const places=placesFor(m,d.stage);
    if(!places.length)fail('「'+m.name+'」은 이 무대에 놓을 수 없습니다.');
    if(!places.includes(s.on))fail('「'+m.name+'」이 붙을 사건을 확인하세요.');
    if(s.off!==undefined&&s.off!==true)fail('켬과 끔의 값을 확인하세요.');
    if(s.material!==undefined&&!m.materials.includes(s.material))fail('「'+m.name+'」에 쓸 수 없는 재료입니다. '+String(s.material));
    if(s.tint!==undefined&&!(Object.hasOwn(TINTS,s.tint)&&s.tint!=='fire'))fail('모르는 불색입니다.');
    if(s.seed!==undefined&&!seedOk(s.seed))fail('모듈의 시드는 0 이상의 정수입니다.');
    if(s.knobs!==undefined){
      strict(s.knobs,[...m.knobs,...Object.keys(COMMON)],'「'+m.name+'」의 조정값');
      for(const [k,v] of Object.entries(s.knobs)){const {min,max,step}=KNOBS[k]??COMMON[k];if(!Number.isFinite(v)||v<min||v>max||step>=1&&!Number.isInteger(v))fail('「'+m.name+'」의 조정값이 범위를 벗어났습니다. '+k);}
    }
  }
  return d;
}
/** Leaves out what says nothing, so that two assemblies that draw the same are the same text. */
export function tidy(d){
  const n=structuredClone(d);
  for(const s of n.slots){
    const m=MODULES.get(s.module);
    if(!s.off)delete s.off;
    if(s.material===m?.materials[0])delete s.material;
    if(s.tint==='fire')delete s.tint;
    for(const [k,v] of Object.entries(s.knobs??{}))if(v===(KNOBS[k]??COMMON[k])?.value)delete s.knobs[k];
    if(s.knobs&&!Object.keys(s.knobs).length)delete s.knobs;
  }
  return n;
}
export const serializeAssembly=d=>JSON.stringify(tidy(validateAssembly(d)),null,2);
export function parseAssembly(text){
  if(typeof text!=='string'||text.length>65536)fail('조립 파일은 64 KiB까지입니다.');
  let d;try{d=JSON.parse(text);}catch{fail('조립 파일을 읽을 수 없습니다.');}
  return validateAssembly(d);
}
const nextId=(d,module)=>{const base=module.replace('.','-');let i=1,id=base;while(d.slots.some(s=>s.id===id))id=base+'-'+ ++i;return id;};
export function addModule(d,module,on){
  const m=MODULES.get(module)??fail('모르는 모듈입니다.'),n=structuredClone(d),places=placesFor(m,d.stage);
  if(n.slots.length>=MOST)fail('모듈은 '+MOST+'개까지 넣을 수 있습니다. 하나를 빼고 다시 넣으세요.');
  if(!places.length)fail('「'+m.name+'」은 이 무대에 놓을 수 없습니다.');
  const id=nextId(n,module);n.slots.push({id,module,on:on??places[0]});
  return {document:validateAssembly(n),id};
}
/** Puts another module in the place of one: the event, delay, place and seed stay, the rest is that of the new module. */
export function swapModule(d,id,module){
  const m=MODULES.get(module)??fail('모르는 모듈입니다.'),n=structuredClone(d),i=n.slots.findIndex(s=>s.id===id),old=n.slots[i]??fail('모르는 자리입니다.'),places=placesFor(m,d.stage);
  if(!places.length)fail('「'+m.name+'」은 이 무대에 놓을 수 없습니다.');
  const kept=Object.fromEntries(Object.entries(old.knobs??{}).filter(([k])=>Object.hasOwn(COMMON,k)||m.knobs.includes(k)));
  n.slots[i]={id,module,on:places.includes(old.on)?old.on:places[0],...(old.off?{off:true}:{}),...(old.tint?{tint:old.tint}:{}),...(old.seed!==undefined?{seed:old.seed}:{}),...(Object.keys(kept).length?{knobs:kept}:{})};
  return validateAssembly(n);
}
