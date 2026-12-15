// Run from the repository root. --write regenerates the compact padding map.
// The default run checks the map and compares against the live renderers.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {clearFrame,createFrame,createFx} from '../upstream/src/core/fx.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {materialSources,createPart} from '../src/effects/material-parts/index.js';
import {currentQuality,qualityStyle,enhance} from '../src/effects/material-parts/quality.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {renderPadding} from '../src/effects/render-padding.js';
import {catalog,createGuidedCue,createCatalogCueProject} from '../src/core/guided-authoring.js';
import {materialPresets,applyMaterialPreset} from '../src/effects/material-presets.js';
import {ringPresets,applyRingPreset} from '../src/effects/ground-ring-presets.js';
import {compileProject,renderProject} from '../src/core/runtime.js';

const records=[],margin=96;
const dir='artifacts/render-bounds';
mkdirSync(dir,{recursive:true});
const write=process.argv.includes('--write');
let mode;
function record(id,w,h,frames){
  const row={id,w,h,frames,color:[0,0,0,0],light:[0,0,0,0],touched:0,overflow:0,max:0,peak:-1};
  records.push(row);
  return row;
}

function measure(row,{color,light,w,h},at){
  const x0=(w-row.w)/2,y0=(h-row.h)/2,x1=x0+row.w-1,y1=y0+row.h-1;
  let hits=0,touched=false;
  for(let i=0;i<color.length;i++){
    const solid=color[i]>>>24,glow=light[i]&0xffffff;
    if(!solid&&!glow)continue;
    const x=i%w,y=(i/w)|0;
    if(x>x0&&x<x1&&y>y0&&y<y1)continue;
    if(x>=x0&&x<=x1&&y>=y0&&y<=y1){touched=true;continue;}
    hits++;
    if(solid)include(row.color,x0-x,y0-y,x-x1,y-y1);
    if(glow)include(row.light,x0-x,y0-y,x-x1,y-y1);
  }
  if(touched)row.touched++;
  if(hits)row.overflow++;
  if(hits>row.max){row.max=hits;row.peak=at;}
}
function include(box,l,t,r,b){
  box[0]=Math.max(box[0],l);box[1]=Math.max(box[1],t);
  box[2]=Math.max(box[2],r);box[3]=Math.max(box[3],b);
}
// Compare in world space. A zero RGB additive pixel contributes no light,
// even if the painter wrote an opaque high byte.
function verify(ref,frame,row,at,x=0,y=0,view){
  const dx=(ref.w-frame.w)/2-x,dy=(ref.h-frame.h)/2-y;
  const left=view?.left??0,top=view?.top??0;
  const right=left+(view?.w??frame.w),bottom=top+(view?.h??frame.h);
  for(let j=0,i=0;j<ref.h;j++)for(let k=0;k<ref.w;k++,i++){
    const u=k-dx,v=j-dy;
    const index=u>=left&&v>=top&&u<right&&v<bottom?v*frame.w+u:-1;
    if(ref.color[i]!==(index<0?0:frame.color[index])||
      (ref.light[i]&0xffffff)!==(index<0?0:frame.light[index]&0xffffff)){
      throw Error(row.id+' frame '+at+' mismatch at '+[u,v]);
    }
  }
}
function parts(){
  const sources=new Map(materialSources.map(({id,meta})=>[id,meta.options]));
  for(const p of materialCatalog){
    const {seed,palette}=sources.get(p.source),quality=mode==='raw'?undefined:currentQuality(p.id,{});
    if(mode==='raw'&&!currentQuality(p.id,{}))continue;
    const stylePass=quality&&qualityStyle(p.source,[{id:p.id,quality}]);
    const player=createPart(p.source,p.key,{seed,palette,stylePass});
    const [w,h]=p.size,[ox,oy]=p.origin;
    const row=record(p.id,w,h,p.frames);
    const frame=createFrame(w+2*margin,h+2*margin,-ox-margin,-oy-margin);
    const check=!write&&renderPadding[p.id]&&mode==='parts';
    const bundle=check&&createBundlePlayer({...newBundle(),timing:'original',layers:[newMaterialLayer(p.id)]});
    if(check){
      const cue=createGuidedCue(partEffectId(p));
      const project=createCatalogCueProject(cue,5);
      if(project.width!==bundle.frame.w||project.height!==bundle.frame.h)throw Error('Frame disagreement '+p.id);
    }
    for(let at=0;at<p.frames;at++){
      if(at)player.update(1/30);
      player.draw(clearFrame(frame));
      if(quality&&!stylePass)enhance(frame,p,at,quality);
      measure(row,frame,at);
      if(check)verify(frame,bundle.render(at),row,at,0,0,bundle.view);
    }
    if(records.length%100===0)console.log(records.length,p.id);
  }
}
function project(cue,id){
  const p=createCatalogCueProject(cue,5);
  const {width:w,height:h}=p,frames=Math.ceil(p.duration*30-1e-9);
  const row=record(id,w,h,frames);
  const padded=x=>x+8*Math.floor((512-x)/8);
  const ref={...p,width:Math.min(w+2*margin,padded(w)),height:Math.min(h+2*margin,padded(h))};
  const compiled=compileProject(ref);
  const native=compileProject(p);
  for(let at=0;at<frames;at++){
    const {frame,stats}=renderProject(ref,at/30,{compiled});
    if(stats.clipped)row.clipped=true;
    measure(row,frame,at);
    if(!write)verify(frame,renderProject(p,at/30,{compiled:native}).frame,row,at);
  }
}
async function originals(){
  for(const {id,upstream} of catalog.effects){
    if(!upstream){project(createGuidedCue(id),id);continue;}
    const mod=await import('../upstream/'+upstream.path);
    const [w,h]=upstream.size,[x,y]=upstream.origin;
    const rx=Math.max(4,x,w-x),ry=Math.max(4,y,h-y);
    const row=record(id,2*rx,2*ry,Math.ceil(upstream.duration*30-1e-9));
    const frame=createFrame(row.w+2*margin,row.h+2*margin),player=createFx(mod,{x:rx+margin,y:ry+margin});
    const p=createCatalogCueProject(createGuidedCue(id),5),compiled=compileProject(p);
    const {x:offsetX,y:offsetY}=p.layers.upstream;
    for(let at=0;at<row.frames;at++){
      if(at)player.update(1/30);
      player.draw(clearFrame(frame));
      measure(row,frame,at);
      if(!write)verify(frame,renderProject(p,at/30,{compiled}).frame,row,at,offsetX,offsetY);
    }
  }
}
function basics(){
  for(const {id,options} of catalog.materials)for(const style of options[0].values){
    const cue=createGuidedCue(id);
    cue.options.style=style;
    if(mode==='limits'){
      for(const o of options)if(o.type==='number')cue.options[o.key]=o.max;
      project(cue,id+'/'+style);
      continue;
    }
    project(cue,id+'/'+style);
    for(const preset of materialPresets(id)){
      const variant=applyMaterialPreset(structuredClone(cue),preset);
      if(variant.options.style===style)project(variant,id+'/'+style+'/'+preset.name);
    }
    if(id==='part-ring')for(const preset of ringPresets){
      const variant=structuredClone(cue);
      applyRingPreset(variant,preset.id);
      project(variant,id+'/'+style+'/'+preset.id);
    }
  }
}
function generate(){
  const read=key=>JSON.parse(readFileSync(dir+'/'+key+'.json','utf8'));
  const pads=new Map();
  for(const row of [...read('parts'),...read('raw'),...read('originals')]){
    if(!row.overflow)continue;
    const pad=pads.get(row.id)??[0,0];
    for(const plane of [row.color,row.light])for(const [i,delta] of plane.entries()){
      if(delta>=margin)throw Error('Increase the reference frame for '+row.id);
      if(delta)pad[i%2]=Math.max(pad[i%2],4*Math.ceil((delta+2)/4));
    }
    pads.set(row.id,pad);
  }
  const values=[...pads].sort().map(([id,pad])=>"  '"+id+"':"+JSON.stringify(pad));
  const data='// Generated by tools/audit-render-bounds.mjs. Extra pixels on each side of the native frame.\n'+
    'export const renderPadding={\n'+values.join(',\n')+'\n};\n';
  const target='src/effects/render-padding.js';
  if(!write){
    if(data!==readFileSync(target,'utf8').replaceAll('\r',''))throw Error('Stale render padding');
  }else writeFileSync(target,data);
  console.log(pads.size,'render margins');
}
const scans={originals,basics,limits:basics,parts,raw:parts};
const only=process.argv[2]?.startsWith('--')?null:process.argv[2];
// Separate scans can run concurrently, then check the combined reports.
if(only==='reports'&&!write){generate();process.exit(0);}
if(only&&!Object.hasOwn(scans,only))throw Error('Unknown scan '+only);
for(mode of only?[only]:Object.keys(scans)){
  records.length=0;
  await scans[mode]();
  writeFileSync(dir+'/'+mode+'.json',JSON.stringify(records,null,2)+'\n');
  console.log(mode,records.length,records.reduce((n,r)=>n+r.frames,0),'frames',records.filter(r=>r.overflow).length,'with native overflow');
}
if(!only)generate();
