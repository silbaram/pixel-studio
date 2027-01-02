import {partCue,partEffect,partProject} from '../effects/material-parts/stage.js';
import {kitCue,kitEffect,kitMargin,kitMargins,kitProject} from '../effects/kit-materials.js';
import {currentQuality,setQuality,validateQuality} from '../effects/material-parts/quality.js';
import {draftsFor,editionsFor,setEdition,validateEdition} from '../effects/material-parts/editions.js';
import {defaultEdition} from '../effects/material-parts/defaults.js';
import {REDRAWN,startOptions} from '../effects/basic-materials/edition.js';
import {marginFor,newMargin,setMargin,validateMargin} from '../effects/material-parts/margin.js';
import {canResize,isOldWeather,validateResize} from '../effects/weather-size.js';
import {assemblyFor,naturalDuration,validateStored} from '../effects/assembly/model.js';
import {materials,materialById,materialProject,usesPattern,materialDefaults} from '../effects/stage-materials.js';
import {ringPreset,conversionFor} from '../effects/ground-ring-presets.js';
import {upstreamEffects,upstreamCategories,createUpstreamProject} from '../effects/upstream-options.js';
import {createOriginalFireballProject} from '../examples/guided-fireball.js';
import {flash,emberBurst,smokePuff,createParticleProject} from '../effects/particle-modules.js';
import {createSkillScenario} from '../effects/skill-recipes.js';
import {LIMITS,SCHEMA,validateProject} from './runtime.js';
import {composeProjects} from './composition.js';
import {PIECES} from '../effects/basic-materials/pieces.js';
import {validateSheet} from './sheet-size.js';
import {validateBoard} from './layer-board.js';
import {RECIPE_SCHEMA_V2,validateSkillRecipe} from './skill-recipe.js';
import {stageSources,stageSource,stageFormat,stageProject} from './stage-sources.js';
import {defaultPlacement,placementLimits,validatePlacement} from './placement.js';
import {validatePlayback,playbackFields,trackOf} from './layer-playback.js';
import {validateLinks} from './layer-links.js';
import {validateScene,stationaryScenario,stagesFor} from './stage-scenes.js';
import {lastGuidedCueEnd} from './stage-routes.js';
import {GUIDED_LIMIT,GUIDED_SCHEMA,STAGE_PARTICLE_SCHEMA,STAGE_SOURCE_SCHEMA} from './document-schemas.js';
import {validateFlight} from './flight-pattern.js';
import {canVary,variantCounts} from './skill-variants.js';
import {elevationFor,stageMagnification,validateElevation} from './stage-view.js';
import {projectIceWave} from '../effects/spatial/ice-renderer.js';
import {effectView} from '../effects/spatial/effect-view.js';
export {GUIDED_SCHEMA,GUIDED_LIMIT};
const legacyLimit=65536;
const number=(key,label,min,max,step,value,unit='')=>({key,label,type:'number',min,max,step,default:value,unit});
const palette={key:'palette',label:'팔레트 Palette',type:'select',values:['fire','ice','violet'],default:'fire'};
const opacity=number('opacity','불투명도 Opacity',0,1,.05,1);
const glow=number('glow','발광 강도 Emissive / Glow',0,1,.05,.7);
const lifetime=number('lifetime','입자 수명 Lifetime',.05,4,.05,1,'s');
const phases=[{id:'launch',label:'발동·발사',description:'Activation / Cast / Launch · 구간 가이드 4쪽'},{id:'travel',label:'비행·진행',description:'Travel / Flight · 구간 가이드 4쪽. Trail은 별도 구성 요소입니다.'},{id:'impact',label:'명중·충격',description:'Hit / Impact · 구간 가이드 5쪽. 시각적 정점과 판정은 다릅니다.'},{id:'residual',label:'잔여·소멸',description:'Dissipation / Residual / Aftermath · 구간 가이드 7쪽'}];
function freeze(o){Object.values(o).forEach(v=>{if(v&&typeof v==='object')freeze(v);});return Object.freeze(o);}
export const catalog=freeze({phases,materials,categories:[{id:'studio',label:'기존 Studio 프리셋',labelEn:'Legacy Studio'},...upstreamCategories],effects:[
 {id:'fireball',label:'불꽃 본체 · Fireball',description:'원본 pixelfx Fireball: 본체·중심, 화염 꼬리, 불티와 연기. 원본 소스 보존.',options:[number('radius','본체 반경',2,12,.5,5,'px'),number('speed','원본 내부 흐름 속도',20,240,5,120,'px/s'),opacity,{...glow,max:3,default:1},palette]},
 {id:'flash',label:'섬광 · Flash',description:'발사 섬광 / 타격 섬광 · 구간 가이드 4–5쪽',options:[{...lifetime,default:.28},number('size','섬광 크기',1,48,1,10,'px'),opacity,glow,palette]},
 {id:'embers',label:'잔불·불티 · Embers',description:'독립적으로 퍼지고 식는 불티 · 구간 가이드 7쪽 / 용어 가이드 11쪽',options:[number('count','입자 수 Count',0,96,1,38),lifetime,number('speed','속도 Speed',0,160,1,45,'px/s'),number('size','입자 크기',.5,8,.5,1,'px'),opacity,glow,palette]},
 {id:'smoke',label:'연기 · Smoke',description:'알파 합성으로 부풀고 올라가는 유한 연기 입자 · 용어 가이드 10–11쪽',options:[number('count','입자 수 Count',0,32,1,10),{...lifetime,default:1.25},number('speed','상승 속도',0,80,1,24,'px/s'),number('size','연기 크기',1,20,1,7,'px'),number('growth','팽창 Growth',0,3,.1,.9),{...opacity,default:.55},palette]}
 ,...upstreamEffects],unsupported:[
 {id:'distortion',label:'왜곡 Distortion',reason:'배경 굴절 패스 미구현'},
 {id:'decal',label:'흔적 Decal / Scorch mark',reason:'게임 표면 투사 및 지속 흔적 미구현'},
 {id:'dissolve',label:'디졸브 Dissolve',reason:'마스크 기반 형태 소멸 미구현. 현재 페이드와 입자 수명만 지원'},
 {id:'sustain',label:'무기한 방출 / Stop Emitting',reason:'지속 유형은 설정한 시간 동안 반복합니다. 무기한 방출과 중단 후 남은 입자 수명 관리는 지원하지 않습니다.'},
 {id:'ribbon',label:'궤적 Trail / Ribbon',reason:'move 이벤트의 독립 구간은 지원하지만 연속 리본 메시 미구현'},
 {id:'lighting',label:'실제 주변 조명 / Volumetric',reason:'2D 가산 발광이며 실제 광원이나 볼륨 계산 아님'},
 {id:'gameplay',label:'피해·연쇄 타격 / Hitstop / Camera shake',reason:'별도 게임 시스템. 이 편집기는 판정이나 피해를 생성하지 않음'}
]});
const palettes={fire:['#4a1712','#8a1f17','#c9281f','#f2561d','#ff8a2a','#ffc23d','#ffe26b','#fff3a6','#ffffff'],ice:['#121e4a','#17378a','#1f60c9','#1d9af2','#2acfff','#3de3ff','#6beeff','#a6f9ff','#ffffff'],violet:['#29124a','#53178a','#8d1fc9','#c51df2','#f22aff','#ff3ddc','#ff6bd0','#ffa6e4','#ffffff']};
const spec=id=>catalog.effects.find(e=>e.id===id)??materialById(id)??partEffect(id)??kitEffect(id);
export function guidedEffect(doc,id){
 const source=stageSource(doc,id);
 if(source){
  const name=source.document.name;
  const label=stageSources(doc).some(s=>s!==source&&s.document.name===name)?name+' · '+id:name;
  const {kind,category,description,minDuration,durationLimit}=stageFormat(source.document);
  return {id,label,category,description,options:[],sourceKind:kind,particle:kind==='particle',minDuration,durationLimit};
 }
 return spec(id);
}
// A layer that was put together from modules may last as long as they do.
export function cueDurationLimit(effect,cue){const most=effect.durationLimit??(effect.upstream?8:5);return cue?.options?.assembly?Math.max(most,naturalDuration(cue.options.assembly,0)):most;}
// The bare cue. It has no version, like a work saved before there were any, and draws what that
// work draws. Comparisons, checks and restored documents rely on it. An editor adds effects with
// `createDefaultCue`.
export function createGuidedCue(effect,id=`${effect}-1`){const s=spec(effect);if(!s)throw new Error('Unsupported effect');if(s.part)return partCue(s,id);if(s.kit)return kitCue(s,id);if(s.material){
 const travel=s.suggestedPhase==='travel',residual=s.suggestedPhase==='residual';
 return {id,effect,phase:s.suggestedPhase,trigger:travel?'shot':residual?'end':'contact',
  ...(residual?{reason:'hit'}:{}),attachment:travel?'follow':'snapshot',
  delay:0,duration:s.duration,offsetX:0,offsetY:0,enabled:true,
  options:Object.fromEntries(s.options.map(o=>[o.key,o.default]))};
}
return {id,effect,phase:s.suggestedPhase??(effect==='fireball'?'travel':effect==='smoke'?'residual':'impact'),trigger:effect==='fireball'?'shot':'contact',attachment:effect==='fireball'?'follow':'snapshot',delay:0,duration:s.upstream?s.upstream.duration:effect==='fireball'?4:effect==='smoke'?1.5:effect==='flash'?.4:1.2,offsetX:0,offsetY:0,enabled:true,options:{...Object.fromEntries(s.options.map(o=>[o.key,structuredClone(o.default)])),...(newMargin(effect)?{margin:newMargin(effect)}:{})}};}
// What a person gets who adds or resets an effect: the settled version, chosen in one place.
export function createDefaultCue(effect,id){
 const cue=createGuidedCue(effect,id);
 setEdition(cue.options,defaultEdition(spec(effect).part?.id??effect));
 if(spec(effect).material)Object.assign(cue.options,startOptions(spec(effect).material));
 if(spec(effect).kit)setMargin(cue.options,kitMargin(effect));
 return cue;
}
export function createDefaultGuidedDocument(){return {schema:GUIDED_SCHEMA,id:'guided-fireball',name:'픽셀 화염구 · 용어로 조립',seed:5,cues:['fireball','flash','embers','smoke'].map((e,i)=>({...createGuidedCue(e,`${e}-${i+1}`),delay:e==='smoke'?.08:0}))};}
function object(o,keys,label){if(!o||typeof o!=='object'||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o)))throw new Error(`${label}: plain object required`);for(const k of Reflect.ownKeys(o)){if(typeof k!=='string'||!keys.includes(k)||!('value' in Object.getOwnPropertyDescriptor(o,k)))throw new Error(`${label}: unknown or unsafe field ${String(k)}`);}}
const safe=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/.test(s)&&!['constructor','prototype','__proto__'].includes(s);
function finite(n,min,max,label){if(!Number.isFinite(n)||n<min||n>max)throw new Error(`${label}: expected ${min}–${max}`);}
// Depth 13 includes the four easing coordinates on a composed Studio child's keyframe.
function dataOnly(value,seen=new Set(),depth=0){if(depth>13)throw new Error('Guided data nesting limit');if(value===null||['string','number','boolean','undefined'].includes(typeof value))return;if(typeof value!=='object'||seen.has(value))throw new Error('Plain acyclic guided data required');if(![Object.prototype,Array.prototype,null].includes(Object.getPrototypeOf(value)))throw new Error('Plain guided data required');seen.add(value);if(Reflect.ownKeys(value).length>512)throw new Error('Guided field limit');for(const key of Reflect.ownKeys(value)){const desc=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||!('value' in desc))throw new Error('unsafe field: Invalid palette or guided accessor');dataOnly(desc.value,seen,depth+1);}seen.delete(value);}
export function validateGuidedDocument(d){
 dataOnly(d);
 const collection=d.schema===STAGE_SOURCE_SCHEMA?'sources':d.schema===STAGE_PARTICLE_SCHEMA?'particleSources':null;
 object(d,['schema','id','name','seed','cues','scene','flight','variantCount','viewElevation','sheet','beats','board',...(collection?[collection]:[])],'document');
 if(Object.hasOwn(d,'viewElevation'))validateElevation(d.viewElevation);
 if(Object.hasOwn(d,'variantCount')&&(d.scene||!variantCounts.includes(d.variantCount)))
  throw Error('투사체 변형 수는 4, 8, 16 중 하나를 선택하세요.');
 if(Object.hasOwn(d,'flight')){
  if(d.scene)throw Error('투사체에서만 비행 방식을 지정할 수 있습니다.');
  validateFlight(d.flight);
 }
 if(collection){
  if(!Array.isArray(d[collection])||d[collection].length>16)throw Error('최대 16개 효과 원본을 사용할 수 있습니다.');
  const ids=new Set();
  for(const source of d[collection]){
   object(source,['id','document'],'stage source');
   if(!safe(source.id)||ids.has(source.id)||spec(source.id))throw Error('Invalid stage source ID');
   ids.add(source.id);
   const format=stageFormat(source.document);
   if(collection==='particleSources'&&format.kind!=='particle')throw Error('Expected a particle source');
   format.normalize(source.document);
  }
 }
 if((!collection&&d.schema!==GUIDED_SCHEMA)||!safe(d.id)||typeof d.name!=='string'||d.name.length>120)throw new Error('Invalid guided identity');
 if(Object.hasOwn(d,'scene')){
  object(d.scene,['type','duration','interval'],'scene');
  validateScene(d.scene);
 }
 if(Object.hasOwn(d,'sheet'))validateSheet(d.sheet);
 validateSeed(d.seed);
 if(!Array.isArray(d.cues)||d.cues.length>16)throw new Error('At most 16 optional cues');
 const ids=new Set();
 for(const cue of d.cues){
  validateCue(cue,guidedEffect(d,cue?.effect),d);
  if(d.scene?.type==='layers'&&(cue.phase!=='impact'||cue.trigger!=='contact'||cue.attachment!=='snapshot'))
   throw Error('자유 레이어에는 효과 시작 기준의 레이어만 넣을 수 있습니다.');
  if(ids.has(cue.id))throw new Error('Unique safe cue ID required');
  ids.add(cue.id);
 }
 validateLinks(d,cue=>guidedEffect(d,cue.effect));
 validateBoard(d);
 // Reject oversized frame copies before a new selection replaces the editable document.
 if(d.sources?.some(s=>stageFormat(s.document).kind==='frames')&&new TextEncoder().encode(JSON.stringify(d)).length>GUIDED_LIMIT)
  throw Error('조립이 1 MiB를 넘습니다. 같은 프레임 원본을 공유하거나 크기와 FPS를 줄여 다시 변환하세요.');
 return d;
}
function validateSeed(seed){
 finite(seed,0,4294967295,'seed');
 if(!Number.isInteger(seed))throw new Error('Integer seed required');
}
function validateCue(c,s,doc){
 object(c,['id','effect','phase','trigger','reason','attachment','delay','duration','offsetX','offsetY','placement','enabled','options','cycle','untilEnd','motion','blend','group','originalPart','link','follow','anchorToFeet','variantLocked','sourceElevation'],'cue');
 if(Object.hasOwn(c,'sourceElevation'))validateElevation(c.sourceElevation);
 if(Object.hasOwn(c,'variantLocked')&&(c.variantLocked!==true||doc?.scene))throw Error('투사체 레이어만 변형을 고정할 수 있습니다.');
 if(Object.hasOwn(c,'originalPart')&&(c.effect!=='part-ring'||!conversionFor(c.originalPart)))
  throw Error('되돌릴 수 있는 원본 재료를 확인하세요.');
 validatePlayback(c,doc);
 if(c.group!==undefined){
  object(c.group,['id','name','seed'],'group');
  if(!safe(c.group.id)||typeof c.group.name!=='string'||!c.group.name.trim()||c.group.name.length>120)
   throw Error('묶음 이름과 식별자를 확인하세요.');
  validateSeed(c.group.seed);
 }
 validatePlacement(c.placement);
 if(!safe(c.id))throw new Error('Unique safe cue ID required');
 if(!s)throw new Error('Unsupported effect');
 if(!phases.some(p=>p.id===c.phase)||!['shot','move','contact','end'].includes(c.trigger)||!['follow','snapshot','detached'].includes(c.attachment)||typeof c.enabled!=='boolean')throw new Error('Unknown phase, trigger, attachment or enabled');
 if(c.trigger==='end'?!['hit','expired','broken','cancelled','completed'].includes(c.reason):Object.hasOwn(c,'reason'))throw new Error('End reason must be explicit and only on end');
 if(c.trigger==='move'&&c.attachment!=='detached'||c.trigger==='end'&&c.attachment==='follow')throw new Error('Invalid event attachment');
 finite(c.delay,0,s.delayLimit??3,'cue delay');finite(c.offsetX,-128,128,'offsetX');finite(c.offsetY,-128,128,'offsetY');
 const keys=s.options.map(o=>o.key);
 if(s.part)keys.push('quality');
 if(s.material==='ring')keys.push('profile');
 if(usesPattern(s.id))keys.push('patternSeed');
 if(editionsFor(s.id,c.options?.style).length||draftsFor(s.id).length)keys.push('edition');
 if(marginFor(s.id)||kitMargin(s.id))keys.push('margin');
 if(assemblyFor(s.id))keys.push('assembly');
 if(canResize(s.id))keys.push('resize');
 object(c.options,keys,'options');
 if(Object.hasOwn(c.options,'assembly'))validateStored(s.id,c.options.assembly,c.options.edition);
 finite(c.duration,s.minDuration??.05,cueDurationLimit(s,c),'cue duration');
 if(usesPattern(s.id)&&Object.hasOwn(c.options,'patternSeed'))validateSeed(c.options.patternSeed);
 if(s.material==='ring'&&Object.hasOwn(c.options,'profile')&&!ringPreset(c.options.profile))
   throw Error('지원하지 않는 지면 고리 프리셋입니다.');
 if(s.part&&Object.hasOwn(c.options,'quality'))validateQuality(s.part.id,c.options.quality);
 if(Object.hasOwn(c.options,'edition'))validateEdition(s.id,c.options.edition,c.options.style);
 if(Object.hasOwn(c.options,'margin')&&!(s.kit&&kitMargins(s.id).includes(c.options.margin)))validateMargin(s.id,c.options.margin);
 if(Object.hasOwn(c.options,'resize'))validateResize(c);
 for(const o of s.options){
  if((s.material||s.kit)&&o.optional&&!Object.hasOwn(c.options,o.key))continue;
  const v=c.options[o.key];if(o.type==='select'){if(!o.values.includes(v))throw new Error(`Unsupported ${o.key}`);}else if(o.type==='color'){if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))throw new Error('Invalid color');}else if(o.type==='palette'){if(!Array.isArray(v)||v.length<o.minLength||v.length>o.maxLength)throw new Error('Invalid palette length');for(let i=0;i<v.length;i++){const desc=Object.getOwnPropertyDescriptor(v,String(i));if(!desc||!('value' in desc)||typeof desc.value!=='string'||!/^#[0-9a-f]{6}$/i.test(desc.value))throw new Error('Invalid palette color');}if(Reflect.ownKeys(v).length!==v.length+1)throw new Error('Unsafe palette fields');}else if(o.type==='boolean'){if(typeof v!=='boolean')throw new Error('Boolean required');}else{finite(v,o.min,o.max,o.key);if((o.integer||o.key==='count')&&!Number.isInteger(v))throw new Error('Integer count required');}}
}
export function serializeGuidedDocument(d){
 validateGuidedDocument(d);
 const limit=d.schema===GUIDED_SCHEMA?legacyLimit:GUIDED_LIMIT;
 const encoder=new TextEncoder(),pretty=JSON.stringify(d,null,2);
 if(encoder.encode(pretty).length<=limit)return pretty;
 const compact=JSON.stringify(d);
 if(encoder.encode(compact).length>limit)throw Error('Guided document exceeds '+limit/1024+' KiB');
 return compact;
}
export function parseGuidedDocument(text){
 if(typeof text!=='string')throw Error('Guided JSON required');
 const size=new TextEncoder().encode(text).length;
 if(size>GUIDED_LIMIT)throw Error('Guided document exceeds 1 MiB');
 const d=JSON.parse(text);
 if(d?.schema===GUIDED_SCHEMA&&size>legacyLimit)throw Error('Guided document exceeds 64 KiB');
 validateGuidedDocument(d);
 for(const cue of d.cues){
  const spec=materialById(cue.effect)??kitEffect(cue.effect);
  if(spec)materialDefaults(spec,cue.options);
  const effect=partEffect(cue.effect);
  if(effect)setQuality(cue.options,currentQuality(effect.part.id,cue.options));
 }
 for(const source of stageSources(d))source.document=stageFormat(source.document).normalize(source.document);
 return d;
}
// The redrawn pieces of the first Studio keep the size and the layer of the old ones, so that whatever is set on a layer still finds it.
function pieceProject(c,seed,palette){
 const [width,height]=PIECES[c.effect],layer=c.effect==='fireball'?'pixelfx-fireball':c.effect,{edition,...options}=c.options;
 return {schema:SCHEMA,id:'guided-'+c.id,name:spec(c.effect).label,width,height,fps:Math.min(30,Math.floor(LIMITS.frames/c.duration)),seed,duration:c.duration,loop:false,layers:{},
  source:"return {layers:[{id:'"+layer+"',draw(p,time,ctx){fx.drawBasicPiece(p,time,ctx,'"+c.effect+"');}}]};",
  params:{intensity:1,scale:1,angle:0,material:{...options,palette:[...palette]}}};
}
function projectFor(c,seed){if(partEffect(c.effect))return partProject(c);if(kitEffect(c.effect))return kitProject(c);if(materialById(c.effect))return materialProject(c,seed);if(spec(c.effect).upstream)return createUpstreamProject(c.effect,c.options,c.duration);const o=c.options,colors=palettes[o.palette];if(o.edition===REDRAWN)return pieceProject(c,seed,colors);if(c.effect==='fireball'){const p=createOriginalFireballProject();p.duration=c.duration;p.seed=seed;p.params={...p.params,radius:o.radius,speed:o.speed,palette:[...colors],intensity:o.glow};p.layers={'pixelfx-fireball':{opacity:o.opacity}};return p;}
 const common={life:o.lifetime,opacity:o.opacity};let module;
 if(c.effect==='flash')module=flash({...common,size:o.size,color:colors[8],ringColor:colors[6],glowColor:colors[4],glowOpacity:o.glow});
 if(c.effect==='embers')module=emberBurst({...common,count:o.count,speed:o.speed,size:o.size,colors:[colors[7],colors[5],colors[3]],glowColor:colors[4],glowOpacity:o.glow});
 if(c.effect==='smoke')module=smokePuff({...common,delay:0,count:o.count,speed:o.speed,size:o.size,growth:o.growth,colors:o.palette==='fire'?['#686878','#8f8683']:[colors[1],colors[3]],highlightColor:colors[7]});
 const project=createParticleProject([module],{id:`guided-${c.id}`,name:spec(c.effect).label,seed});
 // Match the event envelope so the legacy detached renderer samples actual seconds, not normalized lifetime.
 project.duration=c.duration;return project;
}
function projectForView(cue,seed,doc,zoom=1){
 const project=projectFor(cue,seed),angle=elevationFor(doc,cue);
 if(angle===undefined)return project;
 validateElevation(angle);
 project.params.viewElevation=angle;
 if(cue.effect==='part-ring'){
  // The old aspect is a manual projection. Override only the render copy.
  project.params.material.aspect=effectView(angle).ground(100);
  if(cue.options.profile)project.params.material.splitAfterProjection=true;
  project.height=project.width;
 }else{
  project.params.scale/=zoom;
  projectIceWave(project);
 }
 return project;
}

// A catalog cue is independently renderable, including while its stage output is muted.
export function createCatalogCueProject(cue,seed,doc){
 dataOnly(cue);
 validateCue(cue,spec(cue?.effect));
 validateSeed(seed);
 const project=projectForView(cue,seed,doc);
 return validateProject(isOldWeather(cue)&&(cue.placement?.scale??1)!==1?sizedWeather(cue,project):project);
}
// The size of the old weather is that of its placement: see effects/weather-size.js. A stage lays the layer down with it. By itself the layer
// has the same cells, in a frame with the room that this size needs.
function sizedWeather(cue,project){
 const {scale}=cue.placement,{options}=cue,native=project.layers.upstream;
 const room=createUpstreamProject(cue.effect,{...options,studioScale:scale*Math.max(1,options.studioScale)},cue.duration),{x=0,y=0}=room.layers.upstream;
 // A project goes up to 3 and a layer of it as far again.
 const most=Math.min(3,scale),input={id:'upstream',name:project.name,project,scale:scale/most,x:x-(native.x??0)*scale,y:y-(native.y??0)*scale};
 return {...composeProjects([input],{...project,width:room.width,height:room.height,params:{...project.params,intensity:1,scale:most,angle:0}}),provenance:room.provenance};
}
/** Only trusted bundled source and numeric/enumerated settings reach the executable recipe. */
export function compileGuidedDocument(input){const d=structuredClone(validateGuidedDocument(input));const active=d.cues.filter(c=>c.enabled);const expandedPreview=!!d.scene||active.some(c=>stageSource(d,c.effect)||spec(c.effect)?.upstream||materialById(c.effect)||partEffect(c.effect)||kitEffect(c.effect));
 const preview=expandedPreview?{width:768,height:560}:{width:400,height:216};
 const scenario=d.scene?stationaryScenario(d,preview):createSkillScenario('fireball');
 scenario.events[0].event.seed=d.seed;
 if(!d.scene&&expandedPreview)for(const {event} of scenario.events){if(Number.isFinite(event.x))event.x+=184;if(Number.isFinite(event.y))event.y+=152;}
 scenario.duration=Math.max(scenario.duration,lastGuidedCueEnd(active,scenario.events));
 const assets=[],assetIds=new Map(),used=new Set(active.filter(c=>!stageSource(d,c.effect)).map(c=>c.id));
 function bindingAsset(c){
  const source=stageSource(d,c.effect);
  if(source)return {assetId:sharedAsset(source),...(c.placement?{placement:{...c.placement}}:{})};
  const zoom=stageMagnification(d,c);
  const project=projectForView(c,c.group?.seed??d.seed,d,zoom);
  assets.push({id:c.id,project});
  const offset=project.provenance?.renderOffset;
  const placement={...(c.placement??defaultPlacement)};
  if(zoom>1){
   placement.scale=Math.min(placementLimits.scale[1],placement.scale*zoom);
   placement.pivotX/=zoom;
   placement.pivotY/=zoom;
  }
  // An off-centre source still attaches at the authored world position.
  // At the extreme pivot limit retain the original alignment on that axis.
  if(offset)for(const [axis,key] of [['x','pivotX'],['y','pivotY']]){
   if(!offset[axis])continue;
   const next=placement[key]+offset[axis],[min,max]=placementLimits[key];
   if(next<min||next>max)project.layers.upstream[axis]=offset[axis]=0;
   else placement[key]=next;
  }
  const vary=d.variantCount&&!c.variantLocked&&canVary(c,spec(c.effect));
  return {assetId:c.id,...(vary?{variantCount:d.variantCount}:{}),...(c.placement||zoom>1||offset?.x||offset?.y?{placement}:{})};
 }
 function sharedAsset(source){
  if(assetIds.has(source.id))return assetIds.get(source.id);
  let id=source.id,index=0;
  while(used.has(id))id='stage-source-'+(++index);
  used.add(id);assetIds.set(source.id,id);assets.push({id,project:stageProject(source)});
  return id;
 }
 const recipe={schema:RECIPE_SCHEMA_V2,preview,id:d.id,name:d.name,bodyLifetime:active.some(c=>c.untilEnd)?120:Math.max(5,(d.scene?.duration??0)+1),assets,bindings:active.map(c=>({id:c.id,...bindingAsset(c),...playbackFields(c),...(c.follow?{track:trackOf(d.cues.find(body=>body.id===c.follow))}:{}),...(c.group?{seedOverride:c.group.seed}:{}),phase:c.phase,trigger:c.trigger,attachment:c.attachment,delay:c.delay,duration:c.duration,offsetX:c.offsetX,offsetY:c.offsetY,...(c.trigger==='end'?{reason:c.reason}:{}),...(c.trigger==='move'?{trailLength:84}:{})})),scenarios:[scenario]};validateSkillRecipe(recipe);
 const selectedEffects=d.cues.map(c=>{const s=guidedEffect(d,c.effect);return {cueId:c.id,effect:c.effect,category:s.category??'studio',implementationStatus:s.particle?'particle-lab':s.sourceKind??s.implementationStatus??'legacy-preset',enabled:c.enabled,selectedParams:structuredClone(c.options),upstream:s.upstream??null,options:s.options.map(o=>({...structuredClone(o),selected:structuredClone(c.options[o.key]??o.default)})),unsupportedOptions:s.unsupportedOptions??[],implementation:s.part?'pixelfx material · '+s.part.id:s.kit?'Studio material kit · '+s.kit.id+' · '+c.options.motion:s.material?'Studio material · '+s.material:s.particle?'Particle Lab emitter graph':s.sourceKind==='skeleton'?'Keyframed skeleton with attached VFX':s.sourceKind==='frames'?'Rendered color and light frames':s.sourceKind==='studio'?'Built-in Studio effect with authored controls and tracks':s.upstream?'Bundled original with declared options implemented':'Legacy Studio preset'};});
 const handoff={preview:{...preview},selectedEffects,seedContract:'New pixelfx-* effects use their explicit meta.options seed stored in project.params.upstream.seed, overriding event/global seeds. Placed particle, skeleton and Studio sources retain their authored seed. Legacy effects retain document/event seed behavior. Studio transforms are not upstream meta.options. Studio angle degrees is applied by Studio Painter; upstream createFx angle is radians.',schema:'vfx-studio/ai-handoff@1',name:d.name,guidedDocument:d,recipeSchema:RECIPE_SCHEMA_V2,units:{time:'seconds',distance:'source/preview pixels; engine world-unit conversion required',speed:'pixels/second',angles:'event and Studio transform angles use degrees; declared upstream aim and fire/frost-breath spread use radians; other option units follow their per-option metadata',opacity:'0–1',glow:'additive intensity, not physical illumination'},eventContract:{identity:'eventId unique; origin, entityId, generation, sequence required. Preserve per-owner ordering.',shot:'Create owner at x/y; launch and travel cues may overlap.',move:'Authoritative new x/y; detached segments only, teleport skips trail.',contact:'confirmed:true required; nonterminal contact keeps owner alive.',end:'Explicit reason hit/expired/broken/cancelled/completed terminates owner; no implied damage.',preview:'Bundled scenario uses origin preview only. Never dispatch preview events into game.'},phaseSemantics:'A phase label classifies the cue for authoring; it does not split an original effect into internal stages. One original effect may span two or three phases, and multiple independent effects may overlap within the same phase. Trigger and attachment remain separate choices; gameplay owns timing events.',visualGameplaySeparation:'Visual cues do not calculate collision, damage, chaining, camera shake or hitstop. Gameplay owns events; phase labels are descriptive, not a required sequence.',renderBounds:{upstream:'Measured default color and light bounds, preserving the binding pivot up to 512 pixels. Studio scene viewport may crop large effects; extreme options or transforms may exceed source bounds.',fireball:'320 × 128 source pixels; original source preserved. Extreme radius/speed combinations can crop tails or glow at source edges.',particles:'160 × 160 source pixels; high count/size/speed/lifetime combinations can crop particles and glow. Check bounds at multiple times before game integration.',automaticBoundsExpansion:false},timing:'New pixelfx sources replay canonical upstream 30 Hz playback from zero (simulation updates subdivided to 120 Hz), with a final fractional-frame update for arbitrary seeks. This is the fixed source sampling contract; other historical timestep schedules can differ for stateful effects. Original loop periods remain fixed independently of cue duration. Each built-in catalog source project duration matches its cue duration, cancelling detached renderer normalization so source time equals actual cue age. Shared particle and skeleton projects retain their source duration; detached cues sample it across the cue duration. Cue delay and duration are visual seconds. Particle lifetime is separate; cue duration can intentionally crop it. Source flow speed does not change projectile travel speed.',provenance:{terms:[{file:'game-vfx-phases-ko.pdf',pages:[2,4,5,7]},{file:'game-vfx-glossary-ko.pdf',pages:[10,11,12]}],fireball:createOriginalFireballProject().provenance,modules:'Studio v0.5 trusted built-in flash, emberBurst, smokePuff'},unsupported:structuredClone(catalog.unsupported),validation:{studio:'Validated against skill-recipe@2; deterministic preview fixture supplied',ferrum:'NOT VALIDATED. No Ferrum files changed; engine adapter, unit mapping, collision ownership and performance still require integration tests.'},deliveryInstructions:['Use the compiled recipe and scenario with the existing Studio v0.5 runtime.','Keep trusted original source and provenance intact. Do not execute arbitrary code from a guided document.','Preserve cue order and independent phase/trigger labels. Disabled or absent cues must not be invented.','Verify actual engine scale, event deduplication, simultaneous effects and bright/dark backgrounds before integration.']};
 if(d.scene){
  handoff.stages=stagesFor(d);
  handoff.eventContract.shot='Create a stationary effect owner at the center.';
  handoff.eventContract.move='No movement events in this preview.';
  handoff.eventContract.contact='Confirmed visual pulse at the center. See scenario events for timestamps.';
  handoff.eventContract.end='End the owner with reason completed and play the release cues.';
 }
 if(d.variantCount)handoff.seedContract+=' For variable bindings send shot.variantNumber (1 through '+d.variantCount+') once per projectile, shared by every shot and chain in one cast. Omit it for the original.';
 return {recipe,scenario,handoff};
}
