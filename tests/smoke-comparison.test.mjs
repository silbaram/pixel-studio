import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {createCatalogCueProject,createGuidedCue} from '../src/core/guided-authoring.js';
import {materials,baseStyles} from '../src/effects/stage-materials.js';
import {crop,smokePair,cameraFor,materialPair} from '../tools/smoke/compare.js';

test('the editor plays the approved smoke sequence and the previous version stays isolated',()=>{
  const {original,pixel}=smokePair();
  const reference=createCatalogCueProject(createGuidedCue('part-smoke'),5);
  assert.equal(original.params.material.style,'뭉게연기');
  assert.deepEqual(original.params,reference.params);
  assert.equal(pixel.source,reference.source);
  const hash=createHash('sha256');
  for(let i=0;i<pixel.duration*pixel.fps;i++){
    const {frame}=renderProject(pixel,i/pixel.fps);
    hash.update(frame.color).update(frame.light);
  }
  assert.equal(hash.digest('hex'),'0eb5abf682f9c9c972cc58cb877a10d5a672ddd61b215004425b2b4189922a3c');
  assert.deepEqual({...pixel,id:original.id,name:original.name,source:original.source},original);
  assert.notEqual(pixel.params.material,original.params.material);
  assert.notDeepEqual(renderProject(original,.6).rgba,renderProject(pixel,.6).rgba);
});

test('same viewport fits both entire effects including the flying wisps',()=>{
  for(const project of Object.values(smokePair())){
    const compiled=compileProject(project);
    for(let i=0;i<project.duration*120;i++){
      const t=i/120;
      const {stats}=renderProject(project,t,{compiled});
      const at=project.name+' '+t;
      assert.equal(stats.clipped,false,at);
      if(t>.03&&t<1.2)assert.ok(stats.bounds,at);
      if(!stats.bounds)continue;
      const {x,y,width,height}=stats.bounds;
      assert.ok(x>crop.x&&y>crop.y&&x+width<crop.x+crop.width&&y+height<crop.y+crop.height,at);
    }
    assert.equal(renderProject(project,project.duration).stats.colorPixels,0);
  }
});

test('pixel smoke keeps six opaque tones, curls away and seeks deterministically',()=>{
  const {pixel}=smokePair();
  const compiled=compileProject(pixel);
  const at=t=>renderProject(pixel,t,{compiled});
  const peak=at(.6);
  const tones=new Set(peak.frame.color);
  tones.delete(0);
  assert.equal(tones.size,6);
  for(const tone of tones)assert.equal(tone>>>24,255);
  assert.equal(peak.stats.lightPixels,0);
  assert.ok(at(.2).stats.colorPixels<peak.stats.colorPixels);
  assert.ok(at(1.1).stats.colorPixels<peak.stats.colorPixels/3);
  assert.ok(at(1.3).frame.color.every(color=>(color>>>24)<12));
  assert.equal(at(0).stats.colorPixels,0);
  assert.deepEqual(at(.6).rgba,peak.rgba);
});

test('every base shape fits the same camera before and after the pixel pass',()=>{
  for(const spec of materials){
    for(const style of baseStyles(spec)){
      const cue=createGuidedCue(spec.id);
      cue.options.style=style;
      const box=cameraFor(cue);
      const {original,pixel}=materialPair(cue);
      const at=.32*pixel.duration;
      assert.notDeepEqual(renderProject(original,at).rgba,renderProject(pixel,at).rgba,style);
      for(const project of [original,pixel]){
        const compiled=compileProject(project);
        for(let i=0;i<project.duration*60;i++){
          const {bounds:b,clipped}=renderProject(project,i/60,{compiled}).stats;
          if(!b)continue;
          assert.ok(!clipped&&b.x>=box.x&&b.y>=box.y&&
            b.x+b.width<=box.x+box.width&&b.y+b.height<=box.y+box.height,style+' '+i);
        }
      }
    }
  }
});
