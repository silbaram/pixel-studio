// The smoke bomb and the ground explosion for the comparison pages, the
// measurements and the tests: each layer on its own and the complete original
// effect. All go through the editor's own cue, so what is compared here is
// what a saved document draws.
import {createCatalogCueProject,createGuidedCue} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {partRenderBounds} from '../../src/effects/material-parts/render-bounds.js';

// `editions` are the confirmed versions, `drafts` the later drawings that are
// still under review. `edition` is the first one.
// Frames of the diagnosis first. `last` is the last frame with smoke in it.
export const effects={
  bomb:{
    source:'explosions/smoke-bomb',edition:'rolling-lumps',editions:['rolling-lumps','rolling-lumps-2'],drafts:[],
    length:150,last:143,shown:[29,36,60,90,101,113],seeds:[3,5,9,17,53,79,1234],
    kinds:{whole:'pixelfx-smoke-bomb',cloud:'extracted-smoke-bomb-pixels',vapour:'extracted-smoke-bomb-sim-vapour'},
    layers:{cloud:'pixels',vapour:'sim-vapour'}
  },
  blast:{
    source:'explosions/small-explosion',edition:'curling-smoke',editions:['curling-smoke','curling-smoke-4'],drafts:['curling-smoke-2','curling-smoke-3'],
    length:162,last:97,shown:[8,16,25,34,51,68],seeds:[7,3,9,17,53,79,1234],
    kinds:{whole:'pixelfx-small-explosion',smoke:'extracted-small-explosion-sim-smoke'},
    layers:{smoke:'sim-smoke'}
  }
};
// The original and every later drawing in the order they were made.
export const drawingsOf=name=>['',...[...effects[name].editions,...effects[name].drafts].sort()];
export const layerId=(name,kind)=>effects[name].source+'#'+effects[name].layers[kind];

export function smokeCue(name,kind,seed,edition){
  const {kinds,length}=effects[name],cue=createGuidedCue(kinds[kind]);
  cue.duration=length/30;
  cue.options.seed=seed;
  if(kind!=='whole')cue.options.timing='original';
  if(edition)cue.options.edition=edition;
  return cue;
}
const reader=project=>{
  const compiled=compileProject(project);
  return n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
};
// `x` and `y` are where the effect stands on the floor in this drawing.
export function smokeDrawing(name,kind,seed,edition){
  const project=createCatalogCueProject(smokeCue(name,kind,seed,edition),1);
  const [x,y]=kind==='whole'?[project.width/2,project.height/2]:partRenderBounds(getMaterial(layerId(name,kind))).origin;
  return {project,x,y,read:reader(project)};
}

// The complete new version with one of its three changes taken out again, to
// tell them apart. These only exist here: they rewrite the drawing code of a
// project in memory.
const causes={
  bomb:{
    size:[['const size=b.d<0?Math.max(.48+.8*h,1.02):.48+.8*h,','const size=1,'],['*(.6+1.4*e*e),side','*1.2,side']],
    flow:[['spin:h3<.72?side:-side,turn:b.wob+side*b.age*(.5+.6*h2)','spin:0,turn:0'],['spin:side,turn:e3*TAU+side*o*2.6','spin:0,turn:0']],
    tear:[['release:k*.7','release:0'],['release:.12+.62*o*(1.25-.5*e)','release:0']]
  },
  blast:{
    size:[['const size=(.5+e**1.4)*(1+.9*burnt*late)*(1+.3*ahead);','const size=1;'],['lead=share/Math.sqrt(share*share+.03)','lead=0']],
    flow:[['spin,turn:e3*Math.PI*2+spin*o*(burnt?1.6:2.6)','spin:0,turn:0'],
      ['const pull=sum?.9*smooth(.1,.55,o)*(burnt?1:.35):0;','const pull=0;']],
    tear:[['release:(burnt?.82:.85)*smooth(burnt?.25:.42,1,o)','release:0']]
  }
};
export const causeNames=Object.keys(causes.bomb);
export function smokeCause(name,cause,seed){
  const {project,x,y}=smokeDrawing(name,'whole',seed,effects[name].edition);
  const source=causes[name][cause].reduce((text,[from,to])=>{
    if(text.split(from).length!==2)throw Error('비교할 그리기 코드가 달라졌습니다: '+cause);
    return text.replace(from,()=>to);
  },project.source);
  const changed={...project,source};
  return {project:changed,x,y,read:reader(changed)};
}

export const backs={dark:0x211710,bright:0xebe2dd};
const alpha=(f,i)=>f.color[i]>>>24;
const brightness=c=>.299*(c&255)+.587*(c>>>8&255)+.114*(c>>>16&255);

