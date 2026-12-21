// Same rings as dummy(), excluding its stand.
import {composite} from '../upstream/src/core/fx.js';

const disk=[];
for(let y=-13;y<=13;y++)for(let x=-13;x<=13;x++){
  const r=x*x+y*y;
  if(r<=169)disk.push({x,y,color:r<=4?0x353f86:r<=25?0x97cff1:r<=64?0x4558ad:r<=121?0x97cff1:0x3a3444});
}
export const tone=(c)=>.2126*(c&255)+.7152*(c>>>8&255)+.0722*(c>>>16&255);
const pairs=[];
for(const a of disk)for(const b of disk){
  if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1&&tone(a.color)>tone(b.color))
    pairs.push([a,b,tone(a.color)-tone(b.color)]);
}
export function inspect(f,target){
  const pixels=new Uint8ClampedArray(f.w*f.h*4);
  composite(f,pixels,0,1);
  const lit=new Uint32Array(pixels.buffer);
  let energy=0;
  for(const c of lit)energy+=tone(c);
  const plate=new Uint32Array(f.color.length);
  for(const pt of disk){
    pt.i=(pt.y+target.y)*f.w+pt.x+target.x;
    plate[pt.i]=pt.color;
  }
  composite(f,pixels,plate,0);
  for(const pt of disk)pt.ink=tone(lit[pt.i]);
  composite(f,pixels,plate,1);
  let alpha=0,bleach=0;
  for(const pt of disk){
    alpha+=(f.color[pt.i]>>>24)/255;
    pt.yLit=tone(lit[pt.i]);
    if(pt.yLit>=245&&pt.ink<245)bleach++;
  }
  const contrast=pairs.reduce((sum,[a,b,d])=>sum+Math.max(0,Math.min(1,(a.yLit-b.yLit)/d)),0);
  return {energy,alpha:100*alpha/disk.length,white:100*bleach/disk.length,contrast:100*contrast/pairs.length};
}
