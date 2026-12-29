import {prepareStageTransfer} from '../studio/particles/stage-transfer.js';
import {readParticleFile} from '../studio/particles/particles-import.js';
import {numberInputIsValid} from './number-input-validity.mjs';
import {createParticleComposition} from '../src/effects/particle-compositions.js';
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
 checkValidity(){return numberInputIsValid(this);}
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
const document=new Element('document'),stack=[document],html=await readFile(new URL('../pages/easy.html',import.meta.url),'utf8');
for(const token of html.match(/<[^>]+>|[^<]+/g)??[]){if(token.startsWith('</')){stack.pop();continue;}if(token.startsWith('<!'))continue;if(token.startsWith('<')){const tag=token.match(/^<([\w-]+)/)?.[1];if(!tag)continue;const attrs={};for(const match of token.slice(tag.length+1,-1).matchAll(/([\w-]+)(?:="([^"]*)")?/g))attrs[match[1]]=match[2]??'';const el=new Element(tag,attrs);stack.at(-1).append(el);if(!['input','meta','link','br','hr','img'].includes(tag))stack.push(el);}else stack.at(-1).textContent+=token;}
for(const select of document.querySelectorAll('select')){const selected=select.options.find(o=>'selected'in o.attrs)??select.options[0];for(const option of select.options)if(!option.value)option.value=option.textContent.trim();select.value=selected?.value??'';}
document.createElement=tag=>new Element(tag);document.createTextNode=text=>Object.assign(new Element('#text'),{textContent:text});document.body=document.querySelector('body');globalThis.document=document;
globalThis.Option=function(text,value){return Object.assign(new Element('option'),{textContent:text,value})};globalThis.ImageData=class{constructor(data,width,height){Object.assign(this,{data,width,height})}};
const window=new Element('window');globalThis.window=window;globalThis.matchMedia=()=>({matches:true});let frameFn;globalThis.requestAnimationFrame=fn=>frameFn=fn;const saved=new Map();globalThis.localStorage={get length(){return saved.size},key(i){return [...saved.keys()][i]??null},getItem(k){return saved.get(k)??null},setItem(k,v){saved.set(k,v)},removeItem(k){saved.delete(k)}};
class BrowserWorkerShim{constructor(url){const src=`import{parentPort}from'node:worker_threads';globalThis.self={postMessage:(message,transfers)=>parentPort.postMessage(message,transfers)};await import(${JSON.stringify(url.href)});parentPort.on('message',data=>self.onmessage({data}));`;this.worker=new NodeWorker(new URL('data:text/javascript,'+encodeURIComponent(src)));this.worker.on('message',data=>this.onmessage?.({data}));this.worker.on('error',error=>this.onerror?.({message:error.message,preventDefault(){}}));}postMessage(value){this.worker.postMessage(value)}terminate(){return this.worker.terminate()}}
globalThis.Worker=BrowserWorkerShim;



const graphTest=process.argv.includes('--stage-graph');
if(graphTest){
 const tickets=new Map();globalThis.sessionStorage={getItem:k=>tickets.get(k),setItem:(k,v)=>tickets.set(k,v),removeItem:k=>tickets.delete(k)};
 const effect=createParticleComposition('fire-impact');effect.viewElevation=45;
 const url=new URL(prepareStageTransfer(sessionStorage,effect,'impact'),'http://localhost/pages/particles.html');
 assert.equal(url.pathname,'/pages/easy.html');
 globalThis.location=url;window.location=url;
 window.history={state:null,replaceState(state,title,url){globalThis.location=url;window.location=url;}};
}
window.confirm=()=>true;
await import('../studio/easy/easy-editor.js');
const $=s=>document.querySelector(s),delay=ms=>new Promise(r=>setTimeout(r,ms));let stamp=0;
async function pump(n=5){for(let i=0;i<n;i++){frameFn(stamp+=70);await delay(45)}}
async function until(fn,label){for(let i=0;i<150;i++){if(fn())return;await pump(1);}assert.ok(fn(),label);}
const state=()=>window.vfxEasy.document;
const labelled=label=>document.querySelectorAll('button,input,select').find(el=>el.getAttribute('aria-label')===label);
const textButton=text=>document.querySelectorAll('button').find(el=>el.textContent===text);
async function change(el,value,event='change'){if(typeof el==='string')el=$(el);el.value=String(value);await el.emit(event);}
if(graphTest){
 const doc=state(),cue=doc.cues.at(-1);
 assert.equal(window.vfxEasy.selectedId,cue.id);assert.equal(cue.phase,'impact');
 assert.equal(doc.particleSources[0].document.viewElevation,45);assert.equal(location.search,'');
 await labelled('쏠 때 효과 추가').click();
 const mine=$('#particle-picks');
 await change('#effect-kind','particles');await change('#effect-component','particle');
 await change('#effect-search','화염','input');assert.equal(mine.hidden,false);
 await change('#effect-kind','projectile');assert.equal(mine.hidden,true);
 await change('#effect-kind','particles');await change('#effect-component','body');assert.equal(mine.hidden,true);
 await change('#effect-component','particle');await change('#effect-search','no-such-effect','input');assert.equal(mine.hidden,true);
 await change('#effect-search','화염','input');await mine.querySelector('button').click();
 await until(()=>window.vfxEasy.picker?.ready,'custom candidate');
 await change('#effect-search','화염 명중','input');
 assert.equal(window.vfxEasy.picker.candidateId,cue.effect);assert.equal($('#confirm-pick').disabled,false);
 await change('#effect-search','no-such-effect','input');
 assert.equal(mine.hidden,true);assert.equal(window.vfxEasy.picker.candidateId,null);
 assert.equal($('#confirm-pick').disabled,true);assert.equal($('#candidate-name').textContent,'효과를 골라 보세요');
 assert.equal($('#candidate-description').textContent,'');assert.equal($('#candidate-status').textContent,'');
 await $('#confirm-pick').onclick();assert.deepEqual(state(),doc);
 await change('#effect-search','화염','input');await mine.querySelector('button').click();
 frameFn(stamp+=70);
 await change('#effect-kind','projectile');await pump(3);
 assert.equal(window.vfxEasy.picker.ready,false);assert.equal($('#confirm-pick').disabled,true);
 await change('#effect-kind','particles');assert.equal(window.vfxEasy.picker.candidateId,null);
 await mine.querySelector('button').click();await until(()=>window.vfxEasy.picker?.ready,'new selection after reset');
 await $('#confirm-pick').click();
 assert.equal(state().particleSources.length,1);assert.equal(state().cues.at(-1).effect,cue.effect);
 await $('#edit-nodes').click();await until(()=>$('#node-canvas').lastImage,'graph preview');
 assert.equal($('#node-view-angle').hidden,false);
 assert.equal(Number($('#node-angle').value),45);
 const tiltedFrame=Buffer.from($('#node-canvas').lastImage.data);
 await labelled('탑뷰 90°').click();
 assert.equal(Number($('#node-angle').value),90);
 await until(()=>!tiltedFrame.equals(Buffer.from($('#node-canvas').lastImage.data)),'node angle changes the preview at the same time');
 const node=id=>$('#node-network').querySelectorAll('button').find(b=>b.dataset.nodeId===id);
 const option=key=>$('#node-controls').querySelectorAll('input,select').find(n=>n.dataset.nodeOption===key);
 await node('layer-3').click();
 assert.equal(Number(option('delay').value),.12);assert.equal(option('delay').checkValidity(),true);
 await change(option('delay'),.52);assert.equal(Number(option('delay').value),.52);
 for(const invalid of ['2.01','']){
  await change(option('delay'),invalid);assert.match($('#node-status').textContent,/0~2/);
  assert.equal(option('delay').value,invalid);
  await $('#node-local').click();assert.equal($('#node-editor').open,true);
 }
 await change(option('delay'),.52);
 for(const key of ['count','seed']){
  const previous=Number(option(key).value);await change(option(key),1.5);
  assert.match($('#node-status').textContent,/정수/);assert.equal(option(key).getAttribute('aria-invalid'),'true');
  await change(option(key),previous);
 }
 await textButton('연결 끊기').click();await $('#node-close').click();
 assert.deepEqual(state().particleSources,doc.particleSources,'cancel leaves shared source intact');
 await $('#edit-nodes').click();await node('layer-3').click();await change(option('delay'),.52);
 assert.equal(Number($('#node-angle').value),45,'closing discards the angle change');
 await change('#node-angle',32,'input');
 await textButton('연결 끊기').click();await $('#node-local').click();
 assert.equal(state().particleSources.length,2);
 const copy=state().particleSources[1].document;
 assert.equal(copy.viewElevation,32);
 assert.equal(copy.emitters[2].options.delay,.52);assert.equal(copy.emitters[2].enabled,false);
 assert.deepEqual(state().particleSources[0],doc.particleSources[0]);
 const variantWork=state(),variantCue=window.vfxEasy.selectedId;
 const pickCue=id=>$('#stage-list').querySelectorAll('.cue').find(b=>b.dataset.cueId===id).click();
 async function exportSelected(){
  const count=downloads.length;await $('#export-selected-particle').click();assert.equal(downloads.length,count+1);
  const {blob,filename}=downloads.at(-1);
  return {filename,document:await readParticleFile(new File([blob],filename))};
 }
 const variantExport=await exportSelected();await pickCue(cue.id);
 const originalExport=await exportSelected();
 assert.deepEqual(variantExport,{filename:'vfx-fire-impact.particle-2.zip',document:{...copy,stageSourceId:'particle-2'}});
 assert.deepEqual(originalExport,{filename:'vfx-fire-impact.particle-1.zip',document:{...doc.particleSources[0].document,stageSourceId:'particle-1'}});
 await pickCue(variantCue);
 await $('#edit-nodes').click();
 const dragItems=new Map(),dataTransfer={setData:(k,v)=>dragItems.set(k,v),getData:k=>dragItems.get(k)};
 await $('#node-network').querySelectorAll('.node-port')[2].emit('dragstart',{dataTransfer});
 await $('#mix-input').emit('dragover',{dataTransfer});await $('#mix-input').emit('drop',{dataTransfer});
 assert.equal(dataTransfer.dropEffect,'link');
 assert.equal(textButton('한 겹 앞으로').disabled,true);
 await textButton('한 겹 뒤로').click();
 await textButton('한 겹 뒤로').click();
 assert.equal(textButton('한 겹 뒤로').disabled,true);
 await textButton('한 겹 앞으로').click();
 const canvas=$('#node-canvas');
 canvas.lastImage=null;await change('#node-time',.27,'input');await until(()=>canvas.lastImage,'mix before add');
 const beforeAdd=Buffer.from(canvas.lastImage.data);
 canvas.lastImage=null;await textButton('노드 추가').click();
 assert.equal($('#node-network').querySelectorAll('.node-row').at(-1).dataset.connected,'true');
 assert.match($('#node-status').textContent,/연결/);
 await until(()=>canvas.lastImage,'new node renders without another action');
 assert.notDeepEqual(Buffer.from(canvas.lastImage.data),beforeAdd);
 await $('#node-apply').click();
 const nodes=state().particleSources[1].document.emitters;
 assert.equal(nodes.length,4);assert.equal(nodes[1].id,'layer-3');assert.equal(nodes[1].enabled,true);assert.equal(nodes[3].enabled,true);
 await $('#edit-nodes').click();await node(nodes[3].id).click();await change('#node-time',.27,'input');
 canvas.lastImage=null;await textButton('연결 끊기').click();await until(()=>canvas.lastImage,'disconnected preview');
 assert.deepEqual(Buffer.from(canvas.lastImage.data),beforeAdd);
 await $('#mix-input').click();assert.equal($('#node-network').querySelectorAll('.node-row').at(-1).dataset.connected,'true');
 await $('#node-close').click();
 await $('#undo').click();assert.deepEqual(state().particleSources[1].document,copy);
 await $('#undo').click();assert.equal(state().particleSources.length,1);
 await $('#edit-nodes').click();await node('layer-3').click();await change(option('delay'),.42);
 await labelled('측면 0°').click();
 await change(option('color'),'#ff6633');assert.equal(option('colorMode').value,'tint');await $('#node-apply').click();
 assert.equal(state().particleSources.length,1);assert.equal(state().particleSources[0].document.emitters[2].options.delay,.42);
 assert.equal(state().particleSources[0].document.viewElevation,0);
 assert.equal(state().particleSources[0].document.emitters[2].options.color,'#ff6633');
 await $('#save-document').click();const savedText=await downloads.at(-1).blob.text();assert.deepEqual(JSON.parse(savedText),state());
 await $('#export-package').click();assert.equal(downloads.at(-1).filename,'stage-'+state().id+'.zip');
 await $('#export-selected-particle').click();
 assert.equal(downloads.at(-1).filename,originalExport.filename);
 const packed=Buffer.from(await downloads.at(-1).blob.arrayBuffer());assert.ok(packed.includes(Buffer.from('atlas.png')));
 const savedGraph=state();await $('#new-document').click();
 $('#document-file').files=[new File([savedText],'work.guided.json')];await $('#document-file').emit('change');
 assert.deepEqual(state(),savedGraph);
 await $('#stage-list').querySelectorAll('button').find(b=>b.dataset.cueId===doc.cues[0].id).click();
 await $('#edit-nodes').click();await change(option('studioScale'),1.4);
 assert.equal($('#node-view-angle').hidden,true);
 await textButton('연결 끊기').click();await $('#node-apply').click();
 assert.equal(state().cues[0].options.studioScale,1.4);assert.equal(state().cues[0].enabled,false);
 await $('#undo').click();assert.deepEqual(state(),savedGraph);
 $('#document-file').files=[new File([JSON.stringify(variantWork)],'variants.guided.json')];await $('#document-file').emit('change');
 await pickCue(variantCue);assert.deepEqual(await exportSelected(),variantExport);
 const legacy=structuredClone(savedGraph);
 delete legacy.particleSources[0].document.viewElevation;
 $('#document-file').files=[new File([JSON.stringify(legacy)],'legacy-angle.guided.json')];await $('#document-file').emit('change');
 await pickCue(cue.id);const historyBefore=window.vfxEasy.historyLength;
 await $('#edit-nodes').click();await labelled('탑뷰 90°').click();await labelled('측면 0°').click();
 await $('#node-local').click();assert.deepEqual(state(),legacy);assert.equal(window.vfxEasy.historyLength,historyBefore);
 await window.emit('pagehide',{persisted:false});
 console.log('PASS stage transfer, particle filters, decimal and integer input constraints, auto-connect and preview pixels, local/shared edits, distinct ZIP identities, undo, save/reopen and handoff');
 process.exit(0);
}
await until(()=>window.vfxEasy.stats?.colorPixels>0,'initial one Fireball actually renders');
assert.equal(state().cues.length,1);const initial=JSON.stringify(state());const originalPixels=Buffer.from($('#easy-canvas').lastImage.data);
await change(labelled('크기'),1.8,'input');await until(()=>window.vfxEasy.stats,'size render');assert.equal(state().cues[0].options.studioScale,1.8);assert.notDeepEqual(Buffer.from($('#easy-canvas').lastImage.data),originalPixels);
await $('#undo').click();assert.equal(JSON.stringify(state()),initial);
await change(labelled('크기'),1.6,'input');assert.equal(window.vfxEasy.historyLength,1,'a slider edit immediately after undo starts a fresh history group');await $('#undo').click();assert.equal(JSON.stringify(state()),initial);
await change(labelled('효과 구간'),'impact');await textButton('켜짐 ✓').click();assert.ok(window.vfxEasy.time<=Number($('#seek').max),'disabled cue focus remains inside preview range');assert.match($('#preview-message').textContent,/꺼진 효과/);await $('#undo').click();await $('#undo').click();assert.equal(JSON.stringify(state()),initial);
await labelled('맞았을 때 효과 추가').click();
assert.ok(!$('#effect-component').options.some(o=>['decal','surface','camera','flipbook'].includes(o.value)));
assert.equal($('#effect-scope').value,'recommended');
assert.match($('#effect-results').textContent,/현재 \d+개 \/ 전체 244개/);
assert.equal(JSON.stringify(state()),initial);
await change('#effect-scope','all');await change('#effect-component','trail');assert.ok(labelled('파이어볼 미리보기'));
assert.equal(labelled('파이어볼 미리보기').querySelector('img').src,
 new URL('../studio/thumbnails/pixelfx-fireball.png',import.meta.url).href);
await change('#effect-search','not-an-effect','input');assert.match($('#effect-results').textContent,/현재 0개/);
await textButton('필터 초기화 · 전체 보기').click();assert.equal($('#effect-grid').querySelectorAll('button').length,244,'one card for each finished effect, the basic pieces are materials');
await change('#effect-kind','melee');assert.ok($('#effect-grid').querySelectorAll('button').length>0);assert.equal(labelled('파이어볼 미리보기'),undefined);
await change('#effect-kind','all');await change('#effect-search','tail','input');assert.ok($('#effect-grid').querySelectorAll('button').length>0);
await change('#effect-component','trail');assert.ok(!$('#effect-grid').querySelectorAll('button').some(b=>/fox|koi|snake/.test(b.dataset.effect)));
await change('#effect-component','all');await change('#effect-search','','input');
assert.equal(JSON.stringify(state()),initial);await $('#cancel-pick').click();
await labelled('맞았을 때 효과 추가').click();await labelled('타격 불꽃 미리보기').click();await until(()=>window.vfxEasy.picker?.ready,'candidate render');assert.equal(state().cues.length,1);await $('#cancel-pick').click();assert.equal(JSON.stringify(state()),initial);assert.equal(window.vfxEasy.picker,null);
await labelled('맞았을 때 효과 추가').click();await labelled('타격 불꽃 미리보기').click();await until(()=>window.vfxEasy.picker?.ready,'candidate second render');await $('#confirm-pick').click();await until(()=>window.vfxEasy.stats?.colorPixels>0,'added impact render');assert.equal(state().cues.length,2);assert.equal(state().cues[1].trigger,'contact');assert.ok(window.vfxEasy.time>1.2);
await change('#seek',window.vfxEasy.handoff.guidedDocument.cues[0].duration+2,'input');await change(labelled('빛 강도'),.2,'input');assert.ok(window.vfxEasy.time<1.6,'editing after end jumps to live cue time');
await change(labelled('효과 구간'),'residual');assert.equal(state().cues[1].trigger,'end');assert.equal(state().cues[1].reason,'hit');await change(labelled('효과 구간'),'launch');assert.equal(state().cues[1].trigger,'shot');assert.equal(state().cues[1].reason,undefined);
await textButton('다른 효과로 교체').click();await change('#effect-scope','all');await labelled('얼음 파열 미리보기').click();await until(()=>window.vfxEasy.picker?.ready,'replacement candidate');
await change('#effect-search','no-such-effect','input');
assert.equal($('#confirm-pick').disabled,true);await $('#confirm-pick').onclick();assert.equal(state().cues[1].effect,'pixelfx-impacts-hit-spark');
await change('#effect-search','','input');await labelled('얼음 파열 미리보기').click();
await until(()=>window.vfxEasy.picker?.ready,'visible replacement candidate');await $('#confirm-pick').click();assert.equal(state().cues.length,2);assert.equal(state().cues[1].effect,'pixelfx-ice-ice-shatter');assert.equal(state().cues[1].trigger,'shot');await $('#undo').click();assert.equal(state().cues[1].effect,'pixelfx-impacts-hit-spark');
const savedDoc=JSON.stringify(state());await $('#save-document').click();assert.equal(await downloads.at(-1).blob.text(),JSON.stringify(state(),null,2));await $('#export-package').click();assert.equal(downloads.at(-1).filename,'stage-'+state().id+'.zip');const zip=new Uint8Array(await downloads.at(-1).blob.arrayBuffer());assert.deepEqual(Array.from(zip.slice(0,4)),[80,75,3,4]);assert.ok(new TextDecoder().decode(zip).includes('START-HERE-KO.txt'));
window.confirm=()=>false;await $('#new-document').click();assert.equal(JSON.stringify(state()),savedDoc);$('#document-file').files=[{size:20,text:async()=>JSON.stringify({...state(),source:'bad'})}];await $('#document-file').emit('change');assert.equal(JSON.stringify(state()),savedDoc);assert.match($('#notice').textContent,/열지 않았습니다/);
window.confirm=()=>true;await $('#new-document').click();assert.equal(state().cues.length,1);await $('#restore-backup').click();assert.equal(JSON.stringify(state()),savedDoc);assert.equal(saved.has('pixel-vfx-studio.guided.v1'),false);
let finishRead;
$('#document-file').files=[{size:100,text:()=>new Promise(resolve=>{finishRead=resolve;})}];
const pendingOpen=$('#document-file').emit('change');
await change('#seek',.2,'input');
finishRead(JSON.stringify({...state(),name:'파일에서 불러온 작업'}));await pendingOpen;
assert.equal(state().name,'파일에서 불러온 작업','seeking during a file read is a preview-only change');
// Create a fresh effect in context, save it for another document and keep its local variant editable.
const beforeCreation=state(),beforeHistory=window.vfxEasy.historyLength;
await labelled('사라질 때 효과 추가').click();
await $('#picker-create').click();
assert.equal($('#creation-stage').value,'residual');
await $('#node-close').click();
assert.deepEqual(state(),beforeCreation);
assert.equal(window.vfxEasy.historyLength,beforeHistory);
await labelled('맞았을 때 효과 추가').click();
await $('#picker-create').click();
assert.equal($('#creation-stage').value,'impact');
await $('#node-apply').click();
assert.equal($('#node-editor').open,true);
assert.match($('#node-status').textContent,/이름/);
await change('#creation-name','푸른 폭발');
await change('[data-node-option="color"]','#55aaff');
await change('#node-tools select','native-smoke');
await textButton('노드 추가').click();
await change('[data-node-option="delay"]',.15);
await $('#node-play').click();
await until(()=>$('#node-canvas').lastImage,'new VFX preview');
await $('#node-apply').click();
assert.equal($('#node-editor').open,false,$('#node-status').textContent);
const placed=state(),lastCue=placed.cues.at(-1);
assert.deepEqual(placed.cues.slice(0,-1),beforeCreation.cues);
assert.equal(lastCue.phase,'impact');
const original=placed.particleSources[0].document;
assert.equal(original.name,'푸른 폭발');
assert.equal(original.emitters[0].options.color,'#55aaff');
assert.equal(original.emitters[1].preset,'native-smoke');
assert.equal(original.emitters[1].options.delay,.15);
await $('#undo').click();assert.deepEqual(state(),beforeCreation);
await $('#empty-document').click();assert.equal(state().cues.length,0);
const selectSaved=async()=>{
 await change('#effect-search','푸른 폭발','input');
 await $('#library-picks button').click();
 await until(()=>window.vfxEasy.picker?.ready,'saved VFX preview');
};
for(const target of ['맞았을 때','사라질 때']){
 await labelled(target+' 효과 추가').click();
 await selectSaved();await $('#confirm-pick').click();
}
assert.equal(state().particleSources.length,1);
assert.equal(state().cues.length,2);
await $('#edit-nodes').click();
await change('[data-node-option="color"]','#ee3322');
await $('#node-local').click();
const variant=state();
assert.equal(variant.particleSources.length,2);
assert.deepEqual(variant.particleSources[0].document,original);
assert.equal(variant.particleSources[1].document.emitters[0].options.color,'#ee3322');
await $('#export-package').click();
const archive=downloads.at(-1);
assert.match(archive.filename,/^stage-.*\.zip$/);
await textButton('다른 효과로 교체').click();await selectSaved();await $('#confirm-pick').click();
assert.equal(state().particleSources.length,1);
assert.deepEqual(state().particleSources[0].document,original);
assert.deepEqual(state().cues.at(-1),{...variant.cues.at(-1),effect:state().cues[0].effect});
await labelled('쏠 때 효과 추가').click();await selectSaved();await $('#forget-vfx').click();
assert.equal($('#library-picks button'),null);
assert.equal($('#confirm-pick').disabled,true);
await $('#cancel-pick').click();
await $('#new-document').click();
$('#document-file').files=[new File([archive.blob],archive.filename)];
await $('#document-file').emit('change');
assert.deepEqual(state(),variant,'stage ZIP is independent of local library');
await labelled('쏠 때 효과 추가').click();
$('#vfx-file').files=[new File([JSON.stringify({...original,source:'reject'})],'bad.particles.json')];
await $('#vfx-file').emit('change');
assert.match($('#vfx-import-status').textContent,/확인/);
assert.equal($('#confirm-pick').disabled,true);
$('#vfx-file').files=[new File([JSON.stringify(original)],'effect.particles.json')];
await $('#vfx-file').emit('change');
await until(()=>window.vfxEasy.picker?.ready,'external particle preview');
await $('#confirm-pick').click();
assert.equal(state().cues.at(-1).phase,'launch');assert.equal(state().particleSources.length,2);
await $('#undo').click();assert.deepEqual(state(),variant);
await $('#create-vfx').click();await change('#creation-name','별빛');
await $('#creation-save-only').click();assert.deepEqual(state(),variant);
await $('#create-vfx').click();await change('#creation-name','별빛');await $('#node-apply').click();
assert.equal($('#node-editor').open,true);assert.match($('#node-status').textContent,/다른 이름/);
await change('#creation-name','공간 부족');
const setItem=localStorage.setItem;localStorage.setItem=()=>{throw Error('quota')};
await $('#node-apply').click();assert.equal($('#node-editor').open,true);
assert.deepEqual(state(),variant);assert.match($('#node-status').textContent,/저장 공간/);
localStorage.setItem=setItem;$('#creation-save').checked=false;await $('#node-apply').click();
assert.equal(state().cues.length,variant.cues.length+1);
console.log('PASS VFX authoring, library, undo, reuse, detached variation, replacement, deletion, ZIP recovery, file import and failure handling');
const priorStorage=saved.get('pixel-vfx-studio.easy.v1');localStorage.setItem=()=>{throw Error('quota')};await change('#document-name','storage failure');assert.match($('#save-status').textContent,/자동 저장 불가/);assert.equal(saved.get('pixel-vfx-studio.easy.v1'),priorStorage);
await window.emit('pagehide',{persisted:false});console.log('PASS easy functional DOM + real Worker: initial render, visible size edit, undo, selection without mutation, cancel/reopen, add, event focus after end, stage trigger mapping, replace count/timing, ZIP, transactional invalid import, reset cancel, backup restore, separate legacy storage, storage failure. NOT browser/layout QA.');

process.exit(0);
