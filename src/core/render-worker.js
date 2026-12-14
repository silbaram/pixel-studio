import {encodeAtlasPng} from './png.js';
import {prepareRecipePreview,prepareLiveScene,renderRecipeScene} from './skill-recipe.js';
import {renderEventScene} from './event-renderer.js';
import { compiledFor, renderProject } from './runtime.js';
import { buildAtlas } from './export.js';
let cached=null, recipePreview=null, liveScene=null;
self.onmessage=async({data})=>{
  const {id,type,project,time,options}=data;
  try {
    if(type==='particle-canvas-fit'){
      const {inspectParticleCanvas}=await import('../effects/particle-canvas-fit.js');
      self.postMessage({id,result:inspectParticleCanvas(project)});return;
    }
    if(type==='live-scene'){
      if(project.recipe)liveScene=prepareLiveScene(project.recipe);
      if(!liveScene)throw Error('Missing live stage recipe');
      const {frame,stats}=liveScene(project.snapshot,{...options,planesOnly:true});
      self.postMessage({id,result:{frame,stats}},[frame.color.buffer,frame.light.buffer]);
      return;
    }
    if(type==='scenario'){
      if(Object.hasOwn(project,'recipe')){
        recipePreview=null;
        recipePreview=prepareRecipePreview(project.recipe);
      }
      if(!recipePreview)throw Error('Missing recipe for preview');
      const result=recipePreview(project.scenarioId,time,options);
      const buffers=result.frame?[result.frame.color.buffer,result.frame.light.buffer]:[result.rgba.buffer];
      self.postMessage({id,result},buffers);return;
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
