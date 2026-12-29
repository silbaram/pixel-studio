// The confirmed drawings that can be taken apart into modules and put together again in the Studio. A layer keeps its assembly as one
// more setting beside `edition`: which modules are in it and how each of them is set, as plain data. A layer without the setting has the
// confirmed drawing as it was registered, and removing it brings that drawing back. The seed stays that of the layer.
// The modules themselves come from the reviewed kit, see tools/pack-assembly-kit.mjs.
import {ASSEMBLY_SCHEMA,CONFIRMED,RECIPES,STAGES,applySteps,earlyText,halvesOf,lengthOf,prepare,spanOf,tidy,validateAssembly,wholeOf} from './generated/kit.js';

export const STORED_SCHEMA='vfx-studio/assembly@1';
const prefix='pixelfx-moves-',stages=new Map(Object.entries(CONFIRMED).map(([stage,c])=>[prefix+c.effect,Object.freeze({stage,edition:c.edition,label:c.label})]));
/** {stage, edition, label} of an effect that can be taken apart, or null. */
export const assemblyFor=effect=>stages.get(effect)??null;
export const assembledEffects=[...stages.keys()];
export const effectOf=stage=>prefix+CONFIRMED[stage].effect;
export const usualOf=stage=>structuredClone(RECIPES[stage]);
/** What the Studio calls each of them. */
export const LABELS={fireball:'파이어볼 던지기',rocket:'로켓 발사와 폭발',ground:'지면 내리찍기'};

const fields=['name','schema','slots','stage'],plain=d=>JSON.stringify({...tidy(d),name:'',seed:0});
/** Whether an assembly is put together exactly like the confirmed drawing, whatever it is called. */
export const isUsual=d=>plain(d)===plain(RECIPES[d.stage]);

/** What a layer keeps of an assembly document. Nothing if it draws the confirmed drawing. */
export function toStored(document){
  const {name,stage,slots}=tidy(validateAssembly(document));
  return isUsual(document)?null:{schema:STORED_SCHEMA,name,stage,slots};
}
/** The whole document again, with the seed of the layer: this is what the kit draws, and what a file holds. */
export function fromStored({name,stage,slots},seed){
  return {schema:ASSEMBLY_SCHEMA,name,stage,seed,slots:structuredClone(slots)};
}
export function validateStored(effect,stored,edition){
  const own=assemblyFor(effect);
  if(!own)throw Error('이 효과는 재료와 모듈로 나눌 수 없습니다.');
  if(!stored||typeof stored!=='object'||Reflect.ownKeys(stored).sort().join()!==fields.join())throw Error('조립 설정의 형식을 확인하세요.');
  if(stored.schema!==STORED_SCHEMA)throw Error('지원하지 않는 조립 설정입니다.');
  if(stored.stage!==own.stage)throw Error('다른 효과의 조립 설정입니다.');
  if(edition!==own.edition)throw Error('조립 설정은 「'+own.label+'」 그림에서만 쓸 수 있습니다.');
  validateAssembly(fromStored(stored,0));
  return stored;
}

/** {frames, usual, last, early} of a stored assembly: its length and what of it lies before the first frame. */
export const storedLength=stored=>lengthOf(fromStored(stored,0));
/** What an export has to say about modules that begin before the first frame. */
export const cutStart=stored=>{const l=storedLength(stored);return l.early.length?{text:earlyText(l),slots:l.early.map(({id,from})=>({slot:id,frames:-from}))}:null;};
// A longer assembly ends within the hundredth in which its last picture is shown. The usual length is that of the effect.
export const secondsOf=(frames,usual,duration)=>frames>usual?Math.floor(frames/30*100)/100:duration;
export function naturalDuration(stored,duration){
  if(!stored)return duration;
  const {frames,usual}=storedLength(stored);return secondsOf(frames,usual,duration);
}

/**
 * Gives a layer another assembly, or the confirmed drawing back. The time it is shown follows only while it was the whole length: a time
 * that somebody chose stays. Returns the frames at the end that are then not shown.
 */
export function setAssembly(cue,document,duration){
  const stored=document&&toStored(document),before=naturalDuration(cue.options.assembly,duration),after=naturalDuration(stored,duration);
  const own=assemblyFor(cue.effect);
  if(stored)cue.options.assembly=stored;else delete cue.options.assembly;
  if(document)cue.options.edition=own.edition;
  if(cue.cycle===before)cue.cycle=after;
  if(cue.duration===before||cue.duration>Math.max(8,after))cue.duration=after;
  return hiddenFrames(cue);
}
/** How many of the last frames of a layer are not shown because its time is shorter than its assembly. */
export function hiddenFrames(cue){
  const l=cue.options.assembly?storedLength(cue.options.assembly):null;
  return l&&l.frames>l.usual?Math.max(0,l.frames-Math.ceil(cue.duration*30-1e-7)):0;
}

