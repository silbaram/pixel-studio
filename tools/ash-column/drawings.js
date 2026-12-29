// The smoke preset 잿빛 기둥 and the colours under review for it, for the
// comparison page, the measurements and the tests. Both go through the editor's
// own cue, so this is what a saved layer draws.
import {createCatalogCueProject,createGuidedCue} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {applyMaterialPreset,draftPresets,materialPresets} from '../../src/effects/material-presets.js';

export const effect='part-smoke',length=50;
export const original=materialPresets(effect).find(p=>p.name==='잿빛 기둥');
export const candidate=draftPresets(effect).find(p=>p.base===original.name);
// The seed and the frames of the diagnosis first.
export const seeds=[5,3,9,17,53,79,1234],shown=[4,13,18,22,33,38,42];
export const editions={'':'원본 그림','mixed-sizes':'크고 작은 말림','mixed-sizes-2':'크고 작은 말림 2차'};
export const backs={dark:'#101721',bright:'#dde2eb'};

export function columnCue(preset,{edition,glow}={}){
  const cue=applyMaterialPreset(createGuidedCue(effect),preset);
  if(edition)cue.options.edition=edition;
  if(glow!==undefined)cue.options.glow=glow;
  return cue;
}
export function columnDrawing(seed,preset,settings){
  const project=createCatalogCueProject(columnCue(preset,settings),seed),compiled=compileProject(project);
  return {project,read:n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame};
}

const rgb=text=>[1,3,5].map(i=>parseInt(text.slice(i,i+2),16));
// OKLab, times 100. A difference of 2 is about as small as can be seen side by side.
export function oklab(color){
  const [r,g,b]=color.map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [21.04542553*l+79.3617785*m-.40720468*s,197.79984951*l-242.8592205*m+45.05937099*s,2.59040371*l+78.27717662*m-80.8675766*s];
}
export const apart=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export const buried=5;
// The smoke of one frame on a background, without added light: how far its tones
// are from each other where they touch, how much of its outline and of its area
// cannot be told from the background, and how much of it is a bright yellow.
export function look({color,w,h},back){
  const ground=rgb(backs[back]),base=oklab(ground),known=new Map();
  const at=i=>{
    const v=color[i],alpha=(v>>>24)/255;
    if(!alpha)return null;
    let cell=known.get(v);
    if(!cell){
      const own=[v&255,v>>>8&255,v>>>16&255],lab=oklab(own.map((c,k)=>ground[k]+(c-ground[k])*alpha)),plain=oklab(own);
      known.set(v,cell={lab,clear:apart(lab,base)>=buried,yellow:plain[0]>60&&plain[2]>5});
    }
    return cell;
  };
  let area=0,seen=0,yellow=0,outline=0,lost=0,steps=0,edges=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,cell=at(i);
    if(!cell)continue;
    area++;seen+=cell.clear;yellow+=cell.yellow;
    const right=x<w-1?at(i+1):null,below=y<h-1?at(i+w):null;
    for(const next of [right,below])if(next&&next!==cell){steps+=apart(cell.lab,next.lab);edges++;}
    if(!right||!below||!x||!at(i-1)||!y||!at(i-w)){outline++;lost+=!cell.clear;}
  }
  return {area,seen,yellow:100*yellow/(area||1),lost:100*lost/(outline||1),shade:steps/(edges||1)};
}
// Cells with another opacity, and with another colour. The first stays 0 while
// only colours change.
export function differ(p,q){
  let shape=0,colour=0;
  for(let i=0;i<p.color.length;i++){
    shape+=p.color[i]>>>24!==q.color[i]>>>24;
    colour+=(p.color[i]&0xffffff)!==(q.color[i]&0xffffff);
  }
  return {shape,colour};
}
