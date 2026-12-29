// The same two pictures for the comparison page, the measurements and the tests:
// the bolt on its own and the complete original effect. Both go through the
// editor's own cue, so what is compared here is what a saved document draws.
import {createCatalogCueProject,createGuidedCue} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {materialSources} from '../../src/effects/material-parts/index.js';

export const source='lightning/ball-lightning';
export const effects={bolt:'extracted-ball-lightning-stroke',whole:'pixelfx-ball-lightning'};
export const seeds=[9,5,17,53,73,79,3,1234];
// One discharge, with the frame before it and the frame after it.
export const strike={first:62,last:65},shown=[61,62,63,64,65,66];
export const length=120;
const {origin}=materialSources.find(s=>s.id===source).meta;

export function ballCue(kind,seed,edition){
  const cue=createGuidedCue(effects[kind]);
  Object.assign(cue,{duration:length/30});
  cue.options.seed=seed;
  if(kind==='bolt')cue.options.timing='original';
  if(edition)cue.options.edition=edition;
  return cue;
}
// `x` and `y` are where the floor under the loop sits in this drawing.
export function ballDrawing(kind,seed,edition){
  const project=createCatalogCueProject(ballCue(kind,seed,edition),1),compiled=compileProject(project);
  const [x,y]=kind==='bolt'?origin:[project.width/2,project.height/2];
  return {project,x,y,read:n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame};
}
