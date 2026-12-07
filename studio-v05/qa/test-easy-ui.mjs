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
const document=new Element('document'),stack=[document],html=await readFile(new URL('../easy.html',import.meta.url),'utf8');
for(const token of html.match(/<[^>]+>|[^<]+/g)??[]){if(token.startsWith('</')){stack.pop();continue;}if(token.startsWith('<!'))continue;if(token.startsWith('<')){const tag=token.match(/^<([\w-]+)/)?.[1];if(!tag)continue;const attrs={};for(const match of token.slice(tag.length+1,-1).matchAll(/([\w-]+)(?:="([^"]*)")?/g))attrs[match[1]]=match[2]??'';const el=new Element(tag,attrs);stack.at(-1).append(el);if(!['input','meta','link','br','hr','img'].includes(tag))stack.push(el);}else stack.at(-1).textContent+=token;}
for(const select of document.querySelectorAll('select')){const selected=select.options.find(o=>'selected'in o.attrs)??select.options[0];for(const option of select.options)if(!option.value)option.value=option.textContent.trim();select.value=selected?.value??'';}
document.createElement=tag=>new Element(tag);document.createTextNode=text=>Object.assign(new Element('#text'),{textContent:text});document.body=document.querySelector('body');globalThis.document=document;
globalThis.Option=function(text,value){return Object.assign(new Element('option'),{textContent:text,value})};globalThis.ImageData=class{constructor(data,width,height){Object.assign(this,{data,width,height})}};
const window=new Element('window');globalThis.window=window;globalThis.matchMedia=()=>({matches:true});let frameFn;globalThis.requestAnimationFrame=fn=>frameFn=fn;const saved=new Map();globalThis.localStorage={getItem(k){return saved.get(k)??null},setItem(k,v){saved.set(k,v)}};
class BrowserWorkerShim{constructor(url){const src=`import{parentPort}from'node:worker_threads';globalThis.self={postMessage:(message,transfers)=>parentPort.postMessage(message,transfers)};await import(${JSON.stringify(url.href)});parentPort.on('message',data=>self.onmessage({data}));`;this.worker=new NodeWorker(new URL('data:text/javascript,'+encodeURIComponent(src)));this.worker.on('message',data=>this.onmessage?.({data}));this.worker.on('error',error=>this.onerror?.({message:error.message,preventDefault(){}}));}postMessage(value){this.worker.postMessage(value)}terminate(){return this.worker.terminate()}}
globalThis.Worker=BrowserWorkerShim;



window.confirm=()=>true;
await import('../studio/easy/easy-editor.js');
const $=s=>document.querySelector(s),delay=ms=>new Promise(r=>setTimeout(r,ms));let stamp=0;
async function pump(n=5){for(let i=0;i<n;i++){frameFn(stamp+=70);await delay(45)}}
async function until(fn,label){for(let i=0;i<150;i++){if(fn())return;await pump(1);}assert.ok(fn(),label);}
const state=()=>window.vfxEasy.document;
const labelled=label=>document.querySelectorAll('button,input,select').find(el=>el.getAttribute('aria-label')===label);
const textButton=text=>document.querySelectorAll('button').find(el=>el.textContent===text);
async function change(el,value,event='change'){if(typeof el==='string')el=$(el);el.value=String(value);await el.emit(event);}
await until(()=>window.vfxEasy.stats?.colorPixels>0,'initial one Fireball actually renders');
assert.equal(state().cues.length,1);const initial=JSON.stringify(state());const originalPixels=Buffer.from($('#easy-canvas').lastImage.data);
await change(labelled('크기'),1.8,'input');await until(()=>window.vfxEasy.stats,'size render');assert.equal(state().cues[0].options.studioScale,1.8);assert.notDeepEqual(Buffer.from($('#easy-canvas').lastImage.data),originalPixels);
await $('#undo').click();assert.equal(JSON.stringify(state()),initial);
await change(labelled('크기'),1.6,'input');assert.equal(window.vfxEasy.historyLength,1,'a slider edit immediately after undo starts a fresh history group');await $('#undo').click();assert.equal(JSON.stringify(state()),initial);
await change(labelled('효과 구간'),'impact');await textButton('켜짐 ✓').click();assert.ok(window.vfxEasy.time<=Number($('#seek').max),'disabled cue focus remains inside preview range');assert.match($('#preview-message').textContent,/꺼진 효과/);await $('#undo').click();await $('#undo').click();assert.equal(JSON.stringify(state()),initial);
await labelled('맞았을 때 효과 추가').click();
assert.ok(!$('#effect-component').options.some(o=>['decal','surface','camera','flipbook'].includes(o.value)));
assert.equal($('#effect-scope').value,'recommended');
assert.match($('#effect-results').textContent,/현재 \d+개 \/ 전체 175개/);
assert.equal(JSON.stringify(state()),initial);
await change('#effect-scope','all');await change('#effect-component','trail');assert.ok(labelled('파이어볼 미리보기'));
await change('#effect-search','not-an-effect','input');assert.match($('#effect-results').textContent,/현재 0개/);
await textButton('필터 초기화 · 전체 보기').click();assert.equal($('#effect-grid').querySelectorAll('button').length,175);
await change('#effect-kind','melee');assert.ok($('#effect-grid').querySelectorAll('button').length>0);assert.equal(labelled('파이어볼 미리보기'),undefined);
await change('#effect-kind','all');await change('#effect-search','tail','input');assert.ok($('#effect-grid').querySelectorAll('button').length>0);
await change('#effect-component','trail');assert.ok(!$('#effect-grid').querySelectorAll('button').some(b=>/fox|koi|snake/.test(b.dataset.effect)));
await change('#effect-component','all');await change('#effect-search','','input');
assert.equal(JSON.stringify(state()),initial);await $('#cancel-pick').click();
await labelled('맞았을 때 효과 추가').click();await labelled('섬광 미리보기').click();await until(()=>window.vfxEasy.picker?.ready,'candidate render');assert.equal(state().cues.length,1);await $('#cancel-pick').click();assert.equal(JSON.stringify(state()),initial);assert.equal(window.vfxEasy.picker,null);
await labelled('맞았을 때 효과 추가').click();await labelled('섬광 미리보기').click();await until(()=>window.vfxEasy.picker?.ready,'candidate second render');await $('#confirm-pick').click();await until(()=>window.vfxEasy.stats?.colorPixels>0,'added impact render');assert.equal(state().cues.length,2);assert.equal(state().cues[1].trigger,'contact');assert.ok(window.vfxEasy.time>1.2);
await change('#seek',window.vfxEasy.handoff.guidedDocument.cues[0].duration+2,'input');await change(labelled('빛 강도'),.2,'input');assert.ok(window.vfxEasy.time<1.6,'editing after end jumps to live cue time');
await change(labelled('효과 구간'),'residual');assert.equal(state().cues[1].trigger,'end');assert.equal(state().cues[1].reason,'hit');await change(labelled('효과 구간'),'launch');assert.equal(state().cues[1].trigger,'shot');assert.equal(state().cues[1].reason,undefined);
await textButton('다른 효과로 교체').click();await change('#effect-scope','all');await labelled('불티 미리보기').click();await until(()=>window.vfxEasy.picker?.ready,'replacement candidate');await $('#confirm-pick').click();assert.equal(state().cues.length,2);assert.equal(state().cues[1].effect,'embers');assert.equal(state().cues[1].trigger,'shot');await $('#undo').click();assert.equal(state().cues[1].effect,'flash');
const savedDoc=JSON.stringify(state());await $('#save-document').click();assert.equal(await downloads.at(-1).blob.text(),JSON.stringify(state(),null,2));await $('#export-package').click();assert.ok(downloads.at(-1).filename.endsWith('-game-handoff.zip'));const zip=new Uint8Array(await downloads.at(-1).blob.arrayBuffer());assert.deepEqual(Array.from(zip.slice(0,4)),[80,75,3,4]);assert.ok(new TextDecoder().decode(zip).includes('START-HERE-KO.txt'));
window.confirm=()=>false;await $('#new-document').click();assert.equal(JSON.stringify(state()),savedDoc);$('#document-file').files=[{size:20,text:async()=>JSON.stringify({...state(),source:'bad'})}];await $('#document-file').emit('change');assert.equal(JSON.stringify(state()),savedDoc);assert.match($('#notice').textContent,/열지 않았습니다/);
window.confirm=()=>true;await $('#new-document').click();assert.equal(state().cues.length,1);await $('#restore-backup').click();assert.equal(JSON.stringify(state()),savedDoc);assert.equal(saved.has('pixel-vfx-studio.guided.v1'),false);
const priorStorage=saved.get('pixel-vfx-studio.easy.v1');localStorage.setItem=()=>{throw Error('quota')};await change('#document-name','storage failure');assert.match($('#save-status').textContent,/자동 저장 불가/);assert.equal(saved.get('pixel-vfx-studio.easy.v1'),priorStorage);
await window.emit('pagehide',{persisted:false});console.log('PASS easy functional DOM + real Worker: initial render, visible size edit, undo, selection without mutation, cancel/reopen, add, event focus after end, stage trigger mapping, replace count/timing, ZIP, transactional invalid import, reset cancel, backup restore, separate legacy storage, storage failure. NOT browser/layout QA.');

process.exit(0);
