import {seriesRoom} from './material-parts/series-room.js';
import {approvedSeries} from './material-parts/approved-series.js';
import {assembledSource,isWholeRemake} from './material-parts/remakes.js';
import {upstreamBundles} from './upstream-bundles.js';
import {renderPadding} from './render-padding.js';
import {editionSource} from './material-parts/editions.js';
import {marginFor} from './material-parts/margin.js';
import {resizedSource} from './weather-size.js';
import {cutStart,storedLength} from './assembly/model.js';
const legacyRanges={radius:[2,12,.5],speed:[20,240,5],height:[8,48,1],width:[8,40,1],size:[.5,1.5,.05],seed:[0,4294967295,1]};
const names={hop:'도약 높이',palette:'주 팔레트',wood:'장작 팔레트',height:'높이',width:'너비',radius:'반경',speed:'내부 흐름 속도',seed:'원본 랜덤 시드',size:'폭발 크기',stone:'돌 색상',accent:'보조 팔레트',sparks:'불티 팔레트',canister:'용기 팔레트'};
const integerKeys=new Set(['seed','count','rays','teeth','lines','shafts','tendrils','coins']);
export const upstreamCategories=[['fire','화염','Fire'],['ice','얼음','Ice'],['lightning','번개','Lightning'],['melee','검기·근접','Melee / Slash'],['impacts','타격','Impacts'],['explosions','폭발','Explosions'],['arcane','마법','Arcane'],['holy','회복·신성','Holy'],['shadow','암흑','Shadow'],['nature','자연·독','Nature'],['water','물','Water'],['projectiles','투사체','Projectiles'],['scifi','에너지·SF','Sci-fi'],['spawn','출현·소환','Spawn'],['status','상태','Status'],['weather','날씨','Weather'],['ui','UI','UI'],['pickups','획득','Pickups'],['transitions','전환','Transitions'],['moves','전투 동작','Moves'],['critters','생물','Critters']].map(([id,label,labelEn])=>({id,label,labelEn}));
function declared(key,value,b){
 const label=b.id==='pixelfx-weather-rain'&&key==='density'?'빗방울 수':
   b.id==='pixelfx-weather-falling-leaves'&&key==='reds'?'붉은 잎 팔레트':
   b.id==='pixelfx-weather-falling-leaves'&&key==='golds'?'노란 잎 팔레트':
   b.id==='pixelfx-spawn-respawn-beam'&&key==='width'?'광선 너비':
   b.id==='pixelfx-spawn-disintegrate'&&key==='wind'?'바람 세기':
   b.id==='pixelfx-spawn-disintegrate'&&key==='accent'?'보라 조각 팔레트':
   b.id==='pixelfx-spawn-soul-rise'&&key==='height'?'상승 높이':
   ['pixelfx-impacts-hit-flash','pixelfx-impacts-impact-frame'].includes(b.id)&&key==='lines'?'타격선 수':
   b.id==='pixelfx-impacts-hit-flash'&&key==='side'?'맞은 쪽 (-1 왼쪽, 1 오른쪽)':
   b.id==='pixelfx-projectiles-muzzle-smg'&&key==='brass'?'탄피 팔레트':
   b.id==='pixelfx-projectiles-muzzle-smg'&&key==='smoke'?'연기 팔레트':
   b.id==='pixelfx-spawn-poof'&&key==='stars'?'별 팔레트':
   b.category==='transitions'&&key==='color'?'가림막 색상':
   b.id==='pixelfx-transitions-glitch-wipe'&&key==='split'?'신호 분리 색상':
   b.id==='pixelfx-status-burning'&&key==='char'?'그을음 팔레트':
   b.id==='pixelfx-status-burning'&&key==='smoke'?'연기 색상':
   b.id==='pixelfx-status-poisoned'&&key==='veins'?'핏줄 색상':
   b.id==='pixelfx-status-rage'&&key==='heat'?'열기 팔레트':
   b.id==='pixelfx-status-rage'&&key==='steam'?'증기 색상':
   b.id==='pixelfx-weather-aurora'&&key==='upper'?'윗빛 팔레트':
   b.id==='pixelfx-weather-shooting-stars'&&key==='sky'?'별밭 팔레트':
   b.id==='pixelfx-weather-storm'&&key==='bolt'?'번개 팔레트':
   b.id==='pixelfx-weather-fireflies'&&key==='grass'?'풀잎 팔레트':
   b.id==='pixelfx-holy-sunburst'&&key==='rays'?'긴 광선 수':
   b.id==='pixelfx-impacts-blunt-hit'&&key==='warm'?'충격 발광':
   (b.id==='pixelfx-impacts-blunt-hit'||b.id==='pixelfx-status-haste')&&key==='dust'?'분진 색상':
   b.id==='pixelfx-impacts-blunt-hit'&&key==='clod'?'흙덩이 색상':
   b.id==='pixelfx-status-confused'&&key==='marks'?'물음표 팔레트':
   b.id==='pixelfx-ui-quest-complete'&&key==='ribbon'?'완료 리본 팔레트':
   b.id==='pixelfx-water-drip'&&key==='source'?'물방울이 맺히는 돌':
   b.id==='pixelfx-critters-bird'&&key==='breast'?'가슴 깃 팔레트':
   b.id==='pixelfx-critters-eyeball'&&key==='iris'?'홍채 팔레트':
   b.id==='pixelfx-critters-eyeball'&&key==='flesh'?'눈꺼풀 팔레트':
   b.id==='pixelfx-scifi-hologram'&&key==='metal'?'영사기 금속 팔레트':
   b.id==='pixelfx-scifi-hologram'&&key==='split'?'신호 분리 색상':
   b.id==='pixelfx-fire-candle'&&key==='root'?'밑불 팔레트':
   b.id==='pixelfx-fire-candle'&&key==='wax'?'밀랍 팔레트':
   b.id==='pixelfx-fire-candle'&&key==='brass'?'황동 팔레트':
   ['pixelfx-critters-ghost','pixelfx-critters-eyeball','pixelfx-critters-wisp','pixelfx-critters-flying-skull'].includes(b.id)&&key==='hover'?'부유 높이':
   b.id==='pixelfx-critters-flying-skull'&&key==='floor'?'바닥 그림자·반사광과 튀는 불똥':
   (b.id==='pixelfx-shadow-curse'||b.id==='pixelfx-critters-flying-skull')&&key==='bone'?'뼈 팔레트':
   b.id==='pixelfx-critters-bat'&&key==='eyes'?'눈빛 팔레트':
   b.id==='pixelfx-holy-heal-aoe'&&key==='reach'?'치유 반경':
   (b.id==='pixelfx-critters-frog'||b.id==='pixelfx-critters-snake')&&key==='belly'?'배 팔레트':
   b.id==='pixelfx-critters-fish-school'&&key==='stripe'?'줄무늬 팔레트':
   b.id==='pixelfx-fire-torch'&&key==='iron'?'쇠받침 팔레트':
   b.id==='pixelfx-fire-torch'&&key==='wood'?'손잡이 팔레트':
   b.id==='pixelfx-spawn-coin-drop'&&key==='smoke'?'연기 팔레트':
   b.id==='pixelfx-ui-coin-collect'&&key==='from'?'시작 금화 수':
   b.id==='pixelfx-ui-coin-collect'&&key==='count'?'획득 금화 수 (최대 12개 표시)':
   ['pixelfx-pickups-chest-open','pixelfx-spawn-coin-drop'].includes(b.id)&&key==='coins'?'금화 수':b.id==='pixelfx-critters-butterfly'&&key==='spots'?'날개 무늬 팔레트':names[key]??key;
 const common={key,label:`${label} · ${key}`,default:structuredClone(value),provenance:'upstream-declared',implementation:'implemented',defaultProvenance:'Pinned upstream meta.options'};
 if(Array.isArray(value))return {...common,type:'palette',minLength:2,maxLength:16,rangeProvenance:'Studio safety range (not upstream declaration)'};
 if(typeof value==='boolean')return {...common,type:'boolean'};
 if(typeof value==='string'&&/^#[\da-f]{6}$/i.test(value))return {...common,type:'color'};
 if(typeof value==='number'){
  const integer=integerKeys.has(key)||(key==='from'&&['pixelfx-ui-countdown','pixelfx-ui-coin-collect'].includes(b.id));let bounds;
  if(b.id==='pixelfx-ui-countdown'&&key==='from')bounds=[1,3,1];
  // The side of the blow is a sign.
  else if(b.id==='pixelfx-impacts-hit-flash'&&key==='side')bounds=[-1,1,2];
  else if(b.id==='pixelfx-ui-health-bar-hit'&&['from','to'].includes(key))bounds=[0,1,.01];
  // The stock ground ring needs radius > 22. Above 36 the rim runs off the bottom.
  else if(b.id==='pixelfx-holy-divine-shield'&&key==='radius')bounds=[23,36,.5];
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
// Long landscape loops use the full original clock in the editor. At 1.6×
// the entire 320px field fits the 512px project without losing either edge.
const wideWeather=b=>b.category==='weather'&&b.meta.duration>8;
const weatherTransforms=transforms.map(t=>t.key==='studioScale'?{...t,max:1.6}:t);
// Transitions cover a whole screen from its top left corner and moves run far to one side of the figure. Both keep a frame
// of their own shape, with the anchor where the original has it. The rooms hold the light that leaves the gallery crop:
// left, top, right and bottom, in steps of four so the dither cells stay in place.
const ownFrame=b=>b.category==='transitions'||b.category==='moves';
const frameRoom={'dash-strike':[0,0,0,32],'sword-combo':[0,0,0,28],'ground-pound':[0,0,0,44],'arrow-shot':[0,0,0,16],
 'pistol-shots':[0,0,0,20],'rocket-launcher':[0,0,0,8],'earth-stomp':[0,0,0,48],'fireball-throw':[0,0,0,8],
 'lightning-call':[0,32,44,40],'holy-smite':[0,0,0,32],'meteor-call':[8,0,0,28],'ice-lance-throw':[0,4,12,20]};
function frameSides(b){
 const [w,h]=b.meta.size,[x,y]=b.meta.origin,[left,top,right,bottom]=frameRoom[b.id.replace('pixelfx-moves-','')]??[0,0,0,0];
 return [[-x-left,w-x+right],[-y-top,h-y+bottom]];
}
// The largest size at which the whole frame still fits the 512px canvas.
const frameScale=b=>Math.min(2,Math.floor(512/Math.max(...frameSides(b).map(([a,z])=>z-a))*20)/20);
const transformsFor=b=>wideWeather(b)?weatherTransforms:ownFrame(b)?transforms.map(t=>t.key==='studioScale'?{...t,max:frameScale(b)}:t):transforms;
const listOfNumbers=v=>Array.isArray(v)&&v.every(n=>typeof n==='number');
export function effectFromBundle(b){return ({id:b.id,...(wideWeather(b)?{durationLimit:b.meta.duration}:{}),category:b.category,implementationStatus:'implemented',suggestedPhase:['projectiles'].includes(b.category)?'travel':b.meta.loop?'residual':'impact',label:`pixelfx · ${b.meta.name}`,description:b.meta.desc,options:[...Object.entries(b.meta.options).filter(([k])=>!(b.id==='pixelfx-water-drip'&&k==='seed')&&!(b.id==='pixelfx-shadow-life-steal'&&k==='dark')).filter(([,v])=>!listOfNumbers(v)&&(typeof v!=='string'||/^#[\da-f]{6}$/i.test(v))).map(([k,v])=>declared(k,v,b)),...transformsFor(b).filter(o=>!(o.key==='studioGlow'&&noLightEffects.has(b.id)))],upstream:{...b.provenance,defaults:structuredClone(b.meta.options),duration:b.meta.duration,loop:b.meta.loop,size:b.meta.size,origin:b.meta.origin,rangeDeclarations:null,tags:b.meta.tags,actorChoreographyIncluded:false,seedContract:Object.hasOwn(b.meta.options,'seed')?'explicit upstream seed overrides event/document seed':'original has no declared seed; event/document seed is not injected'},unsupportedOptions:[...(noLightEffects.has(b.id)?[{key:'studioGlow',reason:'No additive-light output in this original; the Studio glow control is not applicable.'}]:[]),...Object.entries(b.meta.options).filter(([,v])=>typeof v==='string'&&!/^#[\da-f]{6}$/i.test(v)).map(([key,value])=>({key,default:value,reason:'Original text is preserved read-only. Free text editing is not yet supported by the guided schema.'})),...Object.entries(b.meta.options).filter(([,v])=>listOfNumbers(v)).map(([key,value])=>({key,default:structuredClone(value),reason:'Original coordinates inside the frame are preserved read-only. The guided schema has no point control. Move the whole effect with the cue placement.'})),...(['pixelfx-water-drip','pixelfx-shadow-life-steal'].includes(b.id)?[{key:b.id==='pixelfx-water-drip'?'seed':'dark',default:b.meta.options[b.id==='pixelfx-water-drip'?'seed':'dark'],reason:'Declared upstream but not read by original draw/create. Preserved unchanged; no editable control or pixel-variation claim.'}]:[]),{key:'x/y/flip/angle/light',reason:'Upstream engine wrapper controls are not meta.options. Cue position and Studio transforms are separate; flip is not exposed. Studio angle uses degrees, upstream wrapper angle uses radians.'},{key:'actor/backdrop/act',reason:'Gallery actor, backdrop and gameplay choreography are not part of the effect recipe.'}]});}
export const upstreamEffects=upstreamBundles.map(effectFromBundle);
export function createUpstreamProject(effect,options,duration){const b=upstreamBundles.find(b=>b.id===effect);if(!b)throw Error('Unknown upstream effect');return projectFromBundle(b,options,duration);}
// Gallery sizes describe the original crop. The overscan audit measures
// both passes around the pivot, before the independent binding transform.
const seriesIds=new Set(approvedSeries.map(r=>r.id));
function sourceBounds(b,options){
  const [w,h]=b.meta.size,[x,y]=b.meta.origin;
  const rx=Math.max(4,x,w-x),ry=Math.max(4,y,h-y);
  const [px,py]=(options.margin?marginFor(b.id):renderPadding[b.id])??[0,0];
  const halfW=rx+px,halfH=Math.max(ry+py,b.id==='pixelfx-fireball'?48:0);
  const scale=options.studioScale??1,angle=(options.studioAngle??0)*Math.PI/180;
  const c=Math.cos(angle),s=Math.sin(angle);
  if(ownFrame(b)){
    const axes=[[],[]];
    for(const u of frameSides(b)[0])for(const v of frameSides(b)[1]){
      axes[0].push(scale*(u*c-v*s));
      axes[1].push(scale*(u*s+v*c));
    }
    const sides=axes.map(values=>{
      const min=Math.floor(Math.min(...values)+1e-9),max=Math.ceil(Math.max(...values)-1e-9);
      const half=Math.min(256,Math.ceil((max-min)/2));
      return [2*half,(max-min>512?-Math.round((max+min)/2):-min-half)||0];
    });
    return [sides[0][0],sides[1][0],{x:sides[0][1],y:sides[1][1]}];
  }
  // The strike reaches y=-260 but has room below its ground anchor.
  // Move the pivot inside the 512px canvas and compensate in the binding.
  if(wideWeather(b)||isWholeRemake(b.id,options.edition)){
    // A large upright effect can fit above its pivot even when it would not
    // fit above the centre. Move only the internal crop, never the world anchor.
    // Match the selected drawing's horizontal control when sizing the crop.
    const series=seriesIds.has(options.edition);
    const {left=0,top=0,right=0,bottom=0}=series?seriesRoom(options.edition,options,b.meta.options):{};
    // The longer whip already includes 32 extra artwork pixels on the right.
    const extraRight=options.edition==='braided-whip'?16:0;
    const span=options.edition==='rolling-miasma'?'spread':options.edition==='cascading-foam'||options.edition==='spiral-gate'||options.edition==='bursting-oil'?'width':'reach';
    const base=b.meta.options[span];
    const sx=scale*(!series&&base?(options[span]??base)/base:1);
    // Both drawings handle height internally. Keep the full crop for embers and ground reflections.
    const sy=scale*(!series&&b.meta.options.height && options.edition!=='warm-hearth' && options.edition!=='refracted-ice'?options.height/b.meta.options.height:1);
    const axes=[[],[]];
    for(const u of [-x-left,w-x+right+extraRight])for(const v of [-y-top,h-y+bottom]){
      axes[0].push(u*sx*c-v*sy*s);
      axes[1].push(u*sx*s+v*sy*c);
    }
    const sides=axes.map((values,i)=>{
      const min=Math.min(...values),max=Math.max(...values);
      const half=Math.min(256,Math.max(i?ry:rx,Math.ceil(Math.max(-min,max))));
      const shift=Math.round(max-min>2*half?-(max+min)/2:Math.max(-min-half,Math.min(0,half-max)));
      return [2*half,shift||0];
    });
    return [sides[0][0],sides[1][0],{x:sides[0][1],y:sides[1][1]}];
  }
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
  // A layer that was put together from modules draws those. Its settings go to the drawing beside the seed.
  const {assembly}=options,built=assembly?storedLength(assembly):null,cut=assembly?cutStart(assembly):null;
  if(assembly)params.assembly=structuredClone(assembly);
  // Keep standalone atlas schedules within 256 samples. The live layer still
  // uses elapsed time and the original 30 Hz clock for the entire loop.
  // An assembly has a limit of its own, for at fewer frames a second its launch or hit would fall between two of them.
  const fps=wideWeather(b)&&duration*30>256?(duration<=10?24:20):30;
  return {schema:'vfx-studio/project@1',id:b.id,name:b.meta.name,width,height,duration,fps,loop:false,seed:params.seed??0,
    params:{upstream:params,intensity:options.studioGlow??1,scale:options.studioScale,angle:options.studioAngle},
    layers:{upstream:{opacity:options.studioOpacity,...offset}},
    source:assembly?assembledSource(b.meta,built.frames>built.usual?built.frames/30:0):Object.hasOwn(options,'edition')?editionSource(b.id,b.source,options.edition):options.resize?resizedSource(b.source):b.source,
    provenance:{...b.provenance,originalDuration:b.meta.duration,originalLoop:b.meta.loop,
      sourceClock:'actual cue age; original loop period fixed independently of cue envelope',
      originalSize:b.meta.size,originalOrigin:b.meta.origin,
      ...(options.edition?{edition:options.edition}:{}),
      ...(options.resize?{resize:options.resize}:{}),
      ...(assembly?{assembly:{name:assembly.name,frames:built.frames,...(cut?{beforeFirstFrame:cut.slots}:{})}}:{}),
      ...(offset.x||offset.y?{renderOffset:offset}:{})}};
}
