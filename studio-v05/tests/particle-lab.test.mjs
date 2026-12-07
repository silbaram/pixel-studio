import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {particleCatalog,particleOptionSpecs,particleHarvestReport,createParticleLabDocument,createParticleLabEmitter,createParticleLabProject,validateParticleLabDocument,serializeParticleLabDocument,parseParticleLabDocument} from '../src/effects/particle-lab.js';
import {compileProject,renderProject,validateProject} from '../src/core/runtime.js';
const hash=b=>createHash('sha256').update(b).digest('hex');
const doc=(id='native-spark',options={})=>{const d=createParticleLabDocument();d.emitters=[createParticleLabEmitter(id)];Object.assign(d.emitters[0].options,options);return d;};
const draw=(id,options={},t=.3)=>renderProject(createParticleLabProject(doc(id,options)),t).rgba;

test('15 canonical materials and all extracted source profiles render real pixels',()=>{
 assert.equal(particleCatalog.filter(p=>p.origin.type==='material').length,15);
 assert.equal(particleHarvestReport.totalEffects,171);assert.equal(particleHarvestReport.eligibleEffects,89);
 assert.equal(particleHarvestReport.sourcePresets,354);assert.equal(particleHarvestReport.distinctSourceConfigurations,354);
 assert.equal(new Set(particleCatalog.map(p=>p.id)).size,particleCatalog.length);
 for(const c of particleCatalog){const d=doc(c.id),p=createParticleLabProject(d);assert.ok(p.source.length<100000,c.id);assert.ok(renderProject(p,Math.min(.3,d.emitters[0].options.life*.4)).rgba.some(Boolean),c.id);if(c.origin.type==='source-preset'){assert.ok(c.origin.observedSpawnCount>0);assert.ok(c.origin.distributions.life.min>0);assert.match(c.origin.path,/^src\/fx\//);}}
});
test('pinned native source provenance and MIT attribution remain present',async()=>{
 const sim=await readFile(new URL('../../upstream/src/core/sim.js',import.meta.url));assert.equal(hash(sim),particleHarvestReport.simSha256);
 const p=createParticleLabProject(doc());assert.match(p.source,/Permission is hereby granted/);assert.match(p.source,/Copyright \(c\) 2026 Hugo Duprez/);
 assert.match(p.source,/class Particles/);assert.match(p.source,/class Bits/);
 assert.doesNotMatch(p.source,/\bimport\s|Math\.random|Date\.|performance\./);
});
for(const c of particleCatalog.filter(p=>p.origin.type==='material'))test(c.id+' deterministic seek and serialization',()=>{
 const d=doc(c.id),p=createParticleLabProject(d),compiled=compileProject(p),original=hash(renderProject(p,.31,{compiled}).rgba);
 for(const t of [1,.01,.8,.31])renderProject(p,t,{compiled});assert.equal(hash(renderProject(p,.31,{compiled}).rgba),original);
 assert.equal(hash(renderProject(p,.31).rgba),original);assert.deepEqual(parseParticleLabDocument(serializeParticleLabDocument(d)),d);
 assert.equal(hash(renderProject(validateProject(JSON.parse(JSON.stringify(p))),.31).rgba),original);
 assert.ok(renderProject(p,-.01).rgba.every(v=>!v));assert.ok(renderProject(p,p.duration).rgba.every(v=>!v));
});
const variants={count:3,mode:'stream',duration:.2,delay:.2,life:.2,lifeVariation:.7,speed:5,speedVariation:.9,direction:30,spread:20,size:5,endSize:3,gravity:-180,drag:6,color:'#22aaff',colorMode:'native',opacity:.2,glow:0,fadeIn:.9,fadeOut:1,x:14,y:15,areaX:40,areaY:40,seed:932};
test('every exposed shared option changes rendered pixels under applicable conditions',()=>{
 for(const c of particleCatalog.filter(p=>p.origin.type==='material')){
  const options={mode:'stream',duration:1,life:1.2,colorMode:'tint',color:'#ff11aa',count:32,spread:160};
  const times=[.21,.47,.83],baseline=times.map(t=>hash(draw(c.id,options,t)));
  for(const spec of particleOptionSpecs){const value=spec.key==='mode'?'burst':variants[spec.key];assert.ok(times.some((t,i)=>hash(draw(c.id,{...options,[spec.key]:value},t))!==baseline[i]),`${c.id}.${spec.key}`);}
 }
});
test('zero count/opacity and disabled emitters are blank; stream drains after final birth',()=>{
 for(const c of particleCatalog.slice(0,15)){assert.ok(draw(c.id,{count:0}).every(v=>!v));assert.ok(draw(c.id,{opacity:0}).every(v=>!v));const d=doc(c.id);d.emitters[0].enabled=false;assert.ok(renderProject(createParticleLabProject(d),.3).rgba.every(v=>!v));}
 const d=doc('native-mote',{mode:'stream',duration:1,life:.5,lifeVariation:0});assert.ok(renderProject(createParticleLabProject(d),1.2).rgba.some(Boolean));assert.ok(renderProject(createParticleLabProject(d),1.5).rgba.every(v=>!v));
});
test('strict data validation and export budgets',()=>{
 const mutations=[d=>d.emitters[0].preset='fake',d=>d.emitters[0].options.count=1.5,d=>d.emitters[0].options.life=NaN,d=>d.emitters[0].options.seed=-1,d=>d.emitters[0].options.color='red',d=>d.emitters[0].options.foo=1,d=>d.emitters[0].enabled='false',d=>d.schema='fake',d=>d.id='__proto__',d=>d.emitters=[],d=>d.emitters.push(structuredClone(d.emitters[0])),d=>d.fps=100,d=>{d.emitters=Array.from({length:5},(_,i)=>createParticleLabEmitter('native-spark','e'+i));d.emitters.forEach(e=>e.options.count=256);},d=>{d.width=512;d.height=512;d.emitters[0].options.life=3;},d=>{d.fps=60;Object.assign(d.emitters[0].options,{mode:'stream',duration:3,delay:2,life:3,lifeVariation:.8});}];
 for(const mutate of mutations){const d=doc();mutate(d);assert.throws(()=>validateParticleLabDocument(d));}
 const d=doc();Object.defineProperty(d.emitters[0].options,'life',{get(){throw Error('EXECUTED');}});assert.throws(()=>validateParticleLabDocument(d),/accessors/);
 const original=doc(),normalized=validateParticleLabDocument(original);normalized.emitters[0].options.count=1;assert.equal(original.emitters[0].options.count,32);
 const many=doc();many.emitters=Array.from({length:12},(_,i)=>createParticleLabEmitter('native-spark','emitter-'+i));const p=createParticleLabProject(many);assert.equal(compileProject(p).layers.length,12);assert.ok(p.source.length<100000);
});
