/** Functional smoke test with a simulated DOM and real Node worker threads.
 * This is NOT a browser, layout, rendering, accessibility, or visual QA pass. */
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Worker as NodeWorker} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {upstreamInventory} from '../src/effects/upstream-inventory.js';
import {effectStatusReport} from '../src/effects/effect-status.js';
import {createVerificationModel,verificationFilters,matchesVerification} from '../studio/guided/verification-status.js';
import {encodePNG} from '../tools/png.mjs';
import {createProject} from '../src/core/index.js';
import {catalog,createGuidedCue,createDefaultGuidedDocument} from '../src/core/guided-authoring.js';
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
const document=new Element('document'),stack=[document],html=await readFile(new URL('../pages/guided.html',import.meta.url),'utf8');
for(const token of html.match(/<[^>]+>|[^<]+/g)??[]){if(token.startsWith('</')){stack.pop();continue;}if(token.startsWith('<!'))continue;if(token.startsWith('<')){const tag=token.match(/^<([\w-]+)/)?.[1];if(!tag)continue;const attrs={};for(const match of token.slice(tag.length+1,-1).matchAll(/([\w-]+)(?:="([^"]*)")?/g))attrs[match[1]]=match[2]??'';const el=new Element(tag,attrs);stack.at(-1).append(el);if(!['input','meta','link','br','hr','img'].includes(tag))stack.push(el);}else stack.at(-1).textContent+=token;}
for(const select of document.querySelectorAll('select')){const selected=select.options.find(o=>'selected'in o.attrs)??select.options[0];for(const option of select.options)if(!option.value)option.value=option.textContent.trim();select.value=selected?.value??'';}
document.createElement=tag=>new Element(tag);document.createTextNode=text=>Object.assign(new Element('#text'),{textContent:text});document.body=document.querySelector('body');globalThis.document=document;
globalThis.Option=function(text,value){return Object.assign(new Element('option'),{textContent:text,value})};globalThis.ImageData=class{constructor(data,width,height){Object.assign(this,{data,width,height})}};
const window=new Element('window');globalThis.window=window;globalThis.matchMedia=()=>({matches:true});let frameFn;globalThis.requestAnimationFrame=fn=>frameFn=fn;const saved=new Map();globalThis.localStorage={getItem(k){return saved.get(k)??null},setItem(k,v){saved.set(k,v)}};
class BrowserWorkerShim{constructor(url){const src=`import{parentPort}from'node:worker_threads';globalThis.self={postMessage:(message,transfers)=>parentPort.postMessage(message,transfers)};await import(${JSON.stringify(url.href)});parentPort.on('message',data=>self.onmessage({data}));`;this.worker=new NodeWorker(new URL('data:text/javascript,'+encodeURIComponent(src)));this.worker.on('message',data=>this.onmessage?.({data}));this.worker.on('error',error=>this.onerror?.({message:error.message,preventDefault(){}}));}postMessage(value){this.worker.postMessage(value)}terminate(){return this.worker.terminate()}}
globalThis.Worker=BrowserWorkerShim;


assert.ok(html.includes('원본 효과 하나에 준비·발동·잔여가 함께 들어갈 수 있으며'));assert.ok(html.includes('원본 내부 구간을 자동으로 나누거나 분리하는 기능은 아닙니다'));
const restoreMode=process.argv.find(arg=>arg.startsWith('--restore-'));
if(restoreMode){const fixture=createDefaultGuidedDocument();fixture.name='Reload restored';if(restoreMode==='--restore-upstream')fixture.cues=catalog.effects.filter(e=>e.upstream).slice(0,16).map(e=>{const c=createGuidedCue(e.id);c.options.studioOpacity=.65;return c;});else fixture.cues[0].options.radius=8;saved.set('pixel-vfx-studio.guided.v1',restoreMode!=='--restore-invalid'?JSON.stringify(fixture):JSON.stringify({...fixture,source:'untrusted'}));}
await import('../studio/guided/guided-editor.js');
if(restoreMode){if(restoreMode==='--restore-upstream'){assert.deepEqual(window.vfxGuided.document,JSON.parse(saved.get('pixel-vfx-studio.guided.v1')));assert.equal(window.vfxGuided.document.cues.length,Math.min(16,catalog.effects.filter(e=>e.upstream).length));}else if(restoreMode==='--restore-valid'){assert.equal(window.vfxGuided.document.name,'Reload restored');assert.equal(window.vfxGuided.document.cues[0].options.radius,8);}else{assert.equal(window.vfxGuided.document.name,createDefaultGuidedDocument().name);assert.ok(document.querySelector('#notice').textContent.includes('복원 실패'));}await window.emit('pagehide',{persisted:false});console.log('PASS '+restoreMode);process.exit(0);}

const $=s=>document.querySelector(s),delay=ms=>new Promise(r=>setTimeout(r,ms));let stamp=0;
async function pump(n=8){for(let i=0;i<n;i++){frameFn(stamp+=30);await delay(50)}}
async function settle(){await pump();for(let i=0;i<100&&!window.vfxGuided.state;i++)await pump(1);assert.ok(window.vfxGuided.state,'worker finished current document');}
async function change(el,value,event='change'){if(typeof el==='string')el=$(el);el.value=String(value);await el.emit(event)}
async function seek(t){await change('#scenario-seek',t,'input');await pump();for(let i=0;i<100&&(!window.vfxGuided.state||Math.abs(window.vfxGuided.state.time-t)>.001);i++)await pump(1);}
const labelled=label=>document.querySelectorAll('button,input,select').find(el=>el.getAttribute('aria-label')===label);
const state=()=>window.vfxGuided.document;
await seek(.3);assert.ok(window.vfxGuided.stats?.colorPixels>0);assert.equal(state().cues.length,4);
let before=JSON.stringify(state());const initialPixels=Buffer.from($('#guided-canvas').lastImage.data);await change(labelled('fireball-1 본체 반경 (px)'),9);await pump();assert.equal(state().cues[0].options.radius,9);assert.notDeepEqual(Buffer.from($('#guided-canvas').lastImage.data),initialPixels);assert.notEqual(JSON.stringify(state()),before);
await labelled('flash add').click();assert.equal(state().cues.length,5);const extra=state().cues.at(-1).id;
await change(labelled(extra+' 단계 · Phase'),'launch');await change(labelled(extra+' 사건 · Trigger'),'shot');await change(labelled(extra+' 지연 · Delay (s)'),.12);
assert.equal(state().cues.at(-1).phase,'launch');assert.equal(state().cues.at(-1).trigger,'shot');assert.equal(state().cues.at(-1).delay,.12);
before=JSON.stringify(state());await change(labelled(extra+' 지연 · Delay (s)'),-1);assert.equal(JSON.stringify(state()),before);
await $('#document-save').click();const savedDoc=JSON.parse(await downloads.at(-1).blob.text());assert.deepEqual(savedDoc,state());assert.deepEqual(JSON.parse(saved.get('pixel-vfx-studio.guided.v1')),state());
await $('#recipe-export').click();assert.deepEqual(JSON.parse(await downloads.at(-1).blob.text()),window.vfxGuided.recipe);
await $('#handoff-export').click();assert.deepEqual(JSON.parse(await downloads.at(-1).blob.text()),window.vfxGuided.handoff);
async function load(value){const text=typeof value==='string'?value:JSON.stringify(value);$('#document-file').files=[{size:text.length,text:async()=>text}];await $('#document-file').emit('change')}
await labelled(extra+' remove').click();assert.equal(state().cues.length,4);await load(savedDoc);assert.deepEqual(state(),savedDoc);
let resolveRead;
function openDelayed(){
 $('#document-file').files=[{size:100,text:()=>new Promise(resolve=>{resolveRead=resolve;})}];
 return $('#document-file').emit('change');
}
const superseded=openDelayed();
await load({...savedDoc,name:'두 번째 선택'});
resolveRead(JSON.stringify(savedDoc));await superseded;
assert.equal(state().name,'두 번째 선택');
const interrupted=openDelayed();
await change('#document-name','읽는 동안 수정');
resolveRead(JSON.stringify(savedDoc));await interrupted;
assert.equal(state().name,'읽는 동안 수정');
assert.match($('#notice').textContent,/작업이 바뀌었습니다/);
const scrubbed=openDelayed();
await change('#scenario-seek',.2,'input');
resolveRead(JSON.stringify(savedDoc));await scrubbed;
assert.deepEqual(state(),savedDoc,'seeking during import leaves the document revision intact');
before=JSON.stringify(state());const persisted=saved.get('pixel-vfx-studio.guided.v1');for(const bad of ['{', {...savedDoc,source:'throw 1'}, {...savedDoc,cues:[{...savedDoc.cues[0],effect:'unknown'}]}]){await load(bad);assert.equal(JSON.stringify(state()),before);assert.equal(saved.get('pixel-vfx-studio.guided.v1'),persisted);}
await seek(1.35);assert.ok(window.vfxGuided.state.impacts.length>0);const snapshot=JSON.stringify(window.vfxGuided.state);await seek(.2);await seek(1.35);assert.equal(JSON.stringify(window.vfxGuided.state),snapshot);
await $('#scenario-play').click();await pump(8);assert.ok(window.vfxGuided.state.time>1.35);assert.equal(window.vfxGuided.playing,true);assert.ok(window.vfxGuided.time>1.35);await $('#scenario-play').click();
for(const c of state().cues)await labelled(c.id+' remove').click();await pump();assert.equal(state().cues.length,0);assert.equal(window.vfxGuided.stats.colorPixels,0);assert.equal($('#scene-error').hidden,true);
await load(savedDoc);await seek(.3);assert.ok(window.vfxGuided.stats.colorPixels>0);
// Catalog-driven upstream UI coverage. These are actual worker RGBA buffers, not screenshots.
const upstreamEffects=catalog.effects.filter(effect=>effect.upstream);
assert.ok(upstreamEffects.length>0,'upstream catalog must not be empty');
assert.equal($('#effect-catalog').children.length,catalog.effects.length);
assert.ok($('#effect-count').textContent.startsWith(String(catalog.effects.length)));
// Filtering and inspection never mutate the authored document.
const libraryBefore=JSON.stringify(state());
for(const category of catalog.categories??[]){
 await change('#effect-category',category.id);
 const expected=catalog.effects.filter(e=>(e.category??'studio')===category.id);
 assert.equal($('#effect-catalog').querySelectorAll('button').length,expected.length);
 assert.ok($('#effect-results').textContent.startsWith(expected.length+' /'));
}
await change('#effect-category','all');
for(const needle of ['얼음','lightning','검기']){
 await change('#effect-search',needle,'input');
 const categoryLabel=e=>{const c=catalog.categories?.find(c=>c.id===e.category);return c?c.label+' '+(c.labelEn??''):''};
 const expected=catalog.effects.filter(e=>[e.id,e.label,e.description,categoryLabel(e),...(e.tags??[])].join(' ').toLowerCase().includes(needle));
 assert.ok(expected.length>0,'Korean/English library search '+needle);
 assert.equal($('#effect-catalog').querySelectorAll('button').length,expected.length);
}
await change('#effect-search','no-such-effect-qa','input');assert.equal($('#effect-catalog').querySelectorAll('button').length,0);
await change('#effect-search','','input');
for(const effect of catalog.effects){await change('#effect-inspect',effect.id);assert.ok($('#effect-details').querySelector('h3').textContent.includes(effect.label));assert.ok($('#effect-details').querySelectorAll('li').length===effect.options.length);}
assert.equal(JSON.stringify(state()),libraryBefore);
// All archived sources are discoverable but cannot become executable cues.
assert.equal($('#archive-list').options.length,upstreamInventory.length);
const verification=createVerificationModel(upstreamInventory,catalog.effects,effectStatusReport);
const connected=item=>verification.forSource(item.id).connection==='connected';
const sourceOnly=upstreamInventory.filter(e=>!connected(e));
assert.equal(verification.states.length,upstreamInventory.length);
assert.equal(new Set(effectStatusReport.effects.map(record=>record.id)).size,upstreamInventory.length,'every source has an individual status record');
assert.ok($('#verification-count').textContent.includes('개별 동작 시각검수 대기 '+verification.summary.visualPending+'개'));
assert.ok($('#effect-count').textContent.includes('연결은 동작 시각검수 승인이 아닙니다'));
for(const item of upstreamInventory){
 await change('#archive-list',item.id);
 const view=verification.forSource(item.id),rows=all($('#archive-details')).filter(el=>el.dataset.stage);
 assert.equal(rows.length,8,item.id+' separate verification stages');
 assert.equal(rows.find(el=>el.dataset.stage==='connection').dataset.stageStatus,view.connection);
 assert.equal(rows.find(el=>el.dataset.stage==='visualReview').dataset.stageStatus,view.visualReview.status);
 if(view.failureReason)assert.ok(all($('#archive-details')).some(el=>el.dataset.failureReason&&el.textContent.includes(view.failureReason)));
}
for(const [filter]of verificationFilters){
 await change('#archive-verification',filter);
 assert.equal($('#archive-list').options.length,upstreamInventory.filter(item=>matchesVerification(verification.forSource(item.id),filter)).length,'archive verification filter '+filter);
 await change('#effect-verification',filter);
 assert.equal($('#effect-catalog').querySelectorAll('button').length,catalog.effects.filter(effect=>matchesVerification(verification.forEffect(effect.id),filter)).length,'connected verification filter '+filter);
}
await change('#archive-verification','all');await change('#effect-verification','all');
await change('#archive-status','source');assert.equal($('#archive-list').options.length,sourceOnly.length);
for(const item of sourceOnly){const record=effectStatusReport.effects.find(record=>record.id===item.id);for(const deniedId of new Set([item.id,item.adapterId,record?.adapterId].filter(Boolean))){assert.throws(()=>createGuidedCue(deniedId),/Unsupported effect/);await load({...savedDoc,cues:[{...savedDoc.cues[0],effect:deniedId}]});assert.equal(JSON.stringify(state()),libraryBefore,'source-only imported cue must be rejected '+deniedId);}await change('#archive-list',item.id);assert.ok($('#archive-details').children.find(e=>e.dataset.status).textContent.includes('조립 미지원'));assert.equal($('#archive-details').querySelectorAll('button').length,0);assert.ok(!$('#effect-inspect').options.some(o=>o.value===item.adapterId));}
await change('#archive-status','connected');assert.equal($('#archive-list').options.length,upstreamInventory.filter(connected).length);
await change('#archive-status','all');
for(const category of new Set(upstreamInventory.map(e=>e.category))){await change('#archive-category',category);assert.equal($('#archive-list').options.length,upstreamInventory.filter(e=>e.category===category).length);}
await change('#archive-category','all');const archiveSearchSample=sourceOnly[0]??upstreamInventory[0];await change('#archive-search',archiveSearchSample.id,'input');assert.ok($('#archive-list').options.some(o=>o.value===archiveSearchSample.id));
await change('#archive-search','not-found-in-archive-qa','input');assert.equal($('#archive-list').options.length,0);await change('#archive-search','','input');
const connectedSample=upstreamInventory.find(connected);if(connectedSample){await change('#archive-status','connected');await change('#archive-category',connectedSample.category);await change('#archive-search',connectedSample.id,'input');assert.ok($('#archive-list').options.some(item=>item.value===connectedSample.id));await change('#archive-status','source');assert.equal($('#archive-list').options.length,0);await change('#archive-status','all');await change('#archive-category','all');await change('#archive-search','','input');}
assert.equal(JSON.stringify(state()),libraryBefore,'archive browsing must never alter document');console.log('PASS archive: '+upstreamInventory.length+' sources browsable; '+sourceOnly.length+' source-only entries read-only and rejected as cues');
// One representative per category plus schema-type representatives. All original
// options are exhaustively exercised by core tests; do not claim every effect had UI/playback QA.
const representatives=new Map();for(const e of upstreamEffects)if(!representatives.has(e.category??'other'))representatives.set(e.category??'other',e);
for(const type of ['boolean','palette','color','select']){const e=upstreamEffects.find(e=>e.options.some(o=>o.type===type));if(e)representatives.set('type-'+type,e);}
for(const effect of new Set(representatives.values())){
 for(const cue of state().cues)await labelled(cue.id+' remove').click();
 await change('#effect-inspect',effect.id);await $('#effect-add-selected').click();const cue=state().cues[0],id=cue.id;assert.equal(cue.effect,effect.id);
 assert.deepEqual(cue.options,createGuidedCue(effect.id,id).options);
 const control=key=>document.querySelectorAll('input,select').find(el=>el.dataset.optionKey===key);
 for(const option of effect.options){assert.ok(control(option.key),`${effect.id}/${option.key} control`);assert.equal(control(option.key).parent.dataset.provenance,option.provenance??'studio-existing');}
 await change(labelled(id+' 사건 · Trigger'),'shot');
 // Source durations vary. Seek within each effect's own life rather than beyond short effects.
 let previewTime=0;for(const fraction of [.2,.5,.75,.9]){previewTime=cue.duration*fraction;await seek(previewTime);if(window.vfxGuided.stats?.colorPixels>0)break;}
 assert.equal($('#scene-error').hidden,true,effect.id+' preview');
 assert.equal($('#guided-canvas').width,window.vfxGuided.handoff.preview.width);assert.equal($('#guided-canvas').height,window.vfxGuided.handoff.preview.height);
 const pixels=Buffer.from($('#guided-canvas').lastImage.data);
 assert.ok(window.vfxGuided.stats.colorPixels>0,effect.id+' visible');
 // Opacity is a Studio transform with a guaranteed observable RGBA change.
 if(control('studioOpacity')){await change(control('studioOpacity'),0);await pump();assert.notDeepEqual(Buffer.from($('#guided-canvas').lastImage.data),pixels,effect.id+' opacity affects worker pixels');await change(control('studioOpacity'),.65);}
 const paletteOption=effect.options.find(o=>o.type==='palette');
 if(paletteOption){await settle();const sampleTimes=[previewTime,cue.duration*.08,cue.duration*.65];const priorPixels=[];for(const t of sampleTimes){await seek(t);priorPixels.push(Buffer.from($('#guided-canvas').lastImage.data));}const changed=cue.options[paletteOption.key].map((_,i)=>i%2?'#00ff80':'#ff0080');await change(control(paletteOption.key),changed.join(', '));assert.deepEqual(state().cues[0].options[paletteOption.key],changed);let pixelsChanged=false;for(const [i,t]of sampleTimes.entries()){await seek(t);pixelsChanged ||= !Buffer.from($('#guided-canvas').lastImage.data).equals(priorPixels[i]);}assert.ok(pixelsChanged,effect.id+' upstream palette affects worker RGBA at sampled times');await seek(previewTime);}
 const colorOption=effect.options.find(o=>o.type==='color');if(colorOption){await change(control(colorOption.key),'#26aaff');assert.equal(state().cues[0].options[colorOption.key],'#26aaff');}
 const booleanOption=effect.options.find(o=>o.type==='boolean');if(booleanOption){const input=control(booleanOption.key);input.checked=!cue.options[booleanOption.key];await input.emit('change');assert.equal(state().cues[0].options[booleanOption.key],!cue.options[booleanOption.key]);}
 const selectOption=effect.options.find(o=>o.type==='select');if(selectOption){const val=selectOption.values.at(-1);await change(control(selectOption.key),typeof val==='object'?val.value:val);}
 await $('#document-save').click();const authored=JSON.parse(await downloads.at(-1).blob.text());assert.deepEqual(authored,state());
 await $('#recipe-export').click();assert.deepEqual(JSON.parse(await downloads.at(-1).blob.text()),window.vfxGuided.recipe);
 await $('#handoff-export').click();assert.deepEqual(JSON.parse(await downloads.at(-1).blob.text()).guidedDocument,authored);
 await labelled(id+' reset options').click();assert.deepEqual(state().cues[0].options,createGuidedCue(effect.id,id).options);
 await load(authored);assert.deepEqual(state(),authored);assert.deepEqual(JSON.parse(saved.get('pixel-vfx-studio.guided.v1')),authored);
 await seek(previewTime);const restoredPixels=Buffer.from($('#guided-canvas').lastImage.data);await seek(Math.min(cue.duration*.1,previewTime*.5));await seek(previewTime);assert.deepEqual(Buffer.from($('#guided-canvas').lastImage.data),restoredPixels,effect.id+' reverse seek after restore');
 const prior=JSON.stringify(state()),stored=saved.get('pixel-vfx-studio.guided.v1');const invalid=structuredClone(authored);invalid.cues[0].options.unknownOption=true;await load(invalid);assert.equal(JSON.stringify(state()),prior);assert.equal(saved.get('pixel-vfx-studio.guided.v1'),stored);
 console.log('PASS upstream guided controls / worker / save / reload / exports / reset: '+effect.id);
}
const capped={...savedDoc,cues:Array.from({length:16},(_,i)=>createGuidedCue('flash','cap-'+i))};
await load(capped);assert.equal($('#effect-add-selected').disabled,true);assert.ok($('#effect-catalog').querySelectorAll('button').every(button=>button.disabled));
await labelled('cap-0 remove').click();assert.equal($('#effect-add-selected').disabled,false);
await window.emit('pagehide',{persisted:false});
for(const mode of ['--restore-valid','--restore-invalid','--restore-upstream']){const r=spawnSync(process.execPath,[fileURLToPath(import.meta.url),mode],{encoding:'utf8',timeout:10000});assert.equal(r.status,0,r.stdout+r.stderr);process.stdout.write(r.stdout);}
console.log('PASS guided UI: simulated DOM + real worker; options, optional phases, cue add/remove, play/seek, document/export roundtrip, invalid transactional import, empty document. Not browser layout QA.');process.exit(0);
