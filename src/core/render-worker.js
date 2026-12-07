import {renderRecipeScene} from './skill-recipe.js';
import {renderEventScene} from './event-renderer.js';
import { compileProject, renderProject } from './runtime.js';
import { buildAtlas } from './export.js';
let cached=null;
self.onmessage=({data})=>{
  const {id,type,project,time,options}=data;
  try {
    if(type==='recipe-scene'){const result=renderRecipeScene(project.snapshot,project.recipe,options);self.postMessage({id,result},[result.rgba.buffer,result.frame.color.buffer,result.frame.light.buffer]);return;}
    if(type==='event-scene'){const result=renderEventScene(project.snapshot,project.projects,options);self.postMessage({id,result},[result.rgba.buffer,result.frame.color.buffer,result.frame.light.buffer]);return;}
    if(type==='atlas') {
      const result=buildAtlas(project,options); self.postMessage({id,result},[result.rgba.buffer]);return;
    }
    if(!cached||cached.source!==project.source)cached=compileProject(project);
    const result=renderProject(project,time??0,{...options,compiled:cached});
    self.postMessage({id,result},[result.rgba.buffer,result.frame.color.buffer,result.frame.light.buffer]);
  } catch(error){self.postMessage({id,error:error?.message??String(error)});}
};