/**
 * The frames that the sheet of a layer must not lose when it cannot have all `count` of them: the launch, the hit and the last picture
 * with anything on it. `soft` are those where a module begins, which come before any other.
 */
export function momentsOf(stored,seed,count){
  const document=fromStored(stored,seed),{events}=STAGES[stored.stage],firm=[],soft=[];let end=0;
  for(const slot of stored.slots){
    if(slot.off)continue;
    const {from,to}=spanOf(slot,stored.stage),delay=slot.knobs?.delay??0;
    for(const on of slot.on==='path'?['launch','hit']:[slot.on])firm.push(events[on].frame+delay);
    soft.push(from);end=Math.max(end,to);
  }
  const last=lastShown(document,Math.min(count-1,end));
  const inside=list=>[...new Set(list)].filter(n=>n>=0&&n<count).sort((a,b)=>a-b);
  return {firm:inside([...firm,last,last+1]),soft:inside(soft)};
}
// A module may be gone some frames before it says so. More than two seconds is not worth looking at: then nothing was there at all.
function lastShown(document,from){
  const plan=planOf(document,document.seed);
  for(let n=from;n>=Math.max(0,from-60);n--){
    const {color,light}=studioPlanes(wholeOf(halvesOf(plan,n)));
    if(color.some(c=>c>>>24)||light.some(l=>l&0xffffff))return n;
  }
  return from;
}

// ---- drawing. A project hands its settings over anew for every picture, so a plan is known by what it says.
const plans=new Map(),MANY=16;
function planOf(stored,seed){
  const key=seed+JSON.stringify(stored);let plan=plans.get(key);
  if(plan){if(plans.size>1){plans.delete(key);plans.set(key,plan);}return plan;}
  plan=prepare(fromStored(stored,seed));plans.set(key,plan);
  if(plans.size>MANY)plans.delete(plans.keys().next().value);
  return plan;
}
/** One picture at twice the density of the Studio, in the form the confirmed drawings give theirs. Project source calls it as `fx.drawAssembly`. */
export function drawAssembly(n,seed,{assembly}){return {...wholeOf(halvesOf(planOf(assembly,seed),n)),left:0,top:0};}

/** Such a picture at the density of the Studio: four cells become one, in the way a layer at its own size is drawn in the scene. */
export function studioPlanes({w:W,h:H,color:C,light:L}){
  const w=W>>1,h=H>>1,color=new Uint32Array(w*h),light=new Uint32Array(w*h);
  for(let y=0,o=0;y<h;y++)for(let x=0;x<w;x++,o++){
    const k=2*(y*W+x);let a=0,r=0,g=0,b=0,R=0,G=0,B=0;
    if(!(C[k]|C[k+1]|C[k+W]|C[k+W+1]|L[k]|L[k+1]|L[k+W]|L[k+W+1]))continue;
    for(const i of [k,k+1,k+W,k+W+1]){const c=C[i],l=L[i],v=c>>>24;a+=v;r+=v*(c&255);g+=v*(c>>>8&255);b+=v*(c>>>16&255);R+=l&255;G+=l>>>8&255;B+=l>>>16&255;}
    if(a)color[o]=(Math.round(a/4)<<24|Math.round(b/a)<<16|Math.round(g/a)<<8|Math.round(r/a))>>>0;
    if(R+G+B)light[o]=Math.round(R/4)|Math.round(G/4)<<8|Math.round(B/4)<<16;
  }
  return {w,h,color,light};
}

// ---- ready combinations of the Studio. They are choices, never what an effect starts with.
const all=(stage,skip,steps)=>RECIPES[stage].slots.filter(s=>!skip.includes(s.id)).map(s=>({slot:s.id,...steps}));
export const RECOMMENDED={
  fireball:{id:'lava-rock',name:'용암 바위',text:'달아오른 돌판과 균열이 바닥에서 솟고 각진 돌이 크게 튑니다.',steps:[
    {add:'cracks.ground'},{add:'plates.ground'},{slot:'plates-ground',knobs:{spread:.85}},{slot:'stones-fireball',material:'stone.facet',knobs:{size:1.4}}]},
  rocket:{id:'soft-trail',name:'부드러운 꼬리 연기',text:'로켓이 지나간 길의 말리는 연기만 알갱이 연기로 바꿉니다.',steps:[
    {slot:'trail-rocket',material:'smoke.grain'}]},
  ground:{id:'blue-flame',name:'푸른빛·화염',text:'착지의 빛과 불티를 푸르게 바꾸고 그 자리에서 불길이 퍼집니다.',steps:[
    ...all('ground',['wind-ground'],{tint:'blue'}),{add:'blast.fireball'},{add:'fires.fireball'}]}
};
export const recommended=stage=>{const r=RECOMMENDED[stage];return {...applySteps(RECIPES[stage],r.steps),name:r.name};};
export {STAGES};
