import {drawMaterial} from '../effects/material-parts/draw.js';
import {drawRingBand} from '../effects/ground-ring-band.js';
import {drawSpatialIce} from '../effects/spatial/ice-renderer.js';
import {drawAssembly} from '../effects/assembly/model.js';
import {drawKitMaterial} from '../effects/assembly/material.js';
import {drawBasicMaterial,drawBasicPiece} from '../effects/basic-materials/index.js';
import {rendererControls,validateEffectControls} from './effect-controls.js';
import {composeDefinition,validateCompositionMetadata} from './composition.js';
import {ASSEMBLY_FRAMES,validateSheet} from './sheet-size.js';
import {validateLayerTracks,sampleLayerConfig,TRACK_LIMITS} from './animation.js';
import { Painter } from '../../vendor/pixelfx/painter.js';
import * as math from '../../vendor/pixelfx/math.js';
import * as color from '../../vendor/pixelfx/color.js';

export const SCHEMA = 'vfx-studio/project@1';
export const LIMITS = Object.freeze({ dimension: 512, pixels: 262144, frames: 256, layers: 24, sourceBytes: 100000, atlasPixels: 16777216 });
export const fx = Object.freeze({ ...math, ...color, compose:composeDefinition, drawSpatialIce,drawMaterial,drawRingBand,drawAssembly,drawKitMaterial,drawBasicMaterial,drawBasicPiece,
  bezier: (a, b, c, d, t) => [0, 1].map(i => (1-t)**3*a[i] + 3*(1-t)**2*t*b[i] + 3*(1-t)*t*t*c[i] + t**3*d[i]),
});
/** How many frames a project may have. A long assembly keeps its 30 frames a second; the area of its sheet is limited as that of any other. */
export const frameLimit=project=>project.params?.upstream?.assembly?ASSEMBLY_FRAMES:LIMITS.frames;
// The frames of the whole length that a sheet with fewer of them keeps. It counts only for the length it was made for.
function validateSheetFrames(value,most){
  if(!value||typeof value!=='object'||Object.keys(value).sort().join()!=='keep,of'||!Number.isInteger(value.of)||value.of<1||value.of>most||
    !Array.isArray(value.keep)||value.keep[0]!==0||value.keep.some((n,i)=>!Number.isInteger(n)||n>=value.of||i&&n<=value.keep[i-1]))
    throw new Error('sheetFrames must list increasing frames from 0');
}
const safeLayerId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,48}$/.test(id)&&!['__proto__','prototype','constructor'].includes(id);
function finite(value, name, lo, hi) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < lo || value > hi) throw new Error(`${name} must be a finite number between ${lo} and ${hi}`);
}
export function validateProject(project) {
  if (!project || typeof project !== 'object' || Array.isArray(project)) throw new Error('Project must be an object');
  if (project.schema !== SCHEMA) throw new Error(`Unsupported project schema: ${project.schema}`);
  if (typeof project.id!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(project.id)) throw new Error('Project id must be a safe 1–64 character identifier');
  for (const key of ['width', 'height']) {
    finite(project[key], key, 8, LIMITS.dimension);
    if (!Number.isInteger(project[key])) throw new Error(`${key} must be an integer`);
  }
  finite(project.fps, 'fps', 1, 120);
  finite(project.duration, 'duration', 1 / 120, 30);
  if (Math.ceil(project.duration * project.fps - 1e-9) > frameLimit(project)) throw new Error(`Export exceeds ${frameLimit(project)} frames. Lower FPS or duration.`);
  finite(project.seed, 'seed', 0, 4294967295);
  if (!Number.isInteger(project.seed)) throw new Error('seed must be an unsigned integer');
  if (typeof project.source !== 'string' || project.source.length > LIMITS.sourceBytes) throw new Error(`source must be a string under ${LIMITS.sourceBytes} characters`);
  if (typeof project.name !== 'string' || project.name.length > 120) throw new Error('name must be a string under 120 characters');
  if(project.loop!==undefined&&typeof project.loop!=='boolean')throw new Error('loop must be a boolean');
  if(project.params!==undefined&&(!project.params||typeof project.params!=='object'||Array.isArray(project.params)))throw new Error('params must be an object');
  validateEffectControls(project);
  for (const {key,min,max,default:value} of rendererControls) finite(project.params?.[key] ?? value, key, min, max);
  if(project.layerOrder!==undefined&&(!Array.isArray(project.layerOrder)||project.layerOrder.length>LIMITS.layers||project.layerOrder.some(id=>!safeLayerId(id))||new Set(project.layerOrder).size!==project.layerOrder.length))throw new Error('layerOrder must be a unique list of layer ids');
  let keyCount=0;
  if(project.layers!==undefined&&(!project.layers||typeof project.layers!=='object'||Array.isArray(project.layers)||Object.keys(project.layers).length>LIMITS.layers))throw new Error('layers must be an object with at most 24 entries');
  for (const [id, layer] of Object.entries(project.layers ?? {})) {
    if(!safeLayerId(id))throw new Error('Layer config ids must be safe identifiers');
    keyCount+=validateLayerTracks(layer?.tracks,project.duration,`layer ${id}`);
    if(keyCount>TRACK_LIMITS.totalKeys)throw new Error(`Project exceeds ${TRACK_LIMITS.totalKeys} keyframes`);
    if (!layer || typeof layer !== 'object' || Array.isArray(layer)) throw new Error(`Invalid layer ${id}`);
    if(layer.enabled!==undefined&&typeof layer.enabled!=='boolean')throw new Error(`Layer ${id} enabled must be boolean`);
    finite(layer.opacity ?? 1, `layer ${id} opacity`, 0, 1);
    for(const key of ['x','y'])finite(layer[key]??0,`layer ${id} ${key}`,-2048,2048);
    finite(layer.scale??1,`layer ${id} scale`,.1,3);finite(layer.angle??0,`layer ${id} angle`,-36000,36000);
    finite(layer.timeOffset??0,`layer ${id} timeOffset`,-30,30);finite(layer.timeScale??1,`layer ${id} timeScale`,.1,4);
    if (layer.start !== undefined) finite(layer.start, `layer ${id} start`, 0, project.duration);
    if (layer.end !== undefined) finite(layer.end, `layer ${id} end`, 0, project.duration);
    if (layer.start !== undefined && layer.end !== undefined && layer.end < layer.start) throw new Error(`Layer ${id} end precedes start`);
  }
  validateCompositionMetadata(project);
  if(project.sheet!==undefined)validateSheet(project.sheet);
  if(project.sheetFrames!==undefined)validateSheetFrames(project.sheetFrames,frameLimit(project));
  return project;
}
/** Trusted local source only. Browser callers MUST use worker-client for timeout/isolation. */
export function compileProject(project) {
  validateProject(project);
  const definition = new Function('fx', `"use strict";\n${project.source}\n//# sourceURL=vfx-user-effect.js`)(fx);
  if (!definition || !Array.isArray(definition.layers) || definition.layers.length < 1 || definition.layers.length > LIMITS.layers) throw new Error(`Source must return {layers: [...]} with 1–${LIMITS.layers} layers`);
  const ids = new Set();
  for (const layer of definition.layers) {
    if (!layer || !safeLayerId(layer.id) || ids.has(layer.id)) throw new Error('Each layer needs a unique safe id');
    ids.add(layer.id);
    if(layer.sourceDuration!==undefined)finite(layer.sourceDuration,`layer ${layer.id} sourceDuration`,1/120,30);
    if(layer.sourceLoop!==undefined&&typeof layer.sourceLoop!=='boolean')throw new Error('layer sourceLoop must be boolean');
    if (typeof layer.draw !== 'function') throw new Error(`Layer ${layer.id} needs draw(p, t, ctx)`);
    if (layer.start !== undefined) finite(layer.start, `layer ${layer.id} start`, 0, project.duration);
    if (layer.end !== undefined) finite(layer.end, `layer ${layer.id} end`, 0, project.duration);
    if ((layer.end ?? project.duration) < (layer.start ?? 0)) throw new Error(`Layer ${layer.id} end precedes start`);
  }
  return { source: project.source, duration: project.duration, layers: definition.layers };
}
export function compiledFor(project, compiled) {
  return compiled && compiled.source === project.source && compiled.duration === project.duration ? compiled : compileProject(project);
}
export function createFrame(w, h) { return { w, h, ox: 0, oy: 0, color: new Uint32Array(w*h), light: new Uint32Array(w*h) }; }
class ScaledPainter extends Painter {
  placeScaled(x,y,scale,angle=0) { super.place(x,y,false,angle); this.scale=scale; this.cs*=scale; this.sn*=scale; return this; }
  fromX(x,y) { return super.fromX(x,y)/(this.scale*this.scale); }
  fromY(x,y) { return super.fromY(x,y)/(this.scale*this.scale); }
  rect(x,y,w,h,c,a=1) { return this.shade(x,y,x+w,y+h,(lx,ly,out)=>{if(lx>=x&&ly>=y&&lx<x+w&&ly<y+h){out.c=c;out.a=a;}}); }
  // Bitmap operations use dot to emit source cells. When magnified, each cell
  // covers its transformed rectangle. Other callers of dot still draw points.
  bitmapCells() {
    if(this.scale<=1)return this;
    return {dot:(x,y,c,a)=>this.rect(Math.floor(x),Math.floor(y),1,1,c,a)};
  }
  sprite(rows,palette,x,y,options) {
    const target=(options?.scale??1)===1?this.bitmapCells():this;
    return super.sprite.call(target,rows,palette,x,y,options);
  }
  mask(m,x,y,c,a) { return super.mask.call(this.bitmapCells(),m,x,y,c,a); }
  outline(m,x,y,c,a) { return super.outline.call(this.bitmapCells(),m,x,y,c,a); }
  glow(x,y,r,c,k) { return super.glow(x,y,r*this.scale,c,k); }
  glowLine(x0,y0,x1,y1,r,c,k) { return super.glowLine(x0,y0,x1,y1,r*this.scale,c,k); }
  glowRing(x,y,r,w,c,k) { return super.glowRing(x,y,r*this.scale,w*this.scale,c,k); }
}
// `area` is for callers that know where the picture is: outside of it every cell of
// both planes is empty.
const whole=frame=>({x:0,y:0,width:frame.w,height:frame.h});
export function frameToRGBA(frame, pass='composite', background=null, area=whole(frame)) {
  if (!['composite','color','light'].includes(pass)) throw new Error('Pass must be composite, color, or light');
  const output = new Uint8ClampedArray(frame.w*frame.h*4);
  const bg = typeof background === 'string' ? color.hex(background) : background;
  // Most cells of a preview are empty, and show the background as it is.
  if(bg!==null)new Uint32Array(output.buffer).fill(0xff000000|bg);
  for(let y=area.y; y<area.y+area.height; y++)for(let i=y*frame.w+area.x, end=i+area.width; i<end; i++) {
    if(!(frame.color[i]|frame.light[i]))continue;
    const c = pass === 'light' ? 0 : frame.color[i];
    const l = pass === 'color' ? 0 : frame.light[i];
    if(!(c>>>24)&&!(l&0xffffff))continue;
    const alpha = (c>>>24)/255;
    let r=(c&255)*alpha, g=((c>>>8)&255)*alpha, b=((c>>>16)&255)*alpha;
    const lr=l&255, lg=(l>>>8)&255, lb=(l>>>16)&255;
    let a;
    if (bg !== null) {
      r+=(bg&255)*(1-alpha); g+=((bg>>>8)&255)*(1-alpha); b+=((bg>>>16)&255)*(1-alpha);
      r+=lr; g+=lg; b+=lb; a=1;
    } else {
      r+=lr; g+=lg; b+=lb;
      // Straight-alpha approximation for portable PNG. True additive data is also exported separately.
      a=Math.min(1, Math.max(alpha,lr/255,lg/255,lb/255));
      if(a>0) { r/=a; g/=a; b/=a; }
    }
    const j=i*4; output[j]=r; output[j+1]=g; output[j+2]=b; output[j+3]=a*255;
  }
  return output;
}
export function inspectFrame(frame,pass='composite',area=whole(frame)) {
  const includeColor=pass!=='light',includeLight=pass!=='color';
  const {w,h,color,light}=frame;
  let minX=w,minY=h,maxX=-1,maxY=-1,colorPixels=0,lightPixels=0,edgePixels=0;
  for(let y=area.y;y<area.y+area.height;y++)for(let x=area.x,i=y*w+x;x<area.x+area.width;x++,i++) {
    // Most cells are empty in both planes.
    if(!(color[i]|light[i]))continue;
    const c=color[i]>>>24, l=light[i]&0xffffff;
    // Channel counts describe the source buffers; bounds and clipping describe the selected pass.
    if(c) colorPixels++; if(l) lightPixels++;
    if((includeColor && c) || (includeLight && l)) { if(x<minX)minX=x; if(x>maxX)maxX=x; if(y<minY)minY=y; maxY=y; if(x===0||y===0||x===w-1||y===h-1)edgePixels++; }
  }
  return {colorPixels,lightPixels,edgePixels,bounds:maxX<0?null:{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1},clipped:edgePixels>0};
}
export function renderProject(project, time, options={}) {
  validateProject(project); finite(time,'time',-3600,3600);
  const compiled=compiledFor(project, options.compiled);
  const frame=createFrame(project.width,project.height);
  const active=time>=0 && (project.loop || time<project.duration);
  const t=project.loop ? ((time%project.duration)+project.duration)%project.duration : time;
  const layers=[];
  const order=new Map((project.layerOrder??[]).map((id,index)=>[id,index]));
  const orderedLayers=[...compiled.layers].sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity));
  const describe=(layer,cfg)=>({id:layer.id,name:String(layer.name??layer.id),start:cfg.start??layer.start??0,end:cfg.end??layer.end??project.duration,enabled:cfg.enabled!==false&&!options.disabledLayers?.includes(layer.id),opacity:cfg.opacity??1,x:cfg.x??0,y:cfg.y??0,angle:cfg.angle??0,scale:cfg.scale??1,timeOffset:cfg.timeOffset??0,timeScale:cfg.timeScale??1,tracks:cfg.tracks??{}});
  const startClock=performance.now();
  let drawn=0,bounds;
  if (active) {
    for(const layer of orderedLayers) {
      const cfg=sampleLayerConfig(project.layers?.[layer.id] ?? {},t);
      const start=cfg.start ?? layer.start ?? 0, end=cfg.end ?? layer.end ?? project.duration;
      const enabled=cfg.enabled!==false&&!options.disabledLayers?.includes(layer.id);
      layers.push(describe(layer,cfg));
      const sampleTime=(t-(cfg.timeOffset??0))*(cfg.timeScale??1);
      if(!enabled||t<start||t>=end||sampleTime<0||(layer.sourceLoop!==true&&sampleTime>=(layer.sourceDuration??project.duration)))continue;
      const p=new ScaledPainter(frame).placeScaled(project.width/2+(cfg.x??0),project.height/2+(cfg.y??0),(project.params?.scale??1)*(cfg.scale??1),((project.params?.angle??0)+(cfg.angle??0))*Math.PI/180);
      p.fade=cfg.opacity??1; p.lightK=project.params?.intensity??1;
      const ctx={seed:project.seed,duration:project.duration,progress:sampleTime/project.duration,localTime:(t-start)*(cfg.timeScale??1),timelineTime:t,sourceTime:sampleTime,params:project.params??{},width:project.width,height:project.height,fx};
      // The first layer to draw finds an empty frame. If it stays the only one, what
      // it says about its picture goes for all of it.
      ctx.blank=!drawn++;
      layer.draw(p,sampleTime,ctx);
      bounds=drawn===1?ctx.bounds:undefined;
    }
  } else {
    for(const layer of orderedLayers) layers.push(describe(layer,sampleLayerConfig(project.layers?.[layer.id]??{},t)));
  }
  // Intermediate layers are composited directly from the two planes.
  if(options.planesOnly)return {frame,...(bounds===undefined?{}:{bounds})};
  const stats={...inspectFrame(frame,options.pass),renderMs:performance.now()-startClock,time:t};
  return {width:frame.w,height:frame.h,rgba:frameToRGBA(frame,options.pass??'composite',options.background??null),frame,layers,stats};
}
