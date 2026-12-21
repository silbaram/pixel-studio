import {createParts,materialFrame} from '../../src/effects/material-parts/index.js';
import {fit,noise,noise2,smooth,ease} from '../../upstream/src/core/index.js';
import {clearFrame,painterFor} from '../../upstream/src/core/fx.js';
import {hotFirst} from '../../upstream/src/fx/fire/_lib.js';
import {fps} from '../style-scenes/sequence.js';

// Match flame-pillar's floor, eruption and collapse. The height coordinate
// travels with the plume so a hot pocket moves up through successive rows.
function plume(p,{height,seed},ramp,t,mask){
  const rise=ease.outCubic(Math.min(1,Math.max(0,(t-.55)/.12)));
  const strength=1-smooth(1.95,2.45,t);
  const h=height*rise*strength;
  if(h<1)return;
  const w=(14+5*Math.exp(-Math.max(0,t-.55)*7))*strength;
  const inks=mask?new Map(ramp.map((c,i)=>[c&0xffffff,i])):null;
  for(let y=0;y<h*1.34;y++){
    const v=y/h;
    const flow=y-t*119;
    const bend=noise(flow*.023,seed+7)*5+noise(flow*.05,seed+23)*1.8;
    const cx=bend*Math.min(1,v*1.7);
    const swell=1+.28*noise(flow*.037,seed+4)+.12*noise(flow*.083,seed+5);
    const width=w*swell*(1+.42*Math.max(0,1-y/15)**2);
    for(let x=Math.floor(cx-1.6*width);x<=cx+1.6*width;x++){
      let originalTone;
      if(mask){
        // Keep the original foot, spine, crown and one-pixel contour. The
        // isolated source pass excludes foreground sparks and background smoke.
        if(y<12||y>height*.86||Math.abs(x+.5)<2)continue;
        const {color,w,ox,oy}=mask;
        const i=(-y-oy)*w+x-ox;
        if((color[i]>>>24)!==255||!color[i-1]||!color[i+1]||!color[i-w]||!color[i+w])continue;
        originalTone=inks.get(color[i]&0xffffff);
        if(originalTone===undefined)continue;
      }
      const u=(x-cx)/width;
      const roll=noise2(x*.093,flow*.047,seed+19);
      const flicker=noise2(x*.17,(y-t*145)*.074,seed+43);
      const seam=noise2((x-bend)*.165,t*3.5+y*.012,seed+88);
      const wisp=noise2((x-4*roll)*.28,flow*.067,seed+66);
      // The cool fringe narrows and separates at the crown. No independent
      // flames travel beside the column. The hot base stays attached.
      const edge=Math.abs(u)+.32*roll+.18*flicker+.105*wisp;
      const cap=smooth(.61,1.31,v)*1.08+1.6*smooth(.96,1.32,v);
      const heat=1-edge*.93-cap+(.22+.48*smooth(.45,1.1,v))*seam+.08*(1-v)
        -2*smooth(1.08,1.55,Math.abs(u));
      if(!mask&&heat<=0)continue;
      let tone=Math.min(7,Math.max(0,Math.floor((1-heat)*8.6)));
      if(mask){
        const mix=smooth(12,30,y)*(1-smooth(.61,.86,y/height))*smooth(1.5,5.5,Math.abs(x+.5));
        tone=Math.round(originalTone+(tone-originalTone)*mix);
      }
      p.px(x,-y,ramp[tone]);
    }
  }
}

export function plumeClip({id,start,frames},seed,{insideColumn=false}={}){
  const fx=createParts(id,{seed});
  const ramp=hotFirst(fit(fx.options.palette,9));
  const rest=fx.selected.filter(key=>key!=='column');
  const clip=[];
  const mask=insideColumn?materialFrame(id):null;
  for(let n=0;n<start+frames;n++){
    if(n)fx.update(1/fps);
    if(n<start)continue;
    const frame=materialFrame(id);
    fx.select(rest);
    fx.draw(frame,'back');
    // Keep the original column's light, replace its ink before the sparks,
    // smoke and stones in the foreground are composited.
    const back=mask?null:frame.color.slice();
    fx.select(['column']);
    fx.draw(frame,'front');
    if(mask)fx.draw(clearFrame(mask),'front');
    else frame.color.set(back);
    plume(painterFor(frame),fx.options,ramp,n/fps,mask);
    fx.select(rest);
    fx.draw(frame,'front');
    clip.push(frame);
  }
  return clip;
}
