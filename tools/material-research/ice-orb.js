// Native-scale ice only. Keep the footprint, pivot, glow and clock of the
// archived 5-4 drawing. No trail, flight state or impact is sampled.
import {cycle,standalone} from './combinations/forms.js';
import {render} from './combinations/render.js';
import {studyProfile} from '../style-lab/project.js';
import {hex} from '../../upstream/src/core/index.js';
import {hash} from './study-paint.js';

const {abs,cos,hypot,round,sin,PI}=Math;
export const icePalette=studyProfile('body','ice','detail').palette.map(v=>hex(v)>>>0);
const tau=2*PI;

// Angular planes in local pixels. The skew is chosen once per crystal.
// Adjacent planes share their boundary equations, including the thin bevel.
function cut(x,y,skew){
  const u=x+.61*y+skew,v=y-.39*x;
  const front=y+.27*x;
  const rim=hypot(x,y);
  if(rim>13.9)return y<0?(x<5?5:3):(x>5?4:2);
  if(u<-8){
    if(v>1)return 3;
    return front< -11?5:4;
  }
  if(u<-6.9&&front<3)return 6;
  if(front< -9)return u<1?4:5;
  if(front>9)return u<3?1:u<9?3:5;
  if(u>9)return v<0?2:3;
  if(u>8&&v<0)return 5;
  if(v>5){
    if(u<0)return v<6?5:2;
    return u>5?5:4;
  }
  if(u< -2)return v<0?5:3;
  if(u< -1.1&&v<2)return 4;
  if(v< -4)return 3;
  if(v< -3)return 6;
  if(u<4)return v<2?2:3;
  return v<0?3:4;
}

// These hairlines must stay in BOTH pictures when only the broad planes
// change. Otherwise a viewer could be responding to the loss of cracks.
function fracture(x,y,skew){
  if(y>1&&y<13&&abs(x+.58*y+skew-3.4)<.54)return y<9?5:4;
  if(y>6&&y<12&&abs(x-1.5*y+11.6+skew)<.58)return 4;
  if(x< -5&&abs(y-.25*x-3.4)<.47)return x< -9?5:6;
  if(x< -8&&y>0&&y<5&&abs(x+.78*y+8.5)<.51)return 4;
  if(y< -5&&x>0&&abs(x+.22*y-3.8-skew)<.55)return 6;
  if(x>6&&y<3&&abs(y+.89*x-8.4)<.58)return 5;
  return null;
}

function layout(frame,pivot,seed){
  const cells=[],buckets=icePalette.map(()=>[]);
  const {w,color}=frame;
  const skew=(hash(seed,1)-.5)*3;
  for(let i=0;i<color.length;i++){
    if(!color[i])continue;
    const x=i%w-pivot.x,y=Math.floor(i/w)-pivot.y;
    const edge=!color[i-1]||!color[i+1]||!color[i-w]||!color[i+w];
    const rim=edge||hypot(x,y)>=13.9;
    let tone=edge?(y+.55*x< -6?6:y+.55*x>5?1:2):cut(x,y,skew);
    if(!edge&&y>6&&x>1&&abs(x+y-17)<.6)tone=6;
    if(!edge&&y<0&&x< -4&&abs(x+y+19)<.6)tone=6;
    // Tiny fixed inclusions stay on the same face during the entire loop.
    const mark=rim?null:fracture(x,y,skew)??(hash(seed,i+19)>.986?Math.min(6,tone+2):null);
    if(mark!==null)tone=mark;
    const cell={i,x,y,locked:rim||mark!==null,tone,roundness:-hypot(x+5.2,y+6.8)+.005*x};
    cells.push(cell);
    if(!cell.locked&&tone>=2&&tone<=5)buckets[tone].push(cell);
  }
  // Sort once, before applying any moving reflection. Resorting the exposed
  // pixels each frame would make a supposedly rigid curved band wobble.
  const slots=cells.filter(c=>!c.locked).sort((a,b)=>a.roundness-b.roundness);
  const tones=slots.map(cell=>cell.tone).sort((a,b)=>a-b);
  const shared=new Set();
  slots.forEach((cell,i)=>{
    cell.curved=tones[i];
    if(cell.tone===cell.curved)shared.add(cell.i);
  });
  return {cells,buckets,shared};
}

// Sweep a narrow reflection over the facets. For the stationary control,
// pulse the same number of pixels on the same base tones, at a fixed angle.
function highlights(layout,phase,moving){
  const hits=new Map();
  const centre=moving?10*sin(phase-.85):-3;
  for(const tone of [2,3,4,5]){
    const pulse=.5+.5*cos(phase*2+tone*.65);
    const amount=round([0,0,11,16,14,8][tone]*(.36+.64*pulse));
    const candidates=layout.buckets[tone].map(({x,y,i})=>{
      const offset=[0,0,-1,1.4,-2.1,.5][tone];
      const distance=abs(x+.52*y-centre-offset)+.13*abs(y+3);
      return {i,distance};
    }).sort((a,b)=>a.distance-b.distance||a.i-b.i);
    for(const [j,{i}] of candidates.slice(0,amount).entries()){
      hits.set(i,j<amount*.26?7:tone===2?5:6);
    }
  }
  return hits;
}

function paint(base,layout,shine,roundInterior=false){
  const color=new Uint32Array(base.color.length);
  for(const {i,tone,curved} of layout.cells){
    const surface=roundInterior?curved??tone:tone;
    color[i]=icePalette[shine.get(i)??surface];
  }
  return {...base,color};
}

export function iceOrbStudy(seed=53){
  const first=standalone('orb','ice',seed,0);
  const reference=render(first);
  const geometry=layout(reference,first.pivot,seed);
  const cache=new Map();
  function read(n){
    if(!Number.isInteger(n)||n<0||n>=cycle)throw RangeError('Invalid ice frame');
    if(!cache.has(n)){
      const base=n?render(standalone('orb','ice',seed,n)):reference;
      const phase=tau*n/cycle;
      const sweep=highlights(geometry,phase,true);
      const fixed=highlights(geometry,phase,false);
      const facets=paint(base,geometry,sweep);
      // The two faces must lose exactly the same underlying tones to the
      // reflection, otherwise their brightness would vary with its position.
      const shared=new Map([...sweep].filter(([i])=>geometry.shared.has(i)));
      const round=paint(base,geometry,shared,true);
      const angular=paint(base,geometry,shared);
      const pulse=paint(base,geometry,fixed);
      cache.set(n,{base,facets,round,angular,pulse,sweep,fixed,shared});
    }
    return cache.get(n);
  }
  return {length:cycle,read,locked:geometry.cells.filter(c=>c.locked).map(c=>c.i)};
}
