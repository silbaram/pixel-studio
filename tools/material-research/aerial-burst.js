// A-5 composition experiment. Read the native flame only (no sparks or
// glare) and attach the smoke to that seed's expanding front in mid-air.
import {createFrame} from '../../upstream/src/core/fx.js';
import {hex} from '../../upstream/src/core/index.js';
import {stagger,residualHeat} from './residual-heat.js';
import {width as W,height as H,cx,ground,firePass,fireLayers,limitWhite,noise,ease,hash,put} from './study-paint.js';

export const length=60;
// Frames relative to each roll's birth. Keep motion and dissipation on
// the original clock so a slower reveal cannot stretch the explosion.
export const originalReveal=Object.freeze({delay:0,rise:6});
export function validReveal(r){
  return Number.isInteger(r?.delay)&&r.delay>=0&&r.delay<=4&&
    Number.isInteger(r.rise)&&r.rise>=4&&r.rise<=16;
}
const cy=ground.fire;
const {abs,atan2,cos,sin,exp,floor,round,min,max,sqrt,hypot}=Math;
const plane=()=>createFrame(W,H,-cx,-cy);
// Even the hottest smoke stays below the mid-flame orange (#ff6015).
const cold=['#211f2b','#302c37','#403943','#514750','#60555c','#706369','#817372'].map(c=>hex(c));
const warm=['#321e2a','#4b252d','#683034','#82322a','#9c4328','#b45629','#c36630'].map(c=>hex(c));
const charcoal=hex('#522833');
function mix(a,b,t){
  const channel=s=>round(((a>>>s)&255)*(1-t)+((b>>>s)&255)*t);
  return channel(0)|channel(8)<<8|channel(16)<<16;
}

// Follow the actual outer and inner flame pixels, including the underside.
// Read how far the front actually travelled in each direction between
// frames 4 and 8. Anchors are occupied cells, never a nominal floor.
function front(seed){
  const count=15,arc=2*Math.PI/count;
  const bands=Array.from({length:count},()=>({previous:0,points:[]}));
  for(const n of [4,8]){
    const fire=firePass(n,seed,'fire').color;
    for(let i=0;i<fire.length;i++){
      if(!(fire[i]>>>24))continue;
      const x=i%W-cx,y=floor(i/W)-cy,d=hypot(x,y);
      const band=bands[floor((atan2(y,x)+Math.PI)/arc)%count];
      if(n===4)band.previous=max(band.previous,d);
      else band.points.push({x,y,d});
    }
  }
  const rolls=[];
  for(const [sector,{previous,points}] of bands.entries()){
    if(!points.length)continue;
    points.sort((a,b)=>a.d-b.d);
    const tip=points.at(-1).d;
    const speed=max(0,(tip-previous)/4);
    const anchor=k=>points.reduce((a,b)=>abs(a.d-tip*k)<abs(b.d-tip*k)?a:b);
    function add(cell,outer){
      const rand=j=>hash(seed,1000+sector*32+j+(outer?0:16));
      const {x,y,d}=cell;
      const angle=atan2(y,x);
      rolls.push({
        x,y,d,outer,angle,phase:rand(0)*6.283,turn:rand(1)>.5?1:-1,
        born:outer?8+rand(2)*1.9:9.5+rand(2)*2.7,
        radius:outer?7+.13*tip+rand(3)*3:13+rand(3)*5,
        push:7*speed*(d/tip)*(outer?1:.58),
        lift:34+rand(5)*30,depth:rand(6)-.5,fade:(outer?21:26)+11*rand(7)
      });
    }
    add(anchor(.85),true);
    if(sector%2===0)add(anchor(.35),false);
  }
  return rolls.sort((a,b)=>a.depth-b.depth);
}

