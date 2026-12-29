// Draws what the assembly window shows, one picture at a time: an assembly or one of its modules, a module on the stage it comes from,
// or the sample of a material. A newer wish goes first. The pictures have the density of the scene.
import {BOARD,halvesOf,prepare,sampleOf,wholeOf} from '../../src/effects/assembly/generated/kit.js';
import {studioPlanes} from '../../src/effects/assembly/model.js';
import {frameToRGBA} from '../../src/core/runtime.js';
import {encodeAtlasPng} from '../../src/core/png.js';

let run=0,source=null,background=null,want=[],busy=false,sent=[],seen=0;
const turn=new MessageChannel();
turn.port1.onmessage=()=>{busy=false;next();};
const failed=(error,at)=>postMessage({type:'error',run:at,error:error?.message||String(error)});

/** job: {kind:'assembly',document,only} | {kind:'material',material,seed,size,tint} */
function open(job){
  if(job.kind==='material')return {w:BOARD.W/2,h:BOARD.H/2,frames:BOARD.frames,draw:n=>sampleOf(job.material,n,job)};
  const plan=prepare(job.document,{only:job.only??null});
  return {w:plan.stage.W/2,h:plan.stage.H/2,frames:plan.frames,draw:n=>halvesOf(plan,n)};
}
const planes=(s,n)=>studioPlanes(wholeOf(s.draw(n)));
// Only the part with something on it is coloured and sent.
function cut(f){
  let a=f.w,b=-1,c=f.h,d=-1;
  for(let y=0,i=0;y<f.h;y++)for(let x=0;x<f.w;x++,i++)if(f.color[i]|f.light[i]){if(x<a)a=x;if(x>b)b=x;if(y<c)c=y;d=y;}
  if(b<0)return {x:0,y:0,w:1,h:1,color:new Uint32Array(1),light:new Uint32Array(1)};
  const w=b-a+1,h=d-c+1,o={x:a,y:c,w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)};
  for(let y=0;y<h;y++)for(const p of ['color','light'])o[p].set(f[p].subarray((y+c)*f.w+a,(y+c)*f.w+a+w),y*w);
  return o;
}
function next(){
  if(busy||!source||!want.length)return;
  busy=true;const n=want.shift(),at=run,start=performance.now();
  try{
    const f=cut(planes(source,n)),rgba=frameToRGBA(f,'composite',background);
    postMessage({type:'picture',run:at,n,x:f.x,y:f.y,w:f.w,h:f.h,rgba,took:performance.now()-start},[rgba.buffer]);sent.push(n);
  }catch(error){want=[];failed(error,at);}
  turn.port2.postMessage(0);
}
self.onmessage=async({data:m})=>{
  if(m.type==='want'){if(m.run===run){sent.splice(0,m.got-seen);seen=m.got;want=m.list.filter(n=>!sent.includes(n));next();}return;}
  if(m.type==='open'){
    run=m.run;source=null;want=[];sent=[];seen=0;
    try{source=open(m.job);background=m.background;postMessage({type:'ready',run,w:source.w,h:source.h,frames:source.frames});}
    catch(error){failed(error,m.run);}
    return;
  }
  // One picture for a file: nothing behind it, the whole field, so that several of them lie on each other.
  if(m.type==='png'){
    try{const f=planes(open(m.job),m.n);postMessage({type:'png',id:m.id,blob:await encodeAtlasPng({width:f.w,height:f.h,rgba:frameToRGBA(f)}),w:f.w,h:f.h});}
    catch(error){postMessage({type:'png',id:m.id,error:error?.message||String(error)});}
  }
};
