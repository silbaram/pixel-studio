/** Browser isolation and a kill switch, not a security sandbox. Run only reviewed/local source. */
export function createRenderClient({timeoutMs=2000,atlasTimeoutMs=30000}={}) {
  let worker=null,serial=0,disposed=false;
  const pending=new Map();
  let lastRecipe=null,liveRecipe=null;
  function reset(reason='Render cancelled') {
    worker?.terminate();worker=null;lastRecipe=null;liveRecipe=null;
    for(const item of pending.values()){clearTimeout(item.timer);item.reject(new Error(reason));}pending.clear();
  }
  function ensure() {
    if(disposed)throw new Error('Render client is disposed');
    if(worker)return;
    const activeWorker=new Worker(new URL('./render-worker.js',import.meta.url),{type:'module'});
    worker=activeWorker;
    worker.onmessage=({data})=>{const item=pending.get(data.id);if(!item)return;clearTimeout(item.timer);pending.delete(data.id);data.error?item.reject(new Error(data.error)):item.resolve(data.result);};
    worker.onerror=event=>{event.preventDefault();if(worker===activeWorker)reset(event.message||'Render worker failed');};
  }
  function request(type,project,time,options) {
    return new Promise((resolve,reject)=>{
      try{ensure();}catch(error){reject(error);return;}
      const id=++serial;
      const timeout=['atlas','atlas-png','frame-png','particle-canvas-fit'].includes(type)?atlasTimeoutMs:timeoutMs;
      const timer=setTimeout(()=>reset('Effect exceeded its time budget. Worker stopped; edit the source and retry.'),timeout);
      pending.set(id,{resolve,reject,timer});
      try{
        worker.postMessage({id,type,project,time,options});
        if(type==='scenario' && Object.hasOwn(project,'recipe'))lastRecipe=project.recipe;
        if(type==='live-scene'&&project.recipe)liveRecipe=project.recipe;
      }
      catch(error){clearTimeout(timer);pending.delete(id);reject(error);}
    });
  }
  return {
    particleCanvasFit:document=>request('particle-canvas-fit',document,0),
    // Editors replace the recipe object on edit. A recreated Worker needs a full copy.
    renderScenario(recipe,scenarioId,time,options={}){
      if(recipe==null)return Promise.reject(new Error('Missing recipe for preview'));
      const project=lastRecipe===recipe ? {scenarioId} : {recipe,scenarioId};
      return request('scenario',project,time,options).catch(error=>{
        if(lastRecipe===recipe)lastRecipe=null;
        throw error;
      });
    },
    renderLive(snapshot,recipe,options={}){
      const project=liveRecipe===recipe?{snapshot}:{snapshot,recipe};
      return request('live-scene',project,0,options).catch(error=>{
        if(liveRecipe===recipe)liveRecipe=null;
        throw error;
      });
    },
    renderRecipe:(snapshot,recipe,options={})=>request('recipe-scene',{snapshot,recipe},0,options),
    renderScene:(snapshot,projects,options={})=>request('event-scene',{snapshot,projects},0,options),
    render:(project,time,options={})=>request('render',project,time,options),
    atlasPng:(project,options={},keepPixels=false)=>request('atlas-png',project,0,{...options,keepPixels}),
    framePng:(project,time,options={})=>request('frame-png',project,time,options),
    atlas:(project,options={})=>request('atlas',project,0,options),
    cancel:()=>reset(),
    dispose(){reset();disposed=true;}
  };
}
