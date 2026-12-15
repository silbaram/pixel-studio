import { compileProject, renderProject, validateProject, LIMITS } from './runtime.js';

export function frameSchedule(project) {
  validateProject(project);
  const count=Math.ceil(project.duration*project.fps-1e-9);
  const frames=Array.from({length:count},(_,i)=>({time:i/project.fps,durationMs:Math.min(1/project.fps,project.duration-i/project.fps)*1000}));
  // Ferrum requires >= 1 ms per frame. Merge a sub-millisecond remainder without changing total time.
  if(frames.length>1 && frames.at(-1).durationMs<1){const last=frames.pop();frames.at(-1).durationMs+=last.durationMs;}
  return frames;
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
function layoutForColumns(project,count,columns,padding) {
  if(!Number.isInteger(columns)||columns<1||columns>count)throw new Error('Atlas columns must be an integer from 1 to frame count');
  if(!Number.isInteger(padding)||padding<0||padding>8)throw new Error('Atlas padding must be 0–8 pixels');
  const rows=Math.ceil(count/columns),cellW=project.width+padding*2,cellH=project.height+padding*2;
  const width=columns*cellW,height=rows*cellH;
  let limitError;
  if(width>8192||height>8192)limitError='Atlas exceeds the 8192 pixel edge budget. Change columns or lower resolution.';
  else if(width*height>LIMITS.atlasPixels)limitError='Atlas exceeds 16 megapixel memory budget. Lower resolution or frame count.';
  return {columns,padding,cellW,cellH,width,height,limitError};
}
export function atlasLayout(project,count,options={}) {
  const columns=options.columns, padding=options.padding??2;
  const standard=layoutForColumns(project,count,columns??Math.min(8,Math.ceil(Math.sqrt(count))),padding);
  if(columns!=null || !standard.limitError)return standard;
  // Old projects only store frame dimensions and FPS. Choose the same packing
  // for a fresh export and for a later render of the embedded project.
  let best;
  const maxColumns=Math.min(count,Math.floor(8192/standard.cellW));
  for(let n=1;n<=maxColumns;n++){
    const layout=layoutForColumns(project,count,n,padding);
    if(!layout.limitError && (!best || Math.max(layout.width,layout.height)<Math.max(best.width,best.height)))best=layout;
  }
  return best??standard;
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
  const stats={frameCount:count,clippedFrames,totalRenderMs,rgbaBytes:rgba.byteLength};
  return {width,height,rgba,metadata,stats};
}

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
