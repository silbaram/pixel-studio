// Tools of geyser-refined.js and dark-refined.js: vapour that is all threads and gaps, gathered from many
// breaths before any of it is put down, so that it never stacks up into a grey patch; and the edge of a cloud
// that grows thin.
import {grain} from '../remake-1/relief-forge.js';
import {over} from '../remake-2/quiet-ink.js';

// Adds one breath to `field`: upright threads that wander, strongest in its middle; `worn` from 0 to 1 undoes it,
// and so does the open air near the top of the picture.
export function breathe(field,w,h,x,y,rx,ry,strong,u,v,worn){
  for(let j=Math.max(0,Math.floor(y-ry));j<=Math.min(h-1,y+ry);j++)for(let i=Math.max(0,Math.floor(x-rx));i<=Math.min(w-1,x+rx);i++){
    const p=(i+.5-x)/rx,q=(j+.5-y)/ry,near=1-p*p-q*q;
    if(near<=0)continue;
    const bend=grain((i-x)*.8+u,(j-y)*1.1+v)-.5,g=grain((i-x)*1.5+u+bend*58,(j-y)*.75+v*1.7),thread=1-Math.abs(g*2-1);
    const much=strong*Math.min(1,near*1.25)*(.13+.98*thread**4.2)-worn*(.95-.35*thread)-Math.max(0,(46-j)/40);
    if(much<=0)continue;
    const k=j*w+i;field[k]=Math.max(field[k],much)+.12*Math.min(field[k],much);
  }
}
// Puts it down in four thin steps, from a hardly seen blue to white threads.
export function settle(f,field,[body,pale,white]){
  for(let i=0;i<field.length;i++){const v=field[i];if(v>.1)over(f.color,i,v>.74?white:v>.5?pale:body,v>.74?.62:v>.5?.4:v>.27?.24:.11);}
}
// How much of the neighbourhood of every cell belongs to a cloud, 0 to 1: low at its edges and in its loose ends.
export function crowd(is,w,h,r){
  const sum=new Int32Array((w+1)*(h+1)),out=new Float32Array(w*h),all=(2*r+1)**2;
  for(let y=0;y<h;y++)for(let x=0,row=0;x<w;x++){row+=is[y*w+x]?1:0;sum[(y+1)*(w+1)+x+1]=sum[y*(w+1)+x+1]+row;}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(is[y*w+x]){
    const l=Math.max(0,x-r),t=Math.max(0,y-r),e=Math.min(w,x+r+1),b=Math.min(h,y+r+1);
    out[y*w+x]=(sum[b*(w+1)+e]-sum[t*(w+1)+e]-sum[b*(w+1)+l]+sum[t*(w+1)+l])/all;
  }
  return out;
}
