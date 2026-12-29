// Stream these full-screen loops. Keeping all 360 pairs of color and light
// planes would retain almost 800 MiB, so share just the current pair with exports.
import { createFx,createFrame } from '../../upstream/src/core/fx.js';
import { frameToRGBA } from '../../src/core/runtime.js';

const originals={
  leaves:()=>import('../../upstream/src/fx/weather/falling-leaves.js'),
  blossom:()=>import('../../upstream/src/fx/weather/cherry-blossoms.js'),
  fireflies:()=>import('../../upstream/src/fx/weather/fireflies.js')
};
const remakes={
  leaves:()=>import('./leaves.js'),
  blossom:()=>import('./blossom.js'),
  fireflies:()=>import('./fireflies.js')
};

const refined=()=>import('./blossom-refined.js');
let task,active;
function originalFrame(a,n){
  const {origin:[x,y],size:[w,h]}=a.module.meta;
  if(!a.fx||n<a.cursor){
    a.fx=createFx(a.module,{x,y,seed:a.seed});
    a.cursor=0;
  }
  while(a.cursor<n){a.fx.update(1/30);a.cursor++;}
  const original=createFrame(w,h);
  a.fx.draw(original);
  return original;
}
function pair(n){
  const a=active;
  if(a.last===n)return a.frames;
  a.frames=[...a.mode].map(k=>{
    if(k==='0')return originalFrame(a,n);
    const f=(k==='1'?a.render:a.wind)(n,a.seed);
    if(f.w!==640||f.h!==360)throw Error('자연 효과 크기가 640 × 360과 일치하지 않습니다.');
    return f;
  });
  a.last=n;
  return a.frames;
}
function pixels(f,lit,bg){
  return {x:0,y:0,w:f.w,h:f.h,rgba:frameToRGBA(f,lit?'composite':'color',bg)};
}

self.onmessage=async({data:m})=>{
  try{
    if(m.type==='thumb'){
      const {render}=await (m.id==='blossom'?refined:remakes[m.id])();
      const view=pixels(render(m.n,m.seed),true,null);
      postMessage({type:'thumb',id:m.id,...view},[view.rgba.buffer]);
    }else if(m.type==='init'){
      task=m.task;active=null;
      const mode=m.id==='blossom'?(['01','02','012','12'].includes(m.pair)?m.pair:'02'):'01';
      const [module,first,last]=await Promise.all([
        mode.includes('0')?originals[m.id]():null,
        mode.includes('1')?remakes[m.id]():null,
        mode.includes('2')?refined():null
      ]);
      if(task!==m.task)return;
      active={module,mode,render:first?.render,wind:last?.render,seed:m.seed,cursor:0,last:-1};
      postMessage({type:'ready',task});
    }else if(active&&m.task===task){
      if(m.type==='frame'||m.type==='capture'){
        const sides=pair(m.n).map(f=>pixels(f,m.lit,m.bg));
        postMessage({type:m.type,task,n:m.n,bg:m.bg,lit:m.lit,rev:m.rev,sides},sides.map(s=>s.rgba.buffer));
      }else if(m.type==='png'){
        const view=pixels(pair(m.n).at(-1),m.lit,null);
        postMessage({type:'png',task,n:m.n,lit:m.lit,...view},[view.rgba.buffer]);
      }
    }
  }catch(e){
    if(m.type==='thumb')postMessage({type:'skip',id:m.id});
    else if(task===m.task)postMessage({type:'error',task,error:e.message||String(e)});
  }
};
