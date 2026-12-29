// Isolated renderer. Cache only one active set of timelines, with transparent borders removed.
import { createFx,createFrame } from '../../upstream/src/core/fx.js';
import { frameToRGBA } from '../../src/core/runtime.js';
import {actors,crop,placeActor,preview} from '../remaining-review/staging.js';

// Which list of studies the page shows. ../remake-67 and ../remake-69 use this worker for their own.
const list=import(new URLSearchParams(self.location.search).get('list')??'./catalog.js').then(m=>m.study);
// 0 is the original, 1 the confirmed drawing, 2 the one without the scene on the left, 3 the first style A draft, 4 the revised one,
// 5 the confirmed one in new tones.
const drawing=(item,version)=>import(version===5?'../'+item.toned:version===4?'../'+item.revised:version===3?'./'+item.draft:version===2?'./'+item.cleared:'../'+item.base);
let active, task=0, job=0, frameBank=[], wanted=false;
function original(a,n,body){
  if(!a.fx||n<a.cursor){
    const [x,y]=a.module.meta.origin;
    a.fx=createFx(a.module,{x,y,seed:a.seed});
    a.cursor=0;
  }
  while(a.cursor<n){a.fx.update(1/30);a.cursor++;}
  const frame=createFrame(...a.module.meta.size);
  if(body){
    a.fx.draw(frame,'back');
    placeActor(frame,body,1);
    a.fx.draw(frame,'front');
  }else a.fx.draw(frame);
  return frame;
}
function get(n) {
  if(frameBank[n])return frameBank[n];
  const a=active,[w,h]=a.module.meta.size,looks=a.actor?new Set(a.looks):[],bodies=Object.fromEntries([...looks].map(k=>[k,actors(a,n,k)]));
  const views=a.drawings.map((d,i)=>{
    const body=bodies[a.looks[i]]??null,f=d?preview({...d,seed:a.seed},n,body):original(a,n,body),k=d?2:1;
    if(f.w!==w*k||f.h!==h*k)throw Error('원본 기준 크기와 일치하지 않습니다.');
    const view=crop(f);
    // Skip empty light planes in the cache for large screen wipes.
    if(!view.light.some(v=>v&0xffffff))view.light=null;
    return view;
  });
  frameBank[n]=views;
  a.count++;
  return views;
}
const inflateFrame=f=>f.light?f:{...f,light:new Uint32Array(f.w*f.h)};
function sendFrame(msg) {
  const sides=get(msg.n).map(f=>({
    x:f.x,y:f.y,w:f.w,h:f.h,rgba:frameToRGBA(inflateFrame(f),msg.lit?'composite':'color',msg.bg)
  }));
  postMessage({type:msg.type,task,n:msg.n,bg:msg.bg,lit:msg.lit,rev:msg.rev,sides},sides.map(s=>s.rgba.buffer));
}
const failed=e=>postMessage({type:'error',task,error:e.message||String(e)});
// Yield between frames so a seek, pause or tab change always takes priority.
function prep(token){
  if(token!==job||!wanted||!active)return;
  try{
    const a=active;
    while(frameBank[a.next])a.next++;
    if(a.next<a.length)get(a.next++);
    postMessage({type:'progress',task,count:a.count,total:a.length});
    if(a.count<a.length)setTimeout(()=>prep(token),4);
  }catch(e){failed(e);}
}
self.onmessage=async({data:m})=>{
  try{
    const study=await list;
    if(m.type==='thumb'){
      const item=study[m.id],{render,halves}=await drawing(item,item.latest),module=await import('../../upstream/src/fx/'+item.source+'.js');
      const a={module,item,render,halves,seed:m.seed},f=preview(a,m.n,item.actor?actors(a,m.n,m.look):null);
      const rgba=frameToRGBA(f,'composite',null);
      postMessage({type:'thumb',id:m.id,w:f.w,h:f.h,rgba},[rgba.buffer]);
      return;
    }
    if(m.type==='init'){
      job++;wanted=false;task=m.task;
      frameBank=[];active=null;
      const item=study[m.id],versions=[...m.pair].map(Number);
      const [module,...drawings]=await Promise.all([import('../../upstream/src/fx/'+item.source+'.js'),...versions.map(v=>v?drawing(item,v):null)]);
      if(task!==m.task)return;
      // One drawing twice is a comparison of the two figures.
      const looks=versions.map((v,i)=>versions.length===2&&versions[0]===versions[1]?['old','new'][i]:m.look);
      active={module,drawings,item,looks,actor:item.actor&&m.actor,seed:m.seed,length:item.frames,count:0,next:0};
      postMessage({type:'ready',task,separated:!!drawings.at(-1).halves});
    }else if(m.task===task&&active){
      if(m.type==='frame'||m.type==='capture')sendFrame(m);
      if(m.type==='prepare'){wanted=true;prep(++job);}
      if(m.type==='pause'){wanted=false;job++;}
      if(m.type==='png'){
        const last=active.drawings.at(-1),plane=last.halves&&['front','back'].includes(m.plane)?m.plane:'';
        const f=crop(plane?last.halves(m.n,active.seed)[plane]:last.render(m.n,active.seed));
        const rgba=frameToRGBA(inflateFrame(f),m.lit?'composite':'color',null);
        postMessage({type:'png',task,plane,n:m.n,lit:m.lit,x:f.x,y:f.y,w:f.w,h:f.h,rgba},[rgba.buffer]);
      }
    }
  }catch(e){if(m.type==='thumb')postMessage({type:'skip',id:m.id});else if(task===m.task)failed(e);}
};
