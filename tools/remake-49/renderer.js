// Isolated renderer. Cache only one active set of timelines, with transparent borders removed.
import { createFx,createFrame } from '../../upstream/src/core/fx.js';
import { frameToRGBA } from '../../src/core/runtime.js';
import { stockActor } from '../../upstream/src/core/actor.js';
import { over } from '../remake-2/quiet-ink.js';
const originals={
  frozen:()=>import('../../upstream/src/fx/status/frozen.js'),
  arrival:()=>import('../../upstream/src/fx/arcane/blink-in.js'),
  departure:()=>import('../../upstream/src/fx/arcane/blink-out.js')
};
const remakes={
  frozen:()=>import('./frozen.js'),
  arrival:()=>import('./arrival.js'),
  departure:()=>import('./departure.js')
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
// A static reference in the preview only. Preserve each effect’s native layer order.
function placeActor(frame,origin,scale){
  const body=stockActor(2),x=(origin[0]+body.x)*scale,y=(origin[1]+body.y)*scale;
  for(let j=0;j<body.h*scale;j++)for(let i=0;i<body.w*scale;i++){
    const c=body.pixels[Math.floor(j/scale)*body.w+Math.floor(i/scale)];
    if(c)frame.color[(y+j)*frame.w+x+i]=c;
  }
}
function preview(a,n){
  // The blink pair uses the original actor timing. Frost overlays a standing actor throughout.
  if(!a.actor||(!a.module.meta.loop&&a.module.actorAlpha(n/30)===0))return a.render(n,a.seed);
  const {back,front}=a.halves?a.halves(n,a.seed):{front:a.render(n,a.seed)};
  const layer=back??createFrame(front.w,front.h);
  placeActor(layer,a.module.meta.origin,2);
  for(let i=0;i<front.color.length;i++){
    const c=front.color[i];
    if(c)over(layer.color,i,(c|0xff000000)>>>0,(c>>>24)/255);
  }
  layer.light=front.light;
  return layer;
}
function get(n) {
  if(frameBank[n])return frameBank[n];
  const a=active;
  if(!a.fx || n<a.cursor){
    const [x,y]=a.module.meta.origin;
    a.fx=createFx(a.module,{x,y,seed:a.seed});
    a.cursor=0;
  }
  while(a.cursor<n){a.fx.update(1/30);a.cursor++;}
  const frame=createFrame(...a.module.meta.size);
  if(a.actor){
    a.fx.draw(frame,'back');
    // Frost draws the chilled body itself. Blink effects control when the actor is present.
    if(a.module.actorAlpha?.(a.fx.t)!==0)placeActor(frame,a.module.meta.origin,1);
    a.fx.draw(frame,'front');
  }else a.fx.draw(frame);
  const next=preview(a,n);
  if(next.w!==frame.w*2 || next.h!==frame.h*2)throw Error('원본 기준 크기와 일치하지 않습니다.');
  const views=[crop(frame),crop(next)];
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
      const {render}=await remakes[m.id]();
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
      const [module,{render,halves}]=await Promise.all([originals[m.id](),remakes[m.id]()]);
      if(task!==m.task)return;
      active={module,render,halves,actor:m.actor,seed:m.seed,length:Math.round(module.meta.duration*30),count:0,next:0};
      postMessage({type:'ready',task,separated:!!halves});
    }else if(m.task===task&&active){
      if(m.type==='frame'||m.type==='capture')sendFrame(m);
      if(m.type==='prepare'){wanted=true;prep(++job);}
      if(m.type==='pause'){wanted=false;job++;}
      if(m.type==='png'){
        const plane=active.halves&&['front','back'].includes(m.plane)?m.plane:'';
        const f=plane?crop(active.halves(m.n,active.seed)[plane]):active.actor?crop(active.render(m.n,active.seed)):get(m.n)[1];
        const rgba=frameToRGBA(f,m.lit?'composite':'color',null);
        postMessage({type:'png',task,plane,n:m.n,lit:m.lit,x:f.x,y:f.y,w:f.w,h:f.h,rgba},[rgba.buffer]);
      }
    }
  }catch(e){if(m.type==='thumb')postMessage({type:'skip',id:m.id});else if(task===m.task)failed(e);}
};
