import {createRenderClient} from '../../src/core/worker-client.js';
import {displayFrame} from './dialog-preview.js';

// Plays one effect or material alone, with the drawing the Studio itself uses, in a worker of its own. It has the same controls and
// the same calls as the preview of extracted parts, so that one window shows either.
// Between one selection and the first picture of the next there is none: an old picture under a new name would be a wrong one.
export function createCuePreview(ui,label){
  let client=null,project=null,frames=0,at=0,wanted=-1,epoch=0,animation,began=0,waiting=true;
  const FPS=30;
  function blank(){
    const canvas=ui('preview');
    epoch++;wanted=-1;waiting=true;
    canvas.width=canvas.height=1;delete canvas.dataset.frame;canvas.hidden=true;
    ui('empty').hidden=false;ui('empty').textContent='미리보기를 그리는 중입니다.';
    ui('position').value='–';
  }
  const tell=()=>{if(!waiting)ui('position').value=(at/FPS).toFixed(2)+'초';};
  function pause(){
    cancelAnimationFrame(animation);animation=undefined;
    ui('play').textContent='▶';ui('play').setAttribute('aria-label',label+' 재생');
  }
  async function draw(){
    if(wanted>=0||!project)return;
    const mine=epoch;
    wanted=at;
    try{
      client??=createRenderClient({timeoutMs:12000});
      const result=await client.render(project,(wanted+.5)/FPS,{pass:'composite',background:'#101722'});
      if(mine!==epoch)return;
      displayFrame(ui('preview'),result);
      if(waiting){waiting=false;ui('preview').hidden=false;ui('empty').hidden=true;tell();}
      // A slow drawing holds the clock back until its first picture is there.
      if(!began)began=performance.now();
      ui('preview').dataset.frame=wanted;
    }catch(error){
      if(mine===epoch){pause();if(waiting)ui('empty').textContent='미리보기 없음';ui('error').textContent='미리보기를 그리지 못했습니다. '+error.message;}
    }finally{
      if(mine===epoch){const again=wanted!==at;wanted=-1;if(again)draw();}
    }
  }
  function show(frame){
    at=frame;
    ui('time').value=at;tell();
    draw();
  }
  function play(){
    if(animation!==undefined){pause();return;}
    ui('play').textContent='Ⅱ';ui('play').setAttribute('aria-label',label+' 정지');
    began=0;show(0);
    const tick=now=>{
      animation=requestAnimationFrame(tick);
      if(!began)return;
      const frame=Math.floor((now-began)*FPS/1000)%frames;
      if(frame>=0&&frame!==at)show(frame);
    };
    animation=requestAnimationFrame(tick);
  }
  function preview(next,time){
    pause();blank();
    project=next;frames=Math.max(1,Math.round(next.duration*FPS));
    ui('playback').hidden=false;ui('error').textContent='';
    ui('preview').parentElement.classList.remove('light-bg');
    ui('time').max=frames-1;
    bind();
    show(Math.min(frames-1,Math.floor(time*FPS)));
  }
  // The other player shares the buttons. Whoever shows something has them.
  function bind(){
    ui('play').onclick=play;
    ui('time').oninput=()=>{pause();show(+ui('time').value);};
  }
  return {preview,play,pause,stop(){pause();blank();project=null;client?.dispose();client=null;}};
}