// Cool thin tongues before the centre. The 34-frame reference and the
// new drawing share the same original ignition, light, trajectory and gaps.
function cool(f,n){
  let x=0,y=0,heat=0;
  for(let i=0;i<f.color.length;i++){
    const c=f.color[i],a=c>>>24;
    if(!a)continue;
    const u=i%W-cx,v=floor(i/W)-cy;
    const radius=hypot(u,v);
    const loss=ease(14-.22*radius,20-.12*radius,n);
    const fade=1-ease(15-.11*radius,20,n);
    if(n>8){
      f.color[i]=mix(c,charcoal,loss*.93)|round(a*fade)<<24;
    }
    const weight=(f.color[i]>>>24)/255*(1-loss)*(.3+.7*((c>>>8)&255)/255);
    heat+=weight;x+=u*weight;y+=v*weight;
  }
  return {x:heat?x/heat:0,y:heat?y/heat:0,power:min(1,sqrt(heat/680))};
}

// A high-lift seed can carry the last curl past the top of the stage.
// Slow only rolls within six pixels of their travel limit. The paint
// loop accepts u²+v² <= 1.72, so the full textured edge stays inside.
const edgeRadius=sqrt(1.72);
function insideStage(offset,extent,space){
  const limit=space-2-edgeRadius*extent;
  const beyond=abs(offset)-(limit-6);
  if(beyond<=0)return offset;
  return Math.sign(offset)*(limit-6*exp(-beyond/6));
}

// Integrate a ramp up, steady drift and a long deceleration. Rolls that
// are already high can take longer to complete the same vertical travel.
function gradualRise(b,n){
  const start=17,up=6,down=10;
  const span=23+3*sin(b.phase)+13*ease(15,-15,b.y);
  const t=max(0,min(span,n-start)),left=span-t;
  const distance=span-(up+down)/2;
  if(t<up)return t*t/(2*up*distance);
  if(left<down)return 1-left*left/(2*down*distance);
  return (t-up/2)/distance;
}

// Smoke moves with the jet first. The radial impulse dies away while
// buoyancy and a weak crosswind gradually take over. No gravity plane.
function paintRoll(frame,b,n,light,reveal,rising){
  const age=n-b.born;
  if(age<=reveal.delay)return;
  const drag=1-exp(-age/7),rise=(age/49)**1.42;
  const fade=ease(b.fade,58.8,n);
  const opacity=ease(reveal.delay,reveal.delay+reveal.rise,age)*(1-fade)*.978;
  const spin=b.phase+b.turn*age*(b.spinRate??.093);
  const r=b.radius*(.42+.64*drag+.09*rise);
  const sx=r*(1.01+.1*sin(spin)),sy=r*(.96+.11*cos(spin));
  // Optional smoke study. Lift the inner pockets first, with the lower
  // rim trailing off to either side. Never punch out a screen-space mask.
  const lift=rising?ease(17,37+4*sin(b.phase),n):0;
  const vertical=rising==='gradual'?gradualRise(b,n):lift;
  const spread=lift*(b.outer?8:15)*Math.tanh(b.x*.14+sin(b.phase));
  // Large low rolls have the furthest to rise after the radial push.
  const low=lift?ease(10,38,b.y+b.push*sin(b.angle))*ease(10,21,b.radius):0;
  const x=insideStage(b.x+b.push*cos(b.angle)*drag+rise*16+(4+rise*8)*drag*sin(spin)+spread,sx,cx);
  const y=insideStage(b.y+b.push*sin(b.angle)*drag-b.lift*rise+(2+rise*6)*drag*cos(spin)
    -vertical*((b.outer?27+6*cos(b.phase):36+5*sin(b.phase))+14*low),sy,cy);
  const decay=ease(b.fade-6,59,n);
  const dx=light.x-x,dy=light.y-y;
  const dist=max(1,hypot(dx,dy));
  const power=light.power*(1-ease(24,53,dist));
  const root=1.58*r;
  const left=floor(cx+x-root),right=round(cx+x+root);
  const top=floor(cy+y-root),bottom=round(cy+y+root);
  for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
    const u=(col+.5-cx-x)/sx,v=(row+.5-cy-y)/sy;
    const d=u*u+v*v;
    if(d>1.72)continue;
    const a=spin*.48+b.turn*max(0,1-d*.7)**2*(1+drag*1.9);
    const s=u*cos(a)+v*sin(a),t=v*cos(a)-u*sin(a);
    const wave=noise(1.55*s+b.phase,1.55*t+8);
    const roll=noise(3*s+.65*wave,3*t+b.phase);
    const grain=noise(6*s+b.phase+.5*roll,6*t+wave);
    const edge=1-d+.45*wave+.24*roll+.11*grain;
    const crease=v+.17-.28*sin(4*u+spin)-.39*wave;
    const tear=decay*(.83-.41*wave+.22*roll+.12*grain);
    const skin=min(edge-tear,1.25-decay-.24*wave-.18*roll-.12*grain-.35*max(0,1-abs(crease)*2));
    if(skin<=0)continue;
    const z=sqrt(max(0,edge));
    // Point towards the current radiating flame, not the top of the puff.
    // Ambient sky light returns as the flame cools to neutral grey-brown.
    const facing=(u*dx+v*dy)/dist;
    let incident=power*ease(-.12,.85,facing+.18*z);
    if(light.reach){
      const distance=hypot(col-cx-light.x,row-cy-light.y);
      const reach=1-ease(.2,1.1,distance/light.reach-.22*wave);
      incident=max(incident,reach*(.57+.28*v+.24*wave+.14*roll)*light.tint);
    }
    const sky=(-.29*u-.62*v+.25*z)*(1-.78*power);
    const fold=.34*wave+.21*roll+.09*grain-.29*max(0,1-abs(crease)*4)*z;
    const level=min(6,max(0,floor(2.36+2.85*(sky+fold+.42*b.depth)+3.85*incident)));
    const c=incident>0?mix(cold[level],warm[level],min(1,incident*1.55)):cold[level];
    put(frame,row*W+col,c,opacity*(.44+.56*ease(0,.14,skin)));
  }
}

