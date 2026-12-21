// A named comparison of two intact orb drawings in the same casting context.
// The pre-roll is local to this study. Flight starts on the original shot event.
import {cycle,scene,standalone} from './combinations/forms.js';
import {render} from './combinations/render.js';
import {drawFlowOrb} from './orb-flow.js';
import {ease,fireInk,hash} from './study-paint.js';
import {validSeed} from '../../src/core/seed.js';

export const release=cycle;
export const cruise=release+8; // the second drawing reaches full lean here
export const castPhase=n=>n<release?'charge':n<cruise?'launch':'flight';

// Draw the same inward sparks behind both heads. Absolute sample times
// make the incoming paths reproducible on pause, loop and backwards seek.
function gather(part,frames){
  const {age,seed,pivot}=part;
  const power=.18+.82*ease(0,release-5,age);
  if(power<1)for(const {light} of frames){
    for(let i=0;i<light.length;i++){
      const value=light[i];
      if(!value)continue;
      const scale=shift=>Math.round(((value>>>shift)&255)*power);
      light[i]=scale(0)|(scale(8)<<8)|(scale(16)<<16);
    }
  }
  const width=frames[0].w;
  for(let j=0;j<20;j++){
    const rand=k=>hash(seed,300+j*5+k);
    const start=-5+rand(0)*22;
    const duration=10+rand(1)*5;
    const time=age-start;
    if(time<0||time>=duration)continue;
    const angle=(j+rand(2))*(Math.PI*2/20);
    const radius=43+rand(3)*12;
    const drift=(rand(4)-.5)*.54;
    for(let k=0;k<=12;k++){
      const t=(time-k*.14)/duration;
      if(t<0)break;
      const r=radius-(radius-14)*(.36*t+.64*t*t);
      const a=angle+drift*t;
      const x=pivot.x+Math.round(Math.cos(a)*r);
      const y=pivot.y+Math.round(Math.sin(a)*r);
      const i=y*width+x;
      // The head is painted first. A short cooling streak trails the spark.
      const ink=fireInk[Math.max(0,Math.round(3+4*t-k*.42))];
      for(const frame of frames)if(!frame.color[i])frame.color[i]=ink;
    }
  }
}

export function castStudy(seed=53,path='normal'){
  if(!validSeed(seed)||!['normal','bend'].includes(path))throw RangeError('Invalid cast study');
  const flight=scene({orb:'fire',trail:'fire',burst:'fire'},path,seed);
  const length=release+flight.stop;
  const cache=new Map();
  const ranges={
    all:[0,length],charge:[0,release],
    // Keep a little context on both sides of the release when looping it.
    launch:[release-6,cruise+4],flight:[cruise,length]
  };
  function read(n){
    if(!Number.isInteger(n)||n<0||n>=length)throw RangeError('Outside cast study');
    if(cache.has(n))return cache.get(n);
    const charging=n<release;
    const {orb,trail}=charging?{orb:standalone('orb','fire',seed,n)}:flight.states[n-release].parts;
    const base=render(orb);
    const {surface:flow}=drawFlowOrb(orb,charging?null:trail?.path??[]);
    if(charging)gather(orb,[base,flow]);
    const point=charging?flight.states[0].parts.orb.point:orb.point;
    const sample={base,flow,point,pivot:orb.pivot,trail:trail?render(trail):null};
    cache.set(n,sample);
    return sample;
  }
  return {length,read,ranges};
}
