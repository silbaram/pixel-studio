import {SCHEMA,validateProject,LIMITS} from '../../core/runtime.js';
import {materialCatalog} from './catalog.js';
import {partRenderBounds} from './render-bounds.js';
import {materialSources} from './index.js';
import {currentQuality,setQuality} from './quality.js';
import {newMargin,setMargin} from './margin.js';
import {fps,maxDelay,span} from './bundle.js';

const sources=new Map(materialSources.map(s=>[s.id,s]));
const definitions=new Map();
export const partEffectId=p=>'extracted-'+p.source.split('/')[1]+'-'+p.key;
for(const p of materialCatalog){
  const id=partEffectId(p);
  if(definitions.has(id))throw Error('Duplicate material effect '+id);
  const defaults=sources.get(p.source).meta.options;
  const travel=['fire/fireball','ice/ice-lance'].includes(p.source);
  definitions.set(id,{
    id,part:p,category:'material-library',label:p.label+' · '+p.title,
    description:p.title+'에서 분리한 '+p.roleName,implementationStatus:'extracted-material',
    suggestedPhase:travel?'travel':'impact',minDuration:1/fps,durationLimit:Math.max(8,p.frames/fps),delayLimit:maxDelay/fps,
    options:[
      {key:'color',label:'재료 색상',type:'color',default:'#ffffff'},
      {key:'speed',label:'재생 속도',type:'number',min:.1,max:4,step:.05,unit:'×',default:1},
      {key:'opacity',label:'불투명도',type:'number',min:0,max:1,step:.05,default:1},
      {key:'repeat',label:'구간 안에서 반복',type:'boolean',default:true},
      {key:'timing',label:'재생 기준',type:'select',values:['active','original'],default:'active'},
      {key:'seed',label:'재료 시드',type:'number',min:0,max:999999,step:1,integer:true,default:defaults.seed},
      ...(defaults.palette?[{key:'palette',label:'원본 팔레트',type:'palette',minLength:2,maxLength:16,default:[...defaults.palette]}]:[])
    ]
  });
}
export const partEffect=id=>definitions.get(id);

export function nativePlacement(p){
  return {scale:1,rotation:0,pivotX:p.origin[0]-p.size[0]/2,pivotY:p.origin[1]-p.size[1]/2};
}
export function partCue(effect,id){
  const {part:p,options,suggestedPhase:phase}=effect;
  const settings=Object.fromEntries(options.map(o=>[o.key,structuredClone(o.default)]));
  setQuality(settings,currentQuality(p.id,settings));
  setMargin(settings,newMargin(effect.id));
  return {id,effect:effect.id,phase,trigger:phase==='travel'?'shot':'contact',
    attachment:phase==='travel'?'follow':'snapshot',delay:0,duration:(p.last-p.first+1)/fps,
    enabled:true,offsetX:0,offsetY:0,placement:nativePlacement(p),
    options:settings};
}

export function representativeTime(cue,p,frame=p.poster){
  const [first]=span(p,cue.options.timing);
  const target=(frame-first)/fps/cue.options.speed;
  if(target<cue.duration)return target;
  const onset=(p.first-first)/fps/cue.options.speed;
  return onset<cue.duration?(onset+cue.duration)/2:0;
}

// Keep the executable part fixed and small enough for multi-source groups.
export const materialDrawSource='return {layers:[{id:"part",name:"원본 재료",draw:fx.drawMaterial}]};';
export function partProject(cue){
  const {part:p,label}=partEffect(cue.effect);
  const origin=sources.get(p.source);
  const {size:[width,height]}=partRenderBounds(p,cue.options.margin);
  const [first,last]=span(p,cue.options.timing);
  return validateProject({
    schema:SCHEMA,id:cue.effect,name:label,width,height,duration:cue.duration,
    fps:Math.min(fps,Math.floor(LIMITS.frames/cue.duration)),seed:cue.options.seed,preserveSeed:true,loop:false,
    params:{settings:structuredClone(cue.options),first,count:last-first+1,key:p.key,source:p.source},
    layers:{part:{}},source:materialDrawSource,
    provenance:{repository:'https://github.com/patch-gg/pixelfx',commit:origin.commit,
      path:'src/fx/'+p.source+'.js',sha256:origin.sha256,material:p.id,license:'MIT'}
  });
}
