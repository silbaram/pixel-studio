// The same two pictures for the comparison page, the measurements and the tests:
// the snowflake on its own and the complete original effect. Both go through the
// editor's own cue, so what is compared here is what a saved document draws.
import {createCatalogCueProject,createGuidedCue} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {materialSources} from '../../src/effects/material-parts/index.js';

export const source='ice/frost-nova';
export const effects={flake:'extracted-frost-nova-snowflake',whole:'pixelfx-ice-frost-nova'};
export const seeds=[4,5,9,17,53,79,1234];
// The snowflake gathers on the first 13 frames. The wave bursts out on the next one.
export const gather={first:0,last:12},shown=[3,6,9,10,11,12,13,15];
export const length=102;
// The middle of the snowflake is this far above the floor under the caster.
export const rise=24;
const {origin}=materialSources.find(s=>s.id===source).meta;

export function frostCue(kind,seed,edition){
  const cue=createGuidedCue(effects[kind]);
  Object.assign(cue,{duration:length/30});
  cue.options.seed=seed;
  if(kind==='flake')cue.options.timing='original';
  if(edition)cue.options.edition=edition;
  return cue;
}
// `x` and `y` are where the floor under the caster sits in this drawing.
export function frostDrawing(kind,seed,edition){
  const project=createCatalogCueProject(frostCue(kind,seed,edition),1),compiled=compileProject(project);
  const [x,y]=kind==='flake'?origin:[project.width/2,project.height/2];
  return {project,x,y,read:n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame};
}

export const backs={dark:0x211710,bright:0xebe2dd};
const channels=[0,8,16];
function shade(f,i,back,light){
  const c=f.color[i],a=(c>>>24)/255,l=light?f.light[i]:0;
  return channels.map(s=>Math.min(255,(c>>>s&255)*a+(back>>>s&255)*(1-a)+(l>>>s&255)));
}
// How far the tinted cells of the arms and side branches stand out from the empty
// cell next to them, 0–255 in the strongest channel. `flake` is the snowflake on
// its own: in the complete effect, cells a passing streak covers are left out.
export function branches(flake,picture,back,light=true){
  const cell=({x,y,frame},cx,cy)=>(y-rise+cy)*frame.w+x+cx,found=[];
  for(let cy=-16;cy<16;cy++)for(let cx=-16;cx<16;cx++){
    const c=flake.frame.color[cell(flake,cx,cy)],i=cell(picture,cx,cy);
    if(!c||(c&0xffffff)===0xffffff||picture.frame.color[i]!==c)continue;
    const own=shade(picture.frame,i,back,light);
    let best=0;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const j=cell(picture,cx+dx,cy+dy);
      if(!picture.frame.color[j])shade(picture.frame,j,back,light).forEach((v,s)=>{best=Math.max(best,Math.abs(v-own[s]));});
    }
    found.push(best);
  }
  return found;
}
