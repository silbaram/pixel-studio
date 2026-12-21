import {embers} from './fire-embers.js';
import {flameBody} from '../../style-lab/shapes.js';
import {fireball,sparks} from '../../style-scenes/fire.js';
import {render,renderDrawing} from './render.js';

// Keep a circular front. Grow three unequal, tapering tips from the rear
// rim in staggered pulses, repeating on the original 18-frame clock.
function tips(phase){
  const pulse=t=>.5-.5*Math.cos(2*phase+t);
  const tongues=[[-8,6,9+6*pulse(0)],[1,7,10+7*pulse(2.5)],[9,6,8+6*pulse(4.5)]];
  return (x,y,radius)=>{
    const depth=-x-radius*.55;
    if(depth<=0)return x;
    const curl=Math.sin(depth*.4-2*phase)*2.15-.12*depth;
    let length=0;
    for(const [centre,width,peak] of tongues){
      const span=Math.max(0,1-Math.abs(y-centre-curl)/width);
      length=Math.max(length,peak*span**1.18);
    }
    const width=Math.sqrt(Math.max(0,radius*radius-y*y))-radius*.55;
    return x+depth*length/(length+Math.max(4,width));
  };
}

// A hot front passes through the existing puffs. Change only their ink,
// leaving every sample position, coverage, random draw and glow intact.
export function heat(g,f){
  if(f<5||f>=16)return g;
  const {mid,lit,hot,spark}=g.roles;
  const age=f-5;
  return {...g,dot(x,y,tone,alpha){
    const drift=y+.85*age;
    const bend=x+2*Math.sin(.37*drift+.28*x);
    const d=Math.hypot(bend,drift);
    const edge=3*Math.sin(.5*bend+.16*drift)+1.6*Math.sin(.47*drift-.33*x);
    const wave=d-edge-1.65*age;
    const energy=10+.62*(tone-11)-Math.abs(wave)-Math.max(0,age-5)*1.8;
    const ink=energy>9?spark:energy>6?hot:energy>3?lit:energy>0?mid:tone;
    g.dot(x,y,ink,alpha);
  }};
}

export const versions={
  orb:{base:'기준판',round:'불끝 제거',tips:'불끝 강조',bare:'바깥 호 제거'},
  burst:{base:'기준판',embers:'불티 움직임',dots:'불티 선 제거',rays:'불티 선 2배',thin:'연기 불투명도 절반',heat:'식어 가는 열기'}
};

// Each version is rebuilt from its own frame number. These variants never
// enter the blind assignment.
export function fireFrame(part,version){
  if(part?.material!=='fire'||!Object.hasOwn(versions,part.shape)||!Object.hasOwn(versions[part.shape],version))
    throw Error('Unknown fire study sample');
  if(version==='base')return render(part);
  if(part.shape==='orb')return renderDrawing(part,(g,p)=>{
    flameBody(g,p.phase,true,g.rand,{
      protrude:version!=='round',stretch:version==='tips'?tips(p.phase):undefined,orbits:version!=='bare'
    });
    g.glow(0,0,p.radius*1.9,.72);
  });
  return renderDrawing(part,(g,p)=>fireball(g,{impact:true,age:p.age},{
    compact:true,
    sparkLength:version==='dots'?0:version==='rays'?2:1,
    smokeOpacity:version==='thin'?0.5:1,
    particles:version==='embers'?embers:undefined,
    cloudInk:(version==='heat'||version==='embers')?heat(g,p.age):g
  }));
}

// Match the last reviewed heat treatment on both sides of the spark study.
export function firePair(part,version,isolated=false){
  if(version==='embers'&&isolated){
    if(part?.shape!=='burst'||part.material!=='fire')throw Error('Expected a fire burst');
    return [sparks,embers].map(draw=>renderDrawing(part,(g,p)=>draw(g,p.age)));
  }
  return [fireFrame(part,version==='embers'?'heat':'base'),fireFrame(part,version)];
}
