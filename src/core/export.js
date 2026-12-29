import { compileProject, renderProject, validateProject, LIMITS } from './runtime.js';
import { columnsWithin } from './sheet-size.js';
import { momentsOf } from '../effects/assembly/model.js';

export function frameSchedule(project) {
  validateProject(project);
  const count=Math.ceil(project.duration*project.fps-1e-9);
  const frames=Array.from({length:count},(_,i)=>({time:i/project.fps,durationMs:Math.min(1/project.fps,project.duration-i/project.fps)*1000}));
  // Ferrum requires >= 1 ms per frame. Merge a sub-millisecond remainder without changing total time.
  if(frames.length>1 && frames.at(-1).durationMs<1){const last=frames.pop();frames.at(-1).durationMs+=last.durationMs;}
  // A sheet that was chosen to have fewer frames: each is shown at its own time, and for as long as those left out after it.
  const {of,keep}=project.sheetFrames??{};
  return of===frames.length?keep.map((n,i)=>({time:frames[n].time,durationMs:((frames[keep[i+1]]?.time??project.duration)-frames[n].time)*1000})):frames;
}
/** Raw RGBA copy: never premultiply straight-alpha PNG pixels during atlas packing. */
export function copyPixels(source,sw,sh,target,tw,x,y,padding=0) {
  const rowBytes=sw*4;
  for(let yy=-padding;yy<sh+padding;yy++) {
    const src=Math.max(0,Math.min(sh-1,yy))*rowBytes;
    const dest=((y+yy)*tw+x)*4;
    target.set(source.subarray(src,src+rowBytes),dest);
    for(let pad=1;pad<=padding;pad++) {
      target.copyWithin(dest-pad*4,dest,dest+4);
      target.copyWithin(dest+rowBytes+(pad-1)*4,dest+rowBytes-4,dest+rowBytes);
    }
  }
}
// A combat move is wide and lasts up to seven seconds. Only its sheet may have twice the usual area, so no frame is dropped.
export const sheetPixels=move=>move?2*LIMITS.atlasPixels:LIMITS.atlasPixels;
const pixelsFor=(project,{pixels})=>pixels??sheetPixels(project.provenance?.path?.startsWith?.('src/fx/moves/'));
function layoutForColumns(project,count,columns,padding,pixels) {
  if(!Number.isInteger(columns)||columns<1||columns>count)throw new Error('Atlas columns must be an integer from 1 to frame count');
  if(!Number.isInteger(padding)||padding<0||padding>8)throw new Error('Atlas padding must be 0–8 pixels');
  const rows=Math.ceil(count/columns),cellW=project.width+padding*2,cellH=project.height+padding*2;
  const width=columns*cellW,height=rows*cellH;
  let limitError;
  if(width>8192||height>8192)limitError='Atlas exceeds the 8192 pixel edge budget. Change columns or lower resolution.';
  else if(width*height>pixels)limitError='Atlas exceeds '+pixels/1048576+' megapixel memory budget. Lower resolution or frame count.';
  return {columns,padding,cellW,cellH,width,height,limitError};
}
function usualLayout(project,count,options) {
  const columns=options.columns, padding=options.padding??2, pixels=pixelsFor(project,options);
  const standard=layoutForColumns(project,count,columns??Math.min(8,Math.ceil(Math.sqrt(count))),padding,pixels);
  if(columns!=null || !standard.limitError)return standard;
  // Old projects only store frame dimensions and FPS. Choose the same packing
  // for a fresh export and for a later render of the embedded project.
  let best;
  const maxColumns=Math.min(count,Math.floor(8192/standard.cellW));
  for(let n=1;n<=maxColumns;n++){
    const layout=layoutForColumns(project,count,n,padding,pixels);
    if(!layout.limitError && (!best || Math.max(layout.width,layout.height)<Math.max(best.width,best.height)))best=layout;
  }
  return best??standard;
}
// `sheet` is a setting of the saved work, or of the project embedded in its
// export, so both give the same sheet. The usual columns come first. Others are
// chosen only when those are too large and every frame still fits. The number of
// frames never depends on it, and columns chosen by hand always win.
export function atlasLayout(project,count,options={}) {
  const usual=usualLayout(project,count,options),sheet=options.sheet??project.sheet;
  if(!sheet||options.columns!=null||Math.max(usual.width,usual.height)<=sheet.maxSize)return usual;
  const columns=columnsWithin(count,usual.cellW,usual.cellH,sheet.maxSize);
  return columns?layoutForColumns(project,count,columns,usual.padding,pixelsFor(project,options)):usual;
}
export function buildAtlas(project,options={}) {
  const schedule=frameSchedule(project), count=schedule.length;
  const {columns,padding,cellW,cellH,width,height,limitError}=atlasLayout(project,count,options);
  if(limitError)throw new Error(limitError);
  const rgba=new Uint8ClampedArray(width*height*4),compiled=compileProject(project),frames=[];
  let clippedFrames=0,totalRenderMs=0;
  for(let i=0;i<count;i++) {
    const {time,durationMs}=schedule[i], result=renderProject(project,time,{...options,background:null,compiled});
    const x=(i%columns)*cellW+padding,y=Math.floor(i/columns)*cellH+padding;
    copyPixels(result.rgba,project.width,project.height,rgba,width,x,y,padding);
    if(result.stats.clipped)clippedFrames++; totalRenderMs+=result.stats.renderMs;
    frames.push(atlasFrame(project,i,x,y,durationMs));
  }
  const metadata=atlasMetadata(project,frames,{width,height,padding},options.pass);
  // Standalone catalog sheets have no binding to carry the origin of an
  // off-centre source. Record it in pixels and normalized frame coordinates.
  // Authored layer translations move the image, never its attachment point.
  const offset=project.params?.upstream&&project.provenance?.renderOffset;
  if(offset&&Number.isFinite(offset.x)&&Math.abs(offset.x)<=project.width/2&&
      Number.isFinite(offset.y)&&Math.abs(offset.y)<=project.height/2){
    const pivot=metadata.meta.vfx.pivot;
    pivot.x+=offset.x;
    pivot.y+=offset.y;
    for(const frame of frames)frame.pivot={x:pivot.x/project.width,y:pivot.y/project.height};
  }
  noteAssembly(metadata.meta.vfx,project,schedule);
  const stats={frameCount:count,clippedFrames,totalRenderMs,rgbaBytes:rgba.byteLength};
  return {width,height,rgba,metadata,stats};
}

