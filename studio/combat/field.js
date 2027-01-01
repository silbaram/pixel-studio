import {practiceTarget} from '../../src/core/flight-pattern.js';

export const origin = {x:65,y:139}, target = practiceTarget(338,139), radius = 13;
export const FIELD_WIDTH=480, FIELD_HEIGHT=216, FLASH_MS=160;
export const casterURL=new URL('../particles/character-guide.png',import.meta.url);

export function floor(ctx,bright) {
  const field=ctx.canvas;
  ctx.fillStyle=bright?'#ddd9c5':'#182336';ctx.fillRect(0,0,field.width,field.height);
  ctx.fillStyle=bright?'#bbc0aa':'#223443';ctx.fillRect(0,103,FIELD_WIDTH,FIELD_HEIGHT-103);
  ctx.strokeStyle=bright?'#a9af99':'#304450';ctx.beginPath();
  for(let y=112;y<FIELD_HEIGHT;y+=20){
    ctx.moveTo(0,y+.5);ctx.lineTo(FIELD_WIDTH,y+.5);
    for(let x=(y%40===12?0:24);x<FIELD_WIDTH;x+=48){ctx.moveTo(x,y);ctx.lineTo(x,y+20);}
  }
  ctx.stroke();
}
export function drawTarget(ctx,point,lit) {
  const x=Math.round(point.x),y=Math.round(point.y);
  ctx.fillStyle='#664c43';ctx.fillRect(x-3,y,6,17);ctx.fillRect(x-11,y+15,22,3);
  for(const [r,color] of [[13,'#44343a'],[11,'#f1cf97'],[8,'#ad5845'],[5,'#f1cf97'],[2,lit?'#fff9b0':'#863f35']]){
    ctx.fillStyle=color;
    for(let dy=-r;dy<=r;dy++){
      const span=Math.floor(Math.sqrt(r*r-dy*dy));
      ctx.fillRect(x-span,y+dy,2*span+1,1);
    }
  }
}
export function drawCaster(ctx,caster,age){
  const phase=age<75?'windup':age<180?'cast':age<360?'recover':'idle';
  const lean=phase==='windup'?-2:phase==='cast'?4:phase==='recover'?Math.round((360-age)/60):0;
  ctx.drawImage(caster,origin.x-15+lean,origin.y-25+(phase==='windup'?2:0));
  if(phase==='cast'){
    ctx.fillStyle='#b8edff';ctx.fillRect(origin.x+7,origin.y-17,8,3);
    ctx.fillStyle='#fbf7bc';ctx.fillRect(origin.x+15,origin.y-18,4,5);
  }
  return phase;
}

// Apply both passes to the actual game background. The stage uses a larger
// virtual canvas at half scale, keeping the target and all offsets aligned.
export function composite(ctx,frame){
  const {width,height}=ctx.canvas;
  const surface=ctx.getImageData(0,0,width,height);
  blendStage(surface.data,width,height,frame);
  ctx.putImageData(surface,0,0);
}
export function blendStage(dst,width,height,frame){
  const scale=frame.w/width;
  for(let y=0;y<height;y++){
    const row=Math.floor((y+.5)*scale)*frame.w;
    for(let x=0;x<width;x++){
      const j=row+Math.floor((x+.5)*scale);
      const c=frame.color[j],l=frame.light[j];
      if(!(c>>>24)&&!(l&0xffffff))continue;
      const a=(c>>>24)/255,i=4*(y*width+x);
      for(let k=0;k<3;k++){
        dst[i+k]=dst[i+k]*(1-a)+((c>>>(k*8))&255)*a+((l>>>(k*8))&255);
      }
    }
  }
}

export function scaleStage({bodies,trails,impacts},scale){
  if(scale!==1){
    for(const item of [...bodies,...trails,...impacts]){
      for(const k of ['x','y','x0','y0','x1','y1']){
        if(k in item)item[k]=(item[k]-(k.startsWith('x')?item.offsetX:item.offsetY))/scale+
          (k.startsWith('x')?item.offsetX:item.offsetY);
      }
      if(item.role==='trail')item.trailLength/=scale;
    }
  }
}
