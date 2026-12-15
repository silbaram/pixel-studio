import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,createGuidedCue,createCatalogCueProject,compileGuidedDocument,createDefaultGuidedDocument} from '../src/core/guided-authoring.js';
import {renderProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {createFerrumVisual} from '../src/adapters/ferrum.js';
import {getMaterial} from '../src/effects/material-parts/catalog.js';
import {partEffectId,nativePlacement} from '../src/effects/material-parts/stage.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../src/effects/material-parts/bundle.js';
import {renderPadding} from '../src/effects/render-padding.js';
import {materialGroups} from '../studio/advanced/material-groups.js';
import {composeProjects} from '../src/core/composition.js';

test('all measured margins retain the native origin and fit the stage',()=>{
  for(const [id,[dx,dy]] of Object.entries(renderPadding)){
    assert.ok(dx%4===0&&dy%4===0&&(dx||dy),id);
    const part=getMaterial(id);
    if(!part){
      assert.ok(catalog.effects.some(e=>e.id===id&&e.upstream),id);
      continue;
    }
    const cue=createGuidedCue(partEffectId(part));
    const p=createCatalogCueProject(cue,5);
    assert.deepEqual(cue.placement,nativePlacement(part));
    assert.deepEqual([p.width,p.height],[part.size[0]+2*dx,part.size[1]+2*dy]);
  }
});

for(const [id,at,pass] of [
  ['fire/fireball#glow',4,'light'],['fire/campfire#glow',44,'light'],
  ['arcane/portal#glow',9,'light'],['water/splash#line',0,'color']
])test(id+' restores pixels outside the old rectangle in preview, stage and advanced groups',()=>{
  const part=getMaterial(id),cue=createGuidedCue(partEffectId(part)),time=(at-part.first)/30;
  const bundle={...newBundle(),layers:[newMaterialLayer(id)]};
  const player=createBundlePlayer(bundle);
  const p=createCatalogCueProject(cue,5);
  const {frame,stats}=renderProject(p,time);
  // On untouched axes a pixel may legitimately touch the native edge.
  const box=stats.bounds;
  if(p.width>part.size[0])assert.ok(box.x>0&&box.x+box.width<p.width);
  if(p.height>part.size[1])assert.ok(box.y>0&&box.y+box.height<p.height);
  const {inputs,options}=materialGroups(null,bundle,true);
  const advanced=renderProject(composeProjects(inputs,options),time).frame;
  const preview=player.render(at-part.first);
  for(const k of ['color','light']){
    assert.deepEqual(frame[k],preview[k]);
    assert.deepEqual(frame[k],advanced[k]);
  }
  const [w,h]=part.size,dx=(frame.w-w)/2,dy=(frame.h-h)/2;
  assert.ok(frame[pass].some((pixel,i)=>{
    const x=i%frame.w,y=Math.floor(i/frame.w);
    return (pass==='color'?pixel>>>24:pixel&0xffffff)&&(x<dx||x>=dx+w||y<dy||y>=dy+h);
  }));
});

test('grounded strike keeps the world anchor when the upper halo exceeds half of 512',()=>{
  const cue=createGuidedCue('pixelfx-lightning-lightning-strike');
  cue.placement={scale:1.25,rotation:15,pivotX:2,pivotY:-4};
  const {recipe}=compileGuidedDocument({...createDefaultGuidedDocument(),cues:[cue]});
  const project=recipe.assets[0].project;
  const binding=recipe.bindings[0],offset=project.layers.upstream.y;
  assert.equal(project.height,512);
  assert.ok(offset>4);
  assert.deepEqual(binding.placement,{...cue.placement,pivotY:offset-4});
  assert.equal(cue.placement.pivotY,-4);
  const result=renderProject(project,23/30);
  assert.equal(result.stats.clipped,false);
  assert.ok(result.frame.light.subarray(0,project.width*offset).some(v=>v&0xffffff));
  const {metadata}=buildAtlas({...project,fps:2});
  assert.equal(metadata.meta.vfx.pivot.y,256+offset);
  assert.ok(metadata.frames.every(f=>f.pivot.y*512===256+offset));
});

test('authoring a layer translation leaves sheet and game anchors fixed after reopening',()=>{
  for(const id of ['pixelfx-fire-torch','pixelfx-lightning-lightning-strike']){
    const project=createCatalogCueProject(createGuidedCue(id),5);
    project.fps=2;
    const before=buildAtlas(project);
    const layer=project.layers.upstream;
    layer.x=(layer.x??0)+18;
    layer.y=(layer.y??0)-15;
    const after=buildAtlas(JSON.parse(JSON.stringify(project)));
    assert.ok(!Buffer.from(before.rgba.buffer).equals(Buffer.from(after.rgba.buffer)));
    assert.deepEqual(after.metadata.meta.vfx.pivot,before.metadata.meta.vfx.pivot);
    assert.deepEqual(after.metadata.frames.map(f=>f.pivot),before.metadata.frames.map(f=>f.pivot));
    const visual=createFerrumVisual(after);
    assert.equal(visual.originX,.5);
    assert.equal(visual.originY,id==='pixelfx-fire-torch'?.5:264/512);
  }
});
