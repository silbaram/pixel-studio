import {createGameplayVfxBridge} from './ferrum.js';
/** Executable optional consumer adapter, with dependency injection rather than an engine dependency.
 * Requires an already-active Ferrum data scene, loaded textures, and role-specific atlas bundles.
 * A source-contract test is not proof that this adapter ran in a real Wasm/GPU game.
 */
export function createFerrumVfxEventAdapter({engine,createDataSceneRuntimeTarget,assets,textureId,dataSceneActive,onOverflow,...options}) {
  if(dataSceneActive!==true)throw new Error('Confirm an already-active data scene with dataSceneActive:true; this adapter never switches scenes');
  if(typeof createDataSceneRuntimeTarget!=='function'||typeof textureId!=='function')throw new Error('Supply Ferrum createDataSceneRuntimeTarget and a textureId resolver');
  for(const name of ['despawnPhysicsEntity','setPhysicsBodyPosition','setPhysicsBodyRotation'])if(typeof engine?.[name]!=='function')throw new Error(`Engine is missing ${name}`);
  for(const role of ['body','trail','impact'])if(!assets?.[role]?.components?.visual?.animationSet)throw new Error(`Provide an exported atlas bundle for ${role}`);
  const clipFor=role=>{const set=assets[role].components.visual.animationSet;return set.clips.find(c=>c.id===(set.initialClip??0))??set.clips[0];};
  const seconds=role=>{const clip=clipFor(role);const value=clip.frameDurationsMs?clip.frameDurationsMs.reduce((n,ms)=>n+ms,0)/1000:clip.frames.length/clip.fps;if(!Number.isFinite(value)||value<=0)throw new Error(`Invalid ${role} animation duration`);return value;};
  const durations={bodyLifetime:clipFor('body').loop?4:seconds('body'),trailLifetime:seconds('trail'),impactLifetime:seconds('impact')};
  const target=createDataSceneRuntimeTarget(engine,{activateDataScene:false,textureId});
  const identities=new Map();let overflows=0;
  const handleKey=h=>`${h.entityId}:${h.entityGeneration}`;
  const bridge=createGameplayVfxBridge({...durations,...options,
    spawn(item){
      const bundle=assets[item.role],components=structuredClone(bundle.components);
      let x=item.x,y=item.y,angle=item.angle??0;
      if(item.role==='body'){components.body={type:'kinematic'};components.collider={type:'circle',radius:.01,enabled:false,isTrigger:true};}
      if(item.role==='trail'){
        x=(item.x0+item.x1)/2;y=(item.y0+item.y1)/2;angle=Math.atan2(item.y1-item.y0,item.x1-item.x0)*180/Math.PI;
        const nominal=bundle.eventRole?.nominalLength??components.visual.width;
        if(!Number.isFinite(nominal)||nominal<=0)throw new Error('Trail nominalLength must be positive');
        components.visual.width=Math.max(.01,Math.hypot(item.x1-item.x0,item.y1-item.y0))*components.visual.width/nominal;components.visual.originX=.5;
      }
      const id=`vfx-${item.id}`;
      const handle=target.spawnSceneInstance({id,sourceId:id,prefab:'vfx',x,y,rotationRadians:angle*Math.PI/180,scale:1,layer:10,props:{components}});
      if(!handle||!Number.isInteger(handle.entityId)||!Number.isInteger(handle.entityGeneration))throw new Error('Ferrum spawn did not return an entity handle');
      const clipId=components.visual.animationSet.initialClip??0;
      identities.set(handleKey(handle),{id:item.id,role:item.role,clipId});return handle;
    },
    update(handle,item){
      if(item.role!=='body')return;
      if(engine.setPhysicsBodyPosition(handle,item.x,item.y)===false)throw new Error('Ferrum rejected body position update; the kinematic presentation entity may be gone');
      if(engine.setPhysicsBodyRotation(handle,(item.angle??0)*Math.PI/180)===false)throw new Error('Ferrum rejected body rotation update');
    },
    stop(handle){engine.despawnPhysicsEntity(handle);identities.delete(handleKey(handle));}
  });
  return {
    dispatch(event){if(event?.type==='contact'||event?.type==='end')throw new Error('Ferrum Event kit supports legacy shot/move/hit/cancel/expire only. Skill Recipe contact/end bindings are not exported.');return bridge.dispatch(event);},
    update:dt=>bridge.update(dt),
    snapshot:()=>bridge.snapshot(),
    clear:()=>bridge.clear(),
    dispose:()=>bridge.dispose(),
    synchronize:()=>bridge.synchronize(),
    onFrame(frame){
      const completed=new Set();
      for(const event of frame?.gameplayEvents??[]){
        if(event.kind==='spriteAnimationOverflow'){overflows++;onOverflow?.(event);continue;}
        if(event.kind!=='spriteAnimationCompleted')continue;
        const tracked=identities.get(`${event.actorId}:${event.actorGeneration}`);
        if(tracked&&tracked.role!=='body'&&tracked.clipId===event.tokenId)completed.add(tracked.id);
      }
      for(const id of completed)bridge.completeVisual(id);
      return {completed:completed.size,overflows};
    },
    get size(){return bridge.size;}
  };
}
