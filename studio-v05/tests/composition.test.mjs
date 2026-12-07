import test from 'node:test';import assert from 'node:assert/strict';
import {createProject,composeProjects,getCompositionInputs,renderProject,buildAtlas,validateProject} from '../src/core/index.js';
const simple=(id,c)=>({...createProject(),id,name:id,width:64,height:64,duration:1,source:`return {layers:[{id:'dot',draw(p,t,{seed}){p.disc(t*10,0,2,fx.hex('${c}'),.5);p.glow(0,0,5,fx.hex('${c}'),.3);}}]};`});
test('composition assembly does not execute source and rejects metadata before compile',()=>{
 const p=simple('first','#ff0000');p.source='throw new Error("executed")';const c=composeProjects([{id:'a',project:p}]);assert.equal(c.composition.inputs[0].project.source,p.source);assert.throws(()=>renderProject(c,0),/executed/);
 assert.throws(()=>composeProjects([{id:'a',project:p},{id:'a',project:p}]),/unique/);assert.throws(()=>composeProjects([{id:'a',project:p,start:NaN}]),/finite/);assert.throws(()=>composeProjects(Array.from({length:9},(_,i)=>({id:`a${i}`,project:p}))),/1–8/);assert.throws(()=>composeProjects([{id:'a',project:c}]),/Nested/);
});
test('one-group composition preserves pixels, source seed, child layers and color/light buffers',()=>{
 const p=simple('first','#ff0000');p.seed=123;p.layers.dot={x:3,tracks:{y:[{time:0,value:0},{time:1,value:10}]}};const c=composeProjects([{id:'a',project:p}]);const a=renderProject(p,.4),b=renderProject(c,.4);assert.deepEqual(a.frame.color,b.frame.color);assert.deepEqual(a.frame.light,b.frame.light);assert.equal(c.composition.inputs[0].project.seed,123);assert.deepEqual(c.composition.inputs[0].project.layers,p.layers);
});
test('groups preserve separate clocks, ordering and independent transforms with keyframes',()=>{
 const a=simple('first','#ff0000'),b=simple('second','#0000ff');const c=composeProjects([{id:'a',project:a,start:0,x:-12},{id:'b',project:b,start:.5,x:12}],{duration:1.5,width:96});
 const early=renderProject(c,.2);assert.equal(early.layers.length,2);assert.equal(early.stats.bounds.x<48,true);
 c.layers.b.tracks={x:[{time:0,value:12},{time:1.5,value:20}]};assert.equal(renderProject(c,.75).layers[1].x,16);
 const exported=buildAtlas(c);assert.equal(exported.metadata.meta.vfx.composition.groups.length,2);assert.deepEqual(exported.metadata.meta.vfx.layers.b.tracks,c.layers.b.tracks);
 c.layerOrder=['b','a'];const originals=getCompositionInputs(c);assert.equal(originals[0].id,'b');assert.equal(originals[0].start,.5);assert.deepEqual(originals[0].tracks,c.layers.b.tracks);const rebuilt=composeProjects(originals,{duration:1.5,width:96});assert.deepEqual(renderProject(c,.75).rgba,renderProject(rebuilt,.75).rgba);
});
test('generated source and provenance cannot silently drift; source-level nesting is rejected',()=>{
 const a=simple('first','#ff0000'),c=composeProjects([{id:'a',project:a}]);c.source+=' ';assert.throws(()=>validateProject(c),/generated/);
 const inner=composeProjects([{id:'a',project:a}]);delete inner.composition;const outer=composeProjects([{id:'outer',project:inner}]);assert.throws(()=>renderProject(outer,0),/Nested source/);
});
test('fast child clocks do not truncate at outer duration and loop groups repeat',()=>{
 const p=simple('long-child','#ff0000');p.duration=2;const c=composeProjects([{id:'a',project:p,timeScale:2}]);assert.equal(c.duration,1);assert.deepEqual(renderProject(c,.75).rgba,renderProject(p,1.5).rgba);
 p.duration=.2;p.loop=true;const loop=composeProjects([{id:'a',project:p,end:1,timeScale:2}]);assert.deepEqual(renderProject(loop,.75).rgba,renderProject(p,1.5).rgba);
});
test('composition preserves lowest stored alpha and zero-rgb light sentinels',()=>{
 const p=simple('subtle','#ff0000');p.source="return {layers:[{id:'dot',draw(p){p.blend(0,0,fx.hex('#ff0000'),.0041);p.light(3,0,fx.hex('#010000'),.01);}}]};";
 const a=renderProject(p,0),c=composeProjects([{id:'a',project:p}]),b=renderProject(c,0);assert.equal(a.frame.color[32*64+32]>>>24,1);assert.deepEqual(a.frame.color,b.frame.color);assert.deepEqual(a.frame.light,b.frame.light);
});
test('prototype-sensitive ids are rejected before assembly or source execution',()=>{
 const p=simple('original','#ff0000');for(const id of ['__proto__','constructor','prototype'])assert.throws(()=>composeProjects([{id,project:p}]),/safe/);
 const c=simple('unsafe-layer','#ff0000');c.layers=JSON.parse('{"__proto__":{"x":10}}');assert.throws(()=>validateProject(c),/safe/);
 c.layers={};c.source="return {layers:[{id:'__proto__',draw(){}}]};";assert.throws(()=>renderProject(c,0),/safe/);
});
test('rebuilding uses current effective group values and never resurrects deleted edits',()=>{
 const p=simple('first','#ff0000'),c=composeProjects([{id:'a',project:p,x:10,start:.2,tracks:{y:[{time:0,value:12}]}}],{duration:1.2});delete c.layers.a.x;delete c.layers.a.tracks;delete c.layers.a.timeOffset;delete c.layers.a.end;
 const inputs=getCompositionInputs(c);assert.equal(inputs[0].x,0);assert.equal(inputs[0].timeOffset,0);assert.equal(inputs[0].end,1.2);assert.equal(inputs[0].tracks,undefined);const rebuilt=composeProjects(inputs,{duration:1.2});assert.deepEqual(renderProject(c,.4).rgba,renderProject(rebuilt,.4).rgba);
});
test('composition key budget includes both original child tracks and group tracks',()=>{
 const p=simple('tracked','#ff0000');for(let i=0;i<8;i++)p.layers[`dot${i}`]={tracks:{x:Array.from({length:64},(_,j)=>({time:j/63,value:j}))}};
 const c=composeProjects([{id:'a',project:p},{id:'b',project:p}]);assert.equal(c.composition.inputs.length,2);c.layers.a.tracks={y:[{time:0,value:1}]};assert.throws(()=>validateProject(c),/1024 total/);
 p.layers.dot8={tracks:{y:[{time:0,value:0}]}};assert.throws(()=>composeProjects([{id:'a',project:p},{id:'b',project:p}]),/1024 original/);
});
