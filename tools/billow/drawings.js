// The same two pictures for the comparison page, the measurements and the tests.
// Both go through the editor's own cue, so this is what a saved layer draws.
import {createCatalogCueProject,createGuidedCue} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {applyMaterialPreset,materialPresets} from '../../src/effects/material-presets.js';

// Two confirmed versions: the first one and the second drawing of it.
export const style='뭉게연기',edition='mixed-sizes',second='mixed-sizes-2';
export const seeds=[5,3,9,17,53,79,1234],shown=[4,11,16,22,28,36],length=41;
export const center={x:128,y:96};
export const settings=[
  {id:'default',label:'기본',options:{}},
  {id:'column',label:'잿빛 기둥 프리셋',preset:'잿빛 기둥'},
  {id:'few',label:'연기 2개',options:{count:2}},
  {id:'many',label:'연기 24개',options:{count:24}},
  // The smoke has no light of its own unless a person adds some.
  {id:'glow',label:'발광 1',options:{glow:1}}
];

export function billowCue(version,setting=settings[0]){
  const cue=createGuidedCue('part-smoke'),preset=materialPresets(cue.effect).find(p=>p.name===setting.preset);
  if(preset){
    applyMaterialPreset(cue,preset);
    cue.duration=preset.duration;
  }else Object.assign(cue.options,setting.options);
  if(version)cue.options.edition=version;
  return cue;
}
export function billowDrawing(seed,version,setting){
  const project=createCatalogCueProject(billowCue(version,setting),seed),compiled=compileProject(project);
  const length=Math.ceil(project.duration*project.fps-1e-9);
  return {project,length,read:n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame};
}

// Everything joined through the eight neighbours, largest first. The first one
// is the cloud itself. Every cell counts, however faint.
export function pieces({color,w,h}){
  const seen=new Uint8Array(color.length),found=[];
  for(let i=0;i<seen.length;i++){
    if(seen[i]||!(color[i]>>>24))continue;
    const stack=[i],box={size:0,left:w,right:-1,top:h,bottom:-1};
    seen[i]=1;
    while(stack.length){
      const at=stack.pop(),x=at%w,y=(at-x)/w;
      box.size++;
      box.left=Math.min(box.left,x);box.right=Math.max(box.right,x);
      box.top=Math.min(box.top,y);box.bottom=Math.max(box.bottom,y);
      for(let v=Math.max(0,y-1);v<=Math.min(h-1,y+1);v++)for(let u=Math.max(0,x-1);u<=Math.min(w-1,x+1);u++){
        const next=v*w+u;
        if(!seen[next]&&color[next]>>>24){seen[next]=1;stack.push(next);}
      }
    }
    found.push(box);
  }
  return found.sort((a,b)=>b.size-a.size);
}
// Everything off the cloud, whatever its size: what the eye sees floating.
export const loose=frame=>Math.max(0,pieces(frame).length-1);
// The width of the smoke in cells, and the largest hole that smoke encloses: a
// large one late on is a ring.
export function shape({color,w,h},limit=40){
  const on=i=>color[i]>>>24>=limit,seen=new Uint8Array(w*h);
  let left=w,right=-1,hole=0;
  for(let start=0;start<seen.length;start++){
    if(on(start)){left=Math.min(left,start%w);right=Math.max(right,start%w);continue;}
    if(seen[start])continue;
    const cells=[start];
    let open=false;
    seen[start]=1;
    for(const at of cells){
      const x=at%w,y=(at-x)/w;
      if(!x||!y||x===w-1||y===h-1)open=true;
      for(const next of [x?at-1:at,x<w-1?at+1:at,y?at-w:at,y<h-1?at+w:at])
        if(!seen[next]&&!on(next)){seen[next]=1;cells.push(next);}
    }
    if(!open)hole=Math.max(hole,cells.length);
  }
  return {width:right<0?0:right-left+1,hole};
}
