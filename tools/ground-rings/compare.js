// This review uses both renderers. Production presets never call createPart.
import {createFrame,painterFor,composite} from '../../upstream/src/core/fx.js';
import {drawActor,stockActor} from '../../upstream/src/core/actor.js';
import {hex} from '../../upstream/src/core/color.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {createPart,materialFrame} from '../../src/effects/material-parts/index.js';
import {newBundle,newMaterialLayer,createBundlePlayer} from '../../src/effects/material-parts/bundle.js';
import {qualityStyle,enhance} from '../../src/effects/material-parts/quality.js';
import {createGuidedCue,createCatalogCueProject} from '../../src/core/guided-authoring.js';
import {renderProject} from '../../src/core/runtime.js';
import {applyRingPreset} from '../../src/effects/ground-ring-presets.js';

export const width=320,height=144;
const blank=()=>createFrame(width,height,-width/2,-height/2);
const actor=stockActor(2);
const centre=(f,ox=f.ox,oy=f.oy)=>{
  const result=blank();
  for(let j=0;j<f.color.length;j++){
    if(!f.color[j]&&!f.light[j])continue;
    const x=j%f.w+ox-result.ox,y=Math.floor(j/f.w)+oy-result.oy;
    if(x<0||y<0||x>=width||y>=height)throw Error('비교 범위를 벗어난 픽셀이 있습니다.');
    result.color[y*width+x]=f.color[j];
    result.light[y*width+x]=f.light[j];
  }
  return result;
};

function withActor(back,front){
  const out=structuredClone(back),p=painterFor(out);
  drawActor(p.place(0,4),actor);
  for(let j=0;j<front.color.length;j++){
    const c=front.color[j],l=front.light[j];
    const x=j%width+out.ox,y=Math.floor(j/width)+out.oy;
    if(c)p.blendPx(x,y,c,(c>>>24)/255);
    if(l)p.add(x,y,l,1);
  }
  return out;
}

function compare(a,b){
  let color=0,light=0,delta=0,left=width,right=-1;
  for(let i=0;i<a.color.length;i++){
    if(a.color[i]){
      left=Math.min(left,i%width);
      right=Math.max(right,i%width);
    }
    if(a.color[i]!==b.color[i])color++;
    if(a.light[i]!==b.light[i]){
      light++;
      for(const s of [0,8,16])delta=Math.max(delta,Math.abs((a.light[i]>>>s&255)-(b.light[i]>>>s&255)));
    }
  }
  // Ignore one unmatched cell at a dithered tip when choosing the peak.
  return {color,light,delta,span:Math.max(0,Math.floor((right-left+1)/2))};
}

export function reviewRing(d){
  const item=getMaterial(d.reference),layer=newMaterialLayer(item.id);
  const original=createBundlePlayer({...newBundle(),layers:[layer]});
  if(item.first!==d.first||original.frames!==d.frames||layer.quality?.strength!==100)throw Error('개선판 기준을 확인하세요.');
  const stylePass=qualityStyle(item.source,[layer]);
  const fx=createPart(item.source,item.key,{stylePass});
  const projects=['전체 고리','뒤쪽 절반','앞쪽 절반'].map(style=>{
    const cue=applyRingPreset(createGuidedCue('part-ring'),d.id);
    cue.options.style=style;
    return createCatalogCueProject(cue,42);
  });
  const frames=[];
  for(let i=0;i<d.frames;i++){
    const at=d.first+i;
    for(let s=0;s<(i?1:d.first);s++)fx.update(1/30);
    const native=side=>{
      const f=materialFrame(item.source);
      fx.draw(f,side);
      if(!stylePass)enhance(f,item,at,layer.quality);
      return centre(f);
    };
    const [whole,back,front]=projects.map(project=>{
      const f=renderProject(project,i/30).frame;
      return centre(f,-f.w/2,-f.h/2);
    });
    const single=[centre(original.render(i)),whole];
    const rear=native('back'),near=native('front');
    const stack=[withActor(rear,near),withActor(back,front)];
    frames.push({single,stack,metrics:{single:compare(...single),stack:compare(...stack),
      back:compare(rear,back),front:compare(near,front)}});
  }
  const peak=frames.reduce((best,f,i)=>f.metrics.single.span>frames[best].metrics.single.span?i:best,0);
  return {frames,peak};
}

export function pixels(f,bright){
  return composite(f,new Uint8ClampedArray(width*height*4),hex(bright?'#dce5ef':'#0c131e'));
}
