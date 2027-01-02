import test from 'node:test';
import assert from 'node:assert/strict';
import {createDefaultCue,createCatalogCueProject,createDefaultGuidedDocument,compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {renderProject,inspectFrame} from '../src/core/runtime.js';
import {applyRingPreset} from '../src/effects/ground-ring-presets.js';
import {iceSpikes,stageMagnification} from '../src/core/stage-view.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {dragTransform} from '../studio/easy/stage-edit-model.js';
import {copyLayers,pasteLayers} from '../studio/easy/layer-batch.js';
import {describeWork} from '../studio/mcp/work.js';
import {expandAssembly} from '../studio/easy/assembly-vfx.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {withoutRoom,replaceEffect} from '../studio/easy/easy-model.js';
import {spikeStage,spikeView} from '../tools/material-research/ice-spike-view.js';

test('view is optional, survives serialization and overrides only supported render copies',()=>{
  const ring=createDefaultCue('part-ring','ring'),doc=createDefaultGuidedDocument();
  doc.cues=[ring,doc.cues[0]];
  const before=compileGuidedDocument(doc).recipe.assets;
  for(const viewElevation of [-1,91,0.5,null,'45',false])
    assert.throws(()=>serializeGuidedDocument({...doc,viewElevation}));
  const copy=parseGuidedDocument(serializeGuidedDocument({...doc,viewElevation:0}));
  const viewed=compileGuidedDocument(copy).recipe.assets;
  assert.equal(viewed[0].project.params.material.aspect,0);
  assert.deepEqual(viewed[1],before[1]);
  delete copy.viewElevation;
  assert.deepEqual(copy,doc);
  assert.deepEqual(compileGuidedDocument(copy).recipe.assets,before);
  ring.sourceElevation=90;
  assert.equal(createCatalogCueProject(ring,5).params.material.aspect,100);
  assert.equal(createCatalogCueProject(ring,5,{viewElevation:0}).params.material.aspect,0);
});

test('a pasted layer remembers the source view only across work boundaries',()=>{
  const doc={...createLayerDocument(),cues:[ground('default')],viewElevation:62};
  const before=structuredClone(doc),clip=copyLayers(doc,['ring']);
  const local=pasteLayers(doc,clip,{sameWork:true}).document;
  assert.equal(local.cues[1].sourceElevation,undefined);
  const dest=pasteLayers({...doc,cues:[],viewElevation:0},clip).document;
  assert.equal(dest.cues[0].sourceElevation,62);
  assert.equal(describeWork(dest).layers[0].viewElevation,0);
  delete dest.viewElevation;
  assert.equal(describeWork(dest).layers[0].viewElevation,62);
  const changed=replaceEffect(dest,dest.cues[0].id,iceSpikes);
  assert.equal(changed.document.cues[0].sourceElevation,undefined);
  assert.deepEqual(doc,before);
});

test('2x ice keeps the far end and changing the pivot leaves all pixels in place',()=>{
  const cue=createDefaultCue(iceSpikes,'ice');
  cue.options.seed=53;
  cue.offsetX=-128;
  cue.options.studioScale=2;
  const doc={...createLayerDocument(),viewElevation:62,cues:[cue]};
  function show(){
    const {recipe,scenario}=compileGuidedDocument(doc);
    return prepareRecipePreview(recipe)(scenario.id,.8,{...recipe.preview,pickRegions:true});
  }
  const original=show(),region=original.stats.regions[0];
  assert.ok(region.right>608&&region.right<original.width);
  assert.ok(!original.stats.clipped);
  const samePicture=()=>assert.ok(Buffer.from(original.rgba).equals(Buffer.from(show().rgba)));
  Object.assign(cue,dragTransform(cue,region,'pivot',{x:0,y:0},{x:8,y:4},{zoom:stageMagnification(doc,cue)}));
  assert.equal(cue.offsetX,-120);
  assert.equal(cue.placement.pivotX,8);
  samePicture();
  cue.options.studioScale=1;
  cue.placement={scale:2,pivotX:0,pivotY:0,rotation:0};
  cue.offsetX=-128;
  cue.offsetY=0;
  samePicture();
});

test('editable bundles retain their angle, and can be overridden without changing the saved copy',()=>{
  const original={...createLayerDocument(),cues:[ground('default')],viewElevation:62};
  const saved=structuredClone(original);
  const {document:d}=expandAssembly(createLayerDocument(),original,{atStage:'impact'});
  const angle=()=>compileGuidedDocument(d).recipe.assets[0].project.params.viewElevation;
  assert.equal(angle(),62);
  d.viewElevation=0;
  assert.equal(angle(),0);
  const old=withoutRoom(d);
  assert.equal(old.viewElevation,undefined);
  assert.equal(old.cues[0].sourceElevation,undefined);
  delete d.viewElevation;
  assert.equal(angle(),62);
  assert.deepEqual(original,saved);
});

test('a short custom palette and edited spike settings survive camera changes',()=>{
  const cue=createDefaultCue(iceSpikes,'ice');
  const draw=()=>renderProject(createCatalogCueProject(cue,5,{viewElevation:62}),.75).frame;
  const original=draw();
  cue.options.palette=['#331155','#ffb099'];
  const custom=draw();
  assert.ok(custom.color.some((c,i)=>c!==original.color[i]));
  cue.options.reach=258;
  cue.options.height=84;
  assert.ok(inspectFrame(draw()).bounds.width>inspectFrame(custom).bounds.width);
  cue.options.studioOpacity=0;
  assert.equal(inspectFrame(draw()).bounds,null);
});

test('stage spikes match approved facets, reflection, split and landing at the same floor anchor',()=>{
  const cue=createDefaultCue(iceSpikes,'ice'),reference=spikeView(53);
  cue.options.seed=53;
  for(const n of [22,30,41,42,43,61,89,22])for(const viewElevation of [0,2,15,30,45,60,62,85,90]){
    const project=createCatalogCueProject(cue,5,{viewElevation});
    const {x,y}=project.provenance.renderOffset;
    const f=renderProject(project,n/30).frame,expected=reference(n,viewElevation);
    const left=f.w/2+x-spikeStage.x,top=f.h/2+y-spikeStage.y;
    for(const plane of ['color','light'])for(let row=0;row<expected.h;row++){
      const start=(top+row)*f.w+left;
      assert.ok(f[plane].subarray(start,start+expected.w).every((c,i)=>c===expected[plane][row*expected.w+i]),
        [n,viewElevation,plane,row].join('/'));
    }
    if(n===89)assert.equal(inspectFrame(f).bounds,null);
  }
});

function ground(kind){
  const cue=createDefaultCue('part-ring','ring');
  if(kind==='legacy')delete cue.options.edition;
  else if(kind!=='default')applyRingPreset(cue,kind);
  return cue;
}

test('ground rings keep width, center, both planes and front/back split',()=>{
  for(const kind of ['default','legacy','blast-v1','slam-v1','frost-v1','shadow-v1']){
    const c=ground(kind);
    let span;
    for(const viewElevation of [0,2,15,30,45,60,62,85,90]){
      const [full,front,back]=['전체 고리','앞쪽 절반','뒤쪽 절반'].map(style=>{
        c.options.style=style;
        return renderProject(createCatalogCueProject(c,53,{viewElevation}),.2).frame;
      });
      assert.ok(front.color.some(v=>v>>>24)&&back.color.some(v=>v>>>24),kind+' '+viewElevation);
      for(const plane of ['color','light']){
        const a=front[plane],b=back[plane],whole=full[plane];
        assert.ok(whole.every((v,i)=>v===((a[i]|b[i])>>>0)&&!(a[i]&&b[i])),kind+' '+viewElevation);
      }
      full.light.fill(0);
      const {x,y,width,height}=inspectFrame(full).bounds;
      span??=width;
      // The legacy brush samples the nearest row at ±0.5 of a 1.5px radius.
      const tolerance=kind==='legacy'?Math.ceil(width*(1-Math.sqrt(8/9))):4;
      assert.ok(Math.abs(width-span)<=tolerance&&Math.abs(x+width/2-160)<4&&Math.abs(y+height/2-160)<4,kind+' '+viewElevation);
      assert.ok(Math.abs(height-width*Math.sin(viewElevation*Math.PI/180))<=6,kind+' '+viewElevation);
    }
  }
});
