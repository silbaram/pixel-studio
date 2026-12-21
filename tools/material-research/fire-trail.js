import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {validSeed} from '../../src/core/seed.js';
import {width,height} from '../style-scenes/brush.js';
import {cycle,reach,scene,standalone} from './combinations/forms.js';
import {follow,render} from './combinations/render.js';
import {drawFlowOrb} from './orb-flow.js';
import {ease,fireInk,hash,noise} from './study-paint.js';
import {withOrb} from './trail-overlay.js';

const {abs,min,max,round,sin,cos,PI}=Math;
const ink=t=>fireInk[min(8,max(0,round(t)))];
const speed=4; // native pixels per frame, matching the direction study

// Wrap the field along the trail, never crossfade the two ends of a loop.
// A ridge travels away from the orb while the centreline stays on its path.
function stream(seed,age){
  const offset=hash(seed,801)*2*PI,level=hash(seed,802)*256;
  return d=>{
    const a=offset+2*PI*(d-age*speed)/(cycle*speed);
    const u=cos(a),v=sin(a);
    return (scale,y)=>noise(47+scale*u,level+scale*v+y);
  };
}

function sparks(p,seed,age){
  for(let i=0;i<13;i++){
    const rand=k=>hash(seed,810+i*5+k);
    const t=(age*(i%3===0?3:2)/cycle+rand(0))%1;
    const side=i%2?-1:1;
    const start=12+rand(1)*12;
    const d=start+(reach-start)*t;
    const y=side*(5+rand(2)*5+t*(2+rand(3)*7))-3*t*t;
    const length=round((1.5+rand(4)*5)*ease(0,.16,t)*(1-ease(.42,.96,t)));
    if(!length)continue;
    // The hot end leads the little streak as it travels down the wake.
    for(let j=0;j<length;j++){
      p.px(-round(d)+j,round(y-side*.2*j),ink(6.3-4*t-3*j/length));
    }
  }
}

function paintStrip({seed,age,pivot}){
  const f=createFrame(width,height);
  const p=painterFor(f).place(pivot.x,pivot.y);
  const field=stream(seed,age);
  sparks(p,seed,age);
  for(let d=0;d<=reach;d++){
    const t=d/reach,wind=field(d),open=ease(6,30,d);
    // Cool the last tongues to a point before the path sampler ends.
    const loss=5.5*ease(reach-12,reach,d);
    const fold=wind(1.7,0),tip=wind(3.5,9);
    const radius=10.2*(1-t)**1.3+open*(1.15*fold+1.6*tip);
    const spine=1.25*open*fold;
    // Independent folds lift off the two sides of the hotter, steady core.
    for(let y=-16;y<=16;y++){
      const h=abs(y-spine),side=y<0?-1:1;
      const grain=wind(6.8,y*.38+21);
      const roll=wind(2.8,side*5+y*.19);
      const ripple=wind(4.7,side*11+y*.25);
      const depth=radius-h+1.75*roll+.86*grain;
      const arm=4.5-6.1*t-abs(h-(8.1-3*t+1.5*roll))+
        2.65*ripple+1.36*roll+.7*grain;
      const edge=max(depth,arm)-loss;
      if(edge<0)continue;
      const core=8.6-9.1*t-.75*h+1.1*roll+.92*grain+.68*tip;
      const skin=1.08*arm+.92*grain+.8*ripple;
      const tone=min(8.1-6.7*t,edge*1.65+.1,max(core,skin));
      p.px(-d,y,ink(tone));
    }
    if(d%6===0&&d<66)p.glow(-d,0,17-10*t,fireInk[3],.36*(1-t));
  }
  return f;
}

// The second study reuses the original samples and travel history.
export {paintStrip as firstFireStrip,stream as fireStream,sparks as trailSparks};

export function fireTrailSource(seed,route){
  if(!validSeed(seed)||!['solo','normal','bend'].includes(route))throw RangeError('Invalid fire trail study');
  const flight=route==='solo'?null:scene({orb:'fire',trail:'fire',burst:'fire'},route,seed);
  const length=flight?.stop??cycle;
  const point=n=>flight?.states[n].parts.orb.point;
  const partsAt=n=>flight?flight.states[n].parts:{
    trail:standalone('trail','fire',seed,n),orb:standalone('orb','fire',seed,n)
  };
  return {length,point,partsAt};
}

export function fireTrailStudy(seed=53,route='solo'){
  const {length,point,partsAt}=fireTrailSource(seed,route);
  const cache=new Map();
  function read(n,axis='trail',head=false){
    if(axis!=='trail'||!Number.isInteger(n)||n<0||n>=length)throw RangeError('Outside fire trail study');
    if(![false,'flow','original'].includes(head))throw RangeError('Unknown fire orb');
    const {trail:part,orb}=partsAt(n);
    if(!cache.has(n)){
      const pair=part?[render(part),follow(paintStrip(part),part)]
        :[createFrame(width,height),createFrame(width,height)];
      cache.set(n,{pair});
    }
    const sample=cache.get(n);
    if(!head)return sample.pair;
    if(!sample[head]){
      const body=head==='original'?render(orb):drawFlowOrb(orb,route==='solo'?null:part?.path??[]).surface;
      sample[head]=sample.pair.map(f=>withOrb(f,body));
    }
    return sample[head];
  }
  return {read,length,route,point};
}
