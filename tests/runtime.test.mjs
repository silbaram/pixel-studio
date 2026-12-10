import {applyEffectEdits} from '../src/core/effect-controls.js';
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
test('atlas clipping counts only frames where the exported pass touches an edge',()=>{
 const project={...createProject(),width:16,height:16,duration:.3,fps:10,source:`
   return {layers:[{id:'edges',draw(p,t){
     p.dot(t===0?-8:0,0,fx.hex('#ff0000'));
     p.light(t===0?0:7,0,fx.hex('#00ffff'));
   }}]};`};
 for(const [pass,count] of [['color',1],['light',2],['composite',3]]){
   const atlas=buildAtlas(project,{pass});
   assert.equal(atlas.stats.clippedFrames,count,pass);
   for(const [i,{frame:{x,y,w,h}}] of atlas.metadata.frames.entries()){
     const edgeX=i===0?x:x+w-1;
     const alpha=atlas.rgba[((y+h/2)*atlas.width+edgeX)*4+3];
     const {stats}=renderProject(project,i/project.fps,{pass});
     assert.equal(stats.clipped,alpha>0);
     assert.equal(stats.colorPixels,1);
     assert.equal(stats.lightPixels,1);
   }
 }
});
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
test('enlarged sprite cells fill their transformed area and preserve transparent and flipped texels',()=>{
 const p=createProject();
 Object.assign(p,{width:32,height:32,source:"return {layers:[{id:'stamp',draw(p){p.sprite(['####','####','####','####'],{'#':'#fff'},-2,-2)}}]}"});
 p.params.scale=2;
 const {stats}=renderProject(p,0);
 assert.equal(stats.colorPixels,64);
 assert.deepEqual(stats.bounds,{x:12,y:12,width:8,height:8});
 p.source="return {layers:[{id:'stamp',draw(p){p.sprite(['#.',' a'],{'#':'#f00',a:'#00f'},-1,-1,{flip:true,flipY:true})}}]}";
 for(const angle of [0,45,90]){
  p.params.angle=angle;
  const actual=renderProject(p,0);
  const expected=renderProject({...p,source:"return {layers:[{id:'reference',draw(p){p.rect(0,0,1,1,fx.hex('#f00'));p.rect(-1,-1,1,1,fx.hex('#00f'))}}]}"},0);
  assert.deepEqual(actual.rgba,expected.rgba);
 }
});
test('scaled masks and outlines preserve each colored cell, transparent holes and callback coordinates',()=>{
 const project=createProject();
 project.width=project.height=32;
 const shape="const mask={w:3,h:3,data:[1,1,1,1,0,1,1,1,1]};";
 for(const operation of ['mask','outline']){
  project.source="return {layers:[{id:'shape',draw(p){"+shape+"p."+operation+"(mask,-1.5,-1.5,(x,y)=>fx.hex(x===y?'#f00':'#00f'),(x,y)=>x!==1||y!==0?1:0);}}]}";
  project.params.scale=1;
  const original=renderProject(project,0).frame.color;
  project.params.scale=2;
  const scaled=renderProject(project,0).frame.color;
  assert.ok(original.some(Boolean));
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
   const srcX=8+Math.floor(x/2),srcY=8+Math.floor(y/2);
   assert.equal(scaled[y*32+x],original[srcY*32+srcX],operation+' at '+x+','+y);
  }
 }
});
test('atlas edge and memory limits are independent',()=>{const p=createProject();p.duration=256/30;p.width=64;p.height=64;assert.throws(()=>buildAtlas(p,{columns:1}),/edge budget/);p.duration=128/30;p.width=512;p.height=512;assert.throws(()=>buildAtlas(p,{columns:12}),/memory budget/);});

test('ice controls preserve the rise, shift the warning and flash, and alter debris after the burst',()=>{
  const ice=createProject('ice-pillar-burst');
  const draw=(project,t)=>hash(renderProject(project,t).rgba);
  const delayed=structuredClone(ice);
  applyEffectEdits(delayed,{burstTime:1.14});
  assert.equal(draw(ice,.45),draw(delayed,.45));
  assert.equal(draw(ice,.84),draw(delayed,1.04));
  assert.equal(draw(ice,.94),draw(delayed,1.14));
  assert.notEqual(draw(ice,.94),draw(delayed,.94));
  const wider=structuredClone(ice);
  applyEffectEdits(wider,{shardSpread:1.25});
  assert.equal(draw(wider,.85),draw(ice,.85));
  assert.notEqual(draw(wider,1.2),draw(ice,1.2));
  const shorter=structuredClone(ice);
  applyEffectEdits(shorter,{pillarHeight:54});
  const layerOptions={disabledLayers:['frozen-ground','cold-aura','frost-spray']};
  function top(project) {
    const image=renderProject(project,.7,layerOptions);
    return Math.floor(image.rgba.findIndex((value,i)=>i%4===3 && value>0)/(image.width*4));
  }
  const expectedHeightChange=ice.params.pillarHeight-shorter.params.pillarHeight;
  assert.ok(Math.abs(top(shorter)-top(ice)-expectedHeightChange)<=1,'one pixel of rasterization tolerance');
  const original=structuredClone(ice.params);
  assert.throws(()=>applyEffectEdits(ice,{pillarHeight:60,burstTime:9}),/burstTime/);
  assert.deepEqual(ice.params,original);
  assert.throws(()=>applyEffectEdits(ice,{unknown:1}),/Unknown/);
});
