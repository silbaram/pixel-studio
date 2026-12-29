/** Browser isolation and a kill switch, not a security sandbox. Run only reviewed/local source. */
export function createRenderClient({timeoutMs=2000,atlasTimeoutMs=30000}={}) {
  let worker=null,serial=0,disposed=false;
  const pending=new Map();
  let lastRecipe=null,liveRecipe=null;
  // Pictures of the preview that is playing, by their number of 30 a second: the one on show
  // and those the worker drew early. Anything else that is asked for makes it another `run`.
  const NEAR=4,held=new Map();
  let run=0,playing='',shown=-1;
  function forget(){run++;playing='';shown=-1;held.clear();}
  function reset(reason='Render cancelled') {
    worker?.terminate();worker=null;lastRecipe=null;liveRecipe=null;forget();
    for(const item of pending.values()){clearTimeout(item.timer);item.reject(new Error(reason));}pending.clear();
  }
  function ensure() {
    if(disposed)throw new Error('Render client is disposed');
    if(worker)return;
    const activeWorker=new Worker(new URL('./render-worker.js',import.meta.url),{type:'module'});
    worker=activeWorker;
    worker.onmessage=({data})=>{
      if(data.ahead!==undefined){if(data.run===run)held.set(data.ahead,data.result);return;}
      const item=pending.get(data.id);if(!item)return;clearTimeout(item.timer);pending.delete(data.id);data.error?item.reject(new Error(data.error)):item.resolve(data.result);};
    worker.onerror=event=>{event.preventDefault();if(worker===activeWorker)reset(event.message||'Render worker failed');};
  }
  function request(type,project,time,options) {
    return new Promise((resolve,reject)=>{
      try{ensure();}catch(error){reject(error);return;}
      const id=++serial;
      const timeout=['atlas','atlas-png','frame-png','particle-canvas-fit','particle-room'].includes(type)?atlasTimeoutMs:timeoutMs;
      const timer=setTimeout(()=>reset('Effect exceeded its time budget. Worker stopped; edit the source and retry.'),timeout);
      pending.set(id,{resolve,reject,timer});
      try{
        worker.postMessage({id,type,project,time,options,...(type==='scenario'&&{run})});
        if(type==='scenario' && Object.hasOwn(project,'recipe'))lastRecipe=project.recipe;
        if(type==='live-scene'&&project.recipe)liveRecipe=project.recipe;
      }
      catch(error){clearTimeout(timer);pending.delete(id);reject(error);}
    });
  }
  return {
    particleCanvasFit:document=>request('particle-canvas-fit',document,0),
    particleRoom:(document,options={})=>request('particle-room',document,0,options),
    // Editors replace the recipe object on edit. A recreated Worker needs a full copy.
    renderScenario(recipe,scenarioId,time,options={}){
      if(recipe==null)return Promise.reject(new Error('Missing recipe for preview'));
      const asked=JSON.stringify([scenarioId,options]),at=Math.floor(time*30+1e-6);
      if(lastRecipe!==recipe||asked!==playing){forget();playing=asked;}
      for(const n of held.keys())if(n<at||n>=at+NEAR)held.delete(n);
      const early=held.get(at);
      if(early){
        if(at!==shown)worker.postMessage({type:'passed',run,time});
        shown=at;
        return Promise.resolve({...early,rgba:early.rgba.slice()});
      }
      const mine=run,project=lastRecipe===recipe ? {scenarioId} : {recipe,scenarioId};
      return request('scenario',project,time,options).then(result=>{
        if(result.still&&run===mine){held.set(at,{...result,rgba:result.rgba.slice()});shown=at;}
        return result;
      }).catch(error=>{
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
