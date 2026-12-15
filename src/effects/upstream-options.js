import {upstreamBundles} from './upstream-bundles.js';
import {renderPadding} from './render-padding.js';
const legacyRanges={radius:[2,12,.5],speed:[20,240,5],height:[8,48,1],width:[8,40,1],size:[.5,1.5,.05],seed:[0,4294967295,1]};
const names={palette:'주 팔레트',wood:'장작 팔레트',height:'높이',width:'너비',radius:'반경',speed:'내부 흐름 속도',seed:'원본 랜덤 시드',size:'폭발 크기',stone:'돌 색상',accent:'보조 팔레트',sparks:'불티 팔레트',canister:'용기 팔레트'};
const integerKeys=new Set(['seed','count','rays','teeth','lines','shafts','tendrils','coins']);
export const upstreamCategories=[['fire','화염','Fire'],['ice','얼음','Ice'],['lightning','번개','Lightning'],['melee','검기·근접','Melee / Slash'],['impacts','타격','Impacts'],['explosions','폭발','Explosions'],['arcane','마법','Arcane'],['holy','회복·신성','Holy'],['shadow','암흑','Shadow'],['nature','자연·독','Nature'],['water','물','Water'],['projectiles','투사체','Projectiles'],['scifi','에너지·SF','Sci-fi'],['spawn','출현·소환','Spawn'],['status','상태','Status'],['weather','날씨','Weather'],['ui','UI','UI'],['pickups','획득','Pickups'],['transitions','전환','Transitions'],['critters','생물','Critters']].map(([id,label,labelEn])=>({id,label,labelEn}));
function declared(key,value,b){
 const common={key,label:`${names[key]??key} · ${key}`,default:structuredClone(value),provenance:'upstream-declared',implementation:'implemented',defaultProvenance:'Pinned upstream meta.options'};
 if(Array.isArray(value))return {...common,type:'palette',minLength:2,maxLength:16,rangeProvenance:'Studio safety range (not upstream declaration)'};
 if(typeof value==='boolean')return {...common,type:'boolean'};
 if(typeof value==='string'&&/^#[\da-f]{6}$/i.test(value))return {...common,type:'color'};
 if(typeof value==='number'){
  const integer=integerKeys.has(key)||(key==='from'&&['pixelfx-ui-countdown','pixelfx-ui-coin-collect'].includes(b.id));let bounds;
  if(b.id==='pixelfx-ui-countdown'&&key==='from')bounds=[1,3,1];
  else if(b.id==='pixelfx-ui-health-bar-hit'&&['from','to'].includes(key))bounds=[0,1,.01];
  else if(key==='seed')bounds=[0,4294967295,1];
  else if(integer)bounds=[1,Math.max(2,value*2),1];
  else if(key==='aim')bounds=[-Math.PI,Math.PI,.01];
  else if(b.provenance.path.split('/').at(-1).replace('.js','')===b.id.replace('pixelfx-',''))bounds=legacyRanges[key];
  // New effects derive bounded geometry ranges from their own original default, never a generic radius/height cap.
  bounds??=[Math.max(.01,value*.5),Math.max(1,value*1.5),value<2?.01:.5];
  const [min,max,step]=bounds;
  if(value<min||value>max)throw Error('Default outside Studio bounds '+b.id+'.'+key);
  const unit=key==='aim'||(key==='spread'&&['pixelfx-fire-fire-breath','pixelfx-ice-frost-breath'].includes(b.id))?'rad':undefined;
  return {...common,type:'number',min,max,step,integer,...(unit?{unit}:{}),rangeProvenance:'Studio per-effect safety range (not upstream declaration)'};
 }
 throw Error('Unsupported declared option '+key);
}
// This original only paints color masks; full-period verification confirms no light pass.
const noLightEffects=new Set(['pixelfx-impacts-impact-frame']);
const transforms=[['studioOpacity','Studio 불투명도',0,1,.05,1],['studioGlow','Studio 가산 발광',0,3,.05,1],['studioScale','Studio 배율',.25,2,.05,1],['studioAngle','Studio 회전 (도)',-180,180,1,0]].map(([key,label,min,max,step,value])=>({key,label,type:'number',min,max,step,default:value,...(key==='studioAngle'?{unit:'deg'}:{}),provenance:'studio-transform',rangeProvenance:'Studio safety range (not upstream declaration)',implementation:'implemented'}));
export function effectFromBundle(b){return ({id:b.id,category:b.category,implementationStatus:'implemented',suggestedPhase:['projectiles'].includes(b.category)?'travel':b.meta.loop?'residual':'impact',label:`pixelfx · ${b.meta.name}`,description:b.meta.desc,options:[...Object.entries(b.meta.options).filter(([k])=>!(b.id==='pixelfx-water-drip'&&k==='seed')&&!(b.id==='pixelfx-shadow-life-steal'&&k==='dark')).filter(([,v])=>typeof v!=='string'||/^#[\da-f]{6}$/i.test(v)).map(([k,v])=>declared(k,v,b)),...transforms.filter(o=>!(o.key==='studioGlow'&&noLightEffects.has(b.id)))],upstream:{...b.provenance,defaults:structuredClone(b.meta.options),duration:b.meta.duration,loop:b.meta.loop,size:b.meta.size,origin:b.meta.origin,rangeDeclarations:null,tags:b.meta.tags,actorChoreographyIncluded:false,seedContract:Object.hasOwn(b.meta.options,'seed')?'explicit upstream seed overrides event/document seed':'original has no declared seed; event/document seed is not injected'},unsupportedOptions:[...(noLightEffects.has(b.id)?[{key:'studioGlow',reason:'No additive-light output in this original; the Studio glow control is not applicable.'}]:[]),...Object.entries(b.meta.options).filter(([,v])=>typeof v==='string'&&!/^#[\da-f]{6}$/i.test(v)).map(([key,value])=>({key,default:value,reason:'Original text is preserved read-only. Free text editing is not yet supported by the guided schema.'})),...(['pixelfx-water-drip','pixelfx-shadow-life-steal'].includes(b.id)?[{key:b.id==='pixelfx-water-drip'?'seed':'dark',default:b.meta.options[b.id==='pixelfx-water-drip'?'seed':'dark'],reason:'Declared upstream but not read by original draw/create. Preserved unchanged; no editable control or pixel-variation claim.'}]:[]),{key:'x/y/flip/angle/light',reason:'Upstream engine wrapper controls are not meta.options. Cue position and Studio transforms are separate; flip is not exposed. Studio angle uses degrees, upstream wrapper angle uses radians.'},{key:'actor/backdrop/act',reason:'Gallery actor, backdrop and gameplay choreography are not part of the effect recipe.'}]});}
export const upstreamEffects=upstreamBundles.map(effectFromBundle);
export function createUpstreamProject(effect,options,duration){const b=upstreamBundles.find(b=>b.id===effect);if(!b)throw Error('Unknown upstream effect');return projectFromBundle(b,options,duration);}
// Gallery sizes describe the original crop. The overscan audit measures
// both passes around the pivot, before the independent binding transform.
function sourceBounds(b,options){
  const [w,h]=b.meta.size,[x,y]=b.meta.origin;
  const rx=Math.max(4,x,w-x),ry=Math.max(4,y,h-y);
  const [px,py]=renderPadding[b.id]??[0,0];
  const halfW=rx+px,halfH=Math.max(ry+py,b.id==='pixelfx-fireball'?48:0);
  const scale=options.studioScale??1,angle=(options.studioAngle??0)*Math.PI/180;
  const c=Math.cos(angle),s=Math.sin(angle);
  // The strike reaches y=-260 but has room below its ground anchor.
  // Move the pivot inside the 512px canvas and compensate in the binding.
  const bias=Math.max(0,halfH-256)*Math.sign(y-h/2);
  const offset=bias?{x:4*Math.round(-s*scale*bias/4)||0,y:4*Math.round(c*scale*bias/4)||0}:{};
  // Add multiples of four per side, preserving the original dither phase.
  const extent=(native,rotated)=>Math.min(512,2*native+8*Math.ceil(Math.max(0,scale*rotated-native-1e-9)/4));
  return [extent(rx,Math.abs(c)*halfW+Math.abs(s)*halfH),
    extent(ry,Math.abs(s)*halfW+Math.abs(c)*halfH),offset];
}

export function projectFromBundle(b,options,duration){
  const [width,height,offset]=sourceBounds(b,options);
  const params=Object.fromEntries(Object.keys(b.meta.options).map(k=>[k,structuredClone(options[k]??b.meta.options[k])]));
  return {schema:'vfx-studio/project@1',id:b.id,name:b.meta.name,width,height,duration,fps:30,loop:false,seed:params.seed??0,
    params:{upstream:params,intensity:options.studioGlow??1,scale:options.studioScale,angle:options.studioAngle},
    layers:{upstream:{opacity:options.studioOpacity,...offset}},source:b.source,
    provenance:{...b.provenance,originalDuration:b.meta.duration,originalLoop:b.meta.loop,
      sourceClock:'actual cue age; original loop period fixed independently of cue envelope',
      originalSize:b.meta.size,originalOrigin:b.meta.origin,
      ...(offset.x||offset.y?{renderOffset:offset}:{})}};
}
