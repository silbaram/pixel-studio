import {validatePlacement} from './placement.js';
import {validatePlayback} from './layer-playback.js';
import {createRecipeCueRuntime} from './recipe-cues.js';
import {validateProject} from './runtime.js';
import {createVfxEventRuntime, validateVfxEvent} from './event-runtime.js';
import {renderEventScene} from './event-renderer.js';
export const RECIPE_SCHEMA='vfx-studio/skill-recipe@1';
export const RECIPE_SCHEMA_V2='vfx-studio/skill-recipe@2';
export const SCENARIO_SCHEMA='vfx-studio/scenario@1';
export const END_REASONS=['expired','broken','cancelled','completed','hit'];
export const RECIPE_LIMIT=4*1024*1024;
const eventWindow=30, maxCueDelay=30, maxVisualDuration=120;
const safe=id=>typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(id)&&!['constructor','prototype','__proto__'].includes(id);
const finite=(n,min,max,label)=>{if(!Number.isFinite(n)||n<min||n>max)throw new Error(`${label} must be ${min}–${max}`);};
export function validateScenario(scenario){
  if(!scenario||scenario.schema!==SCENARIO_SCHEMA||!safe(scenario.id)||typeof scenario.name!=='string'||scenario.name.length>120)throw new Error('Invalid Scenario identity');
  finite(scenario.duration,.01,eventWindow+maxCueDelay+maxVisualDuration,'Scenario duration');
  if(!Array.isArray(scenario.events)||scenario.events.length>512)throw new Error('Scenario requires at most 512 events');
  const lastEventTime=Math.min(scenario.duration,eventWindow);
  let last=0;const ids=new Set();
  for(const entry of scenario.events){finite(entry.at,last,lastEventTime,'Event time');last=entry.at;validateVfxEvent(entry.event);if(entry.event.origin!=='preview')throw new Error('Scenarios accept preview events only');if(ids.has(entry.event.eventId))throw new Error('Scenario event IDs must be unique');ids.add(entry.event.eventId);}
  return scenario;
}
/** Validation preserves source text and does not compile or execute imported JavaScript. */
export function validateSkillRecipe(recipe){
  if(!recipe||![RECIPE_SCHEMA,RECIPE_SCHEMA_V2].includes(recipe.schema)||!safe(recipe.id)||typeof recipe.name!=='string'||recipe.name.length>120)throw new Error('Invalid Skill Recipe identity');
  const multi=recipe.schema===RECIPE_SCHEMA_V2;
  if(!Array.isArray(recipe.assets)||recipe.assets.length>24)throw new Error('Recipe supports at most 24 source projects');
  const assets=new Set();for(const asset of recipe.assets){if(!safe(asset.id)||assets.has(asset.id))throw new Error('Asset IDs must be safe and unique');assets.add(asset.id);validateProject(asset.project);}
  if(!Array.isArray(recipe.bindings)||recipe.bindings.length>(multi?32:8))throw new Error('Recipe supports at most 8 legacy or 32 v2 optional bindings');
  const ids=new Set(),routes=new Set();for(const b of recipe.bindings){
    if(!safe(b.id)||ids.has(b.id)||!assets.has(b.assetId))throw new Error('Binding must have a unique ID and an existing source project');ids.add(b.id);
    if(!['shot','move','contact','end'].includes(b.trigger))throw new Error('Unknown binding trigger');
    if(b.trigger==='end'&&!END_REASONS.includes(b.reason))throw new Error('End binding requires an explicit reason');
    if(b.trigger!=='end'&&b.reason!==undefined)throw new Error('Only end bindings take a reason');
    const route=b.trigger+(b.reason??'');if(!multi&&routes.has(route))throw new Error('Only one source per event route is supported');routes.add(route);
    if(!['follow','snapshot','detached'].includes(b.attachment))throw new Error('Invalid attachment');
    if(!multi&&b.trigger==='shot'&&b.attachment!=='follow')throw new Error('Body binding must follow its owner');
    if(b.trigger==='move'&&b.attachment!=='detached')throw new Error('Trail segments must be detached');
    if(b.trigger==='end'&&b.attachment==='follow')throw new Error('End visuals cannot follow a terminated owner');
    if(multi){
      validatePlacement(b.placement);
      validatePlayback(b);
      if(b.seedOverride!==undefined&&(!Number.isInteger(b.seedOverride)||b.seedOverride<0||b.seedOverride>4294967295))
        throw Error('Invalid layer seed');
    }
    if(multi){finite(b.delay??0,0,maxCueDelay,'Cue delay');finite(b.offsetX??0,-512,512,'Cue X offset');finite(b.offsetY??0,-512,512,'Cue Y offset');if(b.phase!==undefined&&(typeof b.phase!=='string'||b.phase.length>80))throw new Error('Phase label must contain at most 80 characters');if(b.stopOnEnd!==undefined&&typeof b.stopOnEnd!=='boolean')throw new Error('stopOnEnd must be boolean');}
    else if(['delay','offsetX','offsetY','placement','phase','stopOnEnd'].some(k=>b[k]!==undefined))throw new Error('Cue extensions require skill-recipe@2');
    finite(b.duration,.001,maxVisualDuration,'Visual duration');if(b.trigger==='move')finite(b.trailLength??84,1,512,'Trail source span');
  }
  finite(recipe.bodyLifetime??30,.001,120,'Body lifetime');
  if(!Array.isArray(recipe.scenarios)||recipe.scenarios.length>16)throw new Error('Recipe supports at most 16 scenarios');
  const scenarios=new Set();for(const s of recipe.scenarios){validateScenario(s);if(scenarios.has(s.id))throw new Error('Scenario IDs must be unique');scenarios.add(s.id);}
  if(new TextEncoder().encode(JSON.stringify(recipe)).length>RECIPE_LIMIT)throw new Error('Recipe exceeds 4 MiB');
  return recipe;
}
export function serializeSkillRecipe(recipe){validateSkillRecipe(recipe);const pretty=JSON.stringify(recipe,null,2);return new TextEncoder().encode(pretty).length<=RECIPE_LIMIT?pretty:JSON.stringify(recipe);}
export function parseSkillRecipe(text){if(new TextEncoder().encode(text).length>RECIPE_LIMIT)throw new Error('Recipe exceeds 4 MiB');return structuredClone(validateSkillRecipe(JSON.parse(text)));}
/** Gameplay callers own events. This wrapper routes source bindings, never infers collision or damage. */
export function createSkillRuntime(input,options={}){
  return runtimeForRecipe(structuredClone(validateSkillRecipe(input)),options);
}
function runtimeForRecipe(recipe,options){
  if(recipe.schema===RECIPE_SCHEMA_V2)return createRecipeCueRuntime(recipe,options);
  const route=(type,reason)=>recipe.bindings.find(b=>b.trigger===type&&(type!=='end'||b.reason===reason));
  const body=route('shot'),trail=route('move');
  const runtime=createVfxEventRuntime({...options,bodyLifetime:body?.duration??recipe.bodyLifetime??30,trailLifetime:trail?.duration??.35});
  function dispatch(input){const event={...input};delete event.bindingId;delete event.visual;delete event.attachment;delete event.duration;const binding=route(event.type==='hit'?'contact':event.type,event.reason);
    if(event.type==='shot')event.lifetime??=body?.duration??recipe.bodyLifetime??30;
    if(['end','contact','hit'].includes(event.type))event.visual=!!binding;
    if(binding){event.bindingId=binding.id;event.attachment=event.type==='hit'&&binding.attachment==='follow'?'snapshot':binding.attachment;if(['contact','hit','end'].includes(event.type)){event.impactLifetime=binding.duration;event.duration=binding.duration;}}
    return runtime.dispatch(event);
  }
  function boundSnapshot(state){return {...state,
    bodies:body?state.bodies.map(x=>({...x,bindingId:body.id})):[],
    trails:trail?state.trails.map(x=>({...x,bindingId:trail.id,trailLength:trail.trailLength??84})):[],
    impacts:state.impacts.filter(x=>recipe.bindings.some(b=>b.id===x.bindingId))};}
  return {dispatch,advance:runtime.advance,snapshot:()=>boundSnapshot(runtime.snapshot()),snapshotAfter:dt=>boundSnapshot(runtime.snapshotAfter(dt)),clear:runtime.clear,completeVisual:runtime.completeVisual};
}
/** Replays only preview events into a fresh private runtime. Seeking cannot dispatch into a game. */
export function sampleScenario(recipe,scenario,time){
  validateScenario(scenario);
  validateSkillRecipe(recipe);
  finite(time,0,scenario.duration,'Seek time');
  const cursor=createScenarioCursor(recipe,scenario);
  dispatchThrough(cursor,time);
  cursor.runtime.advance(Math.max(0,time-cursor.clock));
  return {...cursor.runtime.snapshot(),scenarioId:scenario.id,rejected:cursor.rejected};
}
function createScenarioCursor(recipe,scenario){
  return {scenario,runtime:runtimeForRecipe(recipe,{allowedOrigins:['preview']}),index:0,clock:0,rejected:[]};
}
function dispatchThrough(cursor,time){
  const {runtime,scenario}=cursor;
  while(cursor.index<scenario.events.length){
    const entry=scenario.events[cursor.index];
    if(entry.at>time+1e-9)break;
    runtime.advance(Math.max(0,entry.at-cursor.clock));
    const result=runtime.dispatch(entry.event);
    if(!result.accepted)cursor.rejected.push({eventId:entry.event.eventId,reason:result.reason});
    cursor.clock=entry.at;
    cursor.index++;
  }
}
function bindingProjects(recipe){
  const assets=new Map(recipe.assets.map(asset=>[asset.id,asset.project]));
  return Object.fromEntries(recipe.bindings.map(b=>[b.id,assets.get(b.assetId)]));
}
export function renderRecipeScene(snapshot,recipe,options={}){
  return renderEventScene(snapshot,bindingProjects(validateSkillRecipe(recipe)),{...options,projectByBinding:true});
}

