import test from 'node:test';import assert from 'node:assert/strict';
import {particleCompositionExamples,createParticleComposition} from '../src/effects/particle-compositions.js';
import {createParticleLabProject,parseParticleLabDocument,serializeParticleLabDocument} from '../src/effects/particle-lab.js';
import {renderProject} from '../src/core/runtime.js';
for(const example of particleCompositionExamples)test(`composition ${example.id} visibly renders and safely round-trips`,()=>{const d=createParticleComposition(example.id),p=createParticleLabProject(d);assert.deepEqual(parseParticleLabDocument(serializeParticleLabDocument(d)),d);const image=renderProject(p,.5);assert.ok(image.stats.colorPixels+image.stats.lightPixels>10);assert.equal(image.stats.clipped,false);assert.equal(d.emitters.length,3);for(let frame=0;frame<Math.ceil(p.duration*p.fps-1e-9);frame++){assert.equal(renderProject(p,frame/p.fps).stats.clipped,false,example.id+' frame '+frame+' touches an edge');}});
