import {getCompositionInputs,composeProjects,COMPOSITION_LIMITS} from '../../src/core/composition.js';
import {LIMITS,validateProject} from '../../src/core/runtime.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {partRenderBounds} from '../../src/effects/material-parts/render-bounds.js';
import {setQuality} from '../../src/effects/material-parts/quality.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {setMargin} from '../../src/effects/material-parts/margin.js';
import {normalizeBundle,span,fps,peakOf} from '../../src/effects/material-parts/bundle.js';
import {nativePlacement,partCue,partEffect,partEffectId,partProject,materialDrawSource} from '../../src/effects/material-parts/stage.js';

export const groupCapacity=COMPOSITION_LIMITS.groups;

// Keep native origins together. A new canvas fits the union, while additions
// use the existing canvas center and leave all existing transforms intact.
export function materialGroups(project,selection,fresh=false){
  const bundle=normalizeBundle(selection);
  const inputs=fresh?[]:getCompositionInputs(project);
  if(inputs.length+bundle.layers.length>groupCapacity)throw Error('한 효과에는 최대 '+groupCapacity+'그룹까지 추가할 수 있어요.');
  const parts=bundle.layers.map(l=>getMaterial(l.id));
  const bounds=parts.map((p,i)=>partRenderBounds(p,bundle.layers[i].margin));
  const anchor=[0,0],size=[0,0];
  let fit=1;
  for(let axis=0;axis<2;axis++){
    const before=Math.max(...bounds.map(p=>p.origin[axis]));
    const after=Math.max(...bounds.map(p=>p.size[axis]-p.origin[axis]));
    size[axis]=fresh?before+after:Math.max(project[axis?'height':'width'],2*before,2*after);
    anchor[axis]=fresh?before-size[axis]/2:0;
    fit=Math.min(fit,LIMITS.dimension/size[axis]);
  }
  for(const axis of [0,1])size[axis]=fresh?Math.min(LIMITS.dimension,Math.ceil(size[axis]*fit)):Math.min(LIMITS.dimension,size[axis]);
  const firstVisible=bundle.layers.find(l=>!l.hidden)??bundle.layers[0];
  let n=1,selectId,duration=fresh?0:project.duration;
  for(const [index,layer] of bundle.layers.entries()){
    while(inputs.some(g=>g.id==='part'+n))n++;
    const id='part'+n++,p=parts[index];
    const cue=partCue(partEffect(partEffectId(p)),id);
    const [first,last]=span(p,bundle.timing);
    cue.duration=(last-first+1)/fps;
    Object.assign(cue.options,bundle.options,{timing:bundle.timing});
    setQuality(cue.options,layer.quality);
    setEdition(cue.options,layer.edition);
    setMargin(cue.options,layer.margin);
    const child=partProject(cue);
    child.loop=true;
    const {pivotX,pivotY}=nativePlacement(p),start=layer.delay/fps,end=start+cue.duration;
    inputs.push({id,name:child.name,project:child,enabled:!layer.hidden,
      start,end,timeOffset:start,x:(anchor[0]-pivotX)*fit,y:(anchor[1]-pivotY)*fit,scale:fit});
    if(layer===firstVisible)selectId=id;
    duration=Math.max(duration,end);
  }
  const originalRate=fresh?fps:project.fps,rate=Math.min(originalRate,Math.floor(LIMITS.frames/duration));
  return {inputs,selectId,focusTime:peakOf(bundle,firstVisible)/fps,
    options:{width:size[0],height:size[1],duration,fps:rate,...(fresh?{
      name:bundle.name||'새 재료 효과',id:'material-effect',seed:bundle.options.seed??1,
      loop:false,params:{intensity:1,scale:1,angle:0}}:{})},
    reduced:rate<originalRate,fit};
}

function childFor(project,id){
  const child=project.composition?.inputs.find(g=>g.id===id)?.project;
  return child?.source===materialDrawSource?child:null;
}
export const materialColor=(project,id)=>childFor(project,id)?.params?.settings?.color;

export function tintGroup(project,id,color){
  if(!/^#[0-9a-f]{6}$/i.test(color))throw Error('재료 색상을 확인하세요.');
  const next=structuredClone(project),child=childFor(next,id);
  if(!child)throw Error('재료 그룹을 선택하세요.');
  child.params.settings.color=color;
  // Rebuild generated source from data without overwriting timeline edits.
  next.source=composeProjects(next.composition.inputs,next).source;
  return validateProject(next);
}
