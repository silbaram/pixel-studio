// Isolated renderer. Cache only one active set of timelines, with transparent borders removed.
import { createFx,createFrame } from '../../upstream/src/core/fx.js';
import { frameToRGBA } from '../../src/core/runtime.js';
import {actors,crop,placeActor,preview} from './staging.js';
import {index} from './catalog.js';

function remake(id,revised){
  const item=index[id];
  if(!item?.ready)throw Error('아직 새 그림을 준비하고 있습니다.');
  if(revised&&item.revision)return import('../remake-63/'+item.key+'-refined.js');
  return import('../remake-'+item.folder+'/'+item.key+'.js');
}
let active, task=0, job=0, frameBank=[], wanted=false;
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
  const body=a.actor?actors(a,n,a.look):null;
  if(body){
    a.fx.draw(frame,'back');
    placeActor(frame,body,1);
    a.fx.draw(frame,'front');
  }else a.fx.draw(frame);
  const next=preview(a,n,body);
  if(next.w!==frame.w*2 || next.h!==frame.h*2)throw Error('원본 기준 크기와 일치하지 않습니다.');
  const views=[crop(frame),crop(next)];
  // Skip empty light planes in the cache for large screen wipes.
  for(const f of views)if(!f.light.some(v=>v&0xffffff))f.light=null;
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
    if(m.type==='thumb'){
      const {render,halves}=await remake(m.id,m.revised);
      {
        const item=index[m.id];
        const module=await import('../../upstream/src/fx/'+item.source+'.js');
        const a={module,item,render,halves,seed:m.seed};
        const f=item.actor&&module.actorAlpha?.(m.n/30)!==0?preview(a,m.n,actors(a,m.n)):render(m.n,m.seed);
        const rgba=frameToRGBA(f,'composite',null);
        postMessage({type:'thumb',id:m.id,w:f.w,h:f.h,rgba},[rgba.buffer]);
      }
      return;
    }
    if(m.type==='init'){
      job++;wanted=false;task=m.task;
      frameBank=[];active=null;
      const [module,{render,halves}]=await Promise.all([import('../../upstream/src/fx/'+index[m.id].source+'.js'),remake(m.id)]);
      if(task!==m.task)return;
      active={module,render,halves,item:index[m.id],actor:index[m.id].actor&&m.actor,look:m.look,seed:m.seed,length:index[m.id].frames,count:0,next:0};
      postMessage({type:'ready',task,separated:!!halves});
    }else if(m.task===task&&active){
      if(m.type==='frame'||m.type==='capture')sendFrame(m);
      if(m.type==='prepare'){wanted=true;prep(++job);}
      if(m.type==='pause'){wanted=false;job++;}
      if(m.type==='png'){
        const plane=active.halves&&['front','back'].includes(m.plane)?m.plane:'';
        const f=plane?crop(active.halves(m.n,active.seed)[plane]):active.actor?crop(active.render(m.n,active.seed)):get(m.n)[1];
        const rgba=frameToRGBA(inflateFrame(f),m.lit?'composite':'color',null);
        postMessage({type:'png',task,plane,n:m.n,lit:m.lit,x:f.x,y:f.y,w:f.w,h:f.h,rgba},[rgba.buffer]);
      }
    }
  }catch(e){if(m.type==='thumb')postMessage({type:'skip',id:m.id});else if(task===m.task)failed(e);}
};
