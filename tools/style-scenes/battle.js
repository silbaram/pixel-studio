import {frameToRGBA} from '../../src/core/runtime.js';
import {effects} from './sequence.js';

// Mirror the dimensions, drawing scale and character anchor of studio/combat/game.js.
// Render the two planes independently over the scene so the light remains additive.
const layer=document.createElement('canvas');
export function plane(ctx,frame,pass,x,y){
  if(layer.width!==frame.w||layer.height!==frame.h){
    layer.width=frame.w;
    layer.height=frame.h;
  }
  const rgba=frameToRGBA(frame,pass,pass==='light'?'#000000':null);
  layer.getContext('2d').putImageData(new ImageData(rgba,frame.w,frame.h),0,0);
  ctx.globalCompositeOperation=pass==='light'?'lighter':'source-over';
  ctx.drawImage(layer,x,y);
}
export function floor(ctx,bright){
  ctx.fillStyle=bright?'#ddd9c5':'#182336';
  ctx.fillRect(0,0,480,216);
  ctx.fillStyle=bright?'#bbc0aa':'#223443';
  ctx.fillRect(0,103,480,113);
  ctx.fillStyle=bright?'#a9af99':'#304450';
  for(let y=112;y<216;y+=20){
    ctx.fillRect(0,y,480,1);
    for(let x=y%40===12?0:24;x<480;x+=48)ctx.fillRect(x,y,1,20);
  }
}
export function dummy(ctx,x,y){
  ctx.fillStyle='#664c43';
  ctx.fillRect(x-3,y,6,17);
  ctx.fillRect(x-11,y+15,22,3);
  for(const [r,c] of [[13,'#44343a'],[11,'#f1cf97'],[8,'#ad5845'],[5,'#f1cf97'],[2,'#863f35']]){
    ctx.fillStyle=c;
    for(let dy=-r;dy<=r;dy++){
      const half=Math.floor(Math.sqrt(r*r-dy*dy));
      ctx.fillRect(x-half,y+dy,2*half+1,1);
    }
  }
}
export function impactTile(ctx,frame,bright,unlit){
  ctx.save();
  ctx.fillStyle=bright?'#dde2eb':'#101721';
  ctx.fillRect(0,0,frame.w,frame.h);
  dummy(ctx,frame.w/2,frame.h/2);
  plane(ctx,frame,'color',0,0);
  if(!unlit)plane(ctx,frame,'light',0,0);
  ctx.restore();
}
export function battle(ctx,state,frame,actor,bright,unlit){
  const {id,target,point,angle}=state;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  floor(ctx,bright);
  ctx.drawImage(actor,50,114);
  if(id==='shield')ctx.drawImage(actor,target.x-15,target.y-20);
  else dummy(ctx,target.x,target.y);
  ctx.translate(point.x,point.y);
  ctx.rotate(angle*Math.PI/180);
  plane(ctx,frame,'color',-88,-effects[id].pivot);
  if(!unlit)plane(ctx,frame,'light',-88,-effects[id].pivot);
  ctx.restore();
}
