import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {smokePuff} from '../../upstream/src/fx/fire/_lib.js';
import {validSeed} from '../../src/core/seed.js';
import {ease,hash,paintStudy,put} from './study-paint.js';
import {limitOverlap,roll} from './smoke-roll.js';
import {foot,hearthStudy,loop,stop} from './fire-hearth.js';
import {fireJet,last as jetLast} from './fire-jet.js';
import {coolingBurst,risingBurst,gradualBurst,length as burstLength} from './aerial-burst.js';
import {secondEndingStudy} from './fire-end-second.js';
import {scene} from './combinations/forms.js';
import {render} from './combinations/render.js';

const {sin,cos,exp,round,min,max}=Math;
const passes={
  full:['native','study'],
  outline:['round','outline'],
  shade:['outline','relief'],
  density:['relief','study'],
  motion:['still','study'],
  second:['study','second'],
  original:['native','second'],
  third:['second','third'],
  baseline:['native','third'],
  reactive:['second','reactive'],
  signal:['rim','reactive'],
  fade:['study','linger'],
  wind:['linger','second'],
  life:['study','life'],
  advance:['study','advance'],
  rim:['study','rim']
};
const steps=['full','outline','shade','density'];
const comparisons=['full','second','original'];
export const smokeScenes={
  ground:{length:41,target:[132,136],approved:'native',steps:['full','guide']},
  air:{length:52,target:[132,109],approved:'study',steps:[...steps,'guide']},
  trail:{length:66,target:[348,135],approved:'second',steps:[...comparisons,'guide','reactive','signal','life','advance','rim',...steps.slice(1),'motion']},
  burst:{length:burstLength,target:[132,128],approved:'third',steps:[...comparisons,'third','baseline','guide']},
  camp:{length:stop+56,approved:'second',steps:[...comparisons,'guide',...steps.slice(1)]},
  torch:{length:stop+56,approved:'second',steps:[...comparisons,'guide','fade','wind',...steps.slice(1)]},
  jet:{length:jetLast+1,approved:'study',steps:[...steps,'guide']}
};

export const defaultStep=view=>smokeScenes[view].approved?'guide':'full';
export const selectionStep=view=>({native:'full',study:'full',second:'second',third:'third'})[smokeScenes[view].approved];
export function approvedColumn(view,step){
  const approved=smokeScenes[view].approved;
  if(!approved)return -1;
  return step==='guide'?0:passes[step].indexOf(approved);
}

function reduce(frame,amount){
  for(let i=0;i<frame.color.length;i++){
    const c=frame.color[i],a=round((c>>>24)*amount);
    frame.color[i]=a?(c&0xffffff)|(a<<24):0;
  }
  return frame;
}

// The soft brush is a control on the same trajectories as the selected rolls.
function air(seed,n,pass){
  const f=createFrame(264,216),p=painterFor(f);
  for(let i=0;i<9;i++){
    const rand=k=>hash(seed,3100+13*i+k);
    const start=i?1+Math.floor(rand(1)*6):0,life=51-start-((i*5)%9);
    const t=(n-start)/life;
    if(t<=0||t>=1)continue;
    const a=i*2.4+rand(2)*.7,phase=rand(3)*6.28;
    const out=(i?18+16*rand(4):1)*(1-exp(-5*t));
    const x=132+out*cos(a)+16*t*t+sin(phase+3*t)*5*t;
    const y=109+out*sin(a)*.8-(31+23*rand(5))*t*t;
    const size=i?10+8*rand(6):21;
    const r=size*(.22+.85*(1-exp(-7*t)));
    if(pass==='native')smokePuff(p,x,y,1-t,r/(.65+min(1,t*2.5)*.45+.4*t),0,false,1);
    else roll(f,{x,y,r,t,phase,spin:cos(a)<0?-1:1,depth:i/8},'air',pass);
  }
  if(pass==='study')limitOverlap(f,'air');
  return f;
}

