// Stream these full-screen loops. Keeping all 360 pairs of color and light
// planes would retain almost 800 MiB, so share just the current pair with exports.
import { createFx,createFrame } from '../../upstream/src/core/fx.js';
import { frameToRGBA } from '../../src/core/runtime.js';

const originals={
  rain:()=>import('../../upstream/src/fx/weather/rain.js'),
  snow:()=>import('../../upstream/src/fx/weather/snow.js'),
  blizzard:()=>import('../../upstream/src/fx/weather/blizzard.js')
};
const remakes={
  rain:()=>import('./rain.js'),
  snow:()=>import('./snow.js'),
  blizzard:()=>import('./blizzard.js')
};

let task,active;
function pair(n){
  const a=active;
  if(a.last===n)return a.frames;
  const {origin:[x,y],size:[w,h]}=a.module.meta;
  if(!a.fx||n<a.cursor){
    a.fx=createFx(a.module,{x,y,seed:a.seed,...(a.rain?{density:a.density}:{})});
    a.cursor=0;
  }
  while(a.cursor<n){a.fx.update(1/30);a.cursor++;}
  const original=createFrame(w,h);
  a.fx.draw(original);
  const review=a.rain?a.render(n,a.seed,a.density):a.render(n,a.seed);
  if(review.w!==w*2||review.h!==h*2)throw Error('확정판 크기가 원본의 두 배와 일치하지 않습니다.');
  a.last=n;
  a.frames=[original,review];
  return a.frames;
}
function pixels(f,lit,bg){
  return {x:0,y:0,w:f.w,h:f.h,rgba:frameToRGBA(f,lit?'composite':'color',bg)};
}

self.onmessage=async({data:m})=>{
  try{
    if(m.type==='thumb'){
      const {render}=await remakes[m.id]();
      const view=pixels(render(m.n,m.seed),true,null);
      postMessage({type:'thumb',id:m.id,...view},[view.rgba.buffer]);
    }else if(m.type==='init'){
      task=m.task;active=null;
      const [module,{render}]=await Promise.all([originals[m.id](),remakes[m.id]()]);
      if(task!==m.task)return;
      const density=[0.5,1,1.5].includes(m.density)?m.density:1;
      active={module,render,seed:m.seed,rain:m.id==='rain',density,cursor:0,last:-1};
      postMessage({type:'ready',task});
    }else if(active&&m.task===task){
      if(m.type==='frame'||m.type==='capture'){
        const sides=pair(m.n).map(f=>pixels(f,m.lit,m.bg));
        postMessage({type:m.type,task,n:m.n,bg:m.bg,lit:m.lit,rev:m.rev,sides},sides.map(s=>s.rgba.buffer));
      }else if(m.type==='png'){
        const view=pixels(pair(m.n)[1],m.lit,null);
        postMessage({type:'png',task,n:m.n,lit:m.lit,...view},[view.rgba.buffer]);
      }
    }
  }catch(e){
    if(m.type==='thumb')postMessage({type:'skip',id:m.id});
    else if(task===m.task)postMessage({type:'error',task,error:e.message||String(e)});
  }
};
