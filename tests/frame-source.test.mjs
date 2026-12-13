import test from 'node:test';
import assert from 'node:assert/strict';
import {bakeFrames,frameFormat,normalizeFrameSource,patchFrameOptions,FRAME_BUDGET} from '../src/core/frame-source.js';
import {renderProject,SCHEMA,compileProject} from '../src/core/runtime.js';
import {frameSchedule} from '../src/core/export.js';
import {parseGuidedDocument,serializeGuidedDocument,compileGuidedDocument} from '../src/core/guided-authoring.js';
import {createEasyDocument,placeSource} from '../studio/easy/easy-model.js';
import {namedVfx} from '../studio/easy/vfx-library.js';
import {frameNode} from '../studio/easy/studio-node.js';
import {buildCueReadyPackage} from '../studio/export/cue-ready.js';
import {readEditableSource} from '../studio/export/editable-source.js';
import {prepareStage} from '../studio/combat/stage-playback.js';

function custom(){
 return {schema:SCHEMA,id:'handmade',name:'별무리',width:64,height:40,duration:1.25,fps:12,loop:true,seed:31,
  layers:{},params:{intensity:1,scale:1,angle:0,privateNote:'keep in code editor'},
  source:`// private-original-code
  return {layers:[{id:'star',draw(p,t,{seed}){
    p.disc(t*15-10,0,5,fx.hex('#ff60be'));
    p.glow(2,-3,9,fx.hex('#1266fc'),.8);
    p.frame.color[3]=(0x7fabcd00+seed)>>>0;
  }}]};`};
}
test('rendered sources retain every color, alpha and light sample, not project code or extra metadata',async()=>{
 const original=custom();
 const doc=await bakeFrames(original,renderProject);
 const p=frameFormat.project(doc);
 assert.equal(p.fps,original.fps);
 assert.equal(doc.frames.length,15);
 for(const {time} of frameSchedule(original)){
  const expected=renderProject(original,time),actual=renderProject(p,time);
  assert.deepEqual(actual.frame,expected.frame);
  assert.deepEqual(actual.rgba,expected.rgba);
 }
 const {document:stage}=placeSource(createEasyDocument(),doc,'impact');
 const saved=serializeGuidedDocument(stage),recipe=compileGuidedDocument(stage).recipe;
 for(const text of [saved,JSON.stringify(recipe)]){
  assert.ok(!text.includes('private-original-code'));
  assert.ok(!text.includes('keep in code editor'));
 }
 assert.deepEqual(prepareStage(parseGuidedDocument(saved)).recipe,recipe);
 assert.equal(compileProject(recipe.assets[1].project).layers[0].id,'frames');
 const node=frameNode(doc,stage.cues[1]);
 node.value.options.light=0;
 const changed=renderProject(node.build(node.value),.5);
 assert.equal(changed.stats.lightPixels,0);
 assert.deepEqual(changed.frame.color,renderProject(original,.5).frame.color);
 assert.equal(doc.light,1);
 assert.deepEqual(renderProject(frameFormat.project(patchFrameOptions(doc,{opacity:0})),.4).stats.bounds,null);
});

test('a frame copy is independently reusable and reopens from its selected game sheet',async()=>{
 const input=await bakeFrames(custom(),renderProject);
 const named=namedVfx(input,'보관한 별');
 const {document:stage,cueId}=placeSource(createEasyDocument(),named,'impact');
 const duplicate=placeSource(stage,named,'launch').document;
 assert.equal(duplicate.sources.length,1);
 assert.equal(duplicate.sources[0].id,duplicate.cues.at(-1).effect);
 const result=await buildCueReadyPackage(stage,cueId);
 const text=await readEditableSource(new File([result.blob],'effect.zip'),'.guided.json');
 const opened=parseGuidedDocument(text);
 assert.equal(opened.cues.length,1);
 assert.deepEqual(opened.sources[0].document,named);
 assert.equal(named.name,'보관한 별');assert.equal(input.name,'별무리');
});

test('frame imports reject extra source, bad counts, truncated packets, non-data and malformed options',async()=>{
 const doc=await bakeFrames(custom(),renderProject);
 const invalid=[{source:'do not run'},{width:63},{fps:1},{opacity:2},{light:Infinity},{loop:1}];
 for(const patch of invalid)assert.throws(()=>normalizeFrameSource({...doc,...patch}));
 for(const text of ['AAAA','AAAAAA==','bad!',doc.frames[0]+'AAAA',null,'A'.repeat(FRAME_BUDGET+1)]){
  const frames=doc.frames.slice();frames[0]=text;
  assert.throws(()=>normalizeFrameSource({...doc,frames}));
 }
 assert.throws(()=>patchFrameOptions(doc,{frames:doc.frames}));
 await assert.rejects(bakeFrames({...custom(),source:'return {layers:[{id:"empty",draw(){}}]};'},renderProject),/프레임/);
 await assert.rejects(bakeFrames(custom(),async()=>{throw Error('cancelled');}),/cancelled/);
});

test('dense output reduces sampling within budget without shortening playback or changing the original',async()=>{
 const p={...custom(),width:160,height:128,duration:1,fps:12,source:`
    return {layers:[{id:'grid',draw(p){for(let i=0;i<p.C.length;i++)p.C[i]=0xff000000+i;}}]};`};
 const doc=await bakeFrames(p,renderProject);
 assert.ok(doc.fps<12&&doc.fps>=1);
 assert.equal(doc.frames.length,doc.fps);
 assert.equal(doc.duration,p.duration);
 assert.equal(p.fps,12);
 assert.ok(doc.frames.join('').length<=FRAME_BUDGET);
 const first=placeSource(createEasyDocument(),doc,'impact').document;
 const shared=placeSource(first,doc,'residual').document;
 assert.equal(shared.sources.length,1);
 assert.throws(()=>placeSource(first,{...doc,opacity:.5},'residual'),/1 MiB/);
 assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(first)),first);
});
