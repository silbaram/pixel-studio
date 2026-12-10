import test from 'node:test';import assert from 'node:assert/strict';
import {createSkillRecipe,createSkillScenario} from '../src/effects/skill-recipes.js';
import {RECIPE_SCHEMA,RECIPE_SCHEMA_V2,validateSkillRecipe,serializeSkillRecipe,parseSkillRecipe,createSkillRuntime,sampleScenario,renderRecipeScene,prepareRecipePreview} from '../src/core/skill-recipe.js';
const event=(type,sequence=1,data={})=>({eventId:`e-${sequence}`,type,origin:'gameplay',entityId:1,generation:1,sequence,...data});
test('renaming a repeated contact binding preserves its rendered pixels',()=>{
  const recipe=createSkillRecipe(),scenario=recipe.scenarios[1];
  const binding=recipe.bindings.find(b=>b.trigger==='contact');
  recipe.assets.find(a=>a.id===binding.assetId).project.source="let draws=0; return {layers:[{id:'dot',draw(p){p.rect(-4,-4,8,8,fx.hex(++draws===1?'#ff0000':'#00ff00'));}}]};";
  const render=()=>renderRecipeScene(sampleScenario(recipe,scenario,1.1),recipe).rgba;
  const pixels=render();
  binding.id='toString';
  assert.deepEqual(render(),pixels);
});
for(const schema of [RECIPE_SCHEMA,RECIPE_SCHEMA_V2]){
  test(`prepared ${schema} playback matches direct seeks across event and timeout boundaries`,()=>{
    const recipe=createSkillRecipe('shield');
    recipe.schema=schema;
    recipe.bindings[0].duration=.125;
    recipe.bodyLifetime=.125;
    if(schema===RECIPE_SCHEMA_V2)recipe.bindings[1].delay=.125;
    const [first,second]=recipe.scenarios;
    const entry=(at,type,sequence,data)=>({at,event:event(type,sequence,{...data,origin:'preview'})});
    first.events=[
      entry(0,'shot',1,{x:32,y:32}),
      entry(.5,'contact',2,{confirmed:true}),
      entry(.5,'move',1,{eventId:'stale-move',x:40,y:32}),
      entry(1,'cancel',3),
      entry(1,'shot',4,{generation:2,x:28,y:35})
    ];
    const render=prepareRecipePreview(recipe),options={width:72,height:72};
    function check(scenario,time){
      const actual=render(scenario.id,time,options),expected=sampleScenario(recipe,scenario,time);
      assert.deepEqual(actual.state,expected);
      assert.deepEqual(actual.rgba,renderRecipeScene(expected,recipe,options).rgba);
      return actual.state;
    }
    for(const time of [0,.125,.4,.2,.5-5e-10,.5,.625,.9,.55,.5-2e-9,.75,1,1.3])check(first,time);
    const state=check(first,.75);
    assert.equal(state.events.find(e=>e.reason==='visual-timeout').time,.5);
    assert.equal(state.rejected[0].reason,'stale-sequence');
    state.rejected[0].reason='edited by caller';
    state.events.length=0;
    assert.throws(()=>render(first.id,NaN,options),/Seek time/);
    check(first,.75);
    check(second,.2);
    check(first,.75);
  });
}
test('recipe saves exact editable Effect Projects and event bindings with scenarios',()=>{const r=createSkillRecipe();r.assets[0].project.source+='\n// user text retained';const saved=serializeSkillRecipe(r),restored=parseSkillRecipe(saved);assert.deepEqual(restored,r);restored.assets[0].project.layers.edited={x:7};assert.notDeepEqual(restored,r);assert.ok(saved.includes('user text retained'));});
test('optional bindings are not required stages and no source fallback is fabricated',()=>{const r=createSkillRecipe();r.bindings=[];const state=sampleScenario(r,r.scenarios[0],.4);assert.equal(state.bodies.length,0);assert.equal(state.trails.length,0);assert.equal(state.projectiles.length,1);assert.equal(renderRecipeScene(state,r).stats.colorPixels,0);});
test('user sources really change body/trail/contact render pixels without rewriting source',()=>{const r=createSkillRecipe(),s=r.scenarios[0];for(const [route,t] of [['shot',.2],['move',.4],['contact',1.3]]){const changed=structuredClone(r),b=changed.bindings.find(b=>b.trigger===route);changed.assets.find(a=>a.id===b.assetId).project.source="return {layers:[{id:'custom',draw(p){p.rect(-4,-4,8,8,fx.hex('#51ff51'));}}]};";const before=renderRecipeScene(sampleScenario(r,s,t),r).rgba,after=renderRecipeScene(sampleScenario(changed,s,t),changed).rgba;assert.notDeepEqual(before,after,route);}});
test('shield contact x3 preserves body identity and clock; end routes reason-specific source',()=>{const r=createSkillRecipe('shield');for(const s of r.scenarios){const a=sampleScenario(r,s,.4),b=sampleScenario(r,s,1.8);assert.equal(b.bodies[0].id,a.bodies[0].id);assert.equal(b.bodies[0].createdAt,0);assert.ok(Math.abs(b.bodies[0].age-1.8)<1e-8);assert.equal(b.events.filter(e=>e.type==='contact'&&e.accepted).length,3);assert.equal(b.projectiles.length,1);const ended=sampleScenario(r,s,2.1);assert.equal(ended.bodies.length,0);assert.equal(ended.projectiles.length,0);assert.equal(ended.impacts.length,1);assert.equal(ended.impacts[0].bindingId,s.id==='shield-break'?'broken':'expired');assert.equal(ended.impacts[0].eventType,'end');}const [a,b]=r.scenarios.map(s=>renderRecipeScene(sampleScenario(r,s,2.1),r).rgba);assert.notDeepEqual(a,b);});
test('piercing has two nonterminal contacts then reasoned end and no duplicate terminal hit',()=>{const r=createSkillRecipe(),s=r.scenarios[1];const state=sampleScenario(r,s,1.1);assert.equal(state.bodies.length,1);assert.equal(state.impacts.length,2);assert.equal(state.projectiles.length,1);assert.equal(state.events.filter(e=>e.type==='hit').length,0);assert.equal(sampleScenario(r,s,1.25).projectiles.length,0);});
test('seek/rewind/repeat samples are deterministic with exact event-age boundaries',()=>{const r=createSkillRecipe(),s=r.scenarios[0],first=sampleScenario(r,s,1.4);sampleScenario(r,s,.2);sampleScenario(r,s,2.1);assert.deepEqual(sampleScenario(r,s,1.4),first);assert.ok(Math.abs(first.impacts[0].age-.2)<1e-8);assert.ok(first.events.every(e=>!e.origin||e.origin==='preview'));assert.deepEqual(renderRecipeScene(first,r).rgba,renderRecipeScene(sampleScenario(r,s,1.4),r).rgba);});
test('legacy terminal hit remains terminal through recipe routing',()=>{const r=createSkillRuntime(createSkillRecipe());r.dispatch(event('shot',1,{x:100,y:100}));r.dispatch(event('hit',2,{confirmed:true}));assert.equal(r.snapshot().projectiles.length,0);assert.equal(r.snapshot().impacts[0].eventType,'hit');});
test('disabled or unmatched end route creates no implicit impact',()=>{const r=createSkillRuntime(createSkillRecipe());r.dispatch(event('shot',1,{x:100,y:100}));r.dispatch(event('end',2,{reason:'broken'}));assert.equal(r.snapshot().impacts.length,0);assert.equal(r.snapshot().bodies.length,0);});
test('source span is authored and changes trail sizing; source clocks retained',()=>{const r=createSkillRecipe(),state=sampleScenario(r,r.scenarios[0],.6),a=renderRecipeScene(state,r).rgba;r.bindings.find(b=>b.trigger==='move').trailLength=24;const changed=sampleScenario(r,r.scenarios[0],.6);assert.equal(changed.trails[0].trailLength,24);assert.notDeepEqual(renderRecipeScene(changed,r).rgba,a);});
test('recipe validates bounds, duplicate routes, source refs, owner-end attachment and preview origin',()=>{for(const mutate of [r=>r.bindings[0].assetId='missing',r=>r.bindings.push({...r.bindings[0],id:'duplicate'}),r=>r.bindings[0].attachment='snapshot',r=>r.scenarios[0].events[0].event.origin='gameplay',r=>r.assets.push({...r.assets[0]}),r=>r.bodyLifetime=NaN]){const r=createSkillRecipe();mutate(r);assert.throws(()=>validateSkillRecipe(r));}const r=createSkillRecipe('shield');r.bindings[2].attachment='follow';assert.throws(()=>validateSkillRecipe(r));});
test('binding body lifetime takes precedence over recipe fallback',()=>{const r=createSkillRecipe();r.bindings.find(b=>b.trigger==='shot').duration=.2;const state=sampleScenario(r,r.scenarios[0],.3);assert.equal(state.bodies.length,0);assert.equal(state.projectiles.length,1);});
test('presentation metadata cannot bypass authored routes or lifetime',()=>{const recipe=createSkillRecipe();recipe.bindings=recipe.bindings.filter(b=>b.trigger!=='contact');const r=createSkillRuntime(recipe);r.dispatch(event('shot',1,{x:50,y:50}));r.dispatch(event('contact',2,{confirmed:true,bindingId:'body',visual:true,attachment:'follow',duration:20}));assert.equal(r.snapshot().impacts.length,0);const bound=createSkillRuntime(createSkillRecipe());bound.dispatch(event('shot',1,{x:50,y:50}));bound.dispatch(event('contact',2,{confirmed:true,duration:20,impactLifetime:20}));assert.equal(bound.snapshot().impacts[0].duration,.65);});
test('legacy hit with follow-bound contact becomes terminal snapshot impact',()=>{const r=createSkillRuntime(createSkillRecipe('shield'));r.dispatch(event('shot',1,{x:50,y:50}));r.dispatch(event('hit',2,{confirmed:true}));assert.equal(r.snapshot().bodies.length,0);assert.equal(r.snapshot().impacts.length,1);assert.equal(r.snapshot().impacts[0].attachment,'snapshot');});
test('large valid recipe download always fits importer byte limit',()=>{const recipe=createSkillRecipe();const project=recipe.assets[0].project;recipe.assets=Array.from({length:24},(_,i)=>({id:`source-${i}`,project:{...project,source:'//'+('x'.repeat(99000))}}));recipe.bindings=[];const base=createSkillScenario('fireball');recipe.scenarios=Array.from({length:16},(_,i)=>({...base,id:`scenario-${i}`,events:Array.from({length:512},(_,j)=>({at:j/512,event:{eventId:`s${i}-event-${j}`,type:j===0?'shot':'move',origin:'preview',entityId:1,generation:1,sequence:j,x:100,y:100}}))}));validateSkillRecipe(recipe);const encoded=serializeSkillRecipe(recipe);assert.ok(new TextEncoder().encode(encoded).length<=4*1024*1024);assert.deepEqual(parseSkillRecipe(encoded),recipe);});