function over(target,source){
  for(let i=0;i<source.color.length;i++){
    const c=source.color[i];
    if(c>>>24)put(target,i,c,(c>>>24)/255);
  }
}

export function aerialBurst(seed,reveal=originalReveal){
  return makeBurst(seed,reveal,false);
}

export function coolingBurst(seed,reveal,cut=''){
  if(!['','burst-white','burst-embers'].includes(cut))throw RangeError('Invalid composition cut');
  return makeBurst(seed,reveal,true,cut);
}

export function risingBurst(seed,reveal){
  return makeBurst(seed,reveal,true,'',true);
}

export function gradualBurst(seed,reveal){
  return makeBurst(seed,reveal,true,'','gradual');
}

function makeBurst(seed,reveal,cooling,cut,rising=false){
  if(!Number.isInteger(seed))throw RangeError('Invalid explosion seed');
  if(!validReveal(reveal))throw RangeError('Invalid smoke reveal');
  const timing={delay:reveal.delay,rise:reveal.rise};
  const rolls=front(seed);
  if(cooling)stagger(rolls,seed);
  const white=cut==='burst-white';
  // Removing the dots leaves the heat source, smoke and airborne sparks intact.
  const retained=cooling?residualHeat(seed,{embers:cut!=='burst-embers'}):null;
  return (n,layer='all')=>{
    if(!Number.isInteger(n)||n<0||n>=length||!fireLayers.includes(layer))
      throw RangeError('Invalid explosion view');
    // Frame 8 already contains legacy smoke, so split from that point on.
    if(n<8)return firePass(n,seed,layer,white&&(layer==='fire'||layer==='all')?cut:'');
    const sparks=()=>n<34?firePass(n,seed,'embers'):plane();
    if(layer==='embers')return sparks();
    const fire=n<=20?firePass(n,seed,'fire'):plane();
    const light=retained?retained(fire,n):n<=20?cool(fire,n):{x:0,y:0,power:0};
    if(white&&n<=20)limitWhite(fire);
    if(layer==='fire')return fire;
    const frame=plane();
    if(n>8&&n<length-1)for(const b of rolls)paintRoll(frame,b,n,light,timing,rising);
    if(layer==='smoke')return frame;
    frame.light.set(fire.light);
    if(n<=20||(cooling&&n<34))over(frame,fire);
    if(n<34)over(frame,sparks());
    return frame;
  };
}
