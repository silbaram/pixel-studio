import {composite} from '../../upstream/src/core/fx.js';
import {sourceId,original} from './original.js';
import {sequence} from '../style-scenes/sequence.js';
import {renderStudy} from '../style-scenes/render.js';
import {width,height,x0,y0,contact,candidate} from './bolt.js';

export {sourceId,original};

export function earlier(seed){
  const clip=sequence('lightning','normal',seed);
  return n=>{
    const state=clip.states[n-contact+clip.contact];
    return state?renderStudy(state,'detail'):null;
  };
}

export function player(id,seed){
  if(id==='previous')return earlier(seed);
  if(id==='candidate'||id==='steady')return n=>candidate(seed,n,{steady:id==='steady'});
  return original(id,seed);
}

// Composite at the original resolution before fitting the result into the
// comparison tile. An additive halo must use the chosen background color.
export function screen(canvas,{size,legacySmoothing=false}={}){
  canvas.width=size?.w??size??width;
  canvas.height=size?.h??size??height;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=legacySmoothing;
  const buffer=document.createElement('canvas'),off=buffer.getContext('2d');
  let pixels;
  return (frame,{bright=false,unlit=false,mono=false,fit=false,neutral=false}={})=>{
    // Keep letterboxing indistinguishable from monochrome frame backgrounds.
    ctx.fillStyle=mono||neutral?(bright?'#dcdcdc':'#161616'):(bright?'#d8dce3':'#101722');
    ctx.fillRect(0,0,canvas.width,canvas.height);
    if(!frame)return;
    const {w,h}=frame;
    if(!pixels||w!==buffer.width||h!==buffer.height){
      buffer.width=w;buffer.height=h;
      pixels=off.createImageData(w,h);
    }
    const bg=neutral?(bright?0xdcdcdc:0x161616):(bright?0xe3dcd8:0x221710);
    const rgba=composite(frame,pixels.data,bg,unlit?0:1);
    if(mono)for(let j=0;j<rgba.length;j+=4){
      const v=Math.round(.2126*rgba[j]+.7152*rgba[j+1]+.0722*rgba[j+2]);
      rgba[j]=rgba[j+1]=rgba[j+2]=v;
    }
    if(size){
      if(w>canvas.width||h>canvas.height)throw RangeError('Frame exceeds native comparison area');
      ctx.putImageData(pixels,Math.floor((canvas.width-w)/2),Math.floor((canvas.height-h)/2));
    }else if(w===width&&h===height)ctx.putImageData(pixels,0,0);
    else{
      off.putImageData(pixels,0,0);
      const scale=fit?Math.min(1,width/w,height/h):.5;
      const dx=fit?(width-w*scale)/2:x0+frame.ox*scale;
      const dy=fit?(height-h*scale)/2:y0+frame.oy*scale;
      ctx.drawImage(buffer,Math.round(dx),Math.round(dy),Math.round(w*scale),Math.round(h*scale));
    }
  };
}

export function download(text,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
