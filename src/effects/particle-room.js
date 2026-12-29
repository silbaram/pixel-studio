import {Painter} from '../../vendor/pixelfx/painter.js';
import {compileProject, LIMITS} from '../core/runtime.js';
import {createParticleLabPreview, inspectParticleLabDocument, particleOptionSpecs} from './particle-lab.js';

// A layer of particles is painted into a picture of its own, 192 cells square unless it was given
// another size, before it is put on the stage. What flies past the border of that picture is gone
// for the stage and for every sheet, and the sheet itself cannot tell. This finds it: the layer is
// drawn by its own code, and only what falls outside is looked at.
class Outside extends Painter {
  constructor(width,height){
    super({w:width,h:height,color:new Uint32Array(1),light:new Uint32Array(1)});
    this.place(width/2,height/2);
    this.width=width;this.height=height;this.lost=false;
    // Shapes are cut to the frame before they reach a cell, so the frame has to be wider.
    this.far={ox:-width*64,oy:-height*64,w:width*129,h:height*129};
    Object.assign(this,this.far);
  }
  // Fading, dithering and rounding stay the painter's own: the cell is written into a frame of one.
  cell(plane,sx,sy,write){
    if(this.lost||(sx>=0&&sy>=0&&sx<this.width&&sy<this.height))return;
    this.ox=sx;this.oy=sy;this.w=this.h=1;this[plane][0]=0;
    write();
    Object.assign(this,this.far);
    if(plane==='C'?this.C[0]>>>24:this.L[0]&0xffffff)this.lost=true;
  }
  put(sx,sy,c,a){this.cell('C',sx,sy,()=>super.put(sx,sy,c,a));}
  blendPx(sx,sy,c,a){this.cell('C',sx,sy,()=>super.blendPx(sx,sy,c,a));}
  add(sx,sy,c,k){this.cell('L',sx,sy,()=>super.add(sx,sy,c,k));}
  // Most grains are well inside, and are not drawn at all.
  inside(x,y,r){
    const sx=this.toX(x,y),sy=this.toY(x,y);
    return this.lost||(sx-r>=1&&sy-r>=1&&sx+r<=this.width-1&&sy+r<=this.height-1);
  }
  disc(x,y,r,c,a){if(!this.inside(x,y,r+1))super.disc(x,y,r,c,a);}
  circle(x,y,r,c,a){if(!this.inside(x,y,r+1))super.circle(x,y,r,c,a);}
  glow(x,y,r,c,k){if(!this.inside(x,y,r+1))super.glow(x,y,r,c,k);}
  line(x0,y0,x1,y1,c,a){if(!this.inside(x0,y0,1)||!this.inside(x1,y1,1))super.line(x0,y0,x1,y1,c,a);}
}

// Draws one layer at one moment and tells whether something of it falls outside.
function outsideOf(document){
  const project=createParticleLabPreview(document),{layers}=compileProject(project);
  const outside=new Outside(project.width,project.height),ctx={seed:project.seed,params:project.params};
  return {project,layers,misses(layer,time){
    outside.lost=false;
    layer.draw(outside,time,ctx);
    return outside.lost;
  }};
}
/** Asked for any moment of a particle document: does its picture miss something then? */
export function particleCutter(document){
  const {layers,misses}=outsideOf(document);
  return time=>layers.some(layer=>misses(layer,time));
}
// The pictures of a sheet of its own in which something is cut, and by which layer. `any` stops at the first.
function cutFrames(document,any=false){
  const {project,layers,misses}=outsideOf(document);
  const frames=Math.max(1,Math.round(project.duration*project.fps));
  const cut=new Set(),each=new Map();
  for(const layer of layers)for(let i=0;i<frames;i++){
    if(!misses(layer,i/project.fps))continue;
    cut.add(i);each.set(layer.id,(each.get(layer.id)??0)+1);
    if(any)return {frames,cut:1,each};
  }
  return {frames,cut:cut.size,each};
}
const whole=document=>!cutFrames(document,true).cut;

// What can be turned to keep everything, as values that are easily typed. One is changed at a time and
// the others stay, for they work together: a speed that is safe for small grains is not for large ones.
const limit=key=>particleOptionSpecs.find(spec=>spec.key===key);
const turns={
  speed:[now=>now>100?10:now>20?5:1,limit('speed').min],
  speedVariation:[()=>.1,limit('speedVariation').min],
  drag:[()=>.5,limit('drag').max],
  size:[now=>now>2?.5:.25,limit('size').min]
};
export const roomKeys=Object.keys(turns);
function steps(now,by,end){
  const down=end<now,list=[];
  for(let n=down?Math.ceil(now/by)-1:Math.floor(now/by)+1;down?n*by>end:n*by<end;n+=down?-1:1)list.push(Number((n*by).toFixed(2)));
  return now===end?[]:[...list,end];
}
// The nearest of them with which nothing of the layer is lost. It has been drawn, not worked out.
function nearest(document,emitter,key){
  const [step,end]=turns[key],now=emitter.options[key],values=steps(now,step(now),end);
  const fits=value=>whole({...document,emitters:[{...emitter,options:{...emitter.options,[key]:value}}],...(document.groups&&{groups:[]})});
  if(!values.length||!fits(values.at(-1)))return null;
  let bad=-1,good=values.length-1;
  while(good-bad>1){const middle=(good+bad)>>1;if(fits(values[middle]))good=middle;else bad=middle;}
  return values[good];
}
// The smallest wider picture that holds everything and still makes a sheet. The centre stays where it is.
function wider(document){
  for(let by=32;;by+=32){
    const width=Math.min(LIMITS.dimension,document.width+by),height=Math.min(LIMITS.dimension,document.height+by);
    const next={...document,width,height};
    if(whole(next))return inspectParticleLabDocument(next).exportStatus.ready?{width,height}:null;
    if(width===LIMITS.dimension&&height===LIMITS.dimension)return null;
  }
}

/** Only how many pictures are cut, without what to do about it. */
export function countParticleRoom(document){
  const {frames,cut}=cutFrames(document);
  return {width:document.width,height:document.height,frames,cut};
}
/** What a particle document loses at the border of its own picture, and what would keep all of it. The document is only read. */
export function inspectParticleRoom(input,{canvas=false}={}){
  const {document}=inspectParticleLabDocument(input,{checkAtlas:false}),{width,height}=document;
  const {frames,cut,each}=cutFrames(document);
  const layers=[...each].map(([id,count])=>{
    const emitter=document.emitters.find(item=>item.id===id),advice={};
    for(const key of roomKeys){const value=nearest(document,emitter,key);if(value!==null)advice[key]=value;}
    return {id,name:emitter.name??null,preset:emitter.preset,cut:count,now:Object.fromEntries(roomKeys.map(key=>[key,emitter.options[key]])),advice};
  });
  return {width,height,frames,cut,layers,...(canvas&&cut?{canvas:wider(document)}:{})};
}
