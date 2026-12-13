import {numberInputIsValid} from './number-input-validity.mjs';
import {readFile} from 'node:fs/promises';
import {renderProject} from '../src/core/runtime.js';
import {verifyReadyDownload} from './verify-particle-ready.mjs';
import {Worker as NodeWorker} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {encodePNG} from '../tools/png.mjs';
import {particleCatalog,particleOptionSpecs} from '../src/effects/particle-lab.js';
import {particleCompositionExamples} from '../src/effects/particle-compositions.js';
import {MATERIAL_STORAGE_PREFIX,BUNDLE_STORAGE_PREFIX,loadParticleMaterials,loadParticleBundles} from '../studio/particles/particles-model.js';
const downloads=[],blobs=new Map();let blobCounter=0;URL.createObjectURL=blob=>{const url='blob:qa-'+(++blobCounter);blobs.set(url,blob);return url};URL.revokeObjectURL=url=>blobs.delete(url);
class Element {
 constructor(tag='div',attrs={}){this.tagName=tag.toUpperCase();this.attrs=attrs;this.id=attrs.id??'';this.className=attrs.class??'';this.dataset={};for(const[k,v]of Object.entries(attrs))if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,a)=>a.toUpperCase())]=v;this.style={setProperty(k,v){this[k]=v}};this.children=[];this.listeners={};this.value=attrs.value??'';this.checked='checked'in attrs;this.disabled='disabled'in attrs;this.hidden='hidden'in attrs;this.textContent='';this.selectionStart=0;this.selectionEnd=0;this.scrollTop=0;this.width=Number(attrs.width)||192;this.height=Number(attrs.height)||128;this.classList={contains:c=>this.className.split(' ').includes(c),add:c=>{if(!this.classList.contains(c))this.className+=' '+c},remove:c=>this.className=this.className.split(' ').filter(x=>x!==c).join(' '),toggle:(c,v)=>{v=v??!this.classList.contains(c);v?this.classList.add(c):this.classList.remove(c);return v;}};}
 append(...items){for(const i of items){const item=typeof i==='string'?Object.assign(new Element('#text'),{textContent:i}):i;item.parent=this;this.children.push(item);}}
 replaceChildren(...items){this.children=[];this.append(...items)}
 get isConnected(){return true}
 checkValidity(){return numberInputIsValid(this);}
 get options(){return this.children.filter(c=>c.tagName==='OPTION')}
 add(item){this.append(item)}
 addEventListener(name,callback){(this.listeners[name]??=[]).push(callback)}
 async emit(name,extra={}){const e={target:this,preventDefault(){},stopPropagation(){},...extra};for(const fn of this.listeners[name]??[])await fn(e);if(this['on'+name])await this['on'+name](e)}
 dispatchEvent(event){this.emit(event.type,event)}
 click(){if(this.disabled)return;if(this.tagName==='A'&&this.download)downloads.push({filename:this.download,blob:blobs.get(this.href)});return this.emit('click')}
 setAttribute(k,v){this.attrs[k]=v;if(k==='class')this.className=v;}
 getAttribute(k){return this.attrs[k]}
 matches(selector){return selector.split(',').some(sel=>{sel=sel.trim();const attr=[...sel.matchAll(/\[([^\]=]+)(?:=['"]?([^'"\]]+)['"]?)?\]/g)];for(const[,k,v]of attr)if(!(k in this.attrs)&&!(k in this))return false;else if(v!==undefined&&String(this.attrs[k]??this[k])!==v)return false;sel=sel.replace(/\[[^\]]+\]/g,'');const id=sel.match(/#([\w-]+)/)?.[1];if(id&&this.id!==id)return false;for(const[,c]of sel.matchAll(/\.([\w-]+)/g))if(!this.classList.contains(c))return false;const tag=sel.match(/^([\w-]+)/)?.[1];return !tag||tag.toUpperCase()===this.tagName;});}
 querySelectorAll(selector){const parts=selector.trim().match(/(?:\[[^\]]*\]|[^\s])+/g);return all(this).filter(node=>{if(node===this||!node.matches(parts.at(-1)))return false;let ancestor=node.parent;for(let i=parts.length-2;i>=0;i--){while(ancestor&&!ancestor.matches(parts[i]))ancestor=ancestor.parent;if(!ancestor)return false;ancestor=ancestor.parent;}return true;});}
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
const document=new Element('document'),stack=[document],html=await readFile(new URL('../pages/particles.html',import.meta.url),'utf8');
for(const token of html.match(/<[^>]+>|[^<]+/g)??[]){if(token.startsWith('</')){stack.pop();continue;}if(token.startsWith('<!'))continue;if(token.startsWith('<')){const tag=token.match(/^<([\w-]+)/)?.[1];if(!tag)continue;const attrs={};for(const match of token.slice(tag.length+1,-1).matchAll(/([\w-]+)(?:="([^"]*)")?/g))attrs[match[1]]=match[2]??'';const el=new Element(tag,attrs);stack.at(-1).append(el);if(!['input','meta','link','br','hr','img'].includes(tag))stack.push(el);}else stack.at(-1).textContent+=token;}
for(const select of document.querySelectorAll('select')){const selected=select.options.find(o=>'selected'in o.attrs)??select.options[0];for(const option of select.options)if(!option.value)option.value=option.textContent.trim();select.value=selected?.value??'';}
document.createElement=tag=>new Element(tag);document.createTextNode=text=>Object.assign(new Element('#text'),{textContent:text});document.body=document.querySelector('body');globalThis.document=document;
globalThis.Option=function(text,value){return Object.assign(new Element('option'),{textContent:text,value})};globalThis.ImageData=class{constructor(data,width,height){Object.assign(this,{data,width,height})}};
const window=new Element('window');globalThis.window=window;globalThis.matchMedia=()=>({matches:true});let frameFn;globalThis.requestAnimationFrame=fn=>frameFn=fn;const saved=new Map();globalThis.localStorage={get length(){return saved.size},key(index){return [...saved.keys()][index]??null},getItem(k){return saved.get(k)??null},setItem(k,v){saved.set(k,v)}};
let tracePreview;
class BrowserWorkerShim{constructor(url){const src=`import{parentPort}from'node:worker_threads';globalThis.self={postMessage:(message,transfers)=>parentPort.postMessage(message,transfers)};await import(${JSON.stringify(url.href)});parentPort.on('message',data=>self.onmessage({data}));`;this.worker=new NodeWorker(new URL('data:text/javascript,'+encodeURIComponent(src)));this.worker.on('message',data=>this.onmessage?.({data}));this.worker.on('error',error=>this.onerror?.({message:error.message,preventDefault(){}}));}postMessage(value){if(value.type==='render')tracePreview?.push(value.time);this.worker.postMessage(value)}terminate(){return this.worker.terminate()}}
globalThis.Worker=BrowserWorkerShim;
globalThis.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};
globalThis.confirm=()=>true;
await import('../studio/particles/particles-editor.js');
const $=s=>document.querySelector(s),delay=ms=>new Promise(r=>setTimeout(r,ms));let stamp=0;
async function pump(n=5){for(let i=0;i<n;i++){frameFn(stamp+=70);await delay(35)}}
async function until(fn,label){for(let i=0;i<200;i++){if(fn())return;await pump(1);}assert.ok(fn(),label);}
async function applyReplacement(){
 await change('#candidate-operation','replace');
 await until(()=>window.vfxParticles.candidate?.ready,'replacement comparison');
 const pixels=Buffer.from($('#candidate-canvas').lastImage.data);
 const at=Number($('#candidate-seek').value);
 await $('#add-material').click();
 const applied=renderProject(window.vfxParticles.project,at,{background:$('#background').value});
 assert.deepEqual(pixels,Buffer.from(applied.rgba));
}
const state=()=>window.vfxParticles.document,checks=[];
const labelled=label=>document.querySelectorAll('button,input,select').find(el=>el.getAttribute('aria-label')===label);
const textButton=text=>document.querySelectorAll('button').find(el=>el.textContent===text);
async function change(el,value,event='change'){if(typeof el==='string')el=$(el);assert.ok(el,'control exists');el.value=String(value);await el.emit(event);}
const card=id=>$('#material-grid').children.find(c=>c.dataset.preset===id);
await until(()=>$('#particle-canvas').lastImage,'initial worker render');assert.equal(state().emitters.length,3);assert.ok($('#particle-canvas').lastImage.data.some(v=>v));checks.push('Default preview rendered with real worker');
await change('#preview-speed','0.25');
tracePreview=[];
await pump(12);
assert.ok(tracePreview.length>=2);
assert.ok(tracePreview.every((time,i)=>!i || time!==tracePreview[i-1]),'slow playback submits each visible frame once');
tracePreview=undefined;
await change('#preview-speed','1');
assert.equal($('.workspace').dataset.activePanel,'library');
assert.equal($('#show-library').getAttribute('aria-pressed'),'true');
assert.ok($('#example-description').textContent);
const libraryOrder=all($('#library-panel'));
assert.ok(libraryOrder.indexOf($('#apply-example'))<libraryOrder.indexOf($('#material-search')));
const toolOrder=all($('#tools-panel'));
assert.ok(toolOrder.indexOf($('#export-ready'))<toolOrder.indexOf($('#layer-list')));
for(const id of ['ready','frame'])assert.equal($('#export-'+id).closest('details'),null);
for(const id of ['atlas','project'])assert.equal($('#export-'+id).closest('details'),$('.export-more'));
assert.equal($('#recipe-stage').closest('details'),$('.export-more'));
checks.push('Examples and common exports appear first, integration settings stay with advanced exports');
await $('#play').click();const initial=JSON.stringify(state());
await change('#material-search','native-spark','input');assert.equal($('#material-grid').children.length,1);for(const query of ['불꽃','연기','파편']){await change('#material-search',query,'input');assert.ok($('#material-grid').children.some(c=>c.dataset.preset),'Korean search '+query);}await change('#material-search','','input');await change('#material-category','materials');assert.equal($('#material-grid').children.length,15);await change('#material-category','all');assert.equal($('#material-grid').children.length,particleCatalog.length);checks.push('Search and category filters');
await change('#material-kind','smoke');assert.ok($('#material-grid').children.length>1);for(const c of $('#material-grid').children)assert.equal(particleCatalog.find(p=>p.id===c.dataset.preset).kind,'smoke');
await change('#material-category','fire');assert.ok($('#material-grid').children.length>0);for(const c of $('#material-grid').children){const p=particleCatalog.find(p=>p.id===c.dataset.preset);assert.equal(p.kind,'smoke');assert.equal(p.category,'fire');}
await change('#material-search','없는재료검색','input');assert.equal($('#material-grid').children[0].className,'empty');await change('#material-search','','input');await change('#material-kind','all');await change('#material-category','all');assert.equal($('#material-grid').children.length,369);checks.push('Shape and source filters intersect, reset preserves all 369 IDs');
for(const name of ['library','tools','inspector']){await $('#show-'+name).click();assert.equal($('.workspace').dataset.activePanel,name);for(const other of ['library','tools','inspector'])assert.equal($('#show-'+other).getAttribute('aria-pressed'),String(other===name));}assert.equal(JSON.stringify(state()),initial);checks.push('Compact panel switches preserve document and preview');

await card('native-smoke').click();await until(()=>window.vfxParticles.candidate?.ready,'candidate render');
assert.equal($('#candidate-mode').value,'compare');
const candidateHistory=window.vfxParticles.historyLength;
await change('#candidate-seek',.36,'input');
await until(()=>window.vfxParticles.candidate?.ready,'synchronized material comparison');
const sampledTime=Number($('#candidate-seek').value);
const referencePixels=()=>Buffer.from(renderProject(window.vfxParticles.project,sampledTime,{background:$('#background').value}).rgba);
const beforePixels=Buffer.from($('#candidate-before').lastImage.data);
const afterPixels=Buffer.from($('#candidate-canvas').lastImage.data);
assert.deepEqual(beforePixels,referencePixels());
assert.notDeepEqual(afterPixels,beforePixels);
await change('#candidate-mode','solo');
await until(()=>window.vfxParticles.candidate?.ready,'material alone');
assert.equal($('#candidate-before-pane').hidden,true);
assert.equal(window.vfxParticles.historyLength,candidateHistory);
assert.equal(JSON.stringify(state()),initial);await $('#close-candidate').click();assert.equal(window.vfxParticles.candidate,null);assert.equal(JSON.stringify(state()),initial);checks.push('Candidate preview and cancel do not mutate');
await card('native-smoke').click();await until(()=>window.vfxParticles.candidate?.ready,'reopened candidate');await $('#add-material').click();assert.equal(state().emitters.length,4);assert.deepEqual(state().emitters.slice(0,3),JSON.parse(initial).emitters);assert.equal(window.vfxParticles.selectedId,state().emitters[3].id);
assert.deepEqual(afterPixels,referencePixels(),'preview matches the actual added layer at the same timestamp');
checks.push('Comparison and solo previews keep the working history intact and match the committed pixels');

await card('native-flake').click();await until(()=>window.vfxParticles.candidate?.ready,'replacement');await applyReplacement();
assert.equal(state().emitters.length,4);assert.equal(state().emitters[3].preset,'native-flake');await $('#undo').click();assert.equal(state().emitters[3].preset,'native-smoke');await $('#redo').click();assert.equal(state().emitters[3].preset,'native-flake');checks.push('Add/replace isolated, undo/redo');
for(const spec of particleOptionSpecs){if(spec.key==='duration')await change('#option-mode','stream');if(spec.key==='color')await change('#option-colorMode','tint');let value=spec.type==='number'?spec.default:spec.type==='select'?spec.values.at(-1):'#11aaff';if(spec.key==='count')value=12;const before=state().emitters.slice(0,3);await change('#option-'+spec.key,value);assert.equal(state().emitters[3].options[spec.key],value,spec.key);assert.deepEqual(state().emitters.slice(0,3),before);}checks.push('Every option family commits to selected emitter only');
await change('#option-delay',.523);assert.equal(state().emitters[3].options.delay,.523);
for(const invalid of ['2.01','']){
 await change('#option-delay',invalid);
 assert.equal(Number($('#option-delay').value),.523);assert.equal(state().emitters[3].options.delay,.523);
}
await change('#option-count',12.5);assert.equal(state().emitters[3].options.count,12);
await change('#option-delay',0);checks.push('Fractional inputs retain precision and invalid entries restore the latest value');
$('#inspector-panel').scrollTop=800;$('#library-panel').scrollTop=400;await change('#seek',.3,'input');await until(()=>!window.vfxParticles.playing,'paused preview');await pump(5);const pixelsBefore=Buffer.from($('#particle-canvas').lastImage.data);await change('#option-opacity',0);await pump(8);const pixelsAfter=Buffer.from($('#particle-canvas').lastImage.data);assert.notDeepEqual(pixelsAfter,pixelsBefore);assert.equal($('#inspector-panel').scrollTop,800);assert.equal($('#library-panel').scrollTop,400);await change('#option-opacity',1);checks.push('Option change updates actual Worker pixels without resetting pane scroll positions (simulated DOM)');

await textButton('복제').click();assert.equal(state().emitters.length,5);assert.deepEqual(state().emitters[4].options,state().emitters[3].options);
const duplicated=window.vfxParticles.selectedId;
const depthButton=label=>$('#layer-list').children.find(row=>row.dataset.emitterId===duplicated)
 .querySelectorAll('button').find(b=>b.textContent===label);
assert.equal(depthButton('한 겹 앞으로').disabled,true);
await depthButton('한 겹 뒤로').click();assert.equal(state().emitters[3].id,duplicated);
await depthButton('한 겹 앞으로').click();assert.equal(state().emitters[4].id,duplicated);
await textButton('삭제').click();assert.equal(state().emitters.length,4);await $('#undo').click();assert.equal(state().emitters.length,5);await $('#redo').click();assert.equal(state().emitters.length,4);checks.push('Duplicate, reorder, delete, undo/redo');
const firstRow=$('#layer-list').children[0];await firstRow.querySelector('.layer-pick').click();assert.equal(window.vfxParticles.selectedId,state().emitters[0].id);const visible=$('#layer-list').children[0].querySelector('input');visible.checked=false;await visible.emit('change');assert.equal(state().emitters[0].enabled,false);await $('#undo').click();assert.equal(state().emitters[0].enabled,true);checks.push('Layer selection/visibility');
await change('#seek',.5,'input');assert.equal(window.vfxParticles.time,.5);assert.equal(window.vfxParticles.playing,false);await $('#play').click();await pump(3);assert.ok(window.vfxParticles.time>.5);await $('#play').click();const paused=window.vfxParticles.time;await pump(2);assert.equal(window.vfxParticles.time,paused);$('#loop').checked=false;await change('#seek',window.vfxParticles.project.duration-.01,'input');await $('#play').click();await pump(3);assert.equal(window.vfxParticles.playing,false);assert.equal(window.vfxParticles.time,window.vfxParticles.project.duration);$('#loop').checked=true;await $('#play').click();await pump(2);assert.ok(window.vfxParticles.time<window.vfxParticles.project.duration);await $('#play').click();await change('#seek',window.vfxParticles.project.duration-.01,'input');await $('#play').click();await pump(3);assert.equal(window.vfxParticles.playing,true);assert.ok(window.vfxParticles.time<.5);await $('#play').click();checks.push('Scrub, pause, restart-at-end, finite playback and loop wrap');
await $('#save-document').click();const savedText=await downloads.at(-1).blob.text();assert.deepEqual(JSON.parse(savedText),state());const savedState=JSON.stringify(state());$('#document-file').files=[{size:20,text:async()=>JSON.stringify({...state(),source:'bad'})}];await $('#document-file').emit('change');assert.equal(JSON.stringify(state()),savedState);assert.match($('#notice').textContent,/열지 않았습니다/);globalThis.confirm=()=>false;await $('#load-example').click();assert.equal(JSON.stringify(state()),savedState);globalThis.confirm=()=>true;await $('#load-example').click();assert.equal(state().emitters.length,3);$('#document-file').files=[{size:savedText.length,text:async()=>savedText}];await $('#document-file').emit('change');assert.equal(JSON.stringify(state()),savedState);checks.push('Save/load exact roundtrip, invalid data and reset cancel transactional');
const beforeCancel=downloads.length;
const pendingExport=$('#export-ready').click();
assert.equal($('#export-options').disabled,true);assert.equal($('#cancel-export').hidden,false);
await $('#cancel-export').click();await pendingExport;
assert.equal(downloads.length,beforeCancel);assert.equal($('#export-options').disabled,false);
assert.equal($('#cancel-export').hidden,true);assert.match($('#export-status').textContent,/취소/);
await change('#seek',.4,'input');await $('#export-frame').click();assert.ok(downloads.at(-1).filename.endsWith('.png'));const png=Buffer.from(await downloads.at(-1).blob.arrayBuffer());assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10]);await $('#export-atlas').click();assert.ok(downloads.at(-1).filename.endsWith('.zip'));const atlas=Buffer.from(await downloads.at(-1).blob.arrayBuffer());assert.ok(atlas.includes(Buffer.from('.particles.json')));await $('#export-project').click();assert.ok(downloads.at(-1).filename.endsWith('-particle-handoff.zip'));const handoff=Buffer.from(await downloads.at(-1).blob.arrayBuffer());for(const name of ['.particles.json','.vfx.json','.skill.json','.handoff.json','pixelfx-LICENSE.txt'])assert.ok(handoff.includes(Buffer.from(name)),name);checks.push('Actual PNG encoder, atlas ZIP, game-source ZIP downloads intercepted in simulated DOM');
function unzip(buf){const out={};let o=0;while(buf.readUInt32LE(o)===0x04034b50){const size=buf.readUInt32LE(o+18),n=buf.readUInt16LE(o+26),e=buf.readUInt16LE(o+28),name=buf.subarray(o+30,o+30+n).toString(),start=o+30+n+e;out[name]=buf.subarray(start,start+size);o=start+size;}return out;}
for(const stage of ['launch','travel','impact','residual']){await change('#recipe-stage',stage);await $('#export-project').click();const contents=unzip(Buffer.from(await downloads.at(-1).blob.arrayBuffer()));const hand=JSON.parse(contents[Object.keys(contents).find(n=>n.endsWith('.handoff.json'))]);assert.equal(hand.stage.id,stage);assert.deepEqual(hand.document,state());}checks.push('All four selected game stages preserved in actual ZIP JSON');
await $('#show-library').click();
const beforeExample=JSON.stringify(state());
const examples=$('#composition-example').options;
assert.deepEqual(examples.map(option=>option.value),particleCompositionExamples.map(example=>example.id));
const firstDescription=$('#example-description').textContent;
await change('#composition-example','landing-shockwave');
assert.notEqual($('#example-description').textContent,firstDescription);
assert.equal(JSON.stringify(state()),beforeExample);
globalThis.confirm=()=>false;await $('#apply-example').click();
assert.equal(JSON.stringify(state()),beforeExample);assert.equal($('.workspace').dataset.activePanel,'library');
globalThis.confirm=()=>true;await $('#apply-example').click();
assert.equal($('.workspace').dataset.activePanel,'inspector');
assert.equal(state().emitters.length,3);assert.notEqual(JSON.stringify(state()),beforeExample);
assert.equal(Number($('#view-elevation').value),45);
assert.deepEqual(state().emitters.map(e=>e.options.motionPlane),['ground','upright','ground']);
await $('#undo').click();assert.equal(JSON.stringify(state()),beforeExample);
checks.push('Example description, cancel, open in inspector and undo');
assert.equal($('#saved-materials').hidden,true);
await $('#apply-example').click();
await change('#option-x',18);
const editedEmitter=state().emitters[0];
await change(labelled('저장할 재료 이름'),'푸른 파편');
await textButton('재료로 저장').click();
assert.deepEqual(state().emitters[0],editedEmitter,'saving a material leaves the composition alone');
const [savedMaterial]=loadParticleMaterials(localStorage);
assert.equal(savedMaterial.name,'푸른 파편');
assert.deepEqual(savedMaterial.options,editedEmitter.options,'material captures the latest numeric edit');
assert.ok(saved.has(MATERIAL_STORAGE_PREFIX+savedMaterial.id));
await change('#composition-example',examples[2].value);
await $('#apply-example').click();
await textButton('푸른 파편').click();
await until(()=>window.vfxParticles.candidate?.ready,'saved material preview');
assert.equal($('#candidate-name').textContent,savedMaterial.name);
await $('#add-material').click();
const addedMaterial=state().emitters.at(-1);
assert.equal(addedMaterial.name,savedMaterial.name);
assert.equal(addedMaterial.preset,savedMaterial.preset);
assert.deepEqual(addedMaterial.options,savedMaterial.options);
await change('#option-x',-21);
assert.deepEqual(loadParticleMaterials(localStorage)[0].options,savedMaterial.options,'edits affect only the new instance');
await textButton('푸른 파편').click();
await until(()=>window.vfxParticles.candidate?.ready,'saved material replacement preview');
await applyReplacement();

assert.deepEqual(state().emitters.at(-1),addedMaterial,'replacement copies the saved options and keeps the layer ID');
await $('#save-document').click();
assert.deepEqual(JSON.parse(await downloads.at(-1).blob.text()),state(),'material name and options are in the composition file');
checks.push('Edited example emitter saved separately, previewed, added and reused in a different composition');
await change('#composition-example','fire-impact');await $('#apply-example').click();
const mute=$('#layer-list').children[1].querySelector('input');
mute.checked=false;await mute.emit('change');
const fire=state();
await $('#start-bundle').click();
await change('#bundle-name','불꽃과 불티','input');
assert.equal($('#save-bundle').disabled,true);
for(const i of [1,0]){
 const member=$('#layer-list').children[i].querySelector('.bundle-member input');
 member.checked=true;await member.emit('change');
}
await $('#save-bundle').click();
const [bundle]=loadParticleBundles(localStorage);
assert.deepEqual(bundle.emitters,fire.emitters.slice(0,2));
assert.deepEqual(state(),fire);
await change('#composition-example','ice-shatter');await $('#apply-example').click();
const historyBeforeTilt=window.vfxParticles.historyLength;
await change('#view-elevation',20,'input');
await change('#view-elevation',45,'input');
await $('#view-elevation').emit('change');
assert.equal(window.vfxParticles.historyLength,historyBeforeTilt+1);
assert.equal(state().viewElevation,45);
await $('#undo').click();assert.equal(Number($('#view-elevation').value),0);
await $('#redo').click();assert.equal($('#view-elevation-value').textContent,'45°');
const ice=state();
async function addSavedBundle(){
 await $('#saved-bundle-list').children[0].click();
 await until(()=>window.vfxParticles.candidate?.ready,'bundle preview');
 await change('#candidate-seek',.22,'input');
 await until(()=>window.vfxParticles.candidate?.ready,'bundle comparison');
 const after=Buffer.from($('#candidate-canvas').lastImage.data);
 assert.equal($('#candidate-operation').disabled,true);
 await $('#add-material').click();
 assert.deepEqual(after,Buffer.from(renderProject(window.vfxParticles.project,window.vfxParticles.time,{background:$('#background').value}).rgba));
}
await addSavedBundle();await addSavedBundle();
const beforeTint=state();
assert.equal(beforeTint.groups.length,2);
assert.deepEqual(beforeTint.emitters.slice(0,3),ice.emitters);
assert.equal(beforeTint.emitters.at(-1).enabled,false);
await change('#group-tint','#63c9ff');await textButton('묶음 전체에 적용').click();
const tinted=state();
assert.deepEqual(tinted.emitters.slice(0,-2),beforeTint.emitters.slice(0,-2));
for(const e of tinted.emitters.slice(-2)){assert.equal(e.options.color,'#63c9ff');assert.equal(e.options.colorMode,'tint');}
assert.deepEqual(loadParticleBundles(localStorage)[0],bundle);
await $('#undo').click();assert.deepEqual(state(),beforeTint);
await $('#redo').click();assert.deepEqual(state(),tinted);
await $('#save-document').click();
async function openParticleFile(text){
 $('#document-file').files=[{size:text.length,text:async()=>text}];
 await $('#document-file').emit('change');
}
const groupedFile=await downloads.at(-1).blob.text();
saved.delete(BUNDLE_STORAGE_PREFIX+bundle.id);
await window.emit('storage',{key:BUNDLE_STORAGE_PREFIX+bundle.id});
assert.equal($('#saved-bundles').hidden,true);
await $('#apply-example').click();await openParticleFile(groupedFile);
assert.deepEqual(state(),tinted);
const rowInGroup=$('#layer-list').children.at(-1);
await rowInGroup.querySelector('.layer-pick').click();
assert.ok($('#group-tint'),'group control restored without consulting the library');
await $('#export-project').click();
const groupedZip=unzip(Buffer.from(await downloads.at(-1).blob.arrayBuffer()));
assert.deepEqual(JSON.parse(groupedZip[tinted.id+'.handoff.json']).document,tinted);
await $('#export-ready').click();
assert.equal(downloads.at(-1).filename,'vfx-'+tinted.id+'.zip');
const readyBytes=Buffer.from(await downloads.at(-1).blob.arrayBuffer());
await verifyReadyDownload(readyBytes,unzip,tinted);
const readyFile=new File([readyBytes],'VFX.ZIP');
const transfer=files=>({dataTransfer:{types:['Files'],files}});
await $('#apply-example').click();
const preDrop=state();
globalThis.confirm=()=>false;
await document.emit('drop',transfer([readyFile]));
assert.deepEqual(state(),preDrop);
globalThis.confirm=()=>true;
await document.emit('dragenter',transfer([readyFile]));
assert.equal($('#file-drop-hint').hidden,false);
let prevented=false;
await document.emit('drop',{...transfer([readyFile]),preventDefault(){prevented=true;}});
assert.equal(prevented,true);
assert.equal($('#file-drop-hint').hidden,true);
assert.deepEqual(state(),tinted);await $('#undo').click();assert.deepEqual(state(),preDrop);
$('#document-file').files=[readyFile];await $('#document-file').emit('change');
assert.deepEqual(state(),tinted);
const importHistory=window.vfxParticles.historyLength;
await document.emit('drop',transfer([new File(['bad'],'broken.zip')]));
assert.match($('#notice').textContent,/ZIP/);
await document.emit('drop',transfer([readyFile,readyFile]));
assert.match($('#notice').textContent,/하나/);
assert.equal(window.vfxParticles.historyLength,importHistory);assert.deepEqual(state(),tinted);
let release;
const slow={name:'slow.json',size:100,text:()=>new Promise(resolve=>{release=resolve;})};
const firstOpen=document.emit('drop',transfer([slow]));
await document.emit('drop',transfer([readyFile]));
const latestHistory=window.vfxParticles.historyLength;
release(JSON.stringify(preDrop));await firstOpen;
assert.deepEqual(state(),tinted);assert.equal(window.vfxParticles.historyLength,latestHistory);
assert.equal(Number($('#view-elevation').value),45);
checks.push('Tilt slider, grouped undo/redo, angled bundle comparison, exported pixels and ZIP reopen');
checks.push('Ready ZIP drag/drop, picker, cancel and undo, broken or multiple files, newest open wins');

checks.push('Ready ZIP matches CLI, preserves group data and plays at the pointer until the final frame in an isolated Canvas fixture');
checks.push('Select in reverse, save bundle, add twice to another example, tint independently, undo, redo and reopen');

const full=structuredClone(fire);
full.emitters=Array.from({length:12},(_,i)=>({...fire.emitters[0],id:'full-'+i}));
await openParticleFile(JSON.stringify(full));await card('native-smoke').click();
await until(()=>window.vfxParticles.candidate?.ready,'full composition still previews solo');
assert.equal($('#candidate-mode').value,'solo');assert.equal($('#add-material').disabled,true);
await change('#candidate-operation','replace');await until(()=>window.vfxParticles.candidate?.ready,'full replacement');
assert.equal($('#candidate-mode').value,'compare');assert.equal($('#add-material').disabled,false);await $('#close-candidate').click();
const small={...fire,width:16,height:16,seed:4000000000,stageSourceId:'particle-2'};
await openParticleFile(JSON.stringify(small));
for(const key of ['width','height','seed'])assert.ok($('#project-'+key).checkValidity());
await change('#project-width',24);await change('#project-height',8);await change('#project-seed',3000000000);
assert.deepEqual([state().width,state().height,state().seed],[24,8,3000000000]);
await change('#project-width',7);await change('#project-seed',4294967296);
assert.deepEqual([state().width,state().seed],[24,3000000000]);
await change('#project-seed',4294967295);assert.equal(state().seed,4294967295);
await $('#save-document').click();assert.equal(downloads.at(-1).filename,fire.id+'.particle-2.particles.json');
const smallEdited=state();await $('#export-ready').click();
const smallZip=downloads.at(-1);assert.equal(smallZip.filename,'vfx-'+fire.id+'.particle-2.zip');
$('#document-file').files=[new File([smallZip.blob],'renamed.zip')];await $('#document-file').emit('change');
assert.deepEqual(state(),smallEdited);await $('#export-ready').click();assert.equal(downloads.at(-1).filename,smallZip.filename);
checks.push('Full project input range, editable JSON and re-export of a renamed variant ZIP');

const long=structuredClone(fire);
Object.assign(long,{width:128,height:96,seed:123,fps:12});
long.emitters=long.emitters.slice(0,1);
Object.assign(long.emitters[0].options,{mode:'stream',duration:3,delay:2,life:3,lifeVariation:.8});
await openParticleFile(JSON.stringify(long));
await change(labelled('저장할 재료 이름'),'긴 불티');await textButton('재료로 저장').click();
await textButton('긴 불티').click();await until(()=>window.vfxParticles.candidate?.ready,'long material preview');
assert.equal($('#candidate-canvas').width,128);assert.equal($('#candidate-canvas').height,96);
await $('#add-material').click();assert.equal(state().emitters.length,2);
await change('#project-width',384);await change('#project-height',384);await change('#project-fps',15);
await $('#save-document').click();
assert.deepEqual(JSON.parse(await downloads.at(-1).blob.text()),state());
const downloadCount=downloads.length;
await $('#export-atlas').click();assert.match($('#export-status').textContent,/16 megapixels/);
assert.equal(downloads.length,downloadCount);
await $('#export-frame').click();assert.ok(downloads.at(-1).filename.endsWith('.png'));
checks.push('Long material previews and adds in context, oversized sheets stay editable and PNG still exports');
await delay(300);assert.deepEqual(JSON.parse(saved.get('pixel-vfx-studio.particle-lab.v1')),state());assert.equal(saved.has('pixel-vfx-studio.easy.v1'),false);checks.push('Autosave isolated from legacy editor');
const {listVfx}=await import('../studio/easy/vfx-library.js');
const snapshot=state();
await change('#save-vfx-panel input','내 파티클');
await $('#save-vfx-panel button').click();
assert.deepEqual(state(),snapshot);
const reusable=listVfx(localStorage).items[0].document;
assert.equal(reusable.name,'내 파티클');
assert.deepEqual(reusable.emitters,snapshot.emitters);
checks.push('Save a complete reusable VFX without changing the particle workbench');
const stageTickets=new Map();let stageUrl;
globalThis.sessionStorage={setItem:(k,v)=>stageTickets.set(k,v)};
window.location={assign(url){stageUrl=url;}};
await change('#placement-stage','travel');await $('#place-in-stage').click();
assert.match(stageUrl,/^easy\.html\?particle=/);
const ticket=JSON.parse([...stageTickets.values()][0]);assert.equal(ticket.stage,'travel');assert.deepEqual(ticket.document,state());
checks.push('Current effect and chosen stage pass directly to the stage editor');
await window.emit('pagehide',{persisted:false});console.log(JSON.stringify({passed:checks,notRun:['Real browser interactions','CSS layout, mobile viewport','Browser download dialog','IntersectionObserver thumbnail scheduling']},null,2));process.exit(0);
