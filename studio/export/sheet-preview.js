import {encodeAtlasAnimation} from '../../src/core/png.js';
import {downloadBlob} from './download.js';

// Keep the last successful export so edits in the workspace cannot change its replay.
export function bindSheetPreview(panel) {
  const title=panel.querySelector('summary'), canvas=panel.querySelector('canvas');
  const save=panel.querySelector('button'), status=panel.querySelector('output');
  let sheet, filename, animation, playback=0, bitmap, raf;
  function stop() {
    playback++;
    if (raf!==undefined) cancelAnimationFrame(raf);
    bitmap?.close();
    bitmap=undefined;
    raf=undefined;
  }
  async function play() {
    stop();
    if (!sheet || !panel.open) return;
    const serial=playback;
    try {
      const image=await createImageBitmap(sheet.png);
      if (serial!==playback) {image.close();return;}
      bitmap=image;
      const frames=sheet.metadata.frames;
      const {w,h}=frames[0].frame;
      canvas.width=w;
      canvas.height=h;
      const ctx=canvas.getContext('2d'), start=performance.now();
      const duration=frames.reduce((sum,frame)=>sum+frame.duration,0);
      let previous=-1;
      function draw(now) {
        let t=(now-start)%duration, i=0;
        while (i<frames.length-1 && t>=frames[i].duration) t-=frames[i++].duration;
        if (i!==previous) {
          const {x,y}=frames[i].frame;
          ctx.clearRect(0,0,w,h);
          ctx.drawImage(image,x,y,w,h,0,0,w,h);
          previous=i;
        }
        raf=requestAnimationFrame(draw);
      }
      draw(start);
    } catch(error) {if(serial===playback) status.textContent='재생 실패 · '+error.message;}
  }
  panel.ontoggle=play;
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',()=>{if(panel.open) play();});
  save.onclick=async()=>{
    const snapshot=sheet;
    if (!snapshot || save.disabled) return;
    save.disabled=true;
    status.textContent='움직이는 이미지 생성 중…';
    try {
      const blob=animation??await encodeAtlasAnimation(snapshot);
      if(snapshot!==sheet) return;
      animation=blob;
      downloadBlob(blob,filename+'.apng');
      status.textContent='움직이는 이미지 저장을 시작했습니다.';
    } catch(error) {if(snapshot===sheet) status.textContent='이미지 저장 실패 · '+error.message;}
    finally {if(snapshot===sheet) save.disabled=false;}
  };
  return (next,name)=>{
    stop();
    sheet=next;
    filename=name.replace(/\.zip$/i,'');
    animation=undefined;
    save.disabled=false;
    panel.hidden=false;
    title.textContent='내보낸 시트 재생 · '+filename;
    status.textContent=next.metadata.frames.length+'프레임';
    if(panel.open) play();
  };
}