// The practice field changes the event snapshot every frame, not the asset set.
export function prepareLiveScene(recipe){
  const projects=bindingProjects(validateSkillRecipe(recipe));
  return (snapshot,options={})=>renderEventScene(snapshot,projects,{...options,projectByBinding:true});
}

// Only event boundaries advance the cached clock. Sampling between events must
// leave the next event's timeout journal independent of the display frame rate.
export function prepareRecipePreview(input){
  const recipe=structuredClone(validateSkillRecipe(input));
  const scenarios=new Map(recipe.scenarios.map(s=>[s.id,s]));
  const projects=bindingProjects(recipe);
  let cursor;
  return (scenarioId,time,options={})=>{
    const scenario=scenarios.get(scenarioId);
    if(!scenario)throw Error('Unknown preview scenario: '+scenarioId);
    finite(time,0,scenario.duration,'Seek time');
    if(cursor?.scenario!==scenario || cursor.clock>time+1e-9)cursor=createScenarioCursor(recipe,scenario);
    dispatchThrough(cursor,time);
    const snapshot=cursor.runtime.snapshotAfter(Math.max(0,time-cursor.clock));
    const state={...snapshot,scenarioId,rejected:cursor.rejected.map(entry=>({...entry}))};
    const result=renderEventScene(state,projects,{...options,projectByBinding:true});
    if(options.includeFrame)return {frame:result.frame,stats:result.stats};
    return {state,stats:result.stats,width:result.width,height:result.height,rgba:result.rgba};
  };
}
