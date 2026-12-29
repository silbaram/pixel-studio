// The same two pictures for the comparison page, the measurements and the tests:
// the column on its own and the complete original effect. Both go through the
// editor's own cue, so what is compared here is what a saved document draws.
import {createCatalogCueProject,createGuidedCue} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {materialSources} from '../../src/effects/material-parts/index.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {partRenderBounds} from '../../src/effects/material-parts/render-bounds.js';

export const source='fire/flame-pillar';
export const effects={column:'extracted-flame-pillar-column',whole:'pixelfx-fire-flame-pillar'};
export const seeds=[5,9,17,53,79,1234];
// The column stands on F17–72 of the 150 frames. The floor cracks before it and
// embers, smoke and cooling cracks stay after it.
export const stands={first:17,last:72},shown=[17,19,31,43,59,71];
export const length=150;
const {origin}=partRenderBounds(getMaterial(source+'#column'));
export const palette=materialSources.find(s=>s.id===source).meta.options.palette;

export function pillarCue(kind,seed,edition){
  const cue=createGuidedCue(effects[kind]);
  Object.assign(cue,{duration:length/30});
  cue.options.seed=seed;
  if(kind==='column')cue.options.timing='original';
  if(edition)cue.options.edition=edition;
  return cue;
}
// `x` and `y` are where the foot of the column sits in this drawing.
export function pillarDrawing(kind,seed,edition){
  const project=createCatalogCueProject(pillarCue(kind,seed,edition),1),compiled=compileProject(project);
  const [x,y]=kind==='column'?origin:[project.width/2,project.height/2];
  return {project,x,y,read:n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame};
}

export const backs={dark:0x211710,bright:0xebe2dd};
const value=hex=>parseInt(hex.slice(5,7)+hex.slice(3,5)+hex.slice(1,3),16),hot=[...palette].reverse().map(value);
// Reads the column in its own colours, before any light. For every row between
// the splash at the foot and the thinning top: how many cells in a row are white
// or cream, how many are white, and how many separate streaks are hotter than
// the cells on both sides of them.
export function grain(column,n){
  const {w,color}=column.read(n),{x,y}=column,rows=[];
  const step=i=>color[i]>>>24?hot.indexOf(color[i]&0xffffff):9;
  let top=0;
  while(step((y-top)*w+x)<9||step((y-top)*w+x-1)<9)top++;
  for(let up=12;up<top*.82;up++){
    const row=Array.from({length:81},(_,i)=>step((y-up)*w+x-40+i));
    const longest=limit=>row.reduce(([run,best],s)=>s<=limit?[run+1,Math.max(best,run+1)]:[0,best],[0,0])[1];
    const runs=row.filter((s,i)=>s!==row[i-1]);
    rows.push({pale:longest(1),white:longest(0),streaks:runs.filter((s,i)=>i&&i<runs.length-1&&s<runs[i-1]&&s<runs[i+1]).length});
  }
  const mean=key=>rows.length?rows.reduce((sum,row)=>sum+row[key],0)/rows.length:0;
  return {rows:rows.length,pale:mean('pale'),white:mean('white'),streaks:mean('streaks')};
}
// The widest run of cells that look white in the finished picture, light and
// background included, averaged over the same rows. `limit` is for the weakest channel.
export function glare(drawing,column,n,back,light=true,limit=224){
  const f=drawing.read(n),{rows}=grain(column,n);
  let sum=0;
  for(let up=12;up<12+rows;up++){
    let run=0,best=0;
    for(let dx=-30;dx<=30;dx++){
      const i=(drawing.y-up)*f.w+drawing.x+dx,c=f.color[i],a=(c>>>24)/255,l=light?f.light[i]:0;
      const pale=a>0&&[0,8,16].every(s=>(c>>>s&255)*a+(back>>>s&255)*(1-a)+(l>>>s&255)>=limit);
      run=pale?run+1:0;
      best=Math.max(best,run);
    }
    sum+=best;
  }
  return rows?sum/rows:0;
}
