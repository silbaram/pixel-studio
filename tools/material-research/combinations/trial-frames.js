import {composite} from '../../../upstream/src/core/fx.js';
import {standalone} from './forms.js';
import {render} from './render.js';
import {changedFrame} from './contrasts.js';
import {display} from './trial-plan.js';

const {w,h}=display;
const stride=w*h*4;

// Hash exactly the native, composited pixels we put on the canvas. No zoom,
// smoothing, light plane, card label or hidden trail owner in the stimulus.
export async function prepare(clip,mode='mono'){
  const {shape,material,version,seed,frames}=clip;
  const pixels=new Uint8ClampedArray(stride*frames);
  const frame=n=>pixels.subarray(n*stride,(n+1)*stride);
  for(let n=0;n<frames;n++){
    const part=standalone(shape,material,seed,n);
    const f=version==='base'?render(part):changedFrame(part,material,version);
    const data=frame(n);
    composite(f,data,0x161616,mode==='light'?1:0);
    if(mode==='mono')for(let i=0;i<stride;i+=4){
      const v=Math.round(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2]);
      data[i]=data[i+1]=data[i+2]=v;
    }
  }
  const digest=await crypto.subtle.digest('SHA-256',pixels);
  const id=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  return {id,frame};
}
