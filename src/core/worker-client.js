/** Browser isolation and a kill switch, not a security sandbox. Run only reviewed/local source. */
export function createRenderClient({timeoutMs=2000,atlasTimeoutMs=30000}={}) {
  let worker=null,serial=0,disposed=false;
  const pending=new Map();
  function reset(reason='Render cancelled') {
    worker?.terminate();worker=null;
    for(const item of pending.values()){clearTimeout(item.timer);item.reject(new Error(reason));}pending.clear();
  }
  function ensure() {
    if(disposed)throw new Error('Render client is disposed');
    if(worker)return;
    worker=new Worker(new URL('./render-worker.js',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{const item=pending.get(data.id);if(!item)return;clearTimeout(item.timer);pending.delete(data.id);data.error?item.reject(new Error(data.error)):item.resolve(data.result);};
    worker.onerror=event=>{event.preventDefault();reset(event.message||'Render worker failed');};
  }
  function request(type,project,time,options) {
    return new Promise((resolve,reject)=>{
      try{ensure();}catch(error){reject(error);return;}
      const id=++serial;
      const timer=setTimeout(()=>reset('Effect exceeded its time budget. Worker stopped; edit the source and retry.'),type==='atlas'?atlasTimeoutMs:timeoutMs);
      pending.set(id,{resolve,reject,timer});worker.postMessage({id,type,project,time,options});
    });
  }
  return {renderRecipe:(snapshot,recipe,options={})=>request('recipe-scene',{snapshot,recipe},0,options),renderScene:(snapshot,projects,options={})=>request('event-scene',{snapshot,projects},0,options),render:(project,time,options={})=>request('render',project,time,options),atlas:(project,options={})=>request('atlas',project,0,options),cancel:()=>reset(),dispose(){reset();disposed=true;}};
}
