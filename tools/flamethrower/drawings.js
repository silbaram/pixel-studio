// The same two pictures for the comparison page, the measurements and the tests:
// the flame tongues on their own and the complete original effect. Both go
// through the editor's own cue, so what is compared here is what a saved
// document draws.
import {createCatalogCueProject,createGuidedCue} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {materialSources} from '../../src/effects/material-parts/index.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {partRenderBounds} from '../../src/effects/material-parts/render-bounds.js';

export const source='fire/flamethrower';
export const effects={tongue:'extracted-flamethrower-flame-tongue',whole:'pixelfx-fire-flamethrower'};
export const seeds=[3,5,9,17,53,79,1234];
// One round of the jet. The gap of the sputter leaves the nozzle on F17 and
// reaches the end around F28.
export const length=48,shown=[12,18,21,24,27,34];
const {origin}=partRenderBounds(getMaterial(source+'#flame-tongue'));
export const palette=materialSources.find(s=>s.id===source).meta.options.palette;

export function jetCue(kind,seed,edition){
  const cue=createGuidedCue(effects[kind]);
  Object.assign(cue,{duration:length/30});
  cue.options.seed=seed;
  if(kind==='tongue')cue.options.timing='original';
  if(edition)cue.options.edition=edition;
  return cue;
}
// `x` and `y` are where the nozzle sits in this drawing.
export function jetDrawing(kind,seed,edition){
  const project=createCatalogCueProject(jetCue(kind,seed,edition),1),compiled=compileProject(project);
  const [x,y]=kind==='tongue'?origin:[project.width/2,project.height/2];
  return {project,x,y,read:n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame};
}

// The complete effect with one cause changed at a time, to tell them apart.
// These only exist here: they rewrite the drawing code of a project in memory.
const pale='[[1, 1, 6], [0.76, 0.86, 4], [0.54, 0.68, 2], [0.3, 0.42, 0]]',deep='[[1,1,6],[.8,.9,5],[.6,.76,4],[.36,.5,3]]';
const call='-h * 0.55, N, n, H, LAYERS);',beam='12 + d * 0.16, GLOW',count='for (let i = 0; i < 13; i++) {';
const causes={
  light:[,beam,'(12 + d * 0.16) * 0.5, GLOW'],
  colour:[,call,call.replace('LAYERS',deep)],
  shape:['varied-tongues','layers='+deep,'layers='+pale],
  // Without any tongue, to know what is behind them.
  none:[,count,count.replace('13','0')]
};
export function jetCause(name,seed){
  const [edition,from,to]=causes[name],{project,x,y}=jetDrawing('whole',seed,edition);
  if(project.source.split(from).length!==2)throw Error('비교할 그리기 코드가 달라졌습니다: '+name);
  const changed={...project,source:project.source.replace(from,()=>to)},compiled=compileProject(changed);
  return {project:changed,x,y,read:n=>renderProject(changed,n/project.fps,{compiled,planesOnly:true}).frame};
}

export const backs={dark:0x211710,bright:0xebe2dd};
const share=[.299,.587,.114],neighbours=[-1,0,1].flatMap(y=>[-1,0,1].map(x=>[x,y]));
// How bright a cell looks in the finished picture, light and background included.
function brightness(c,l,back){
  const a=(c>>>24)/255;
  return share.reduce((sum,k,s)=>sum+k*Math.min(255,(c>>>8*s&255)*a+(back>>>8*s&255)*(1-a)+(l>>>8*s&255)),0);
}
// The tongues that rise above the jet in the complete effect. `bare` is the
// same effect without them; tongues give no light, so both are seen in the
// light of `drawing`. A cell is clear when its brightness differs by at
// least `limit` of 255 from what would be there without the tongue.
export function tongues(drawing,bare,n,back,light=true,limit=40){
  const a=drawing.read(n),b=bare.read(n),cells=new Set();
  let clear=0;
  for(let i=0;i<a.color.length;i++)if(a.color[i]!==b.color[i]&&!(b.color[i]>>>24)){
    cells.add(i);
    const l=light?a.light[i]:0;
    if(Math.abs(brightness(a.color[i],l,back)-brightness(b.color[i],l,back))>=limit)clear++;
  }
  // Cells that touch are one tongue. Specks under five cells do not count.
  const groups=[],left=new Set(cells);
  for(const start of cells){
    if(!left.delete(start))continue;
    const group=[start];
    for(const i of group)for(const [x,y] of neighbours){
      const next=i+y*a.w+x;
      if(left.delete(next))group.push(next);
    }
    if(group.length<5)continue;
    const rows=group.map(i=>Math.floor(i/a.w)),tall=Math.max(...rows)-Math.min(...rows)+1;
    groups.push({cells:group.length,tall,wide:group.length/tall});
  }
  return {cells:cells.size,clear,groups};
}
