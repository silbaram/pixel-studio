import test from 'node:test';import assert from 'node:assert/strict';
import {particleCompositionExamples,createParticleComposition} from '../src/effects/particle-compositions.js';
import {createParticleLabProject,parseParticleLabDocument,serializeParticleLabDocument,PARTICLE_BUNDLE_SCHEMA} from '../src/effects/particle-lab.js';
import {addParticleBundle,removeEmitterFromDocument,tintParticleGroup} from '../studio/particles/particles-model.js';
import {renderProject} from '../src/core/runtime.js';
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
