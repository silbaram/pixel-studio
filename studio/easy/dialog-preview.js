import {createRenderClient} from '../../src/core/worker-client.js';
import {previewEndTime} from './easy-model.js';

export function displayFrame(canvas,result){
  canvas.width=result.width;
  canvas.height=result.height;
  canvas.getContext('2d').putImageData(new ImageData(result.rgba,result.width,result.height),0,0);
}

// Render the same compiled event stream as the stage, with its own clock and worker.
export function createDialogPreview(prefix,onError){
  const get=key=>document.querySelector('#'+prefix+'-'+key);
  const canvas=get('canvas'),source=document.createElement('canvas');
  const clock=get('clock'),seek=get('seek'),toggle=get('play');
  let view=null,client=null,version=0,pending=false,dirty=false,last=0,playing=false,time=0,fit=false;
  function play(on){
    playing=on;last=0;
    toggle.textContent=playing?'Ⅱ 일시정지':'▶ 재생';
  }
  function displayTime(){
    seek.value=time;
    clock.textContent=time.toFixed(2)+'초';
  }
  function jump(t){
    time=Math.max(0,Math.min(Number(seek.max),t));
    play(false);dirty=true;version++;displayTime();
  }
  function reset(){
    view=null;version++;dirty=false;
    seek.disabled=toggle.disabled=true;clock.textContent='–';
    canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
  }
  function load(doc,compiled,at=time){
    version++;last=0;fit=false;dirty=true;
    view={...compiled,area:doc.scene?.type==='area'};
    seek.max=previewEndTime(doc,compiled.scenario);
    time=Math.min(at,Number(seek.max));displayTime();
    seek.disabled=toggle.disabled=false;
  }
  function close(){
    reset();play(false);
    client?.dispose();client=null;
  }
  toggle.onclick=()=>play(!playing);
  seek.oninput=()=>jump(Number(seek.value));

  function draw(result,{scenario,area}){
    displayFrame(source,result);
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    const origin=scenario.events[0].event;
    const target=scenario.events.filter(e=>e.event.type==='move').at(-1)?.event??origin;
    const factor=area?1.45:1;
    const w=canvas.width*factor,h=canvas.height*factor;
    const x=(origin.x+target.x-w)/2,y=origin.y-h/2;
    const b=result.stats.bounds;
    if(b&&(b.x<x||b.y<y||b.x+b.width>x+w||b.y+b.height>y+h))fit=true;
    if(fit){
      const scale=Math.min(canvas.width/source.width,canvas.height/source.height);
      const sw=Math.round(source.width*scale),sh=Math.round(source.height*scale);
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(source,Math.floor((canvas.width-sw)/2),Math.floor((canvas.height-sh)/2),sw,sh);
    }else ctx.drawImage(source,x,y,w,h,0,0,canvas.width,canvas.height);
  }
  async function render(now){
    if(!view||pending||(!dirty&&!playing)||!canvas.offsetWidth)return;
    if(playing&&last&&!dirty&&now-last<33)return;
    if(playing&&last)time=(time+Math.min(.15,(now-last)/1000))%Number(seek.max);
    last=now;displayTime();dirty=false;
    const {recipe,scenario}=view;
    const epoch=version;
    pending=true;
    try{
      client??=createRenderClient();
      const result=await client.renderScenario(recipe,scenario.id,time,{...recipe.preview,background:'#101722'});
      if(version===epoch)draw(result,view);
    }catch(error){
      if(version===epoch){play(false);onError(error);}
    }finally{pending=false;}
  }
  return {load,close,reset,jump,render,start:()=>play(!matchMedia('(prefers-reduced-motion: reduce)').matches)};
}
