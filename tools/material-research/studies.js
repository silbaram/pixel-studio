import {original} from '../electric-study/playback.js';
import {sequence} from '../style-scenes/sequence.js';
import {renderStudy} from '../style-scenes/render.js';
import {painterFor} from '../../upstream/src/core/fx.js';
import {fit,noise,rand,smooth} from '../../upstream/src/core/index.js';
import {meta as fire} from '../../upstream/src/fx/fire/flame-pillar.js';
import {hotFirst} from '../../upstream/src/fx/fire/_lib.js';

export const studies={
  fire:{name:'불',seed:53,other:29,start:17,frames:45,base:'원본 화염 기둥',change:'옆으로 갈라지는 불꽃',
    id:'fire/flame-pillar',reference:'water/geyser',referenceName:'간헐천',refStart:36,refSeed:71,
    marks:[21,34,53,59],question:'기둥 가장자리에서 갈라진 불꽃이 위로 흩어지나요? 간헐천의 물방울이 다시 떨어지는 모습과 비교해 보세요.'},
  ice:{name:'얼음',seed:41,other:79,start:0,frames:39,base:'기존 얼음 폭발 A',change:'파편 출발점 분산',
    id:'ice/ice-spikes',reference:'ice/ice-spikes',referenceName:'원본 얼음 가시',refStart:25,refSeed:41,
    marks:[16,18,20,27],question:'결정이 깨지는 순간 가운데가 한 덩어리로 뭉치나요? 18~26f만 출발 위치가 달라지고 낙하 궤적은 다시 같아집니다.'},
  smoke:{name:'연기',seed:61,other:89,start:0,frames:37,base:'기존 연기 폭발 A',change:'아래 덩어리 늦게 상승',
    id:'explosions/smoke-bomb',reference:'explosions/smoke-bomb',referenceName:'원본 연막',refStart:29,refSeed:61,
    marks:[4,13,20,30],question:'터진 자리의 아래쪽이 언제 비기 시작하나요? 바닥에 머무는 동안에도 위쪽 덩어리의 말림이 보이는지 살펴보세요.'}
};

const ramp=hotFirst(fit(fire.options.palette,9));

// Add to the source palette and trajectory without changing the simulation,
// the ground, the column core, the original timing or the light plane.
function addFlames(frame,seed,n){
  const t=n/30;
  const rise=smooth(16,21,n);
  const height=fire.options.height*rise;
  const p=painterFor(frame);

  for(let i=0;i<10;i++){
    const side=i%2===0?-1:1;
    const phase=(n+i*7+Math.floor(rand(seed,i)*9))/(14+Math.floor(6*rand(i,seed,9)));
    const cycle=Math.floor(phase),u=phase-cycle;
    const r=k=>rand(seed,i,cycle,k);
    const size=rise*Math.sin(Math.PI*u);
    const base=height*(.01+Math.floor(i/2)*.158)+rise*(39+15*r(2))*u;
    const detach=smooth(.6,.9,u);
    const span=size*(32+34*r(4));
    const bend=5+5*r(3);
    const wind=5+12*r(7);
    // Widen as a lick leaves the column, then pinch off, cool and rise.
    // Draw only outside the white core. The lower edge curls into the body.
    for(let j=0;j<span;j++){
      const v=j/span;
      const neck=Math.sin(v*Math.PI)**.7;
      const eddy=noise((base+j)*.095-t*7,seed+i);
      const curve=bend*neck+wind*v+(4+3*v)*eddy;
      const x0=side*(6+curve+detach*5);
      const half=size*(5+6*r(5))*neck*(1.36-v)+noise((base+j)*.24-t*12,seed+i)*1.6;
      if(half<.5)continue;
      for(let x=Math.ceil(x0-half);x<=x0+half;x++){
        if(Math.abs(x)<8)continue;
        const edge=Math.abs(x-x0)/half;
        const heat=(1-edge)*.54+(1-v)*.39+.07*(1-u)-detach*.26;
        const tone=Math.max(1,Math.min(7,Math.floor(7-heat*7)));
        p.px(x,Math.round(-base-j),ramp[tone]);
      }
    }
  }
}

export function sourceClip(id,seed,start,length){
  const draw=original(id,seed);
  return Array.from({length},(_,i)=>{
    const frame=draw(start+i);
    return {...frame,color:frame.color.slice(),light:frame.light.slice()};
  });
}

export function motionClip(material,seed,variant){
  const {start,frames,id}=studies[material];
  const changed=variant==='change';
  if(material==='fire'){
    const clip=sourceClip(id,seed,start,frames);
    if(changed)clip.forEach((frame,i)=>addFlames(frame,seed,start+i));
    return clip;
  }
  const {states}=sequence(material,'normal',seed);
  const options=material==='ice'?{spacedShards:changed}:{lateLift:changed};
  return states.slice(start,start+frames).map(state=>renderStudy(state,'detail',options));
}

export function referenceClip(material){
  const s=studies[material];
  return sourceClip(s.reference,s.refSeed,s.refStart,s.frames);
}
