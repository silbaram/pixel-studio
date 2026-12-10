import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {particleDepthLayers,particleCatalog,particleOptionSpecs,particleHarvestReport,createParticleLabDocument,createParticleLabEmitter,createParticleLabProject,createParticleLabPreview,validateParticleLabDocument,serializeParticleLabDocument,parseParticleLabDocument} from '../src/effects/particle-lab.js';
import {createParticleComposition} from '../src/effects/particle-compositions.js';
import {compileProject,renderProject,validateProject} from '../src/core/runtime.js';
import {buildParticleReadyPackage} from '../studio/export/particle-ready.js';
import {readParticleFile} from '../studio/particles/particles-import.js';
const hash=b=>createHash('sha256').update(b).digest('hex');
const doc=(id='native-spark',options={})=>{const d=createParticleLabDocument();d.emitters=[createParticleLabEmitter(id)];Object.assign(d.emitters[0].options,options);return d;};
const draw=(id,options={},t=.3)=>renderProject(createParticleLabProject(doc(id,options)),t).rgba;

test('the frontmost emitter paints over its neighbour at the same position',()=>{
 const d=doc('native-dust',{mode:'burst',count:1,speed:0,gravity:0,glow:0,colorMode:'tint',color:'#ff0000'});
 const red=d.emitters[0],blue=structuredClone(red);
 blue.id='blue';blue.options.color='#0000ff';
 function centerPixel(emitters){
  const image=renderProject(createParticleLabProject({...d,emitters}),.25);
  const offset=4*(d.width*d.height/2+d.width/2);
  return image.rgba.subarray(offset,offset+4);
 }
 const blueInFront=centerPixel([red,blue]),redInFront=centerPixel([blue,red]);
 assert.ok(blueInFront[2]>blueInFront[0]);
 assert.ok(redInFront[0]>redInFront[2]);
 d.splitDepth=true;
 blue.options.characterSide='back';
 assert.deepEqual(centerPixel([red,blue]),redInFront);
 blue.options.characterSide='front';
 assert.deepEqual(centerPixel([red,blue]),blueInFront);
});

test('disconnected emitters remain editable and only connected emitters consume the output budget',async()=>{
 const d=doc('native-spark',{mode:'burst',life:.2,lifeVariation:0});Object.assign(d,{fps:60,width:32,height:32});
 const off=createParticleLabEmitter('native-smoke','spare');
 Object.assign(off.options,{mode:'stream',delay:2,duration:3,life:3,lifeVariation:0});off.enabled=false;
 d.emitters.push(off);
 const active=createParticleLabProject(d);
 assert.equal(active.duration*active.fps,12);assert.equal(createParticleLabPreview(d).duration,.2);
 assert.deepEqual(active.particleLab.emitters[1],off);
 const pack=await buildParticleReadyPackage(d);assert.equal(pack.frames,12);
 const restored=await readParticleFile(new File([pack.blob],pack.filename));
 assert.deepEqual(restored.emitters[1],off);restored.emitters[1].enabled=true;
 assert.equal(createParticleLabPreview(restored).duration,8);
 assert.throws(()=>createParticleLabProject(restored),/256 frames/);
 d.emitters[0].enabled=false;
 const blank=createParticleLabProject(d);assert.equal(blank.duration,1/60);
 assert.ok(renderProject(blank,0).rgba.every(value=>value===0));
 assert.equal((await buildParticleReadyPackage(d)).frames,1);

 d.emitters=Array.from({length:5},(_,i)=>{
  const emitter=createParticleLabEmitter('native-spark','layer-'+i);
  emitter.options.count=256;emitter.enabled=i<4;return emitter;
 });
 assert.equal(createParticleLabPreview(d).particleLab.emitters.length,5);
 d.emitters[4].enabled=true;assert.throws(()=>createParticleLabPreview(d),/1024/);
});

test('preview retains canvas, seed, timing and pixels independently of sheet limits',()=>{
 const d=doc('native-spark',{mode:'stream',delay:2,duration:3,life:3,lifeVariation:.8});
 Object.assign(d,{width:128,height:96,seed:234,fps:12});
 const ref=renderProject(createParticleLabProject(d),2.6);
 assert.deepEqual(renderProject(createParticleLabPreview(d),2.6).rgba,ref.rgba);
 Object.assign(d,{width:384,height:384,fps:15});
 assert.throws(()=>createParticleLabProject(d),/16 megapixels/);
 assert.deepEqual(parseParticleLabDocument(serializeParticleLabDocument(d)),d);
 const preview=createParticleLabPreview(d);
 const game=createParticleLabProject(d,{checkAtlas:false});
 assert.deepEqual(renderProject(preview,2.6).rgba,renderProject(game,2.6).rgba);
 d.fps=60;
 assert.throws(()=>createParticleLabProject(d,{checkAtlas:false}),/256 frames/);
 const long=createParticleLabPreview(d);
 assert.equal(long.duration,10.4);assert.equal(long.particleLab.fps,60);
 assert.equal(long.seed,234);assert.ok(renderProject(long,2.6).stats.colorPixels>0);
});