function place(frame,part){
  if(!part)return;
  const tile=render(part),dx=part.point.x-part.pivot.x,dy=part.point.y-part.pivot.y;
  for(let i=0;i<tile.color.length;i++){
    const c=tile.color[i],l=tile.light[i];
    if(!c&&!l)continue;
    const x=i%tile.w+dx,y=Math.floor(i/tile.w)+dy;
    if(x<0||y<0||x>=frame.w||y>=frame.h)continue;
    const dest=y*frame.w+x;
    if(c)put(frame,dest,c,(c>>>24)/255);
    if(l)frame.light[dest]=l;
  }
}

// Each puff keeps its release position and velocity, even after a turn.
// A scheduled stop may affect the release itself. A contact event can
// only change the distance and cooling accumulated *after* the event.
export function paintWake(frame,seed,samples,pass,scheduledEnd,contact){
  const n=samples.length-1;
  for(let b=max(1,n-22);b<=n&&(contact===undefined||b<contact);b++){
    const point=samples[b].parts.orb?.point;
    if(b%2===0||!point)continue;
    const prev=samples[b-1].parts.orb.point;
    const rand=k=>hash(seed,4000+9*b+k);
    const life=15+rand(1)*7,age=n-b,t=age/life;
    const phase=rand(2)*6.28;
    const near=scheduledEnd===undefined?0:ease(0,7,b-scheduledEnd+7);
    const duration=1-((pass==='life'||pass==='second')?.58*near**3:0);
    const carry=pass==='advance'||pass==='second'?1-.85*near:1;
    let cooling=t/duration;
    let drag=pass==='still'?0:1.4*(1-exp(-age*.26))*carry;
    if(contact!==undefined&&n>contact&&b>contact-7){
      const before=contact-b,after=n-contact,weight=ease(7,0,before);
      // Integrate the remaining speed with stronger damping. The puff
      // never jumps back to where it would have been with foreknowledge.
      const remaining=exp(-before*.26),rate=.26+1.55*weight;
      drag=1.4*(1-remaining)+1.4*.26*remaining*(1-exp(-rate*after))/rate;
      cooling+=1.65*weight**2.5*(after-1+exp(-after))/life;
    }
    if(cooling>=1)continue;
    const x=point.x+(point.x-prev.x)*drag+sin(phase+t*4)*t*3;
    const y=point.y+(point.y-prev.y)*drag-15*t*t+sin(phase)*2;
    roll(frame,{x,y,r:(6+5*rand(3))*(.59+.58*(1-exp(-6*t))),t,phase,cooling,
      spin:b%4===1?-1:1,lean:.19},'trail',pass);
  }
  if(!['round','outline','relief'].includes(pass))limitOverlap(frame,'trail');
}

// Input consists of frame-zero through the current preview snapshot only.
export function paintContactWake(frame,seed,samples){
  const hit=samples.find(s=>s.events.some(e=>e.type==='contact'&&e.confirmed));
  paintWake(frame,seed,samples,'rim',undefined,hit?.n);
}

function trail(seed,route){
  const {states,stop,target}=scene({orb:'fire',trail:'smoke',burst:'fire'},route,seed);
  let hit;
  function renderTrail(n,pass,only,angle,impact){
    const f=impact?createFrame(480,270):createFrame(416,210);
    const parts=states[n]?.parts??{};
    if(pass==='native')place(f,parts.trail);
    else if(pass==='reactive')paintContactWake(f,seed,states.slice(0,n+1));
    else paintWake(f,seed,states.slice(0,n+1),pass,stop);
    if(!only)place(f,parts.orb);
    if(impact&&n>=stop){
      // Same single-hit foreground on both sides, without a second wake.
      hit??=secondEndingStudy(seed,route==='bend'?'turn':'normal','original');
      const tile=hit.readSecond(hit.stop+n-stop,'hit','effect');
      const dx=target.x-tile.w/2,dy=target.y-tile.h/2;
      for(let i=0;i<tile.color.length;i++){
        const c=tile.color[i],l=tile.light[i];
        if(!c&&!l)continue;
        const at=(Math.floor(i/tile.w)+dy)*f.w+i%tile.w+dx;
        if(c)put(f,at,c,(c>>>24)/255);
        if(l)f.light[at]=l;
      }
    }
    return f;
  }
  return {renderTrail,stop};
}

