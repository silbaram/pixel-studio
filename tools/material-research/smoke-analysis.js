import * as smoke from '../../upstream/src/fx/explosions/smoke-bomb.js';
import * as diagnostic from './smoke-probe-source.js';
import {clearFrame,createFrame,createFx,painterFor} from '../../upstream/src/core/fx.js';

export const {fps,size:[width,height],origin:[x,y]}=smoke.meta;
export const frames=smoke.meta.duration*fps;
export const studySeed=5;
const buffer=()=>createFrame(width,height,-x,-y);

// The original lobe() writes straight to blendPx. Vapour and dust use disc(),
// which calls blendPx internally. Run disc on the real painter so those writes
// don't enter the lobe pass. The fuse and canister use other drawing methods.
function observe(p,cloud,depth,mist){
  const view=Object.create(p);
  view.blendPx=(sx,sy,c,a)=>{
    p.blendPx(sx,sy,c,a);
    cloud.blendPx(sx,sy,c,a);
    depth.blendPx(sx,sy,c,a);
  };
  view.disc=(...args)=>{
    p.disc(...args);
    mist.disc(...args);
  };
  return view;
}

// Count every nonzero RGB value in the light buffer, without the display
// threshold used by the lightning study. Alpha weight is effective area in px.
function measure({all,back,front,cloud,flat,mist}){
  let lit=0,ink=0,far=0,near=0,overlap=0,vapour=0;
  let left=width,right=-1,top=height,bottom=-1;
  let alpha=0,r=0,g=0,b=0;
  for(let i=0;i<cloud.color.length;i++){
    if(all.light[i]&0xffffff)lit++;
    if(mist.color[i]>>>24)vapour++;
    const behind=back.color[i]>>>24,ahead=front.color[i]>>>24;
    if(behind)far++;
    if(ahead)near++;
    if(behind&&ahead)overlap++;
    const c=cloud.color[i],a=c>>>24;
    if(!a)continue;
    ink++;
    const col=i%width,row=Math.floor(i/width);
    left=Math.min(left,col);
    right=Math.max(right,col);
    top=Math.min(top,row);
    bottom=Math.max(bottom,row);
    alpha+=a;
    r+=a*(c&255);
    g+=a*((c>>>8)&255);
    b+=a*((c>>>16)&255);
  }
  // Diagnostic only. Keep the exact silhouette and per-pixel coverage,
  // replacing the colour by the frame's alpha-weighted mean (8-bit RGB).
  // Height bands mix individual surface lighting, position and occlusion.
  // They cannot isolate the contribution of the cloud-wide shade rule.
  const sums=[0,0,0],weights=[0,0,0];
  if(alpha){
    const mean=Math.round(r/alpha)|(Math.round(g/alpha)<<8)|(Math.round(b/alpha)<<16);
    for(let i=0;i<cloud.color.length;i++){
      const c=cloud.color[i],a=c>>>24;
      if(!a)continue;
      flat.color[i]=(a<<24)|mean;
      const band=Math.floor(3*(Math.floor(i/width)-top)/(bottom-top+1));
      weights[band]+=a;
      sums[band]+=a*(0.2126*(c&255)+0.7152*((c>>>8)&255)+0.0722*((c>>>16)&255));
    }
  }
  return {lit,ink,far,near,overlap,exposed:far-overlap,vapour,area:alpha/255,
    tones:sums.map((sum,i)=>weights[i]?sum/weights[i]:null),
    bounds:ink?{left,top,right,bottom,w:right-left+1,h:bottom-top+1}:null};
}

export const probes={
  surface:['구형 명암 끄기','각 덩어리를 중간색으로 칠합니다. 뒤쪽과 아래쪽, 옅어질 때의 추가 음영은 유지합니다.'],
  shade:['추가 음영 끄기','뒤쪽·아래쪽·옅어질 때의 음영을 함께 끕니다. 세 조건을 하나씩 끄려면 아래 세부 항목을 고르세요.'],
  order:['순서 뒤집기','뒤와 앞은 그대로 두고 각 층 안에서만 덩어리를 그리는 순서를 뒤집습니다.'],
  radius:['중심 제한 풀기','가장 밝은 면이 중심에서 반경 40% 안까지 들어올 수 있습니다. 빛의 방향과 밝기 기준은 같습니다.'],
  rim:['테두리 투명도 끄기','가장자리에 몸체와 같은 불투명도를 씁니다. 덩어리 전체가 옅어지는 과정은 유지합니다.'],
  far:['뒤쪽 음영만 끄기','뒤쪽 덩어리를 한 단계 낮추는 처리만 끕니다. 위치와 그리는 순서는 같습니다.'],
  lower:['아래쪽 음영만 끄기','구름 아래쪽 덩어리를 한 단계 낮추는 처리만 끕니다.'],
  late:['소멸 음영만 끄기','많이 옅어진 덩어리를 한 단계 낮추는 처리만 끕니다. 105번에서 확인하세요.']
};

// Only drawing reads the switch. Switching at a paused frame never advances
// the simulation or the random sequence. The control has no switches enabled.
export function inspectProbe(seed=studySeed){
  const output=buffer();
  let at=0,fx=createFx(diagnostic,{seed});
  return (n,key)=>{
    if(!Number.isInteger(n)||n<0||n>=frames)throw RangeError('Invalid smoke frame');
    if(key!=='control'&&!Object.hasOwn(probes,key))throw RangeError('Invalid smoke probe');
    if(n<at){at=0;fx=createFx(diagnostic,{seed})}
    while(at<n){fx.update(1/fps);at++}
    fx.options.probe=key;
    fx.draw(clearFrame(output));
    return output;
  };
}

export {compareRGB} from './analysis-display.js';

// One simulation, one native drawing order. Like the studio player, the
// reader reuses its output buffers. Copy a frame if keeping it across calls.
export function inspectSmoke(seed=studySeed){
  const passes={all:buffer(),cloud:buffer(),back:buffer(),front:buffer(),mist:buffer(),flat:buffer()};
  const cloud=painterFor(passes.cloud),back=painterFor(passes.back);
  const front=painterFor(passes.front),mist=painterFor(passes.mist);
  const observed={
    meta:smoke.meta,
    create(options){
      const source=smoke.create(options);
      return {
        update:source.update,
        drawBack(p){source.drawBack(observe(p,cloud,back,mist))},
        draw(p){source.draw(observe(p,cloud,front,mist))}
      };
    }
  };
  let at=0,fx=createFx(observed,{seed});
  return n=>{
    if(!Number.isInteger(n)||n<0||n>=frames)throw RangeError('Invalid smoke frame');
    if(n<at){at=0;fx=createFx(observed,{seed})}
    while(at<n){fx.update(1/fps);at++}
    for(const frame of Object.values(passes))clearFrame(frame);
    fx.draw(passes.all);
    return {...passes,stats:measure(passes)};
  };
}
