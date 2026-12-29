// Isolated renderer. Cache only one active set of timelines, with transparent borders removed.
import { createFx,createFrame } from '../../upstream/src/core/fx.js';
import { frameToRGBA } from '../../src/core/runtime.js';
const originals={
  blunt:()=>import('../../upstream/src/fx/impacts/blunt-hit.js'),
  whip:()=>import('../../upstream/src/fx/melee/whip-crack.js'),
  quest:()=>import('../../upstream/src/fx/ui/quest-complete.js'),
  alert:()=>import('../../upstream/src/fx/ui/exclamation.js'),
  confused:()=>import('../../upstream/src/fx/status/confused.js'),
  sleep:()=>import('../../upstream/src/fx/status/sleep.js')
};
const remakes={
  blunt:()=>import('../remake-28/blunt.js'),
  whip:()=>import('../remake-34/whip.js'),
  quest:()=>import('../remake-36/quest.js'),
  alert:()=>import('../remake-37/alert.js'),
  confused:()=>import('../remake-38/confused.js'),
  sleep:()=>import('../remake-38/sleep.js')
};
const revisions={
  blunt:()=>import('./blunt-refined.js'),
  whip:()=>import('./whip-refined.js'),
  quest:()=>import('./quest-refined.js'),
  alert:()=>import('./alert-refined.js'),
  confused:()=>import('./confused-refined.js'),
  sleep:()=>import('./sleep-refined.js')
};
let active, task=0, job=0, frameBank=[], wanted=false;
function crop(f){
  let x0=f.w,y0=f.h,x1=-1,y1=-1;
  for(let y=0,k=0;y<f.h;y++)for(let x=0;x<f.w;x++,k++) {
    if(!(f.color[k]>>>24||f.light[k]&0xffffff))continue;
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
  }
  if(x1<0)return {x:0,y:0,w:1,h:1,color:new Uint32Array(1),light:new Uint32Array(1)};
  const w=x1-x0+1,h=y1-y0+1;
  const color=new Uint32Array(w*h),light=new Uint32Array(w*h);
  for(let y=0;y<h;y++){
    const k=(y+y0)*f.w+x0;
    color.set(f.color.subarray(k,k+w),y*w);light.set(f.light.subarray(k,k+w),y*w);
  }
  return {w,h,x:x0,y:y0,color,light};
}
function original(a,n) {
  if(!a.fx || n<a.cursor){
    const [x,y]=a.module.meta.origin;
    a.fx=createFx(a.module,{x,y,seed:a.seed,...(a.whipLength?{length:a.whipLength}:{})});
    a.cursor=0;
  }
  while(a.cursor<n){a.fx.update(1/30);a.cursor++;}
  const frame=createFrame(...a.module.meta.size);
  a.fx.draw(frame);
  return frame;
}
function get(n) {
  if(frameBank[n])return frameBank[n];
  const a=active;
  const extra=a.whipLength&&a.refined?32:0;
  const frame=a.left?a.left(n,a.seed,a.whipLength):original(a,n);
  const next=a.render(n,a.seed,a.whipLength);
  const scale=a.left?1:2;
  if(next.w!==frame.w*scale+extra || next.h!==frame.h*scale)throw Error('원본 기준 크기와 일치하지 않습니다.');
  const views=[crop(frame)];
  if(a.middle){
    const first=a.middle(n,a.seed,a.whipLength);
    if(first.w+extra!==next.w||first.h!==next.h)throw Error('두 검토판의 크기가 일치하지 않습니다.');
    views.push(crop(first));
  }
  views.push(crop(next));
  frameBank[n]=views;
  a.count++;
  return views;
}
function sendFrame(msg) {
  const sides=get(msg.n).map(f=>({
    x:f.x,y:f.y,w:f.w,h:f.h,rgba:frameToRGBA(f,msg.lit?'composite':'color',msg.bg)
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
    if(m.type==='thumb'){
      const {render}=await ((revisions[m.id]??remakes[m.id])());
      {
        const f=render(m.n,m.seed);
        const rgba=frameToRGBA(f,'composite',null);
        postMessage({type:'thumb',id:m.id,w:f.w,h:f.h,rgba},[rgba.buffer]);
      }
      return;
    }
    if(m.type==='init'){
      job++;wanted=false;task=m.task;
      frameBank=[];active=null;
      const pair=Object.hasOwn(revisions,m.id)&&['012','12','02'].includes(m.pair)?m.pair:'01';
      const [module,first,refined]=await Promise.all([
        originals[m.id](),remakes[m.id](),
        pair.endsWith('2')?revisions[m.id]():null
      ]);
      const left=pair==='12'?first.render:null;
      const render=(refined??first).render;
      if(task!==m.task)return;
      const whipLength=m.id==='whip'?([38,76,114].includes(m.whipLength)?m.whipLength:76):undefined;
      active={module,left,whipLength,refined:!!refined,middle:pair==='012'?first.render:null,render,seed:m.seed,length:Math.ceil(module.meta.duration*30-1e-9),count:0,next:0};
      postMessage({type:'ready',task});
    }else if(m.task===task&&active){
      if(m.type==='frame'||m.type==='capture')sendFrame(m);
      if(m.type==='prepare'){wanted=true;prep(++job);}
      if(m.type==='pause'){wanted=false;job++;}
      if(m.type==='png'){
        const f=get(m.n).at(-1),rgba=frameToRGBA(f,m.lit?'composite':'color',null);
        postMessage({type:'png',task,n:m.n,lit:m.lit,x:f.x,y:f.y,w:f.w,h:f.h,rgba},[rgba.buffer]);
      }
    }
  }catch(e){if(m.type==='thumb')postMessage({type:'skip',id:m.id});else if(task===m.task)failed(e);}
};
