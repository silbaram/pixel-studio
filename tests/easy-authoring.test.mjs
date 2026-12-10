import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {catalog,createGuidedCue,createDefaultGuidedDocument,compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {sampleScenario,renderRecipeScene} from '../src/core/skill-recipe.js';
import {STAGES,createEasyDocument,createEasyCue,applyStage,stageOf,addEffect,replaceEffect,cueFocusTime,effectById,easyOptions,paletteOptions,previewEndTime} from '../studio/easy/easy-model.js';
const draw=(d,time)=>{const o=compileGuidedDocument(d);return renderRecipeScene(sampleScenario(o.recipe,o.scenario,time),o.recipe,{...o.handoff.preview});};
const digest=b=>createHash('sha256').update(b).digest('hex');
test('follow preview chooses a contact while its owner is alive; snapshot remains visible after end',()=>{
 const doc=createEasyDocument(),cue=createEasyCue('flash','impact-1','impact');
 cue.attachment='follow';doc.cues=[cue];
 const {recipe,scenario}=compileGuidedDocument(doc);
 assert.equal(cueFocusTime(cue,scenario),null);
 const end=scenario.events.find(e=>e.event.type==='end');
 end.at+=.06;
 const time=cueFocusTime(cue,scenario);
 assert.ok(time>1.2&&time<end.at);
 assert.equal(sampleScenario(recipe,scenario,time).impacts[0].bindingId,cue.id);
 cue.delay=.06;
 assert.equal(cueFocusTime(cue,scenario),null);
 cue.attachment='snapshot';
 assert.ok(cueFocusTime(cue,scenario)>end.at);
});
test('first document is exactly one supported pixelfx Fireball and renders',()=>{const d=createEasyDocument();assert.equal(d.cues.length,1);assert.equal(d.cues[0].effect,'pixelfx-fireball');assert.equal(stageOf(d.cues[0]),'travel');assert.equal(d.cues[0].trigger,'shot');assert.equal(d.cues[0].attachment,'follow');assert.ok(draw(d,.3).stats.colorPixels>0);});
test('all four UI stages map actual events and render at focused time',()=>{for(const stage of STAGES){const d=createEasyDocument();d.cues=[createEasyCue('flash','flash-1',stage.id)];const o=compileGuidedDocument(d),t=cueFocusTime(d.cues[0],o.scenario);assert.equal(d.cues[0].trigger,stage.trigger);assert.equal(d.cues[0].attachment,stage.attachment);assert.equal(d.cues[0].reason,stage.reason);assert.ok(Number.isFinite(t));assert.ok(draw(d,t).stats.colorPixels>0,stage.id+' at '+t);if(stage.at)assert.equal(draw(d,.3).stats.colorPixels,0);}});
test('switching stages removes stale end reason and updates phase too',()=>{const cue=createEasyCue('flash','a','residual');assert.equal(cue.reason,'hit');applyStage(cue,'launch');assert.equal(cue.reason,undefined);assert.equal(cue.phase,'launch');assert.equal(cue.trigger,'shot');});
test('add is explicit and leaves its input immutable, replacement keeps count/timing',()=>{const d=createEasyDocument(),initial=serializeGuidedDocument(d),result=addEffect(d,'flash','impact');assert.equal(serializeGuidedDocument(d),initial);assert.equal(result.document.cues.length,2);const replacement=replaceEffect(result.document,result.cueId,'embers');assert.equal(replacement.document.cues.length,2);assert.deepEqual(replacement.document.cues[0],d.cues[0]);assert.equal(replacement.document.cues[1].id,result.cueId);assert.equal(replacement.document.cues[1].trigger,'contact');assert.equal(result.document.cues[1].effect,'flash');});
test('16 cue cap forbids additions but allows replacement and every catalog item compiles',()=>{let d=createEasyDocument();for(let i=1;i<16;i++)d=addEffect(d,'flash','impact').document;assert.throws(()=>addEffect(d,'embers','impact'),/16/);assert.equal(replaceEffect(d,d.cues[0].id,'smoke').document.cues.length,16);for(const e of catalog.effects){const next=addEffect(createEasyDocument(),e.id,'impact');compileGuidedDocument(next.document);}});
test('old guided docs and custom timing round-trip without silently remapping',()=>{const d=createDefaultGuidedDocument();d.cues[0].phase='impact';d.cues[1].trigger='move';d.cues[1].attachment='detached';d.cues[2].trigger='end';d.cues[2].reason='expired';d.cues[2].attachment='snapshot';const copy=parseGuidedDocument(serializeGuidedDocument(d));compileGuidedDocument(copy);assert.deepEqual(copy,d);assert.equal(stageOf(copy.cues[0]),'travel');assert.equal(copy.cues[0].phase,'impact');assert.equal(stageOf(copy.cues[1]),'custom');assert.equal(stageOf(copy.cues[2]),'custom');assert.equal(cueFocusTime(copy.cues[2],compileGuidedDocument(copy).scenario),null);});
test('editing after timeline end focuses live event time and detects impossible delayed body',()=>{const d=createEasyDocument();d.cues=addEffect(d,'flash','impact').document.cues;const o=compileGuidedDocument(d);assert.ok(cueFocusTime(d.cues[1],o.scenario)>1.2);assert.ok(cueFocusTime(d.cues[1],o.scenario)<1.6);d.cues[0].delay=2;assert.equal(cueFocusTime(d.cues[0],compileGuidedDocument(d).scenario),null);});
test('easy controls are supported options and size/color visibly change Fireball pixels',()=>{for(const effect of catalog.effects)for(const option of [...easyOptions(effect),...paletteOptions(effect)])assert.ok(effect.options.includes(option));const d=createEasyDocument(),base=digest(draw(d,.3).rgba);d.cues[0].options.studioScale=1.8;assert.notEqual(digest(draw(d,.3).rgba),base);d.cues[0].options.studioScale=1;d.cues[0].options.palette=['#001a33','#009aff','#b9fcff'];assert.notEqual(digest(draw(d,.3).rgba),base);});
test('server uses URL-safe Windows root, studio home and separate storage key',async()=>{const server=await readFile(new URL('../tools/serve.mjs',import.meta.url),'utf8'),editor=await readFile(new URL('../studio/easy/easy-editor.js',import.meta.url),'utf8');assert.match(server,/fileURLToPath\(new URL\('\.\.',import\.meta\.url\)\)/);assert.match(server,/pathname==='\/'\?'\/index\.html'/);assert.match(editor,/KEY='pixel-vfx-studio.easy.v1'/);assert.doesNotMatch(editor,/localStorage\.setItem\(LEGACY/);});
test('HTTP server opens the workspace selector and serves its editors and assets', async () => {
 const {spawn}=await import('node:child_process');
 const child=spawn(process.execPath,['tools/serve.mjs'],{
  cwd:new URL('..',import.meta.url),env:{...process.env,PORT:'0',HOST:'127.0.0.1'},stdio:['ignore','pipe','pipe'],
 });
 try {
  const url=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('server startup timeout')),10000);
   let output='',errors='';
   child.stderr.on('data',chunk=>{errors+=chunk;});
   child.stdout.on('data',chunk=>{
    output+=chunk;
    const address=output.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0];
    if(address){clearTimeout(timer);resolve(address);}
   });
   child.once('error',error=>{clearTimeout(timer);reject(error);});
   child.once('close',code=>{clearTimeout(timer);reject(Error(errors.trim()||`server exited with code ${code}`));});
  });
  const root=await fetch(url);
  assert.equal(root.status,200);
  const home=await root.text();
  assert.equal(home,await (await fetch(url+'index.html')).text());
  for(const [page,script] of [
   ['particles','particles/particles-editor.js'],['easy','easy/easy-editor.js'],
   ['advanced','advanced/main.js'],['guided','guided/guided-editor.js'],
   ['recipe','recipe/recipe-editor.js'],['components','components/components-page.js'],
  ]){
   const pagePath=`pages/${page}.html`;
   assert.ok(home.includes(`href="${pagePath}"`));
   const legacy=await fetch(url+page+'.html?component=trail',{redirect:'manual'});
   assert.equal(legacy.status,308,page);
   assert.equal(legacy.headers.get('location'),'/'+pagePath+'?component=trail');
   const response=await fetch(url+pagePath);
   assert.equal(response.status,200,page);
   const scriptPath='../studio/'+script;
   assert.ok((await response.text()).includes(`src="${scriptPath}"`),page);
   assert.equal((await fetch(new URL(scriptPath,response.url))).status,200,script);
  }
  for(const path of ['studio/home.css','studio/easy/easy-model.js','src/core/render-worker.js','studio/thumbnails/pixelfx-fireball.png']){
   assert.equal((await fetch(url+path)).status,200,path);
  }
  const skeletonPage=await fetch(url+'pages/skeleton.html');
  assert.ok(home.includes('href="pages/skeleton.html"'));
  assert.equal(skeletonPage.status,200);
  assert.match(skeletonPage.headers.get('content-security-policy'),/connect-src 'self';/);
  const renderWorker=await fetch(url+'src/core/render-worker.js');
  assert.match(renderWorker.headers.get('content-security-policy'),/connect-src 'none';/);
  assert.match(root.headers.get('content-security-policy'),/connect-src 'none';/);
  assert.equal((await fetch(url+'.git/config')).status,403);
  const {execFile}=await import('node:child_process');
  const {promisify}=await import('node:util');
  const launch=port=>promisify(execFile)(process.execPath,['tools/start.cjs'],{
   cwd:new URL('..',import.meta.url),env:{...process.env,HOST:'127.0.0.1',PORT:String(port)},timeout:8000});
  assert.ok((await launch(new URL(url).port)).stdout.includes(url));
  const {createServer}=await import('node:http');
  const other=createServer((req,res)=>res.end('Another service'));
  try{
   await new Promise((done,reject)=>other.once('error',reject).listen(0,'127.0.0.1',done));
   await assert.rejects(launch(other.address().port),error=>error.code===1 && error.stderr.includes('is in use'));
  }finally{other.close();}
 } finally {child.kill();}
});

test('default whole preview replays without an unnecessary long empty tail',()=>{const d=createEasyDocument(),out=compileGuidedDocument(d);assert.ok(Math.abs(previewEndTime(d,out.scenario)-1.55)<1e-9);const next=addEffect(d,'smoke','residual').document,o=compileGuidedDocument(next);assert.ok(previewEndTime(next,o.scenario)>=2.7);});