// What the file of an assembled layer says beside its frames: modules cut off at the start, the scale it was drawn at for the sheet, the
// frames left out, and in a long one those where something begins. A separate material says the scale and the frames, if somebody chose
// them. Nothing of it for a layer that is as it always was.
function noteAssembly(vfx,project,schedule){
  const {assembly,kitMaterial,sheetScale}=project.provenance??{},stored=project.params?.upstream?.assembly;
  if(!(assembly&&stored)&&!kitMaterial)return;
  if(assembly?.beforeFirstFrame)vfx.beforeFirstFrame=structuredClone(assembly.beforeFirstFrame);
  if(sheetScale)vfx.sheetScale=sheetScale;
  const {of,keep}=project.sheetFrames??{},thinned=of>schedule.length;
  if(thinned)Object.assign(vfx,{requestedFrames:of,omittedAtMs:omittedAt(Array.from({length:of},(_,n)=>n/project.fps),new Set(keep))});
  if(!stored||!thinned&&schedule.length<=LIMITS.frames)return;
  const {firm}=momentsOf(stored,project.seed,of??schedule.length);
  vfx.keyFrames=thinned?firm.map(n=>keep.indexOf(n)).filter(n=>n>=0):firm;
}
/** The times in milliseconds of the frames that are not in a sheet. */
export const omittedAt=(times,keep)=>times.filter((_,n)=>!keep.has(n)).map(t=>Math.round(t*1e6)/1e3);

export function atlasFrame({id,width:w,height:h},i,x,y,duration,pivot={x:.5,y:.5}) {
  return {filename:`${id}_${String(i).padStart(3,'0')}`,frame:{x,y,w,h},rotated:false,trimmed:false,
    spriteSourceSize:{x:0,y:0,w,h},sourceSize:{w,h},duration,pivot};
}

export function atlasMetadata(project,frames,{width,height,padding},pass='composite') {
  const count=frames.length;
  let fingerprint=2166136261;for(let i=0;i<project.source.length;i++)fingerprint=Math.imul(fingerprint^project.source.charCodeAt(i),16777619)>>>0;
  const metadata={frames,meta:{app:'Pixel VFX Studio',version:'1',image:`${project.id}.${pass}.png`,format:'RGBA8888',size:{w:width,h:height},scale:'1',frameTags:[{name:project.id,from:0,to:count-1,direction:'forward'}],vfx:{schema:'vfx-studio/atlas@1',sourceFingerprint:`fnv1a32:${fingerprint.toString(16).padStart(8,'0')}`,options:{...project.params},composition:project.composition?{schema:project.composition.schema,groups:project.composition.inputs.map(x=>({id:x.id,name:x.name,sourceId:x.project.id,seed:x.project.seed,duration:x.project.duration}))}:undefined,layers:structuredClone(project.layers??{}),layerOrder:[...(project.layerOrder??[])],renderer:{name:'pixelfx painter',revision:'a84159688af3ca37a4be05a0d422b94451b2e24e',license:'MIT',notice:'vendor/pixelfx/LICENSE'},durationMs:project.duration*1000,fps:project.fps,seed:project.seed,loop:!!project.loop,pivot:{x:project.width/2,y:project.height/2},pass,alphaMode:'straight',colorSpace:'srgb',filter:'nearest',padding,extrudedPixels:padding,lightEncoding:pass==='light'?'straight-rgb-normalized-by-max-channel-alpha':'none',compositeWarning:'Composite PNG is alpha-compatible, not exact additive over arbitrary backgrounds. Preserve color/light passes for exact additive compositing.',sourceProject:`${project.id}.vfx.json`}}};
  return metadata;
}
