import {effects} from '../style-scenes/sequence.js';
import {puff} from '../style-scenes/fire.js';

// Use the original rolling silhouette. Resolve which cap is in front before
// lighting the whole cloud, including shadows across neighbouring puffs.
export function volume(g,lobes){
  const {w,h}=g.frame;
  const pivot=effects.smoke.pivot;
  const depth=new Float32Array(w*h).fill(-Infinity);
  const light=new Float32Array(w*h);
  const alpha=new Float32Array(w*h);
  for(const [i,{cx,cy,r,turn,opacity}] of lobes.entries()){
    const plane=i<3?-7:i<6?2:5;
    puff(g,cx,cy,r,turn,false,opacity,(x,y,z,shade,u,v)=>{
      const k=Math.floor(y+pivot)*w+Math.floor(x+w/2);
      const front=plane+Math.sqrt(z)*r;
      // Match the old surface's maximum coverage even during the fade.
      alpha[k]=Math.max(alpha[k],opacity);
      if(front<=depth[k])return;
      depth[k]=front;
      light[k]=shade*.80+.20*Math.sqrt(z)-.30*u-.46*v-.14;
    });
  }
  for(let i=0;i<depth.length;i++){
    if(!alpha[i])continue;
    const x=i%w,y=Math.floor(i/w);
    let occlusion=0;
    for(const step of [2,5,10,16]){
      const dx=Math.round(step*.62);
      if(x<dx||y<step)break;
      const j=i-dx-step*w;
      const overhang=(depth[j]-depth[i])/step;
      if(overhang>.36)occlusion=Math.max(occlusion,Math.min(1,overhang-.36)*alpha[j]);
    }
    const value=light[i]-.96*occlusion;
    const tone=value<-.63?1:value<-.32?2:value<.01?3:value<.28?4:value<.55?5:value<.91?6:7;
    g.dot(x-w/2,y-pivot,tone,alpha[i]);
  }
}
