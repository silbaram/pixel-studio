import { createVfxEventRuntime } from '../core/event-runtime.js';
/** Ferrum is an optional export target. This module never imports or mutates the engine. */
export const FERRUM_TARGET = Object.freeze({repository:'https://github.com/silbaram/ferrum2d',commit:'3f023427208f7a04eacc7dea3d402df7e13dc451',contract:'data-scene sprite animationSet'});
export function createFerrumVisual(atlas, textureId=atlas.metadata?.meta?.image?.replace(/\.png$/,'')) {
  const {metadata,width,height}=atlas;
  if(!metadata?.frames?.length||metadata.frames.length>256)throw new Error('Ferrum supports 1–256 frames per clip');
  if(typeof textureId!=='string'||!textureId.trim())throw new Error('Ferrum texture id must be a nonempty string');
  const first=metadata.frames[0],pivot=metadata.meta.vfx.pivot;
  return {kind:'sprite',texture:textureId,width:first.sourceSize.w,height:first.sourceSize.h,originX:pivot.x/first.sourceSize.w,originY:pivot.y/first.sourceSize.h,projection:'upright',depthSort:'layer',animationSet:{initialClip:0,clips:[{id:0,frames:metadata.frames.map(({frame:{x,y,w,h}})=>({u0:x/width,v0:y/height,u1:(x+w)/width,v1:(y+h)/height})),frameDurationsMs:metadata.frames.map(f=>f.duration),loop:!!metadata.meta.vfx.loop,emitEvents:true}]}};
}
export function createFerrumBundle(atlas,options={}) {
  const visual=createFerrumVisual(atlas,options.textureId),components={visual,collider:'none',layer:'wall'};
  return {target:FERRUM_TARGET,...(options.role?{eventRole:{role:options.role,...(options.nominalLength?{nominalLength:options.nominalLength}:{})}}:{}),texture:{id:visual.texture,image:atlas.metadata.meta.image,filter:'nearest'},components,
    previewScene:{format:'ferrum2d.consumer.scene-authoring',version:1,sceneComposition:{initialFragment:'vfx',prefabs:{vfx:{}},fragments:{vfx:{instances:[{id:'vfx-preview',prefab:'vfx',x:160,y:140,layer:10,props:{components}}]}}},behaviorRecipes:{entities:{}}},
    notes:['Use components in the consumer game project; this bundle does not change Ferrum2D.','Load texture through the renderer and supply the project texture resolver.','previewScene is isolated QA only. Applying a whole scene to a live game can reset it.','Composite sprite is alpha-compatible, not exact additive on bright backgrounds. Preserve separate color/light PNGs.','Collision/damage remains authoritative in the game. Trigger impact visuals only from confirmed gameplay hit events.','Do not set global additive material on the entire world. Exact light needs a separate VFX-only renderer pass.']};
}
/** Callback bridge over identity-aware lifecycle state; only gameplay-origin input is accepted. */
export function createGameplayVfxBridge({spawn,stop,update,...options}) {
  if(typeof spawn!=='function'||typeof stop!=='function')throw new Error('Bridge requires spawn and stop callbacks');
  const runtime=createVfxEventRuntime({...options,allowedOrigins:['gameplay']});
  const handles=new Map();let disposed=false,synchronizing=false;
  const spatial=item=>JSON.stringify([item.x,item.y,item.angle,item.x0,item.y0,item.x1,item.y1]);
  function synchronize(){
    if(synchronizing)throw new Error('Reentrant VFX callback mutation is not allowed');
    synchronizing=true;try{
    const state=runtime.snapshot(),instances=[...state.bodies,...state.trails,...state.impacts],live=new Set(instances.map(x=>x.id)),errors=[];
    // Stop obsolete bodies before spawning the corresponding impact. Retain failed cleanup for retry.
    for(const [id,record] of handles)if(!live.has(id)){
      try{stop(record.handle,{id,role:record.role,reason:state.events.findLast(e=>e.id===id&&e.type==='visual-stop')?.reason??'completed'});handles.delete(id);}catch(error){errors.push(error);}
    }
    for(const item of instances){const record=handles.get(item.id),signature=spatial(item);
      if(!record){try{const handle=spawn({...item,effect:item.role});if(handle===undefined||handle===null)throw new Error(`spawn must return a handle for ${item.id}`);handles.set(item.id,{handle,role:item.role,signature});}catch(error){errors.push(error);}}
      else if(update&&record.signature!==signature){try{update(record.handle,item);record.signature=signature;}catch(error){errors.push(error);}}
    }
    if(errors.length)throw new AggregateError(errors,'VFX consumer callbacks failed; inspect .errors. Cleanup can be retried with synchronize().');
    return state;
    }finally{synchronizing=false;}
  }
  const alive=()=>{if(synchronizing)throw new Error('Reentrant VFX callback mutation is not allowed');if(disposed)throw new Error('VFX bridge is disposed');};
  return {
    dispatch(event){alive();const result=runtime.dispatch(event);synchronize();return result;},
    emit(event){return this.dispatch(event);},
    update(dt){alive();runtime.advance(dt);return synchronize();},
    synchronize(){alive();return synchronize();},
    snapshot:()=>runtime.snapshot(),
    completeVisual(id){alive();const result=runtime.completeVisual(id);synchronize();return result;},
    clear(){alive();runtime.clear();return synchronize();},
    dispose(){if(disposed)return;alive();runtime.clear();synchronize();disposed=true;},
    get size(){return handles.size;}
  };
}
export function ferrumUsageSource() {
  return `// Executable consumer helper. The caller owns engine setup, texture loading and gameplay.
// Target source: ${FERRUM_TARGET.commit}; actual Wasm/GPU integration still needs testing.
import { createFerrumVfxEventAdapter } from './vfx-runtime/adapters/ferrum-events.js';
export function installVfxPresentation({ engine, createDataSceneRuntimeTarget, kit, textureId, dataSceneActive, onOverflow, ...limits }) {
  return createFerrumVfxEventAdapter({ engine, createDataSceneRuntimeTarget, assets: kit.assets, textureId, dataSceneActive, onOverflow, ...limits });
}
// kit.assets must contain separately authored body, trail and impact bundles.
// A single-effect export is not a complete event kit. Use Export event kit / render-event-kit.
// Dispatch explicit shot/move/hit/cancel/expire events with identity, generation and sequence.
// Call update(dtSeconds) and onFrame(frameState); clear/dispose on scene exit.
`;
}
