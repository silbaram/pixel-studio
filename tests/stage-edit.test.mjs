import test from 'node:test';
import assert from 'node:assert/strict';
import {createEasyDocument,addEffect,placeSource,placeSourceReference} from '../studio/easy/easy-model.js';
import {trackWindow,timelineLength,dragTransform,shiftTiming} from '../studio/easy/stage-edit-model.js';
import {defaultPlacement,placementMatrix} from '../src/core/placement.js';
import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument,guidedEffect} from '../src/core/guided-authoring.js';
import {prepareRecipePreview,validateSkillRecipe} from '../src/core/skill-recipe.js';
import {createParticleLabDocument} from '../src/effects/particle-lab.js';

function frame(doc,time){
 const {recipe,scenario}=compileGuidedDocument(doc);
 return prepareRecipePreview(recipe)(scenario.id,time,{...recipe.preview,pickRegions:true});
}

test('track delay is relative to the event, trim preserves end, follow ends at contact',()=>{
 const doc=addEffect(createEasyDocument(),'flash','impact').document;
 const {scenario}=compileGuidedDocument(doc);
 const [body,flash]=doc.cues;
 body.delay=.3;
 const flight=trackWindow(body,scenario);
 assert.deepEqual([flight.start,flight.end,flight.finish],[.3,1.2,1.5]);
 const effect=guidedEffect(doc,'flash');
 Object.assign(flash,shiftTiming(flash,effect,'delay',.4));
 const hit=trackWindow(flash,scenario);
 assert.equal(hit.start,1.6);
 assert.deepEqual(shiftTiming(flash,effect,'trim',.2),{duration:.2,delay:.6});
 assert.deepEqual(shiftTiming(flash,effect,'duration',-20),{duration:.05});
 assert.deepEqual(shiftTiming(flash,effect,'duration',20),{duration:5});
 assert.deepEqual(shiftTiming(flash,effect,'delay',20),{delay:3});
 assert.equal(trackWindow({...flash,trigger:'end',reason:'expired'},scenario),null);
 const repeated={...flash,trigger:'move',attachment:'detached'};
 const span=trackWindow(repeated,scenario);
 assert.equal(span.windows.length,24);
 assert.ok(timelineLength([repeated],scenario)>span.last);
});

test('transform drags use source pixels, snap and support nonuniform trail placement',()=>{
 const cue=createEasyDocument().cues[0];
 const region=placementMatrix(0,0,90,.5);
 const start={x:20,y:0};
 assert.deepEqual(dragTransform(cue,region,'move',start,{x:210,y:-300}),{offsetX:128,offsetY:-128});
 assert.equal(dragTransform(cue,region,'scale',start,{x:40,y:0}).placement.scale,2);
 assert.equal(dragTransform(cue,region,'rotate',start,{x:1,y:20},{snap:true}).placement.rotation,90);
 const patch=dragTransform(cue,region,'pivot',start,{x:26,y:14});
 assert.deepEqual(patch.placement,{...defaultPlacement,pivotX:28,pivotY:-6});
 const next=placementMatrix(patch.offsetX,patch.offsetY,90,.5,patch.placement);
 assert.ok(Math.abs(next.cx)<1e-9&&Math.abs(next.cy)<1e-9);
});

test('untransformed legacy pixels match and a rotated scaled cue changes the rendered bounds',()=>{
 const doc=createEasyDocument();
 const before=frame(doc,.12);
 doc.cues[0].placement={...defaultPlacement};
 assert.deepEqual(frame(doc,.12).rgba,before.rgba);
 Object.assign(doc.cues[0],{placement:{...defaultPlacement,scale:2,rotation:90},offsetX:30});
 const next=frame(doc,.12);
 assert.equal(next.stats.regions[0].x,before.stats.regions[0].x+30);
 assert.ok(Math.abs(next.stats.bounds.height-2*before.stats.bounds.width)<3);
 assert.ok(Math.abs(next.stats.bounds.width-2*before.stats.bounds.height)<3);
 assert.deepEqual(frame(parseGuidedDocument(serializeGuidedDocument(doc)),.12).rgba,next.rgba);
});

test('two placements preserve a shared original, and invalid placement data is rejected',()=>{
 const empty=createEasyDocument();
 empty.cues=[];
 const first=placeSource(empty,createParticleLabDocument(),'launch').document;
 const doc=placeSourceReference(first,first.cues[0].effect,'impact').document;
 const original=frame(doc,1.5).rgba;
 doc.cues[1].placement={scale:1.8,rotation:-34,pivotX:12,pivotY:-8};
 const {recipe}=compileGuidedDocument(doc);
 assert.equal(recipe.assets.length,1);
 assert.equal(recipe.bindings[0].placement,undefined);
 assert.deepEqual(recipe.bindings[1].placement,doc.cues[1].placement);
 assert.notDeepEqual(frame(doc,1.5).rgba,original);
 for(const bad of [{scale:0},{rotation:NaN},{pivotX:513},{pivotY:'1'},{unknown:true}]){
   const invalid={...defaultPlacement,...bad};
   doc.cues[1].placement=invalid;
   recipe.bindings[1].placement=invalid;
   assert.throws(()=>compileGuidedDocument(doc),/placement/);
   assert.throws(()=>validateSkillRecipe(recipe),/placement/);
 }
});
