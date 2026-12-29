// Small tools of remake-2/tornado.js and remake-2/slam.js: ink that lets what is under it show through,
// fine lines, and leaves. All of it on cells, without soft edges.
import {hex} from '../remake-1/relief-forge.js';

export const ramp=list=>list.split(' ').map(hex);
// Puts colour `c` over cell `i`, as dense as `a`.
export function over(buf,i,c,a=1){
  if(a>=1){buf[i]=c;return;}
  const d=buf[i],da=(d>>>24)/255,oa=a+da*(1-a),k=a/oa,ch=s=>Math.round((c>>>s&255)*k+(d>>>s&255)*(1-k));
  buf[i]=(Math.round(oa*255)<<24|ch(16)<<16|ch(8)<<8|ch(0))>>>0;
}
export function dot(f,x,y,c,a=1){
  x=Math.floor(x);y=Math.floor(y);
  if(x>=0&&y>=0&&x<f.w&&y<f.h)over(f.color,y*f.w+x,c,a);
}
export function line(f,x0,y0,x1,y1,pick){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));
  for(let i=0;i<=n;i++){const k=i/n,[c,fat]=pick(k);for(let d=0;d<fat;d++)dot(f,x0+(x1-x0)*k+(Math.abs(y1-y0)>Math.abs(x1-x0)?d:0),y0+(y1-y0)*k+(Math.abs(y1-y0)>Math.abs(x1-x0)?0:d),c);}
}
// A leaf, `long` cells from stalk to tip, that turns over as it flies: `roll` shows one side or the other or its
// edge. The blade is bent, folded along its rib, and its lower half lies in shade. `tones` go from dark to light.
export function leaf(f,x,y,long,wide,way,roll,tones){
  const c=Math.cos(way),s=Math.sin(way),open=Math.cos(roll),w=Math.max(.75,Math.abs(open)*wide),back=open<0,R=Math.ceil(long/2+3),bend=Math.sin(roll*.5)*long*.1;
  const side=(i,j)=>{
    const u=(i*c+j*s)/long+.5;
    if(u<0||u>1)return 0;
    const v=j*c-i*s-bend*4*u*(1-u),half=w*Math.sin(Math.PI*u**.8)**.8*(1-.25*u);
    return Math.abs(v)>half?0:Math.abs(v)<.55&&u>.08&&u<.8&&w>1.6?3:v<0?1:2;
  };
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
    const k=side(i,j);
    if(!k)continue;
    const rim=!side(i,j+1)||!side(i+1,j),top=!side(i,j-1);
    dot(f,x+i,y+j,tones[k===3?1:rim&&!top?0:(k===1)!==back?(top?3:2):back?1:w<1.6?2:1]);
  }
  for(let k=1;k<=3;k++)dot(f,x-c*(long/2+k-1),y-s*(long/2+k-1)+k*.3,tones[1]);
}
