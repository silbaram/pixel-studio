// Small, stable previews taken from the approved frames. No study state is shared
// with the player, since some studies reuse the same frame between reads.
import {composite} from '../../upstream/src/core/fx.js';
import {catalog,sample} from './catalog-model.js';

const covers={
  lightning:['lightning.burst',2],
  ice:['ice.burst',8],
  fire:['fire.wall',113],
  smoke:['smoke.air',21]
};
const previews=new Map();

function paint(id,frame){
  const clip=sample(id,53,{only:catalog[id].group==='smoke'});
  const f=clip.read(frame??clip.mark??catalog[id].mark);
  const tile=document.createElement('canvas');
  tile.width=f.w;
  tile.height=f.h;
  const ctx=tile.getContext('2d'), image=ctx.createImageData(f.w,f.h);
  composite(f,image.data,0,1);
  ctx.putImageData(image,0,0);

  let left=f.w,top=f.h,right=0,bottom=0;
  for(let i=0;i<f.color.length;i++){
    if((f.color[i]>>>24)<8)continue;
    const x=i%f.w,y=Math.floor(i/f.w);
    left=Math.min(left,x);
    right=Math.max(right,x);
    top=Math.min(top,y);
    bottom=Math.max(bottom,y);
  }
  const width=Math.max(right-left+1,12),height=Math.max(bottom-top+1,12);
  const out=document.createElement('canvas');
  const wide=frame!=null;
  out.width=wide?300:128;
  out.height=wide?154:84;
  const scale=Math.min(out.width/width,out.height/height)*(wide?1.23:.89);
  const pen=out.getContext('2d');
  pen.imageSmoothingEnabled=false;
  pen.drawImage(tile,Math.round((out.width-(left+right)*scale)/2),
    Math.round((out.height-(top+bottom)*scale)/2),Math.round(f.w*scale),Math.round(f.h*scale));
  return out;
}

export function thumbnail(item,cover=false){
  const name=cover?item.group:item.id;
  if(!previews.has(name))previews.set(name,cover?paint(...covers[name]):paint(item.id));
  const picture=previews.get(name),canvas=picture.cloneNode();
  canvas.setAttribute('aria-hidden','true');
  canvas.getContext('2d').drawImage(picture,0,0);
  return canvas;
}