function burst(seed){
  const hit=secondEndingStudy(seed),timing={delay:0,rise:14};
  const original=coolingBurst(seed,timing),rising=risingBurst(seed,timing);
  const gradual=gradualBurst(seed,timing);
  return (n,pass,only)=>{
    // Relative to impact. The approved shot retains its own contact, wake
    // and flash. Only change the smoke after the wake has cooled completely.
    if(!only&&(pass==='native'||n<=17))return hit.readSecond(hit.stop+n);
    const plume=pass==='third'?gradual:pass==='second'?rising:original;
    const f=plume(n,'smoke');
    if(pass==='study')reduce(f,1-.48*ease(17,32,n));
    if(only)return f;
    for(const layer of ['fire','embers']){
      if(n>=34)break;
      const source=plume(n,layer);
      if(layer==='fire')f.light.set(source.light);
      for(let i=0;i<f.color.length;i++){
        const c=source.color[i];
        if(c>>>24)put(f,i,c,(c>>>24)/255);
      }
    }
    return f;
  };
}

function smallSource(view,seed,hold,aim){
  const jet=view==='jet',role=jet?'jet':'small';
  const study=jet?fireJet(seed,aim):hearthStudy(seed,view==='torch'?'guide':hold?'campGuide':'campGuideEnd');
  return (n,pass,only,angle)=>{
    let isolated;
    // Read the original projected parcels, including their inherited
    // velocities. Keep the foreground painter and its ordering untouched.
    function smokePass(frame,ash,tilt=0){
      if(pass!=='native'){
        frame.color.fill(0);
        for(const q of ash)if(q.smoke){
          const phase=jet?q.spin:q.phase,t=1-q.k;
          const motion=view==='torch'&&pass==='second';
          // A released tongue keeps its own speed through braking. Let
          // shear relax and move the tips by different amounts as it rises.
          const speed=motion?ease(28,106,Math.abs(q.vx))*Math.sign(q.vx):0;
          const wind=speed*(1-.68*t)*(.96+.34*cos(phase));
          const x=jet?q.x:q.px+foot[0]+wind*sin(phase+2*t)*4;
          const y=jet?q.y:q.py+foot[1]+wind*cos(phase)*2;
          const grow=.68+.62*(1-exp(-5*t));
          const r=q.size*grow*(1+.24*tilt);
          roll(frame,{x,y,r,t,phase,spin:sin(phase)<0?-1:1,
            lean:.34*sin(phase),wind,linger:pass==='linger'||pass==='second'},role,pass);
        }
        if(['study','linger','second'].includes(pass))limitOverlap(frame,role);
        if(tilt)reduce(frame,1-.6*tilt);
      }
      if(only){
        isolated=createFrame(frame.w,frame.h);
        isolated.color.set(frame.color);
      }
    }
    const full=jet?study.read(n,'all','second',smokePass):study.read(n,angle,'all',smokePass)[0];
    return only?isolated:full;
  };
}

export function smokeStudy(view,seed=53,{route='bend',hold=false,aim}={}){
  if(!Object.hasOwn(smokeScenes,view)||!validSeed(seed)||!['bend','normal'].includes(route))
    throw RangeError('Invalid smoke scene');
  const spec=smokeScenes[view],length=hold&&view==='camp'?loop:spec.length;
  const wake=view==='trail'?trail(seed,route):null;
  const lengthFor=layer=>wake&&layer==='impact'?wake.stop+burstLength:length;
  const renderPair=view==='ground'?(n,pass)=>{
    const f=paintStudy('smoke',n,seed);
    return pass==='native'?f:reduce(f,.72);
  }:view==='air'?(n,pass)=>air(seed,n,pass):wake?wake.renderTrail
    :view==='burst'?burst(seed):smallSource(view,seed,hold,aim);
  function read(n,step='full',layer='all',angle=30){
    const impact=wake&&layer==='impact';
    if(!Number.isInteger(n)||n<0||n>=lengthFor(layer)||!spec.steps.includes(step)||
      (!impact&&!['all','smoke'].includes(layer))||!Number.isInteger(angle)||angle<0||angle>90)
      throw RangeError('Invalid smoke frame');
    const selected=step==='guide'?[spec.approved]:passes[step];
    return selected.map(pass=>renderPair(n,pass,layer==='smoke',angle,impact));
  }
  return {length,lengthFor,read};
}
