// Small tools of remake-3/geyser.js and remake-3/dark.js: thin haze with a ragged edge, and light that is
// spent before it meets the end of the picture.
import {grain} from '../remake-1/relief-forge.js';
import {over} from '../remake-2/quiet-ink.js';

// A breath of haze in two flat densities, eaten away by `worn` from 0 to 1.
export function haze(f,x,y,rx,ry,c,a,u,v,worn=0){
  for(let j=Math.max(0,Math.floor(y-ry*1.3));j<=Math.min(f.h-1,y+ry*1.2);j++)for(let i=Math.max(0,Math.floor(x-rx*1.2));i<=Math.min(f.w-1,x+rx*1.2);i++){
    const p=(i+.5-x)/rx,q=(j+.5-y)/ry,g=grain((i-x)*1.5+u,(j-y)*2.1+v),d=p*p+q*q+(g-.5)*2.1+worn*1.7;
    if(d<.8)over(f.color,j*f.w+i,c,d<.2?a:a*.55);
  }
}
export function soften(f,reach=44){
  const {w,h,light}=f,dim=(i,k)=>{const v=light[i];if(v)light[i]=Math.round((v&255)*k)|Math.round((v>>>8&255)*k)<<8|Math.round((v>>>16&255)*k)<<16;};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const d=Math.min(x,y,w-1-x,h-1-y);
    if(d>=reach){x=w-reach-1;continue;}
    const k=d/reach;dim(y*w+x,k*k*(3-2*k));
  }
}
