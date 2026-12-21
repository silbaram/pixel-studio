import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {hex,rng} from '../../upstream/src/core/index.js';
import {VOLT,zigzag,bowed,stroke} from '../../upstream/src/fx/lightning/_lib.js';
import {width,height} from '../style-scenes/brush.js';
import {validSeed} from '../../src/core/seed.js';
import {cycle,reach,scene,standalone} from './combinations/forms.js';
import {follow,render} from './combinations/render.js';
import {withOrb} from './trail-overlay.js';
import {electricOrbStudy,orbPower} from './electric-orb.js';

const C=VOLT.map(color=>hex(color)>>>0);
const pitch=24;
const scroll=6;
const count=cycle*scroll/pitch;

// Pin bends to distance travelled, not to the moving head. In the stationary
// view the entire pattern moves past the attachment once per 36-frame loop.
function buildChannel(seed){
  const nodes=Array.from({length:count},(_,i)=>rng(seed,511,i).range(-4,4));
  return nodes.map((y,i)=>{
    const R=rng(seed,512,i);
    const trunk=zigzag(R,0,y,-pitch,nodes[(i+1)%count],.31,.8);
    const pts=trunk.paths[0].pts;
    const start=pts[R.int(2,5)],side=R.sign();
    const tip=[start[0]-R.range(15,26),side*R.range(7,15)];
    const fork=zigzag(R,...start,...tip,.19,.64,.55);
    const paths=[...trunk.paths,...fork.paths];
    if(R.chance(.33)){
      const arc=bowed(R,...start,...pts.at(-1),side*R.range(6,9),.24,0);
      paths.push({pts:arc.paths[0].pts,w:.55});
    }
    return paths;
  });
}

function liveStrip(part,channel,travel){
  const {pivot,age}=part;
  const f=createFrame(width,height);
  const p=painterFor(f).place(pivot.x,pivot.y);
  const paths=[];
  for(let i=Math.floor((travel-reach)/pitch);i<=Math.ceil(travel/pitch)+1;i++){
    const span=channel[(-i%count+count)%count];
    for(const {pts,w} of span){
      if(w<1&&pts[0][0]+i*pitch>travel)continue;
      const points=pts.map(([x,y])=>{
        const dx=x+i*pitch-travel;
        return [dx,y*Math.min(1,Math.max(0,-dx/12))];
      });
      paths.push({pts:points,w});
    }
  }
  // A thin secondary arc stretches out behind the head for six frames.
  const phase=Math.floor((age%cycle)/6);
  const R=rng(part.seed,513,phase);
  const offset=R.sign()*R.range(8,14);
  const jet=bowed(R,0,0,-R.range(32,47),offset,-offset*.48,.22,.42);
  const extension=.65+.13*(age%6);
  paths.push(...jet.paths.map(({pts,w})=>({w:w*.55,pts:pts.map(([x,y])=>[x*extension,y])})));
  stroke(p,{paths},1,C,.78,{light:.25});
  p.glow(0,0,18,C[4],.7);
  // Resolve the stroke before dimming it so the brightest line wins at
  // junctions. The white pulse advances faster than the cooling blue path.
  for(let d=0;d<=Math.ceil(part.length);d++){
    const delay=d/16,t=age-Math.floor(delay),u=delay%1;
    const flash=orbPower(t)*(1-u)+orbPower(t-1)*u;
    const heat=(1-Math.pow(d/part.length,1.24))*(.72+.81*flash);
    for(let y=-30;y<=30;y++){
      const j=(pivot.y+y)*width+pivot.x-d;
      const ink=f.color[j],light=f.light[j];
      if(ink===C[7])f.color[j]=heat>.5?C[7]:heat>.34?C[5]:heat>.18?C[4]:heat>.08?C[3]:0;
      else if(ink===C[5])f.color[j]=heat>.54?C[5]:heat>.32?C[3]:0;
      else if(ink===C[4])f.color[j]=heat>.69?C[5]:heat>.42?C[4]:heat>.26?C[3]:0;
      else if(ink)f.color[j]=heat>.57?C[2]:0;
      if(light){
        f.light[j]=0;
        if(heat>.2)p.add(pivot.x-d,pivot.y+y,light,heat);
      }
    }
  }
  return f;
}

export const trailRoutes=['solo','normal','bend'];

// Sample the same channel from a live move, including the terminal move
// that is already absent from the archived preview's body list.
export function electricWake(seed){
  const channel=buildChannel(seed);
  return (part,travel)=>follow(liveStrip(part,channel,travel),{...part,length:reach});
}

export function electricTrailStudy(seed,route='solo'){
  if(!validSeed(seed)||!trailRoutes.includes(route))throw RangeError('Invalid electric trail study');
  const flight=route==='solo'?null:scene({orb:'electric',trail:'electric',burst:'electric'},route,seed);
  const length=flight?.stop??cycle;
  const sampleWake=electricWake(seed);
  const orb=electricOrbStudy(seed);
  const cache=new Map();
  const point=n=>flight?.states[n].parts.orb.point;
  const distances=[0];
  for(let n=1;n<length;n++){
    const a=point(n-1),b=point(n);
    distances.push(distances[n-1]+(flight?Math.hypot(b.x-a.x,b.y-a.y):scroll));
  }
  function read(n,axis='trail',showOrb=false){
    if(axis!=='trail'||!Number.isInteger(n)||n<0||n>=length)throw RangeError('Outside electric trail study');
    if(!cache.has(n)){
      const part=flight?flight.states[n].parts.trail:standalone('trail','electric',seed,n);
      // No wake on the launch frame. Keep the native spacing of the new
      // strip even while the available history is shorter than its reach.
      const pair=part?[render(part),sampleWake(part,distances[n])]
        :[createFrame(width,height),createFrame(width,height)];
      cache.set(n,{pair});
    }
    const sample=cache.get(n);
    if(!showOrb)return sample.pair;
    sample.preview??=sample.pair.map(f=>withOrb(f,orb.reference(n%cycle)));
    return sample.preview;
  }
  return {length,read,point,route};
}
