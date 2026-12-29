import {TRACK_LIMITS} from './animation.js';
import {validateProject,compileProject,renderProject,SCHEMA} from './runtime.js';
/** Flat groups keep each child project and its source clock intact. No source runs during assembly. */
export const COMPOSITION_SCHEMA='vfx-studio/composition@1';
export const COMPOSITION_LIMITS=Object.freeze({groups:8,childLayers:24,childSourceBytes:90000});
const trackCount=project=>Object.values(project.layers??{}).reduce((n,layer)=>n+Object.values(layer.tracks??{}).reduce((m,keys)=>m+keys.length,0),0);
const scalarKeys=['start','end','timeOffset','timeScale','x','y','angle','scale','opacity','enabled','tracks'];
const safeId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(id)&&!['__proto__','prototype','constructor'].includes(id);
const sourceFor=inputs=>`// Generated flat composition. Edit its original component projects, then rebuild.\nreturn fx.compose(${JSON.stringify(inputs.map(({id,name,project})=>({id,name,project})))});`;
function validateInputs(inputs){
 if(!Array.isArray(inputs)||inputs.length<1||inputs.length>COMPOSITION_LIMITS.groups)throw new Error('Composition needs 1–8 effect groups');
 const ids=new Set();let bytes=0,keyCount=0;
 for(const input of inputs){
  if(!input||!safeId(input.id)||ids.has(input.id))throw new Error('Composition group ids must be unique safe identifiers');ids.add(input.id);
  if(typeof input.name!=='string'||input.name.length>120)throw new Error('Composition group names must be strings under 120 characters');
  if(input.project?.composition)throw new Error('Nested composition is not supported. Use getCompositionInputs to flatten groups.');
  validateProject(input.project);bytes+=input.project.source.length;keyCount+=trackCount(input.project);
 }
 if(keyCount>TRACK_LIMITS.totalKeys)throw new Error('Composition exceeds 1024 original keyframes');
 if(bytes>COMPOSITION_LIMITS.childSourceBytes)throw new Error('Composition child source exceeds its 90000 character budget');
}
export function validateCompositionMetadata(project){
 if(project.composition===undefined)return;
 const c=project.composition;
 if(!c||c.schema!==COMPOSITION_SCHEMA)throw new Error('Unsupported composition metadata');
 validateInputs(c.inputs);
 if(trackCount(project)+c.inputs.reduce((n,x)=>n+trackCount(x.project),0)>TRACK_LIMITS.totalKeys)throw new Error('Composition exceeds 1024 total child/group keyframes');
 if(project.source!==sourceFor(c.inputs))throw new Error('Composition source is generated. Edit component projects or clear composition metadata before editing source.');
}
export function composeProjects(inputs,options={}){
 const normalized=inputs?.map((input,i)=>({...structuredClone(input),id:input.id??`group${i+1}`,name:input.name??input.project?.name??`Group ${i+1}`}));validateInputs(normalized);
 const layers={};let duration=0;
 for(const input of normalized){
  const start=input.start??0,rate=input.timeScale??1,end=input.end??start+input.project.duration/rate;
  const cfg={start,end,timeOffset:input.timeOffset??start,timeScale:rate};
  for(const key of scalarKeys)if(input[key]!==undefined)cfg[key]=structuredClone(input[key]);
  layers[input.id]=cfg;duration=Math.max(duration,end);
 }
 const project={schema:SCHEMA,id:options.id??'composed-effects',name:options.name??'Composed Effects',width:options.width??Math.max(...normalized.map(x=>x.project.width)),height:options.height??Math.max(...normalized.map(x=>x.project.height)),fps:options.fps??30,duration:options.duration??duration,seed:options.seed??normalized[0].project.seed,loop:options.loop??false,params:structuredClone(options.params??{scale:1,angle:0,intensity:1}),layers,layerOrder:normalized.map(x=>x.id),source:sourceFor(normalized),composition:{schema:COMPOSITION_SCHEMA,inputs:normalized}};
 validateProject(project);return project;
}
/** Returns originals with current group timing/transforms/tracks, in edited draw order. */
export function getCompositionInputs(project){
 validateProject(project);
 if(!project.composition)return [{id:'group1',name:project.name,project:structuredClone(project)}];
 const order=new Map((project.layerOrder??[]).map((id,i)=>[id,i]));
 return project.composition.inputs.map(({id,name,project:child})=>{const cfg=project.layers?.[id]??{};return{id,name,project:structuredClone(child),start:cfg.start??0,end:cfg.end??project.duration,timeOffset:cfg.timeOffset??0,timeScale:cfg.timeScale??1,x:cfg.x??0,y:cfg.y??0,angle:cfg.angle??0,scale:cfg.scale??1,opacity:cfg.opacity??1,enabled:cfg.enabled!==false,...(cfg.tracks?{tracks:structuredClone(cfg.tracks)}:{})};}).sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity));
}
let compiling=0;
/** Invoked by generated source only inside the normal trusted compile/Worker boundary. */
export function composeDefinition(inputs){
 validateInputs(inputs);if(compiling)throw new Error('Nested source composition is not supported');
 compiling++;try{
  let count=0;
  const layers=inputs.map(input=>{
   const child=structuredClone(input.project),compiled=compileProject(child);count+=compiled.layers.length;
   if(count>COMPOSITION_LIMITS.childLayers)throw new Error('Composition exceeds 24 original source layers');
   return{id:input.id,name:input.name,sourceDuration:child.duration,sourceLoop:!!child.loop,draw(p,time){
    const result=renderProject(child,time,{compiled}),frame=result.frame;
    paintFrame(p,frame);
   }};
  });return{layers};
 }finally{compiling--;}
}

// Composite a native color/light pair through the current layer transform.
// `blank` is for a caller that knows that nothing lies under it yet and that no cell
// holds a colour without opacity. Says whether the frame was taken over as it is.
export function paintFrame(p,frame,blank=false){
  if(blank&&copyFrame(p,frame))return true;
  p.each(-frame.w/2,-frame.h/2,frame.w/2,frame.h/2,(lx,ly,sx,sy)=>{
   const x=Math.floor(lx+frame.w/2),y=Math.floor(ly+frame.h/2);if(x<0||y<0||x>=frame.w||y>=frame.h)return;
   const j=y*frame.w+x,c=frame.color[j],l=frame.light[j],i=(sy-p.oy)*p.w+(sx-p.ox);
   const alpha=(c>>>24)/255*p.fade;
   if(alpha>0){const d=p.C[i],da=(d>>>24)/255;
    if(p.fade===1&&da===0)p.C[i]=c;
    else{const oa=alpha+da*(1-alpha),ch=s=>Math.round((((c>>>s)&255)*alpha+((d>>>s)&255)*da*(1-alpha))/oa);p.C[i]=(Math.round(oa*255)<<24)|(ch(16)<<16)|(ch(8)<<8)|ch(0);}
   }
   const k=p.fade*p.lightK;
   if(l!==0&&k>0){const d=p.L[i],ch=s=>Math.min(255,((d>>>s)&255)+((l>>>s)&255)*k)|0;p.L[i]=(255<<24)|(ch(16)<<16)|(ch(8)<<8)|ch(0);}
  });
  return false;
}

// Cell on cell and at full strength, a layer is a plain copy.
function copyFrame(p,{w,h,color,light}){
  if(p.fade!==1||p.lightK!==1||(p.scale??1)!==1||p.fx!==1||p.cs!==1||p.sn!==0||p.ox||p.oy||
    p.w!==w||p.h!==h||p.tx!==w/2||p.ty!==h/2)return false;
  p.C.set(color);p.L.set(light);
  return true;
}
