import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {PRESETS,createProject,compileProject,renderProject,validateProject,createFrame,frameToRGBA,buildAtlas,frameSchedule,copyPixels,createFerrumBundle,createGameplayVfxBridge} from '../src/core/index.js';
const hash=a=>createHash('sha256').update(a).digest('hex');
for(const preset of PRESETS) {
 test(`${preset.id}: deterministic direct, seek and reused compilation`,()=>{
  const p=createProject(preset.id),compiled=compileProject(p),time=p.duration*.37;
  const first=renderProject(p,time,{compiled});renderProject(p,p.duration*.9,{compiled});renderProject(p,.03,{compiled});
  assert.equal(hash(first.rgba),hash(renderProject(p,time,{compiled}).rgba));
  assert.equal(hash(first.rgba),hash(renderProject(p,time).rgba));
  assert.ok(first.stats.colorPixels>0);assert.ok(first.stats.lightPixels>0);
  assert.ok(renderProject(p,p.duration).rgba.every(v=>v===0));
  assert.ok(renderProject(p,-.1).rgba.every(v=>v===0));
 });
 test(`${preset.id}: export frame parity, no default clipping, stable metadata`,()=>{
  const p=createProject(preset.id),a=buildAtlas(p),b=buildAtlas(p);assert.equal(hash(a.rgba),hash(b.rgba));assert.deepEqual(a.metadata,b.metadata);assert.equal(a.stats.clippedFrames,0);
  for(const i of [0,Math.floor(a.metadata.frames.length/2),a.metadata.frames.length-1]){
   const frame=a.metadata.frames[i].frame,result=renderProject(p,i/p.fps);const raw=new Uint8ClampedArray(p.width*p.height*4);
   for(let y=0;y<p.height;y++)raw.set(a.rgba.subarray(((frame.y+y)*a.width+frame.x)*4,((frame.y+y)*a.width+frame.x+p.width)*4),y*p.width*4);
   assert.equal(hash(raw),hash(result.rgba));
  }
 });
}
test('seed changes stochastic details but same seed reproduces',()=>{const p=createProject(),a=renderProject(p,.4);p.seed=43;assert.notEqual(hash(a.rgba),hash(renderProject(p,.4).rgba));p.seed=42;assert.equal(hash(a.rgba),hash(renderProject(p,.4).rgba));});
test('color and light remain separately inspectable',()=>{const p=createProject(),c=renderProject(p,.4,{pass:'color'}),l=renderProject(p,.4,{pass:'light'});assert.notEqual(hash(c.rgba),hash(l.rgba));assert.ok(c.rgba.some(x=>x));assert.ok(l.rgba.some(x=>x));});
test('straight alpha remains raw through atlas copy, including padding',()=>{const p=createProject();p.width=8;p.height=8;p.duration=.1;p.source=`return {layers:[{id:'smoke',draw(p){p.blend(0,0,fx.hex('#ff0000'),.5)}}]}`;const result=renderProject(p,0);assert.deepEqual([...result.rgba.slice((4*8+4)*4,(4*8+4)*4+4)],[255,0,0,127]);const src=new Uint8ClampedArray([255,40,0,128]),dst=new Uint8ClampedArray(3*3*4);copyPixels(src,1,1,dst,3,1,1,1);for(let i=0;i<9;i++)assert.deepEqual([...dst.slice(i*4,i*4+4)],[255,40,0,128]);});
test('compositor handles alpha backgrounds and additive light without black matte',()=>{const f=createFrame(1,1);f.color[0]=(128<<24)|255;f.light[0]=(255<<24)|(64<<8);assert.deepEqual([...frameToRGBA(f,'color')],[255,0,0,128]);assert.deepEqual([...frameToRGBA(f,'color','#ffffff')],[255,127,127,255]);assert.deepEqual([...frameToRGBA(f,'composite','#000000')],[128,64,0,255]);assert.deepEqual([...frameToRGBA(f,'light')],[0,255,0,64]);});
test('layer toggles, opacity and windows actually affect rendered pixels',()=>{const p=createProject(),a=renderProject(p,.4);p.layers=Object.fromEntries(a.layers.map(l=>[l.id,{enabled:false}]));assert.ok(renderProject(p,.4).rgba.every(x=>x===0));p.layers={blade:{opacity:0},charge:{enabled:false},ribbon:{enabled:false},electric:{enabled:false},embers:{enabled:false}};assert.ok(renderProject(p,.4).rgba.every(x=>x===0));p.layers.blade={enabled:true,start:.5,end:.8};assert.ok(renderProject(p,.4).rgba.every(x=>x===0));assert.ok(renderProject(p,.6).rgba.some(x=>x));});
test('frame duration remainder is exact and minimum one millisecond',()=>{const p=createProject();p.duration=.1001;const schedule=frameSchedule(p);assert.equal(schedule.length,3);assert.ok(schedule.every(x=>x.durationMs>=1));assert.ok(Math.abs(schedule.reduce((s,f)=>s+f.durationMs,0)-100.1)<1e-9);});
test('loop wraps deterministically; one-shots end without stuck final frame',()=>{const p=createProject();p.loop=true;assert.equal(hash(renderProject(p,.2).rgba),hash(renderProject(p,p.duration+.2).rgba));p.loop=false;assert.ok(renderProject(p,p.duration).rgba.every(v=>v===0));});
test('duration tuning does not invalidate default source',()=>{const p=createProject();p.duration=.8;assert.doesNotThrow(()=>compileProject(p));});
test('validation rejects nonfinite, oversized, malformed and over-budget projects',()=>{for(const [key,value] of [['width',NaN],['width',513],['height',-1],['duration',Infinity],['duration',20],['fps',0],['seed',-1],['seed',1.5],['id','../bad']]){const p=createProject();p[key]=value;assert.throws(()=>validateProject(p));}for(const key of ['angle','scale','intensity']){const p=createProject();p.params[key]=NaN;assert.throws(()=>validateProject(p));}const p=createProject();p.layers={a:{start:.8,end:.2}};assert.throws(()=>validateProject(p));p.layers={};p.source='return {layers:[{id:"x",draw(){}},{id:"x",draw(){}}]}';assert.throws(()=>compileProject(p));});
test('256 frame ceiling and atlas memory budget fail before large allocation',()=>{const p=createProject();p.duration=256/30;assert.equal(frameSchedule(p).length,256);p.duration=257/30;assert.throws(()=>validateProject(p));p.duration=256/30;p.width=512;p.height=512;assert.throws(()=>buildAtlas(p),/budget/);});
test('Ferrum adapter preserves timing, pivot, frame UVs and isolated scene contract',()=>{const p=createProject(),atlas=buildAtlas(p),b=createFerrumBundle(atlas),v=b.components.visual;assert.equal(v.width,p.width);assert.equal(v.originX,.5);assert.equal(v.animationSet.clips[0].frames.length,36);assert.deepEqual(v.animationSet.clips[0].frameDurationsMs,atlas.metadata.frames.map(f=>f.duration));assert.equal(b.previewScene.format,'ferrum2d.consumer.scene-authoring');assert.ok(v.animationSet.clips[0].frames.every(f=>f.u0>=0&&f.u1<=1&&f.v0>=0&&f.v1<=1));assert.equal(b.components.collider,'none');});
test('scaled rectangle fills its area rather than sparse transformed dots',()=>{const p=createProject();p.width=16;p.height=16;p.params.scale=2;p.source="return {layers:[{id:'rect',draw(p){p.rect(-2,-2,4,4,fx.hex('#ffffff'))}}]}";const r=renderProject(p,0);assert.equal(r.stats.colorPixels,64);assert.deepEqual(r.stats.bounds,{x:4,y:4,width:8,height:8});});
test('atlas edge and memory limits are independent',()=>{const p=createProject();p.duration=256/30;p.width=64;p.height=64;assert.throws(()=>buildAtlas(p,{columns:1}),/edge budget/);p.duration=128/30;p.width=512;p.height=512;assert.throws(()=>buildAtlas(p,{columns:12}),/memory budget/);});
