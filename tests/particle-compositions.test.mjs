import test from 'node:test';import assert from 'node:assert/strict';
import {particleCompositionExamples,createParticleComposition} from '../src/effects/particle-compositions.js';
import {createParticleLabProject,parseParticleLabDocument,serializeParticleLabDocument,PARTICLE_BUNDLE_SCHEMA} from '../src/effects/particle-lab.js';
import {addParticleBundle,removeEmitterFromDocument,tintParticleGroup} from '../studio/particles/particles-model.js';
import {renderProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {inspectParticleCanvas} from '../src/effects/particle-canvas-fit.js';
for(const example of particleCompositionExamples)test(`composition ${example.id} visibly renders and safely round-trips`,()=>{const d=createParticleComposition(example.id),p=createParticleLabProject(d);assert.deepEqual(parseParticleLabDocument(serializeParticleLabDocument(d)),d);const image=renderProject(p,.5);assert.ok(image.stats.colorPixels+image.stats.lightPixels>10);assert.equal(image.stats.clipped,false);assert.equal(d.emitters.length,3);for(let frame=0;frame<Math.ceil(p.duration*p.fps-1e-9);frame++){assert.equal(renderProject(p,frame/p.fps).stats.clipped,false,example.id+' frame '+frame+' touches an edge');}});

test('bundle additions are atomic and group membership survives editing and serialization',()=>{
 const ice=createParticleComposition('ice-shatter');
 const fire=createParticleComposition('fire-impact');
 const bundle={schema:PARTICLE_BUNDLE_SCHEMA,id:'fire',name:'화염',emitters:fire.emitters};
 const first=addParticleBundle(ice,bundle).document;
 const second=addParticleBundle(first,bundle).document;
 const [a,b]=second.groups;
 assert.equal(new Set([...a.emitterIds,...b.emitterIds]).size,6);
 tintParticleGroup(second,a.id,'#63c9ff');
 assert.deepEqual(second.emitters.slice(-3).map(e=>e.options),fire.emitters.map(e=>e.options));
 const third=addParticleBundle(second,bundle).document;
 const snapshot=structuredClone(third);
 assert.throws(()=>addParticleBundle(third,bundle),/12/);
 assert.deepEqual(third,snapshot);
 for(const badMembers of [['unknown'],[...a.emitterIds,b.emitterIds[0]],[]]){
  const invalid=structuredClone(second);
  invalid.groups[0].emitterIds=badMembers;
  assert.throws(()=>serializeParticleLabDocument(invalid));
 }
 const heavy=structuredClone(bundle);
 for(const e of heavy.emitters)e.options.count=256;
 const full=addParticleBundle(ice,heavy).document;
 assert.throws(()=>addParticleBundle(full,heavy),/1024/);
 assert.equal(full.emitters.length,6);
 removeEmitterFromDocument(second,a.emitterIds[0]);
 for(const id of [...b.emitterIds])removeEmitterFromDocument(second,id);
 assert.equal(second.groups.length,1);
 assert.deepEqual(parseParticleLabDocument(serializeParticleLabDocument(second)),second);
});

test('recommended size preserves every exported frame at its original pivot',()=>{
 for(const [width,height] of [[256,256],[255,251]]){
  const doc={...createParticleComposition('landing-shockwave'),width,height};
  const {recommended:fit,current,status}=inspectParticleCanvas(doc);
  assert.equal(status,'ready');
  const full=buildAtlas(createParticleLabProject(doc));
  const small=buildAtlas(createParticleLabProject({...doc,width:fit.width,height:fit.height}));
  assert.equal(current.rgbaBytes,full.rgba.byteLength);
  assert.equal(fit.rgbaBytes,small.rgba.byteLength);
  assert.ok(fit.rgbaBytes<current.rgbaBytes);
  assert.equal(small.stats.clippedFrames,0);
  const dx=(width-fit.width)/2,dy=(height-fit.height)/2;
  assert.ok(Number.isInteger(dx)&&Number.isInteger(dy));
  for(const [index,{frame:a,pivot}] of full.metadata.frames.entries()){
   const {frame:b,pivot:smallPivot}=small.metadata.frames[index];
   assert.deepEqual(smallPivot,pivot);
   for(let y=0;y<a.h;y++){
    const start=((a.y+y)*full.width+a.x)*4;
    const row=full.rgba.subarray(start,start+a.w*4);
    if(y<dy||y>=dy+b.h){assert.ok(row.every(v=>v===0));continue;}
    assert.ok(row.subarray(0,dx*4).every(v=>v===0));
    assert.ok(row.subarray((dx+b.w)*4).every(v=>v===0));
    const offset=((b.y+y-dy)*small.width+b.x)*4;
    assert.deepEqual(small.rgba.subarray(offset,offset+b.w*4),row.subarray(dx*4,(dx+b.w)*4));
   }
  }
 }
});

test('size inspection explains touching edges, empty effects and excessive frame counts',()=>{
 const doc=createParticleComposition('landing-shockwave');
 const edge=inspectParticleCanvas({...doc,width:128,height:128});
 assert.equal(edge.status,'edge');assert.ok(edge.edgeFrames>0);assert.equal(edge.recommended,null);
 for(const e of doc.emitters)e.enabled=false;
 assert.equal(inspectParticleCanvas(doc).status,'empty');
 doc.emitters[0].enabled=true;
 Object.assign(doc.emitters[0].options,{mode:'stream',duration:3,life:3});
 assert.equal(inspectParticleCanvas({...doc,fps:60}).status,'frame-limit');
});
