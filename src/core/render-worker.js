import {encodeAtlasPng} from './png.js';
import {prepareRecipePreview,prepareLiveScene,renderRecipeScene} from './skill-recipe.js';
import {renderEventScene} from './event-renderer.js';
import { compiledFor, renderProject } from './runtime.js';
import { buildAtlas } from './export.js';
let cached=null, recipePreview=null, liveScene=null;
// The next three pictures of a preview with a heavy drawing go to the client before it asks
// for them. One at a time, so whatever is asked for meanwhile waits for no more than that.
// `run` is the preview they belong to: the client drops them when it has gone on to another.
const AHEAD=3;
let run=0, idle=false;
function lookAhead(){
  if(idle)return;
  idle=true;
  setTimeout(()=>{
    idle=false;
    try{
      const next=recipePreview?.ahead(AHEAD);
      if(!next)return;
      if(next.result.still)self.postMessage({ahead:next.index,run,result:next.result},[next.result.rgba.buffer]);
      lookAhead();
    }catch{/* Whoever asks for that picture is told. */}
  },0);
}
self.onmessage=async({data})=>{
  const {id,type,project,time,options}=data;
  if(type==='passed'){
    if(data.run===run){recipePreview?.passed(time);lookAhead();}
    return;
  }
  try {
    if(type==='particle-canvas-fit'){
      const {inspectParticleCanvas}=await import('../effects/particle-canvas-fit.js');
      self.postMessage({id,result:inspectParticleCanvas(project)});return;
    }
    if(type==='particle-room'){
      const {inspectParticleRoom}=await import('../effects/particle-room.js');
      self.postMessage({id,result:inspectParticleRoom(project,options)});return;
    }
    if(type==='live-scene'){
      if(project.recipe)liveScene=prepareLiveScene(project.recipe);
      if(!liveScene)throw Error('Missing live stage recipe');
      const {frame,fronts,stats}=liveScene(project.snapshot,{...options,planesOnly:true});
      const planes=[frame,...fronts??[]].flatMap(f=>f?[f.color.buffer,f.light.buffer]:[]);
      self.postMessage({id,result:{frame,fronts,stats}},planes);
      return;
    }
    if(type==='scenario'){
      if(Object.hasOwn(project,'recipe')){
        recipePreview=null;
        recipePreview=prepareRecipePreview(project.recipe);
      }
      if(!recipePreview)throw Error('Missing recipe for preview');
      run=data.run;
      const result=recipePreview(project.scenarioId,time,options);
      const buffers=result.frame?[result.frame.color.buffer,result.frame.light.buffer]:[result.rgba.buffer];
      self.postMessage({id,result},buffers);lookAhead();return;
    }
    if(type==='recipe-scene'){const result=renderRecipeScene(project.snapshot,project.recipe,options);self.postMessage({id,result},[result.rgba.buffer,result.frame.color.buffer,result.frame.light.buffer]);return;}
    if(type==='event-scene'){const result=renderEventScene(project.snapshot,project.projects,options);self.postMessage({id,result},[result.rgba.buffer,result.frame.color.buffer,result.frame.light.buffer]);return;}
    if(type==='atlas-png' || type==='frame-png'){
      const atlas=type==='atlas-png' ? buildAtlas(project,options) : renderProject(project,time,options);
      const png=await encodeAtlasPng(atlas);
      const {width,height,metadata,stats,rgba}=atlas;
      const keep=options.keepPixels;
      self.postMessage({id,result:{width,height,metadata,stats,png,...(keep && {rgba})}},keep?[rgba.buffer]:[]);
      return;
    }
    if(type==='atlas') {
      const result=buildAtlas(project,options); self.postMessage({id,result},[result.rgba.buffer]);return;
    }
    cached=compiledFor(project,cached);
    const result=renderProject(project,time??0,{...options,compiled:cached});
    self.postMessage({id,result},[result.rgba.buffer,result.frame.color.buffer,result.frame.light.buffer]);
  } catch(error){self.postMessage({id,error:error?.message??String(error)});}
};
