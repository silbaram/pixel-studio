/** Functional smoke test with a simulated DOM and real Node worker threads.
 * This is NOT a browser, layout, rendering, accessibility, or visual QA pass. */
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Worker as NodeWorker} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {encodePNG} from '../tools/png.mjs';
import {createProject} from '../src/core/index.js';
import {createSkillRecipe} from '../src/effects/skill-recipes.js';
const downloads=[],blobs=new Map();let blobCounter=0;URL.createObjectURL=blob=>{const url='blob:qa-'+(++blobCounter);blobs.set(url,blob);return url};URL.revokeObjectURL=url=>blobs.delete(url);
class Element {
 constructor(tag='div',attrs={}){this.tagName=tag.toUpperCase();this.attrs=attrs;this.id=attrs.id??'';this.className=attrs.class??'';this.dataset={};for(const[k,v]of Object.entries(attrs))if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,a)=>a.toUpperCase())]=v;this.style={setProperty(k,v){this[k]=v}};this.children=[];this.listeners={};this.value=attrs.value??'';this.checked='checked'in attrs;this.disabled='disabled'in attrs;this.hidden='hidden'in attrs;this.textContent='';this.selectionStart=0;this.selectionEnd=0;this.scrollTop=0;this.width=Number(attrs.width)||192;this.height=Number(attrs.height)||128;this.classList={contains:c=>this.className.split(' ').includes(c),add:c=>{if(!this.classList.contains(c))this.className+=' '+c},remove:c=>this.className=this.className.split(' ').filter(x=>x!==c).join(' '),toggle:(c,v)=>{v=v??!this.classList.contains(c);v?this.classList.add(c):this.classList.remove(c);return v;}};}
 append(...items){for(const i of items){const item=typeof i==='string'?Object.assign(new Element('#text'),{textContent:i}):i;item.parent=this;this.children.push(item);}}
 replaceChildren(...items){this.children=[];this.append(...items)}
 get options(){return this.children.filter(c=>c.tagName==='OPTION')}
 add(item){this.append(item)}
 addEventListener(name,callback){(this.listeners[name]??=[]).push(callback)}
 async emit(name,extra={}){const e={target:this,preventDefault(){},stopPropagation(){},...extra};for(const fn of this.listeners[name]??[])await fn(e);if(this['on'+name])await this['on'+name](e)}
 dispatchEvent(event){this.emit(event.type,event)}
 click(){if(this.disabled)return;if(this.tagName==='A'&&this.download)downloads.push({filename:this.download,blob:blobs.get(this.href)});return this.emit('click')}
 setAttribute(k,v){this.attrs[k]=v;if(k==='class')this.className=v;}
 getAttribute(k){return this.attrs[k]}
 matches(selector){return selector.split(',').some(sel=>{sel=sel.trim();const attr=[...sel.matchAll(/\[([^\]=]+)(?:=['"]?([^'"\]]+)['"]?)?\]/g)];for(const[,k,v]of attr)if(!(k in this.attrs)||(v!==undefined&&this.attrs[k]!==v))return false;sel=sel.replace(/\[[^\]]+\]/g,'');const id=sel.match(/#([\w-]+)/)?.[1];if(id&&this.id!==id)return false;for(const[,c]of sel.matchAll(/\.([\w-]+)/g))if(!this.classList.contains(c))return false;const tag=sel.match(/^([\w-]+)/)?.[1];return !tag||tag.toUpperCase()===this.tagName;});}
 querySelectorAll(selector){const parts=selector.trim().split(/\s+/);return all(this).filter(node=>{if(node===this||!node.matches(parts.at(-1)))return false;let ancestor=node.parent;for(let i=parts.length-2;i>=0;i--){while(ancestor&&!ancestor.matches(parts[i]))ancestor=ancestor.parent;if(!ancestor)return false;ancestor=ancestor.parent;}return true;});}
 querySelector(selector){return this.querySelectorAll(selector)[0]??null}
 getContext(){return {putImageData:image=>this.lastImage=image,clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},fill(){},arc(){},fillRect(){},drawImage:(...args)=>{this.drawCalls=(this.drawCalls??0)+1},fillText(){},save(){},restore(){},translate(){}}}
 toBlob(callback){const image=this.lastImage;callback(new Blob([encodePNG(image.width,image.height,image.data)],{type:'image/png'}));}
 getBoundingClientRect(){return {left:0,top:0,width:500,height:200}}
 closest(selector){let n=this;while(n){if(n.matches(selector))return n;n=n.parent;}return null;}
 showModal(){this.attrs.open='';this.open=true}
 close(){delete this.attrs.open;this.open=false}
 scrollIntoView(){}focus(){}remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this)}
 setRangeText(value,start,end){this.value=this.value.slice(0,start)+value+this.value.slice(end);}
}
function all(root){return [root,...root.children.flatMap(all)]}
const document=new Element('document'),stack=[document],html=await readFile(new URL('../pages/recipe.html',import.meta.url),'utf8');
for(const token of html.match(/<[^>]+>|[^<]+/g)??[]){if(token.startsWith('</')){stack.pop();continue;}if(token.startsWith('<!'))continue;if(token.startsWith('<')){const tag=token.match(/^<([\w-]+)/)?.[1];if(!tag)continue;const attrs={};for(const match of token.slice(tag.length+1,-1).matchAll(/([\w-]+)(?:="([^"]*)")?/g))attrs[match[1]]=match[2]??'';const el=new Element(tag,attrs);stack.at(-1).append(el);if(!['input','meta','link','br','hr','img'].includes(tag))stack.push(el);}else stack.at(-1).textContent+=token;}
for(const select of document.querySelectorAll('select')){const selected=select.options.find(o=>'selected'in o.attrs)??select.options[0];for(const option of select.options)if(!option.value)option.value=option.textContent.trim();select.value=selected?.value??'';}
document.createElement=tag=>new Element(tag);document.createTextNode=text=>Object.assign(new Element('#text'),{textContent:text});document.body=document.querySelector('body');globalThis.document=document;
globalThis.Option=function(text,value){return Object.assign(new Element('option'),{textContent:text,value})};globalThis.ImageData=class{constructor(data,width,height){Object.assign(this,{data,width,height})}};
const window=new Element('window');globalThis.window=window;globalThis.matchMedia=()=>({matches:true});let frameFn;globalThis.requestAnimationFrame=fn=>frameFn=fn;const saved=new Map();globalThis.localStorage={getItem(k){return saved.get(k)??null},setItem(k,v){saved.set(k,v)}};
const requestForPixels=new WeakMap(),sentRequests=[],workerReplyDelay=Number(process.env.VFX_QA_WORKER_DELAY_MS??0);
class BrowserWorkerShim{constructor(url){this.requests=new Map();this.live=true;const src=`import{parentPort}from'node:worker_threads';globalThis.self={postMessage:(message,transfers)=>parentPort.postMessage(message,transfers)};await import(${JSON.stringify(url.href)});parentPort.on('message',data=>self.onmessage({data}));`;this.worker=new NodeWorker(new URL('data:text/javascript,'+encodeURIComponent(src)));this.worker.on('message',data=>{const request=this.requests.get(data.id);this.requests.delete(data.id);const deliver=()=>{if(!this.live)return;if(data.result?.rgba)requestForPixels.set(data.result.rgba,request);this.onmessage?.({data});};workerReplyDelay?setTimeout(deliver,workerReplyDelay):deliver();});this.worker.on('error',error=>this.onerror?.({message:error.message,preventDefault(){}}));}postMessage(value){const request=structuredClone(value);
 if(value.type==='scenario'){
  if(value.project.recipe)this.recipe=structuredClone(value.project.recipe);
  request.project.recipe=this.recipe;
 }
 this.requests.set(value.id,request);sentRequests.push({request,startedAt:Date.now()});this.worker.postMessage(value)}terminate(){this.live=false;this.requests.clear();return this.worker.terminate()}}
globalThis.Worker=BrowserWorkerShim;

// Separate process modes verify that restoring a local recipe stays trust-gated.
const restoreMode=process.argv.find(arg=>arg.startsWith('--restore-'));
if(restoreMode){
 const fixture=createSkillRecipe('shield');
 if(restoreMode==='--restore-cancel')fixture.assets[0].project.source='throw new Error("Untrusted saved source must not execute");';
 saved.set('pixel-vfx-studio.recipe.v1',JSON.stringify(fixture));
 const loading=import('../studio/recipe/recipe-editor.js');
 for(let i=0;i<100&&!document.querySelector('#trust-dialog').open;i++)await new Promise(r=>setTimeout(r,10));
 assert.equal(document.querySelector('#trust-dialog').open,true);
 await document.querySelector(restoreMode==='--restore-cancel'?'#trust-cancel':'#trust-ok').click();await loading;
 for(let i=0;i<125&&!window.vfxRecipe.stats;i++){frameFn(100+i*30);await new Promise(r=>setTimeout(r,40));}
 assert.ok(window.vfxRecipe.stats,'Restored worker render must complete within 5 seconds');
 if(restoreMode==='--restore-cancel')assert.equal(window.vfxRecipe.recipe.id,'cinder-bolt-recipe');
 else assert.deepEqual(window.vfxRecipe.recipe,fixture);
 assert.ok(window.vfxRecipe.stats.colorPixels>0);assert.equal(document.querySelector('#scene-error').hidden,true);
 await window.emit('pagehide',{persisted:false});console.log('PASS: '+restoreMode+' keeps source trust and exact recipe state.');process.exit(0);
}
await import('../studio/recipe/recipe-editor.js');
const $=s=>document.querySelector(s),delay=ms=>new Promise(r=>setTimeout(r,ms));let stamp=0;
async function pump(n=3){for(let i=0;i<n;i++){frameFn(stamp+=30);await delay(40)}}
async function change(selector,value,event='change'){const el=typeof selector==='string'?$(selector):selector;el.value=String(value);await el.emit(event)}
async function until(predicate,label,timeoutMs=5000){const deadline=Date.now()+timeoutMs;while(!predicate()){assert.ok(Date.now()<deadline,`${label}: no matching Worker completion within ${timeoutMs}ms; ${$('#scene-error').hidden?'no renderer error':$('#scene-error').textContent}`);await pump(1);}}
function requestMatchesCurrent(request,t){return request?.type==='scenario'&&Math.abs(request.time-t)<1e-6&&request.project.scenarioId===$('#scenario-select').value&&request.options.pass===$('#render-pass').value&&request.options.background===$('#render-bg').value&&JSON.stringify(request.project.recipe)===JSON.stringify(window.vfxRecipe.recipe);}
async function waitPreview(t){await until(()=>window.vfxRecipe.state && $('#scene-error').hidden && requestMatchesCurrent(requestForPixels.get($('#recipe-canvas').lastImage?.data),t),'Current recipe/scenario/time preview');}
async function waitForCurrentDispatch(since){await until(()=>sentRequests.slice(since).some(({request})=>requestMatchesCurrent(request,window.vfxRecipe.time)),'Current recipe request dispatch');}
async function seek(t){await change('#scenario-seek',t,'input');await waitPreview(t)}
async function trust(action){const task=action();await delay(10);assert.equal($('#trust-dialog').open,true);await $('#trust-ok').click();await task;await waitPreview(window.vfxRecipe.time)}
const labelled=(root,label)=>root.querySelectorAll('button,input,select').find(el=>el.getAttribute('aria-label')===label);
const binding=route=>document.querySelectorAll('.binding').find(el=>el.dataset.route===route);
const source=route=>binding(route).querySelectorAll('select')[0];
const duration=route=>binding(route).querySelectorAll('input')[0];
const span=()=>binding('trail').querySelectorAll('input')[1];
const custom=structuredClone(createProject('azure-slash'));custom.id='audit-custom';custom.name='Audit custom';custom.source="return {layers:[{id:'custom',draw(p){p.rect(-4,-4,8,8,fx.hex('#51ff51'));}}]};";
async function importSource(p){$('#source-file').files=[{size:JSON.stringify(p).length,text:async()=>JSON.stringify(p)}];await trust(()=>$('#source-file').emit('change'));}
await waitPreview(window.vfxRecipe.time);
assert.ok(window.vfxRecipe.stats,'Initial worker render must complete within 5 seconds');assert.ok(window.vfxRecipe.stats.colorPixels>0);assert.equal(window.vfxRecipe.state.bodies.length,1);
await seek(.7);assert.ok(window.vfxRecipe.state.trails.length>0);
// Existing controls must preserve independently edited trail span.
await change(source('trail'),'cinder-trail');await change(span(),31);await change(duration('trail'),.7);assert.equal(window.vfxRecipe.recipe.bindings.find(b=>b.trigger==='move').trailLength,31);
// Multi-cue edits preserve sibling IDs/settings and upgrade only when edited.
assert.equal(window.vfxRecipe.recipe.schema,'vfx-studio/skill-recipe@2');
const contactId=window.vfxRecipe.recipe.bindings.find(b=>b.trigger==='contact').id;
const originalContact=structuredClone(window.vfxRecipe.recipe.bindings.find(b=>b.id===contactId));
await labelled(binding('contact'),'접촉 복제').click();
let contacts=window.vfxRecipe.recipe.bindings.filter(b=>b.trigger==='contact');
assert.equal(contacts.length,2);assert.notEqual(contacts[0].id,contacts[1].id);
const extraId=contacts[1].id;
const cue=id=>document.querySelectorAll('.binding').find(el=>el.dataset.bindingId===id);
await change(labelled(cue(extraId),'접촉 2 지연 (초)'),.15);
await change(labelled(cue(extraId),'접촉 2 가로 이동 (px)'),12);
await change(labelled(cue(extraId),'접촉 2 세로 이동 (px)'),-8);
await change(labelled(cue(extraId),'접촉 2 단계 이름'),'Echo');
assert.deepEqual(window.vfxRecipe.recipe.bindings.find(b=>b.id===contactId),originalContact);
let extra=window.vfxRecipe.recipe.bindings.find(b=>b.id===extraId);assert.equal(extra.delay,.15);assert.equal(extra.offsetX,12);assert.equal(extra.offsetY,-8);assert.equal(extra.phase,'Echo');
const valid=JSON.stringify(window.vfxRecipe.recipe);await change(labelled(cue(extraId),'접촉 2 지연 (초)'),-1);assert.equal(JSON.stringify(window.vfxRecipe.recipe),valid);
await $('#recipe-save').click();assert.deepEqual(JSON.parse(await downloads.at(-1).blob.text()),window.vfxRecipe.recipe);
await labelled(cue(extraId),'접촉 2 삭제').click();assert.deepEqual(window.vfxRecipe.recipe.bindings.find(b=>b.id===contactId),originalContact);
const bodyBefore=window.vfxRecipe.recipe.bodyLifetime;await change(duration('body'),1.6);assert.equal(window.vfxRecipe.recipe.bodyLifetime,bodyBefore);
const emptyRoute=document.querySelectorAll('.binding-route').find(el=>el.dataset.route==='end-cancelled');await labelled(emptyRoute,'취소 효과 추가').click();
assert.equal(window.vfxRecipe.recipe.bindings.filter(b=>b.trigger==='end'&&b.reason==='cancelled').length,1);
await labelled(binding('end-cancelled'),'취소 삭제').click();
// The authored original survives binding and save.
saved.set('pixel-vfx-studio.project.v1',JSON.stringify(custom));await trust(()=>$('#source-current').click());await change(source('body'),custom.id);await seek(.2);assert.equal(window.vfxRecipe.recipe.assets.at(-1).project.source,custom.source);assert.ok(window.vfxRecipe.stats.colorPixels>0);
$('#source-inspect').value=custom.id;await $('#source-download').click();assert.deepEqual(JSON.parse(await downloads.at(-1).blob.text()),custom);
const assetCount=window.vfxRecipe.recipe.assets.length;$('#source-file').files=[{size:JSON.stringify(custom).length,text:async()=>JSON.stringify(custom)}];const cancelledSource=$('#source-file').emit('change');await delay(10);await $('#trust-cancel').click();await cancelledSource;assert.equal(window.vfxRecipe.recipe.assets.length,assetCount);
await change(source('body'),'');await seek(.2);assert.equal(window.vfxRecipe.state.bodies.length,0);await change(source('body'),custom.id);
await change(source('contact'),custom.id);await seek(1.3);assert.equal(window.vfxRecipe.state.bodies.length,0);assert.equal(window.vfxRecipe.state.impacts.length,1);
await $('#recipe-save').click();let downloaded=JSON.parse(await downloads.at(-1).blob.text());assert.deepEqual(downloaded,window.vfxRecipe.recipe);
// Cancel replacement keeps full in-memory and saved recipe unchanged.
let before=JSON.stringify(window.vfxRecipe.recipe);let task=change('#recipe-example','shield');await delay(10);await $('#trust-cancel').click();await task;assert.equal(JSON.stringify(window.vfxRecipe.recipe),before);assert.equal($('#recipe-example').value,'');
await trust(()=>change('#recipe-example','shield'));assert.equal($('#recipe-example').value,'');await seek(1.75);assert.equal(window.vfxRecipe.state.bodies[0].createdAt,0);assert.equal(window.vfxRecipe.state.events.filter(e=>e.type==='contact'&&e.accepted).length,3);
await seek(2.1);assert.equal(window.vfxRecipe.state.impacts[0].bindingId,'expired');
await change('#scenario-select','shield-break');
assert.equal(window.vfxRecipe.state,null);
assert.equal(window.vfxRecipe.stats,null);
await seek(2.1);assert.equal(window.vfxRecipe.state.impacts[0].bindingId,'broken');
await trust(()=>change('#recipe-example','fireball-enhanced'));assert.equal(window.vfxRecipe.recipe.id,'cinder-embers-smoke-recipe');await seek(1.4);assert.ok(window.vfxRecipe.stats.colorPixels>0);
await trust(()=>change('#recipe-example','fireball-assembled'));assert.equal(window.vfxRecipe.recipe.schema,'vfx-studio/skill-recipe@2');assert.equal(window.vfxRecipe.recipe.bindings.filter(b=>b.trigger==='contact').length,3);await seek(1.4);assert.equal(window.vfxRecipe.state.impacts.length,3);assert.ok(window.vfxRecipe.stats.colorPixels>0);
// A stage archive supplies an expanded preview, including in previous exports with no size metadata.
const {createEasyDocument,addEffect}=await import('../studio/easy/easy-model.js');
const {buildStagePackage}=await import('../studio/export/stage-package.js');
const {readEditableSource}=await import('../studio/export/editable-source.js');
const stage=addEffect(createEasyDocument(),'flash','impact').document;
const archive=new File([await buildStagePackage(stage)],'stage.zip');
const exported=JSON.parse(await readEditableSource(archive,'.skill.json'));
assert.deepEqual(exported.preview,{width:768,height:560});
for(const legacy of [false,true]){
 if(legacy)delete exported.preview;
 $('#recipe-file').files=[new File([JSON.stringify(exported)],'test.skill.json')];
 await trust(()=>$('#recipe-file').emit('change'));
 for(const at of [.75,1.25]){
  await seek(at);
  assert.equal($('#recipe-canvas').lastImage.width,768);
  assert.equal($('#recipe-canvas').lastImage.height,560);
  assert.ok(window.vfxRecipe.stats.colorPixels>0,'stage recipe shows visible pixels at '+at);
 }
}
// Imported recipe cancel + successful restore of exact saved source / bindings.
$('#recipe-file').files=[{size:JSON.stringify(downloaded).length,text:async()=>JSON.stringify(downloaded)}];before=JSON.stringify(window.vfxRecipe.recipe);task=$('#recipe-file').emit('change');await delay(10);await $('#trust-cancel').click();await task;assert.equal(JSON.stringify(window.vfxRecipe.recipe),before);
await trust(()=>$('#recipe-file').emit('change'));assert.deepEqual(window.vfxRecipe.recipe,downloaded);await seek(.2);
assert.equal($('#recipe-canvas').lastImage.width,400);
// Trust interrupted by a newer edit must not import a stale recipe.
task=$('#recipe-file').emit('change');await delay(10);await change('#recipe-name','Newer name');await $('#trust-ok').click();await task;assert.equal(window.vfxRecipe.recipe.name,'Newer name');
// Syntax error, then rebind valid source.
await importSource({...custom,id:'audit-invalid',source:'return THIS IS NOT JS;'});await change(source('body'),'audit-invalid');await until(()=>!$('#scene-error').hidden,'Current syntax error');assert.equal($('#scene-error').hidden,false);await change(source('body'),custom.id);await waitPreview(window.vfxRecipe.time);assert.equal($('#scene-error').hidden,true);
// A timeout from an obsolete revision must not overwrite current state or prevent recovery.
await importSource({...custom,id:'audit-slow',source:'const start=performance.now();while(performance.now()-start<3000){};'+custom.source});let dispatchStart=sentRequests.length;await change(source('body'),'audit-slow');await waitForCurrentDispatch(dispatchStart);await change(source('body'),custom.id);await waitPreview(window.vfxRecipe.time);assert.equal($('#scene-error').hidden,true);assert.equal(window.vfxRecipe.recipe.bindings.find(b=>b.trigger==='shot').assetId,custom.id);assert.ok(window.vfxRecipe.stats.colorPixels>0);
// Real timeout for current revision shows error, then valid binding recovers.
dispatchStart=sentRequests.length;await change(source('body'),'audit-slow');await waitForCurrentDispatch(dispatchStart);await until(()=>!$('#scene-error').hidden&&/time budget/.test($('#scene-error').textContent),'Current Worker time-budget error',4000);assert.equal($('#scene-error').hidden,false);assert.match($('#scene-error').textContent,/time budget/);await change(source('body'),custom.id);await waitPreview(window.vfxRecipe.time);assert.equal($('#scene-error').hidden,true);
// Forward/back seek remains exact and no duplicated events.
await change('#scenario-select','piercing');await seek(1.1);before=JSON.stringify(window.vfxRecipe.state);await seek(.2);await seek(1.1);assert.equal(JSON.stringify(window.vfxRecipe.state),before);
await window.emit('pagehide',{persisted:true});await seek(.3);assert.equal($('#scene-error').hidden,true);
await window.emit('pagehide',{persisted:false});
for(const mode of ['--restore-cancel','--restore-accept']){const result=spawnSync(process.execPath,[fileURLToPath(import.meta.url),mode],{encoding:'utf8',timeout:15000});assert.equal(result.status,0,result.stdout+result.stderr);process.stdout.write(result.stdout);}
console.log(`PASS: Recipe Worker synchronization (reply delay ${workerReplyDelay}ms), exact recipe/scenario/time/pass matching, actual slow-request dispatch, stale/current timeout and fresh-frame recovery.`);
console.log('AUDIT PASS: simulated DOM + real worker. Source binding/download/recipe save/open, cancel, stale trust, span edit, shield/piercing, syntax error recovery, stale/current timeout recovery, rewind/seek, BFCache. NOT real browser.');process.exit(0);
