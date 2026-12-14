import test from 'node:test';
import assert from 'node:assert/strict';
import {buildStageAtlas} from '../src/core/stage-atlas.js';
import {compileGuidedDocument,parseGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {LIMITS} from '../src/core/runtime.js';
import {newBundle} from '../src/effects/material-parts/bundle.js';
import {createEasyDocument,applyStage} from '../studio/easy/easy-model.js';
import {sceneDefaults} from '../src/core/stage-scenes.js';
import {placeMaterialBundle} from '../studio/easy/library-model.js';
import {buildStageReadyPackage} from '../studio/export/stage-package.js';
import {readCompositeArchive,readEditableArchive} from '../studio/export/editable-source.js';
import {createVfxPlayer} from '../studio/export/particle-player.js';
import {createFerrumVisual} from '../src/adapters/ferrum.js';

function assemble(...ids){
  const layers=ids.map(id=>({id,delay:0,hidden:false}));
  return placeMaterialBundle(null,{...newBundle(),layers},{type:'new'}).document;
}

function verifyReplay(doc,sheet){
  const {recipe,scenario}=compileGuidedDocument(doc);
  const render=prepareRecipePreview(recipe);
  const {width,height}=recipe.preview;
  const {x,y}=scenario.events[0].event;
  const player=createVfxPlayer(sheet.metadata,sheet);
  const target=Buffer.alloc(width*height*4),source=Buffer.from(sheet.rgba.buffer);
  const ctx={save(){},restore(){},drawImage(image,sx,sy,w,h,dx,dy,dw,dh){
    assert.equal(image,sheet);
    assert.equal(w,dw);assert.equal(h,dh);
    for(let row=0;row<h;row++){
      const start=((sy+row)*image.width+sx)*4;
      source.copy(target,((row+Math.round(dy))*width+Math.round(dx))*4,start,start+w*4);
    }
  }};
  player.play(x,y,0);
  let ms=0;
  for(const [i,frame] of sheet.metadata.frames.entries()){
    target.fill(0);
    assert.ok(frame.duration>=.99999);
    assert.equal(player.draw(ctx,ms+frame.duration/2),1);
    const expected=render(scenario.id,ms/1000,recipe.preview);
    assert.ok(target.equals(Buffer.from(expected.rgba.buffer)),'frame '+i+' at '+ms+' ms');
    ms+=frame.duration;
  }
  assert.ok(Math.abs(ms-sheet.metadata.meta.vfx.durationMs)<1e-6);
  assert.equal(player.draw(ctx,ms+.001),0);
}

test('a mixed material sheet reopens as an editable assembly and replays pixel for pixel at its anchor',async()=>{
  const doc=assemble('fire/campfire#flame-tongue','holy/heal#heart','ice/ice-lance#rings','weather/aurora#plane-light');
  const [fire,heart,rings,hidden]=doc.cues;
  Object.assign(fire,{delay:.13,duration:.6,offsetX:33,offsetY:20});
  Object.assign(fire.options,{speed:1.2,opacity:.7,color:'#ff88bb'});
  Object.assign(heart,{delay:.29,offsetX:-44});
  Object.assign(rings,{delay:.2,placement:{scale:1.5,rotation:30,pivotX:7,pivotY:-8}});
  hidden.enabled=false;
  const original=structuredClone(doc);
  const zip=await buildStageReadyPackage(doc,{onProgress:()=>{doc.name='changed while exporting';}});
  const editable=await readEditableArchive(zip.blob);
  assert.equal(editable.isCuePackage,false);
  assert.deepEqual(parseGuidedDocument(editable.text),original);
  const {atlas,png}=await readCompositeArchive(zip.blob);
  assert.deepEqual(atlas,JSON.parse(JSON.stringify(zip.preview.metadata)));
  assert.deepEqual(await png.arrayBuffer(),await zip.preview.png.arrayBuffer());
  assert.equal(atlas.meta.vfx.sourceProject,original.id+'.guided.json');
  assert.equal(atlas.frames[0].duration,130);
  assert.equal(zip.durationMs,1000);
  verifyReplay(original,zip.preview);
});

test('projectile at the launch point stops with the followed entity, without editor padding',async()=>{
  const doc=createEasyDocument(),sheet=await buildStageAtlas(compileGuidedDocument(doc));
  const vfx=sheet.metadata.meta.vfx;
  assert.equal(vfx.durationMs,1200);
  assert.equal(vfx.stage.type,'projectile');
  assert.notEqual(sheet.metadata.frames[0].pivot.x,.5);
  const visual=createFerrumVisual(sheet);
  assert.equal(visual.originX,sheet.metadata.frames[0].pivot.x);
  assert.equal(visual.originY,sheet.metadata.frames[0].pivot.y);
  assert.deepEqual(visual.animationSet.clips[0].frameDurationsMs,sheet.metadata.frames.map(f=>f.duration));
  verifyReplay(doc,sheet);
});

test('area waits and repeated sustain pulses preserve transparent gaps and the terminal cut',async()=>{
  for(const type of ['area','sustain']){
    const doc=assemble('fire/campfire#flame-tongue');
    doc.scene=sceneDefaults(type);
    if(type==='sustain')Object.assign(doc.scene,{interval:.47,duration:1.6});
    Object.assign(applyStage(doc.cues[0],'impact',doc),{delay:.07,duration:.25});
    const sheet=await buildStageAtlas(compileGuidedDocument(doc));
    assert.equal(Math.round(sheet.metadata.frames[0].duration),type==='area'?870:70);
    assert.equal(Math.round(sheet.metadata.meta.vfx.durationMs),type==='area'?1120:1600);
    verifyReplay(doc,sheet);
  }
});

test('long and large sheets keep the original pixel scale, short cue onset and full duration',async()=>{
  const doc=assemble('weather/aurora#plane-light','holy/heal#heart');
  Object.assign(doc.cues[0],{duration:12});
  Object.assign(doc.cues[1],{delay:8.17,duration:.1});
  const client={async renderScenario(recipe,id,time,{width,height,background}){
    assert.equal(background,null);
    const rgba=new Uint8ClampedArray(width*height*4);
    rgba[3]=255;rgba[rgba.length-1]=255;
    return {rgba,width,stats:{bounds:{x:0,y:0,width,height},clipped:true}};
  }};
  const sheet=await buildStageAtlas(compileGuidedDocument(doc),{client});
  const {frames,meta}=sheet.metadata;
  assert.equal(meta.vfx.durationMs,12000);
  assert.ok(sheet.width*sheet.height<=LIMITS.atlasPixels);
  assert.ok(frames.length<LIMITS.frames);
  assert.equal(frames[0].frame.w,768);
  assert.equal(sheet.stats.clippedFrames,frames.length);
  let ms=0;
  const starts=frames.map(f=>{const start=ms;ms+=f.duration;return Math.round(start);});
  assert.ok(starts.includes(8170)&&starts.includes(8270));
  assert.ok(Math.abs(ms-12000)<1e-6);
});

test('disabled, invisible and cancelled stages do not produce a downloadable package',async()=>{
  const doc=assemble('holy/heal#heart');
  doc.cues[0].enabled=false;
  await assert.rejects(buildStageReadyPackage(doc),/구간 효과/);
  doc.cues[0].enabled=true;
  doc.cues[0].options.opacity=0;
  await assert.rejects(buildStageReadyPackage(doc),/픽셀/);
  const controller=new AbortController();
  await assert.rejects(buildStageReadyPackage(createEasyDocument(),{
    signal:controller.signal,onProgress:()=>controller.abort()
  }),{name:'AbortError'});
});
