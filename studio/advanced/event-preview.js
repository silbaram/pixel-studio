import {createVfxEventRuntime} from '../../src/core/event-runtime.js';
/** Explicit, preview-only input driver. It never claims to receive gameplay hits. */
export function createEventPreview(){
  const runtime=createVfxEventRuntime({allowedOrigins:['preview'],bodyLifetime:4,trailLifetime:.35,impactLifetime:.8,maxBodies:1,maxTrails:64,maxImpacts:4,maxHistory:64});
  let serial=0,generation=0,sequence=0,script=null;
  const entityId=1;
  function send(type,data={}){return runtime.dispatch({eventId:`preview-${++serial}`,type,entityId,generation,sequence:++sequence,origin:'preview',...data});}
  function shot(data={}){script=null;generation=(generation+1)>>>0;sequence=0;return send('shot',{x:103,y:133,seed:42,...data});}
  function event(type,data={}){script=null;if(type==='shot')return shot(data);return send(type,type==='hit'?{confirmed:true,...data}:data);}
  function runScript({seed=42,duration=.8}={}){shot({seed});script={age:0,duration,seed};}
  function advance(dt){runtime.advance(dt);if(script){script.age+=dt;const age=script.age;send('move',{x:103+161*Math.min(age/.7,1),y:133});if(age>=.7){send('hit',{confirmed:true,impactLifetime:script.duration,seed:script.seed});script=null;}}}
  return {event,runScript,advance,snapshot:()=>{const state=runtime.snapshot();return {...state,scriptRunning:!!script,pending:state.projectiles.find(item=>item.entityId===entityId&&item.generation===generation&&item.origin==='preview')??null};},reset(){script=null;runtime.clear();},get scriptRunning(){return !!script;}};
}
