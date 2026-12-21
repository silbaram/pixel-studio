import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {hex,rng} from '../../upstream/src/core/index.js';
import {VOLT,zigzag,bowed,stroke,trace} from '../../upstream/src/fx/lightning/_lib.js';
import {width,height,tau} from '../style-scenes/brush.js';
import {cycle,standalone} from './combinations/forms.js';
import {render} from './combinations/render.js';

const C=VOLT.map(hex);
const polar=(angle,r)=>[r*Math.cos(angle),r*Math.sin(angle)];
const discharges=[[0,5],[11,6],[25,5]];

// Freeze the two contacts and their entire tree for one discharge. A second
// strike changes the energy, never the path or the random sequence.
function channel(seed,r,i,start,repeat){
  const R=rng(seed,310,i);
  const angle=rng(seed,309).range(0,tau)+i*2.4+R.range(-.24,.24);
  const other=angle+R.sign()*R.range(2.32,3.35);
  const contacts=[polar(angle,r+R.range(4,8)),polar(other,r+R.range(0,3))];
  const paths=contacts.flatMap(end=>zigzag(R,0,0,...end,.36,1.55).paths);
  // The longest surface arc connects back to the shell. Smaller forks
  // terminate in air, never at a floor or at a new target.
  const side=R.sign();
  const arc=bowed(R,...polar(angle+side*1.43,r),...contacts[0],side*8,.29,1.2);
  paths.push(...arc.paths);
  const slip=bowed(R,...contacts[1],...polar(other+side*R.range(.82,1.43),r-.8),-side*R.range(7,10),.29,0);
  paths.push({pts:slip.paths[0].pts,w:.55});
  const trunk=paths[0].pts;
  const root=trunk[Math.floor(trunk.length/2)];
  const fork=zigzag(R,...root,...polar(angle-side*.94,r+R.range(1,5)),.32,.7,.55);
  paths.push(...fork.paths);
  return {start,repeat,contacts,paths};
}

function power(age,repeat,restrike){
  if(age===2)return 1;
  if(age===3)return .68;
  if(restrike&&age===repeat)return .85;
  if(restrike&&age===repeat+1)return .54;
  return 0;
}

// The wake receives the same flashes as the selected orb, delayed by
// distance. Sampling an earlier frame must also work across the loop seam.
export function orbPower(n){
  return Math.max(...discharges.map(([start,repeat])=>power(((n-start)%cycle+cycle)%cycle,repeat,true)));
}

function draw(part,channels,restrike,branches,retainCharge=false){
  const {pivot,radius:r,age}=part;
  const frame=createFrame(width,height);
  const p=painterFor(frame).place(pivot.x,pivot.y);
  const live=channels.map(ch=>{
    const t=(age-ch.start+cycle)%cycle;
    return {...ch,t,k:power(t,ch.repeat,restrike)};
  }).filter(ch=>ch.t<16).sort((a,b)=>b.t-a.t);
  const peak=Math.max(...live.map(ch=>ch.k));
  // Research pass only. A live strike uses the original field and ink.
  const idle=retainCharge&&!peak;
  const phase=age*tau/cycle;
  // A dim field holds the sphere between strikes. Keep white for the
  // nucleus and the hot path, not for the entire circumference.
  p.circle(0,0,r,(d,a)=>{
    const curl=Math.cos(3*a-2*d+phase)+.48*Math.cos(7*a-phase);
    if(d>.94)return C[curl>.82?5:curl>-.38?3:1];
    if(d>.80&&curl>.2)return C[curl>1.17?4:2];
    const edge=d+.11*curl+.043*Math.cos(12*a+5*d);
    if(idle)return C[edge<.14?4:edge<.28?3:edge<.55?2:edge<.83?1:0];
    return C[edge<.21?3:edge<.47?2:edge<.76?1:0];
  });
  p.glow(0,0,31,C[3],.25+.11*peak);
  const hot=[];
  for(const {paths,contacts,t,k} of live){
    if(k){
      hot.push(...paths.filter(q=>branches||q.w===1));
      for(const point of contacts){
        p.circle(...point,1.4*k,C[6]);
        p.glow(...point,11,C[4],.56*k);
        if(k>.8){
          const [x,y]=point;
          p.line(x-2,y,x+2,y,C[6]);
          p.line(x,y-3,x,y+3,C[6]);
        }
      }
    }else{
      // The residual threads come from the same frozen channel. Keep the
      // trunks legible against the core and the tips blue against open air.
      if(idle&&t>=2&&t<11){
        for(const {pts,w} of paths)if(w===.55)
          trace(p,pts,C[t<8?4:3],1,0,Math.ceil((pts.length-1)*Math.min(1,(11-t)/4)));
      }
      for(const {pts,w} of paths){
        if(w<1)continue;
        const end=pts.length-1;
        const to=t<2?Math.ceil(end*(t+1)/2):end;
        const length=t<10?to:Math.ceil(end*(16-t)/7);
        if(idle){
          const inner=pts.findIndex(([x,y])=>Math.hypot(x,y)>r*.78);
          const split=inner<0?length:Math.min(length,inner);
          trace(p,pts,C[t<=11?5:4],1,0,split);
          trace(p,pts,C[t<=7?4:t<=11?3:2],1,split,length);
        }else trace(p,pts,C[t<=7?4:t<=11?3:2],1,0,length);
      }
    }
  }
  if(hot.length)stroke(p,{paths:hot},peak,C,.7,{light:.145});
  p.circle(0,0,1.8+peak*.65,C[6]);
  p.circle(0,0,1.35+peak*.47,C[7]);
  p.glow(0,0,13,C[4],.4+.12*peak);
  return frame;
}

export function electricOrbStudy(seed,initialAxis='orb'){
  const {radius}=standalone('orb','electric',seed,0);
  const channels=discharges.map(([start,repeat],i)=>channel(seed,radius,i,start,repeat));
  const cache=new Map();
  function sampleAt(n){
    if(!Number.isInteger(n)||n<0||n>=cycle)throw RangeError('Outside electric orb study');
    if(!cache.has(n)){
      const part=standalone('orb','electric',seed,n);
      cache.set(n,{part,full:draw(part,channels,true,true)});
    }
    return cache.get(n);
  }
  function read(n,axis=initialAxis){
    if(!['orb','restrike','branches'].includes(axis))throw RangeError('Unknown electric orb comparison');
    const sample=sampleAt(n);
    sample[axis]??=axis==='orb'?render(sample.part):draw(sample.part,channels,axis!=='restrike',axis!=='branches');
    return [sample[axis],sample.full];
  }
  function compareCharge(n){
    const {part,full}=sampleAt(n);
    return [full,orbPower(n)?full:draw(part,channels,true,true,true)];
  }
  return {length:cycle,read,reference:n=>sampleAt(n).full,compareCharge};
}