test('15 canonical materials and all extracted source profiles render real pixels',()=>{
 assert.equal(particleCatalog.filter(p=>p.origin.type==='material').length,15);
 assert.equal(particleHarvestReport.totalEffects,171);assert.equal(particleHarvestReport.eligibleEffects,89);
 assert.equal(particleHarvestReport.sourcePresets,354);assert.equal(particleHarvestReport.distinctSourceConfigurations,354);
 assert.equal(new Set(particleCatalog.map(p=>p.id)).size,particleCatalog.length);
 for(const c of particleCatalog){const d=doc(c.id),p=createParticleLabProject(d);assert.ok(p.source.length<100000,c.id);assert.ok(renderProject(p,Math.min(.3,d.emitters[0].options.life*.4)).rgba.some(Boolean),c.id);if(c.origin.type==='source-preset'){assert.ok(c.origin.observedSpawnCount>0);assert.ok(c.origin.distributions.life.min>0);assert.match(c.origin.path,/^src\/fx\//);}}
});
test('pinned native source provenance and MIT attribution remain present',async()=>{
 const sim=await readFile(new URL('../upstream/src/core/sim.js',import.meta.url));assert.equal(hash(sim),particleHarvestReport.simSha256);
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
const variants={motionPlane:'ground',count:3,mode:'stream',duration:.2,delay:.2,life:.2,lifeVariation:.7,speed:5,speedVariation:.9,direction:30,spread:20,size:5,endSize:3,gravity:-180,drag:6,color:'#22aaff',colorMode:'native',opacity:.2,glow:0,fadeIn:.9,fadeOut:1,x:14,y:15,areaX:40,areaY:40,seed:932};
test('every exposed shared option changes rendered pixels under applicable conditions',()=>{
 for(const c of particleCatalog.filter(p=>p.origin.type==='material')){
  const options={mode:'stream',duration:1,life:1.2,colorMode:'tint',color:'#ff11aa',count:32,spread:160};
  const times=[.21,.47,.83],baseline=times.map(t=>hash(draw(c.id,options,t)));
  for(const spec of particleOptionSpecs){
   if(spec.key==='characterSide'){
    const depth=doc(c.id,{...options,characterSide:'back'});
    depth.splitDepth=true;
    const p=createParticleLabProject(depth),sides=particleDepthLayers(depth);
    assert.ok(renderProject(p,.21,{disabledLayers:sides.front}).rgba.some(Boolean));
    assert.ok(renderProject(p,.21,{disabledLayers:sides.back}).rgba.every(value=>value===0));
    continue;
   }
   const value=spec.key==='mode'?'burst':variants[spec.key];assert.ok(times.some((t,i)=>hash(draw(c.id,{...options,[spec.key]:value},t))!==baseline[i]),`${c.id}.${spec.key}`);}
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

test('legacy effects retain their original side view frame',()=>{
 const references={
  'fire-impact':'fe4aa6119a5a1fde1d2881d3eda2c7ad6a79ebef83c2f4e1c05b04b318fe381d',
  'earth-debris':'4b51fae9c46fa70fa8dcaba2403c8c9348173988f248ce8671225a740596a87e',
  snowfall:'c4e5eef5111f8f251163e7cafe6bed5f5f829fc32fbae9b75313235045e94540'
 };
 for(const [id,expected] of Object.entries(references)){
  const legacy=createParticleComposition(id);
  for(const emitter of legacy.emitters)delete emitter.options.motionPlane;
  assert.equal(hash(renderProject(createParticleLabProject(legacy),.5).rgba),expected);
 }
});

test('ground depth and vertical height project around the effect origin at every elevation',()=>{
 const options={count:1,mode:'burst',life:2,speed:0,gravity:0,drag:0,glow:0,x:12,y:-40};
 const frame=(plane,elevation,y)=>{
  const d=doc('native-dust',{...options,y,motionPlane:plane});
  d.viewElevation=elevation;
  return hash(renderProject(createParticleLabProject(d),.5).rgba);
 };
 for(const degrees of [0,15,30,45,75,90]){
  const radians=degrees*Math.PI/180;
  const height=degrees===90?0:-40*Math.cos(radians);
  assert.equal(frame('upright',degrees,-40),frame('upright',0,height));
  assert.equal(frame('ground',degrees,-40),frame('upright',0,-40*Math.sin(radians)));
 }
 const ground=doc('native-dust',{...options,motionPlane:'ground',speed:50,direction:90,spread:0,gravity:80});
 ground.viewElevation=90;
 const overhead=hash(renderProject(createParticleLabProject(ground),.5).rgba);
 ground.emitters[0].options.gravity=0;
 assert.equal(hash(renderProject(createParticleLabProject(ground),.5).rgba),overhead);
});

test('volume depth responds to elevation, seeks deterministically and survives portable export',()=>{
 const d=doc('native-spark',{spread:300});
 const side=hash(renderProject(createParticleLabProject(d),.4).rgba);
 d.viewElevation=45;
 const p=createParticleLabPreview(d);
 const tilted=hash(renderProject(p,.4).rgba);
 assert.notEqual(tilted,side);
 renderProject(p,.8);
 assert.equal(hash(renderProject(p,.4).rgba),tilted);
 assert.deepEqual(parseParticleLabDocument(serializeParticleLabDocument(d)),d);
 assert.equal(hash(renderProject(JSON.parse(JSON.stringify(createParticleLabProject(d))),.4).rgba),tilted);
 d.viewElevation=90;
 assert.notEqual(hash(renderProject(createParticleLabPreview(d),.4).rgba),tilted);
 for(const value of [-1,91,'45',null,NaN]){
  d.viewElevation=value;
  assert.throws(()=>createParticleLabProject(d),/viewElevation/);
 }
});
