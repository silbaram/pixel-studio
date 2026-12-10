import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {particleDepthLayers,particleCatalog,particleOptionSpecs,createParticleLabEmitter,createParticleLabDocument,createParticleLabProject,parseParticleLabDocument,serializeParticleLabDocument,validateParticleLabDocument} from '../src/effects/particle-lab.js';
import {renderProject,compileProject,buildAtlas} from '../src/core/index.js';
const hash=a=>createHash('sha256').update(a).digest('hex');
const report={mode:'Node runtime, actual renderer pixels; not browser',catalog:particleCatalog.length,samples:[.1,.4,.8],failures:[],blank:[],edgeTouch:[],options:[]};
for(const entry of particleCatalog){try{const d=createParticleLabDocument();d.emitters=[createParticleLabEmitter(entry.id)];const p=createParticleLabProject(d);const frames=report.samples.map(t=>renderProject(p,t));if(!frames.some(f=>f.stats.colorPixels>0||f.stats.lightPixels>0))report.blank.push(entry.id);if(frames.some(f=>f.stats.clipped))report.edgeTouch.push(entry.id);}catch(e){report.failures.push([entry.id,e.message]);}}
function optionPixels(document,key){
 if(key==='motionPlane')document.viewElevation=45;
 if(key==='characterSide'){
  document.splitDepth=true;
  return renderProject(createParticleLabProject(document),.4,{disabledLayers:particleDepthLayers(document).back}).rgba;
 }
 return renderProject(createParticleLabProject(document),.4).rgba;
}
for(const s of particleOptionSpecs){const a=createParticleLabDocument(),b=structuredClone(a);if(s.key==='duration')a.emitters[0].options.mode=b.emitters[0].options.mode='stream';a.emitters[0].options[s.key]=s.type==='number'?s.min:s.type==='select'?s.values[0]:'#ff0000';b.emitters[0].options[s.key]=s.type==='number'?s.max:s.type==='select'?s.values[1]:'#00ffff';if(s.key==='direction'){a.emitters[0].options.direction=0;b.emitters[0].options.direction=90;a.emitters[0].options.spread=b.emitters[0].options.spread=25;}if(['x','y'].includes(s.key)){a.emitters[0].options[s.key]=-20;b.emitters[0].options[s.key]=20;}try{const changed=hash(optionPixels(a,s.key))!==hash(optionPixels(b,s.key));report.options.push({key:s.key,changed});assert.ok(changed,s.key+' must change pixels');}catch(e){report.failures.push([s.key,e.message]);}}
const d=createParticleLabDocument(),p=createParticleLabProject(d),compiled=compileProject(p),first=renderProject(p,.4,{compiled});renderProject(p,1.1,{compiled});renderProject(p,.1,{compiled});assert.equal(hash(first.rgba),hash(renderProject(p,.4,{compiled}).rgba));assert.deepEqual(parseParticleLabDocument(serializeParticleLabDocument(d)),d);
for(const bad of [{...d,source:'alert(1)'},{...d,emitters:[]},{...d,width:Infinity},{...d,emitters:[...d.emitters,...d.emitters]}])assert.throws(()=>validateParticleLabDocument(bad));
const invisible=structuredClone(d);invisible.emitters[0].enabled=false;assert.ok(renderProject(createParticleLabProject(invisible),.4).rgba.every(v=>v===0));
const atlas=buildAtlas(p);const n=12,frame=atlas.metadata.frames[n].frame,raw=new Uint8ClampedArray(p.width*p.height*4);for(let y=0;y<p.height;y++)raw.set(atlas.rgba.subarray(((frame.y+y)*atlas.width+frame.x)*4,((frame.y+y)*atlas.width+frame.x+p.width)*4),y*p.width*4);assert.equal(hash(raw),hash(first.rgba));
report.checks=['All catalog entries render at sampled times','25 option families change actual pixels','Rewind is deterministic','Strict malformed and code-bearing document rejection','Exact data roundtrip','Disabled emitter blank','Atlas frame pixel parity'];
console.log(JSON.stringify(report,null,2));assert.equal(report.failures.length,0);assert.equal(report.blank.length,0);
