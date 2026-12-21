import * as ice from '../../upstream/src/fx/ice/ice-spikes.js';
import * as study from './ice-probe-source.js';
import {clearFrame,createFrame,createFx} from '../../upstream/src/core/fx.js';

export const {fps,size:[width,height],origin:[x,y]}=ice.meta;
export const frames=ice.meta.duration*fps,studySeed=5;
export const cues={
  face:['면 명암','두 면을 중간색으로 맞춥니다. 밝은 능선과 테두리, 움직이는 반사는 유지합니다.'],
  edge:['모서리 반사','가시의 밝은 능선과 왼쪽 가장자리, 홈의 반사를 면색으로 채웁니다. 파편의 밝은 변은 중간색으로 바꿉니다.'],
  rim:['어두운 외곽선','가시 바깥의 어두운 1px 띠와 파편의 그늘진 변을 생략합니다. 안쪽의 어두운 면은 남습니다.'],
  light:['주변 가산광','모든 가산광을 끕니다. 얼음에 직접 칠한 흰색과 바닥의 서리, 입자 색은 유지합니다.'],
  glint:['이동 반사','가시 위를 지나가는 짧은 반사 띠만 없앱니다. 별 모양 입자와 고정된 능선은 남습니다.'],
  back:['뒤쪽 음영','뒤쪽 가시의 색을 한 단계 낮추는 처리를 끕니다. 앞뒤 순서와 파편은 그대로입니다.'],
  flash:['파쇄 전 흰색','깨지기 직전에 가시 전체를 흰색으로 칠하는 처리만 끕니다. 처음 솟을 때의 흰색과 주변 빛은 유지합니다.']
};

const buffer=()=>createFrame(width,height,-x,-y);
function player(module,seed,crystal){
  const reset=()=>createFx(module,crystal?{seed,crystal}:{seed});
  let at=0,fx=reset();
  return (n,frame,probe='control',glitter='native')=>{
    if(!Number.isInteger(n)||n<0||n>=frames)throw RangeError('Invalid ice frame');
    if(n<at){at=0;fx=reset()}
    while(at<n){fx.update(1/fps);at++}
    if(module===study)Object.assign(fx.options,{probe,glitter});
    fx.draw(clearFrame(frame));
    if(probe==='body'||probe==='light')frame.light.fill(0);
  };
}

// Draw the unmodified source in the full view. Both diagnostic views need
// the same omissions on both sides. As below, each read reuses the buffers.
export function compareSpikePaint(seed,crystal){
  const original=buffer(),variant=buffer();
  const native=player(ice,seed),control=player(study,seed),paint=player(study,seed,crystal);
  return (n,probe='control')=>{
    if(!['control','glint','body'].includes(probe))throw RangeError('Invalid spike comparison');
    (probe==='control'?native:control)(n,original,probe);
    paint(n,variant,probe);
    return {original,variant};
  };
}

// Compare the native player to an independent instrumented player. All cue
// switches are draw-only. Returned buffers are reused on the next read.
export function inspectIce(seed=studySeed){
  const original=buffer(),variant=buffer(),body=buffer();
  const native=player(ice,seed),probe=player(study,seed);
  return (n,key='control')=>{
    if(key!=='control'&&!Object.hasOwn(cues,key))throw RangeError('Invalid ice cue');
    native(n,original);
    probe(n,variant,key);
    probe(n,body,'body');
    let ink=0,white=0,lit=0;
    for(let i=0;i<body.color.length;i++){
      if(body.color[i]>>>24)ink++;
      if(body.color[i]===0xffffffff)white++;
      if(original.light[i]&0xffffff)lit++;
    }
    return {original,variant,body,stats:{ink,white,lit}};
  };
}

export const details={
  glitter:['반짝이 밀도','주변 빛과 입자를 뺀 가시를 비교합니다. 반짝이를 넣을 때 실제로 색이 바뀌는 위치만 셉니다.'],
  facets:['면 명암과 반짝이','반짝이 조건을 고정하고 면 명암만 끕니다. 같은 프레임에서 조건을 바꿔 차이를 비교하세요.'],
  silhouette:['실루엣','주변 빛과 입자를 빼고 같은 형태를 원색, 흑백, 단색으로 봅니다. 끝의 모양과 가시가 겹친 자리를 비교하세요.'],
  rimtone:['외곽선 색','바깥 선을 같은 두께의 중간색으로 칠한 뒤, 선을 지운 경우와 비교합니다. 밝은 배경에서도 확인하세요.']
};

// The three views have separate buffers but sample the same instant. Count
// visible colours, not calls to the shader (occlusion and glints can mask them).
export function inspectIceDetails(seed=studySeed){
  const draw=player(study,seed),a=buffer(),b=buffer(),c=buffer(),all=buffer();
  return (n,key,glitter='off')=>{
    if(!Object.hasOwn(details,key)||!['native','positive','off'].includes(glitter))throw RangeError('Invalid ice comparison');
    const stats={};
    if(key==='glitter'){
      draw(n,a,'body');
      draw(n,b,'body','positive');
      draw(n,c,'body','off');
      draw(n,all,'body','all');
      let candidates=0,native=0,positive=0;
      for(let i=0;i<c.color.length;i++){
        if(all.color[i]!==c.color[i])candidates++;
        if(a.color[i]!==c.color[i])native++;
        if(b.color[i]!==c.color[i])positive++;
      }
      Object.assign(stats,{candidates,native,positive,whites:[a,b,c].map(f=>f.color.reduce((s,v)=>s+(v===0xffffffff),0))});
    }else if(key==='facets'){
      draw(n,a,'control',glitter);
      draw(n,b,'face',glitter);
      // Keep the unmodified scene as a reference when both cues are disabled.
      draw(n,c,'control');
    }else if(key==='silhouette'){
      draw(n,a,'body');
      let ink=0;
      clearFrame(b);
      clearFrame(c);
      for(let i=0;i<a.color.length;i++){
        const v=a.color[i],alpha=v&0xff000000;
        if(!alpha)continue;
        ink++;
        const gray=Math.round(0.2126*(v&255)+0.7152*((v>>>8)&255)+0.0722*((v>>>16)&255));
        b.color[i]=alpha|gray*0x010101;
        c.color[i]=alpha|0xf4c862;
      }
      stats.ink=ink;
    }else{
      draw(n,a);
      draw(n,b,'rimtone');
      draw(n,c,'rim');
      stats.coverage=[b,c].map(f=>f.color.reduce((s,v,i)=>s+((v>>>24)!==(a.color[i]>>>24)),0));
    }
    return {views:[a,b,c],stats};
  };
}
