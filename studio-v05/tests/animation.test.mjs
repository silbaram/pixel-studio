import test from 'node:test';import assert from 'node:assert/strict';
import {createProject,validateProject,renderProject,sampleTrack,easeTrack,validateLayerTracks} from '../src/core/index.js';
const sample=()=>({...createProject(),width:64,height:64,duration:1,source:"return {layers:[{id:'dot',draw(p){p.dot(0,0,fx.hex('#ffffff'));}}]};"});
test('tracks hold endpoints, interpolate and use outgoing easing',()=>{
 const keys=[{time:.2,value:0,easing:'hold'},{time:.4,value:10},{time:.8,value:20}];assert.equal(sampleTrack(keys,0),0);assert.equal(sampleTrack(keys,.39),0);assert.equal(sampleTrack(keys,.4),10);assert.ok(Math.abs(sampleTrack(keys,.6)-15)<1e-10);assert.equal(sampleTrack(keys,1),20);
 assert.equal(easeTrack(.5,'ease-in'),.25);assert.equal(easeTrack(.5,'ease-out'),.75);assert.equal(easeTrack(.5,'ease-in-out'),.5);assert.ok(Math.abs(easeTrack(.5,[0,0,1,1])-.5)<1e-8);
});
test('keyframed pixel movement and opacity are deterministic in seek, loop and fresh compilation',()=>{
 const p=sample();p.layers.dot={tracks:{x:[{time:0,value:-10},{time:1,value:10}],opacity:[{time:0,value:1},{time:1,value:0}]}};
 assert.equal(renderProject(p,0).stats.bounds.x,22);assert.equal(renderProject(p,.5).layers[0].x,0);assert.equal(renderProject(p,.5).layers[0].opacity,.5);assert.deepEqual(renderProject(p,.5).rgba,renderProject(p,.5).rgba);p.loop=true;assert.deepEqual(renderProject(p,.5).rgba,renderProject(p,1.5).rgba);
});
test('source clock tracks alter actual draw sampling',()=>{
 const p=sample();p.source="return {layers:[{id:'dot',draw(p,t){p.dot(t*10,0,fx.hex('#ffffff'));}}]};";p.layers.dot={tracks:{timeOffset:[{time:0,value:0},{time:1,value:.5}]}};assert.equal(renderProject(p,.4).stats.bounds.x,34);
});
test('tracks reject invalid metadata before any source execution',()=>{
 const p=sample();p.source='throw new Error("source executed")';
 for(const tracks of [{unknown:[{time:0,value:1}]},{x:[]},{x:[{time:0,value:1},{time:0,value:2}]},{x:[{time:2,value:1}]},{x:[{time:0,value:NaN}]},{opacity:[{time:0,value:2}]},{x:[{time:0,value:1,easing:[0,-1,1,1]}]}]){p.layers.dot={tracks};assert.throws(()=>renderProject(p,0),e=>!e.message.includes('source executed'));}
 assert.throws(()=>validateLayerTracks({x:Array.from({length:65},(_,i)=>({time:i/65,value:i}))},1),/1–64/);
 const cfg={};for(let i=0;i<24;i++)cfg[`l${i}`]={tracks:{x:Array.from({length:64},(_,j)=>({time:j/63,value:j}))}};p.layers=cfg;assert.throws(()=>validateProject(p),/1024 keyframes/);
});
test('primitive project metadata is typed rather than silently coerced',()=>{
 const p=sample();for(const patch of [{id:undefined},{id:123},{loop:'false'},{params:[]},{layers:{dot:{enabled:'false'}}}])assert.throws(()=>validateProject({...p,...patch}));
});
