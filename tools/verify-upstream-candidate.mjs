// Trusted pinned originals only. Runs one effect in a disposable Node process.
import assert from 'node:assert/strict';
import {readFile,writeFile,cp,mkdtemp,symlink,rm} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {performance} from 'node:perf_hooks';
import {bundleEffect} from './build-upstream-options.mjs';
import {createFrame,createFx} from '../upstream/src/core/index.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const [id,resultPath]=process.argv.slice(2);
const started=performance.now();
const stage=(status='not-run',extra={})=>({status,...extra});
const report={id,adapterId:null,rawImported:true,connection:'source-only',bundling:stage(),defaultsParity:stage(),options:stage(),restoreSeek:stage(),visualReview:stage('pending'),actorComposite:stage('not-required')};
const save=async()=>writeFile(resultPath,JSON.stringify({...report,elapsedMs:performance.now()-started},null,2)+'\n');
const frameEqual=(a,b)=>Buffer.from(a.color.buffer).equals(Buffer.from(b.color.buffer))&&Buffer.from(a.light.buffer).equals(Buffer.from(b.light.buffer));
function mutate(o){if(o.type==='palette')return ['#001733','#168bd0','#faffff'];if(o.type==='color')return '#00ffaa';if(o.type==='boolean')return !o.default;if(o.key==='seed')return 42;if(o.key==='studioAngle')return 30;if(o.key==='studioScale')return .6;if(o.key==='studioGlow'||o.key==='studioOpacity')return 0;if(o.default===o.max)return o.min;return o.integer?Math.min(o.max,o.default+Math.max(1,Math.ceil(o.default*.4))):Math.min(o.max,o.default===0?.3:o.default*1.4);}
function reference(mod,project,t,options){const f=createFrame(project.width,project.height),fx=createFx(mod,{...options,x:project.width/2,y:project.height/2});const n=Math.floor(t*30+1e-9);for(let i=0;i<n;i++)fx.update(1/30);const rest=t-fx.t;if(rest>1e-9)fx.update(rest);fx.draw(f);return f;}
let dir,current='bundling';
try{
 await save();
 const b=await bundleEffect(id);report.adapterId=b.id;
 const width=Math.max(8,2*Math.max(b.meta.origin[0],b.meta.size[0]-b.meta.origin[0])),height=Math.max(8,2*Math.max(b.meta.origin[1],b.meta.size[1]-b.meta.origin[1]));
 assert.ok(width<=512&&height<=512,`Pivot canvas ${width}x${height} exceeds unchanged 512px budget`);
 assert.ok(b.meta.duration<=8,`Original duration ${b.meta.duration}s exceeds unchanged 8s guided/256-frame budget`);
 report.bundling=stage('pass',{sourceCharacters:b.source.length,width,height});await save();
 dir=await mkdtemp(resolve(root,'.verify-stage-'));
 await cp(resolve(root,'src'),resolve(dir,'src'),{recursive:true});await symlink(resolve(root,'vendor'),resolve(dir,'vendor'),'dir');
 await symlink(resolve(root,'upstream'),resolve(dir,'upstream'),'dir');
 await writeFile(resolve(dir,'src/effects/upstream-bundles.js'),'export const upstreamBundles='+JSON.stringify([b])+';\n');
 const guided=await import(pathToFileURL(resolve(dir,'src/core/guided-authoring.js')));
 const runtime=await import(pathToFileURL(resolve(dir,'src/core/runtime.js')));
 const {sampleScenario,renderRecipeScene}=await import(pathToFileURL(resolve(dir,'src/core/skill-recipe.js')));
 const {catalog,createGuidedCue,createDefaultGuidedDocument,compileGuidedDocument,serializeGuidedDocument,parseGuidedDocument}=guided;
 const {renderProject,compileProject}=runtime;
 const e=catalog.effects.find(e=>e.id===b.id),cue=createGuidedCue(b.id),doc=c=>({...createDefaultGuidedDocument(),cues:[c]});
 const p=compileGuidedDocument(doc(cue)).recipe.assets[0].project,compiled=compileProject(p);
 const mod=await import(new URL('../upstream/'+e.upstream.path,import.meta.url));
 assert.deepEqual(p.params.upstream,mod.meta.options);
 current='defaultsParity';report.defaultsParity=stage('running',{frames:0});await save();
 const original=createFx(mod,{x:p.width/2,y:p.height/2});let nonempty=0,lightFrames=0,edgeFrames=0;
 for(let i=0;i<Math.ceil(e.upstream.duration*30);i++){
  const f=createFrame(p.width,p.height);original.draw(f);const a=renderProject(p,original.t,{compiled});
  assert.ok(frameEqual(a.frame,f),`${id} canonical color/light mismatch frame ${i}`);
  nonempty+=a.stats.bounds!==null;lightFrames+=a.stats.lightPixels>0;edgeFrames+=!!a.stats.clipped;
  report.defaultsParity.frames++;original.update(1/30);
 }
 assert.ok(nonempty>0,'Original default produces no visible frames');
 report.defaultsParity={...report.defaultsParity,status:'pass',nonemptyFrames:nonempty,lightFrames,edgeFrames,boundsNote:'Exact unclamped pivot-centered source canvas. Edge contact is reported, not claimed absent. Extreme options may exceed bounds.'};await save();
 current='options';report.options=stage('running',{checks:[]});await save();
 const times=[...[.03,.09,.18,.3,.47,.69,.88].map(k=>e.upstream.duration*k),...[.137,.43,1.17,2.15].filter(t=>t<e.upstream.duration)];
 const base=new Map(times.map(t=>[t,renderProject(p,t,{compiled}).frame]));
 for(const option of e.options){
  const changed=structuredClone(cue);changed.options[option.key]=mutate(option);const build=compileGuidedDocument(doc(changed)),p2=build.recipe.assets[0].project,c2=compileProject(p2);let different=false,sceneDifferent=false,firstVariationTime=null;const optionTimes=[...times];let extended=false;
  for(let index=0;index<optionTimes.length;index++){const t=optionTimes[index];const actual=renderProject(p2,t,{compiled:c2}).frame;
   if(option.provenance==='upstream-declared'){const expected=reference(mod,p2,t,p2.params.upstream);assert.ok(frameEqual(actual,expected),`${id}.${option.key} option color/light parity mismatch at ${t}`);}
   if(!frameEqual(actual,base.get(t)??renderProject(p,t,{compiled}).frame)){different=true;firstVariationTime??=t;
    if(!sceneDifferent){const originalBuild=compileGuidedDocument(doc(cue));const a=renderRecipeScene(sampleScenario(build.recipe,build.scenario,1.2+t),build.recipe,build.handoff.preview),z=renderRecipeScene(sampleScenario(originalBuild.recipe,originalBuild.scenario,1.2+t),originalBuild.recipe,originalBuild.handoff.preview);sceneDifferent=!Buffer.from(a.rgba).equals(Buffer.from(z.rgba));}
   }
   if(index===optionTimes.length-1&&(!different||!sceneDifferent)&&!extended){extended=true;for(let i=0;i<Math.ceil(e.upstream.duration*30);i++)optionTimes.push(i/30);}
  }
  assert.ok(different,`${id}.${option.key} exposed option did not change source pixels`);assert.ok(sceneDifferent,`${id}.${option.key} exposed option did not change recipe scene pixels`);
  const restored=parseGuidedDocument(serializeGuidedDocument(doc(changed)));assert.deepEqual(restored,doc(changed));const fresh=compileGuidedDocument(restored).recipe.assets[0].project;
  for(const t of [times.at(-1),times[2],times[0]])assert.ok(frameEqual(renderProject(p2,t,{compiled:c2}).frame,renderProject(fresh,t).frame),`${id}.${option.key} restored changed option seek mismatch`);
  report.options.checks.push({key:option.key,status:'pass',parity:option.provenance==='upstream-declared'?'pass':'studio-transform',sourceAndSceneChange:true,firstVariationTime,restoreSeek:'pass',samples:optionTimes.length});await save();
 }
 report.options.status='pass';await save();
 current='restoreSeek';report.restoreSeek=stage('running');await save();
 const restored=parseGuidedDocument(serializeGuidedDocument(doc(cue)));assert.deepEqual(restored,doc(cue));const fresh=compileGuidedDocument(restored).recipe.assets[0].project;
 for(const t of [...times].reverse()){const a=renderProject(p,t,{compiled}).frame;assert.ok(frameEqual(a,renderProject(fresh,t).frame),'default fresh compile/restore/reverse seek mismatch');assert.ok(frameEqual(a,reference(mod,p,t,p.params.upstream)),'default fractional seek parity mismatch');}
 report.restoreSeek=stage('pass',{defaultSamples:times.length,changedOptions:report.options.checks.length,checks:['guided-json-roundtrip','fresh-compile','repeated-seek','reverse-seek','fractional-original-parity']});
 report.automatedChecksPassed=true;report.bundle=b;await save();
}catch(error){report[current]={...report[current],status:'fail',detail:String(error.message)};report.failureReason=String(error.message);report.automatedChecksPassed=false;await save();}
finally{if(dir)await rm(dir,{recursive:true,force:true});}
console.log(JSON.stringify({id,passed:report.automatedChecksPassed,failedStage:report.failureReason?current:null,reason:report.failureReason,elapsedMs:performance.now()-started}));