// Pieces of smoke, and how torn their outline is: the square of the outline
// over the area, 1 for a smooth disc of pixels and more the more it is torn.
export function outline(f,limit=64){
  const seen=new Uint8Array(f.w*f.h),steps=[1,-1,f.w,-f.w];
  let pieces=0,total=0,sum=0;
  for(let i=0;i<seen.length;i++){
    if(seen[i]||alpha(f,i)<limit)continue;
    const cells=[i];
    let edge=0;
    seen[i]=1;
    for(const at of cells)for(const step of steps){
      const next=at+step,over=Math.abs(step)===1&&Math.floor(next/f.w)!==Math.floor(at/f.w);
      if(over||next<0||next>=seen.length||alpha(f,next)<limit){edge++;continue;}
      if(!seen[next]){seen[next]=1;cells.push(next);}
    }
    if(cells.length<12)continue;
    pieces++;
    total+=cells.length;
    // A disc of pixels has an outline of about 8 radii.
    sum+=edge*edge/(64/Math.PI);
  }
  return {pieces,torn:total?sum/total:0};
}
// How much the shading runs one way: 1 when it gets darker in the same
// direction everywhere, 0 when all directions cancel out.
export function lean(f,limit=190){
  let sx=0,sy=0,all=0;
  for(let y=1;y<f.h-1;y++)for(let x=1;x<f.w-1;x++){
    const i=y*f.w+x;
    if([i,i-1,i+1,i-f.w,i+f.w].some(at=>alpha(f,at)<limit))continue;
    const gx=brightness(f.color[i+1])-brightness(f.color[i-1]),gy=brightness(f.color[i+f.w])-brightness(f.color[i-f.w]);
    sx+=gx;sy+=gy;all+=Math.hypot(gx,gy);
  }
  return all?Math.hypot(sx,sy)/all:0;
}
// The two sides of the explosion, 34 px or more from its middle: how far apart
// the middles of their smoke are in height, and how much smoke the smaller side
// has for each cell of the larger one. And how much the width of the column
// between them changes on the way up, as a share of its mean width.
export function sides({x,y},f,limit=64){
  const sums=[0,0],areas=[0,0],rows=new Map();
  for(let i=0;i<f.color.length;i++){
    if(alpha(f,i)<limit)continue;
    const dx=i%f.w-x,up=y-Math.floor(i/f.w);
    if(Math.abs(dx)>=34){
      const side=dx<0?0:1;
      areas[side]++;
      sums[side]+=up;
    }else if(up>24)rows.set(up,(rows.get(up)??0)+1);
  }
  const widths=[...rows.values()],mean=widths.reduce((n,v)=>n+v,0)/widths.length;
  return {
    height:areas[0]&&areas[1]?Math.abs(sums[0]/areas[0]-sums[1]/areas[1]):0,
    share:Math.min(...areas)/Math.max(...areas,1),
    column:widths.length?Math.sqrt(widths.reduce((n,v)=>n+(v-mean)**2,0)/widths.length)/mean:0
  };
}
// How much of the canister can be seen: the cells of its red band on a frame
// without smoke around it, and the share of them that are red on this one.
const red=c=>c>>>24>200&&(c&255)>(c>>>16&255)+10&&(c&255)>44;
export function canister({x,y,read}){
  const f=read(125),band=[];
  for(let v=-12;v<3;v++)for(let u=-40;u<40;u++)if(red(f.color[(y+v)*f.w+x+u]))band.push([u,v]);
  return n=>{
    const now=read(n);
    return band.filter(([u,v])=>red(now.color[(y+v)*now.w+x+u])).length/band.length;
  };
}
// The smoke close to the floor: cells no higher than `height`, and how many
// columns on the left and on the right of the middle have any of it.
export function ground({x,y},f,height,limit=64){
  const columns=[new Set(),new Set()];
  let cells=0;
  for(let v=Math.max(0,y-height);v<Math.min(y,f.h);v++)for(let u=0;u<f.w;u++){
    if(alpha(f,v*f.w+u)<limit)continue;
    cells++;
    columns[u<x?0:1].add(u);
  }
  return {cells,left:columns[0].size,right:columns[1].size};
}
// How the smoke of the explosion stands and leans. `touch` counts the columns
// on each side with smoke in the five rows above the floor, `low` is all the
// smoke in the twenty rows above it. `share` is the difference between the two
// sides as a part of both, `centre` the middle of all smoke weighted by its
// opacity, from the middle of the effect to the right.
export function balance({x,y},f){
  const touch=[0,0],areas=[0,0];
  let low=0,sum=0,pull=0;
  for(let u=0;u<f.w;u++){
    const side=u<x?0:1;
    let floor=false;
    for(let v=0;v<f.h;v++){
      const a=alpha(f,v*f.w+u),up=y-v;
      if(!a)continue;
      sum+=a;
      pull+=a*(u-x+.5);
      if(a>=16)areas[side]++;
      if(up>0&&up<=20)low+=a/255;
      if(up>0&&up<=5&&a>=32)floor=true;
    }
    if(floor)touch[side]++;
  }
  const both=areas[0]+areas[1];
  return {touch,low,share:both?Math.abs(areas[0]-areas[1])/both:0,centre:sum?pull/sum:0,sum:sum/255};
}
// Dark smoke on the floor under the column, seen on the bright background: the
// cells in the fourteen rows above it that are at least 62 of 255 darker, and
// how many of its columns have three empty rows or more between that and the
// smoke above. Many of those look like a shadow the column has left behind.
export function plate({x,y},f,reach=44){
  const ground=brightness(backs.bright);
  let dark=0,apart=0;
  for(let u=Math.max(0,x-reach);u<Math.min(f.w,x+reach);u++){
    let top=0,empty=0;
    for(let up=1;up<=14;up++){
      const i=(y-up)*f.w+u,a=alpha(f,i);
      if(a<16||(ground-brightness(f.color[i]))*a/255<=62)continue;
      dark++;
      top=up;
    }
    for(let up=top+1;top&&up<top+34&&up<=y;up++){
      if(alpha(f,(y-up)*f.w+u)<40)empty++;
      else if(empty>=3){apart++;break;}
      else empty=0;
    }
  }
  return {dark,apart};
}
