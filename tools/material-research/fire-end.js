// Matched preview events, not gameplay collision detection. All three branches
// travel through the same last move before the owner is removed.
import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {createVfxEventRuntime} from '../../src/core/event-runtime.js';
import {validSeed} from '../../src/core/seed.js';
import {fps,materials,previewRoute,reach,standalone,wake} from './combinations/forms.js';
import {render} from './combinations/render.js';
import {secondWake,joinFlow} from './fire-trail-second.js';
import {drawFlowOrb} from './orb-flow.js';
import {withOrb} from './trail-overlay.js';
import {coolingBurst,length as burstLife} from './aerial-burst.js';
import {width,height,fireInk,ease,noise,hash,put} from './study-paint.js';

export const endings=['hit','expire','cancel'];
export const paths=['normal','near','turn','bend'];
export const wakeLife={hit:11,expire:15,cancel:5};
const {max,min,round,hypot}=Math;
const tones=new Map(fireInk.map((c,i)=>[c>>>0,i]));
const blank=()=>createFrame(width,height);
const jet=()=>createFrame(176,144);
const ash=t=>fireInk[max(0,min(8,round(t)))];

// The rotating 5-4 head uses its own ramp. Match its RGB to a cooling
// level only after release, without darkening every unrecognised colour.
export function heatOf(c){
  if(tones.has(c))return tones.get(c);
  let level=0,best=Infinity;
  for(const [ink,i] of tones){
    const delta=(shift)=>((c>>>shift)&255)-((ink>>>shift)&255);
    const d=delta(0)**2+delta(8)**2+delta(16)**2;
    if(d<best){level=i;best=d}
  }
  return level;
}

function record(seed,route,reason){
  const runtime=createVfxEventRuntime({allowedOrigins:['preview'],trailLifetime:20/fps});
  const {at,stop}=route;
  const frames=[];
  let distance=0,sequence=0;
  for(let n=0;n<=stop+burstLife;n++){
    if(n)runtime.advance(1/fps);
    function send(type,fields){
      const event={type,seed,origin:'preview',entityId:1,generation:1,sequence:++sequence,
        eventId:'ending-'+sequence,...fields};
      const result=runtime.dispatch(event);
      if(!result.accepted)throw Error(result.reason);
    }
    let sample;
    if(n<=stop){
      send(n?'move':'shot',at(n));
      const {bodies:[point],trails}=runtime.snapshot();
      if(n)distance+=hypot(point.x-frames[n-1].x,point.y-frames[n-1].y);
      const {x,y}=point;
      sample={x,y,distance,...wake(point,trails)};
      if(n===stop)send(reason,reason==='hit'?
        {x,y,confirmed:true,attachment:'snapshot',duration:burstLife/fps}:{x,y});
    }
    const state=runtime.snapshot();
    const [impact]=state.impacts;
    const {x,y}=sample??frames[stop];
    frames.push({x,y,sample,active:!!state.bodies.length,reason:state.lifecycles[0].endReason,
      impact:impact?{x:impact.x,y:impact.y,age:round(impact.age*fps)}:null,
      trails:state.trails.length});
  }
  return frames;
}

function flight(seed,n,s,orb){
  const trail={...standalone('trail','fire',seed,n),...s,age:n};
  const bare=n?secondWake(trail,s.distance/4,s.distance):jet();
  const part={...standalone('orb','fire',seed,n),age:n};
  if(orb==='original'){
    const head=render(part);
    return {all:withOrb(bare,head),head,bare};
  }
  const flow=drawFlowOrb(part,n?s.path:[]);
  return {all:joinFlow(bare,flow,n?s.path:[]),head:joinFlow(jet(),flow,n?s.path:[]),bare};
}

// At release each strip pixel keeps its world position and the distance
// already travelled along the sampled polyline. Nothing grows past a turn.
function distanceOnPath(x,y,path){
  let start=0,distance=0,nearest=Infinity;
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j];
    const dx=b.x-a.x,dy=b.y-a.y,len=hypot(dx,dy);
    const u=max(0,min(1,((x-a.x)*dx+(y-a.y)*dy)/(len*len)));
    const d=(x-a.x-dx*u)**2+(y-a.y-dy*u)**2;
    if(d<nearest){nearest=d;distance=start+len*u}
    start+=len;
  }
  return distance;
}

function detach(frame,seed,path){
  const parcels=[];
  const offset=hash(seed,3200)*137;
  frame.color.forEach((c,i)=>{
    if(!c)return;
    const x=i%frame.w-88,y=Math.floor(i/frame.w)-72;
    const d=distanceOnPath(x,y,path),old=d/reach;
    const curl=noise(offset+x*.17,y*.18),t=heatOf(c);
    // Round the open cut where the live ball used to hide the strip.
    const cross=Math.sqrt(max(0,x*x+y*y-d*d));
    const cap=d-.046*cross*cross+2.2*curl;
    const life=min(1,max(.08,.51-.44*old+.064*t+.28*curl-.35*(1-ease(0,12,d))));
    parcels.push({x,y,t,life,curl,cap});
  });
  return (age,reason,style)=>{
    const f=jet(),duration=wakeLife[reason],time=age/duration;
    if(age>=duration||style==='cut')return f;
    if(style==='fade'){
      for(let i=0;i<frame.color.length;i++){
        if(frame.color[i])put(f,i,frame.color[i],1-time);
      }
    }else{
      const p=painterFor(f).place(88,72);
      for(const q of parcels){
        const u=time/q.life;
        if(u>=1||q.cap<1+time*9)continue;
        // At rapid-fire clearance the thinning wake is exposed behind the
        // flame. Lift each column together without extending its lifetime.
        const rise=style==='columns'?.25*noise(offset+q.x*.082,0):.6*q.curl;
        const lift=(reason==='cancel'?1:7)*time**1.35*(1+rise);
        const heat=q.t*(1-.53*u)-.85*u-(reason==='cancel'?1.8:.55);
        p.px(q.x,q.y-round(lift),ash(min(heat,q.cap-time*9)));
      }
    }
    const k=style==='fade'?1-time:(1-time)**3*(reason==='cancel'?.22:.78);
    for(let i=0;i<f.light.length;i++)if(frame.light[i]){
      const c=frame.light[i];
      f.light[i]=round((c&255)*k)|(round((c>>>8&255)*k)<<8)|(round((c>>>16&255)*k)<<16);
    }
    return f;
  };
}

// Expiry has no impact, radial flash or new emitter. The last hot surface
// breaks apart in place, lifting only the heat already present at release.
function spent(head,age,seed){
  const f=jet(),p=painterFor(f).place(88,72);
  const offset=hash(seed,3240)*100;
  if(age>=12)return f;
  const t=age/12;
  for(let y=-23;y<=23;y++)for(let x=-23;x<=23;x++){
    const color=head.color[(y+72)*head.w+x+88];
    if(!color)continue;
    const grain=noise(x*.18+offset,y*.14);
    const r=hypot(x,y)/16;
    const life=min(1,.83-.48*r+.31*grain-.10*y/16);
    if(t>=life)continue;
    const u=t/life;
    const index=(72+y-round(t*t*(9+4*grain)))*f.w+x+88;
    put(f,index,ash(min(6,heatOf(color))*(1-.71*u)-.8*u),(color>>>24)/255);
  }
  p.glow(0,-4*t,24,fireInk[3],.5*(1-ease(0,.65,t)));
  return f;
}

export function combine(wake,front){
  const result=blank();
  const p=painterFor(result);
  for(const f of [wake,front])if(f){
    const dx=(width-f.w)/2,dy=(height-f.h)/2;
    for(let i=0;i<f.color.length;i++){
      const c=f.color[i],l=f.light[i];
      if(!(c||l))continue;
      const x=i%f.w+dx,y=Math.floor(i/f.w)+dy;
      if(c)put(result,y*width+x,c,(c>>>24)/255);
      if(l)p.add(x,y,l);
    }
  }
  return result;
}

// The historical comparison passes a numeric rate as argument four to
// every factory. Only a named research track may override its route.
export function fireEndStudy(seed=53,path='normal',orb='flow',{track}={}){
  if(!validSeed(seed)||!paths.includes(path)||!['flow','original'].includes(orb))throw RangeError('Invalid fire ending');
  const route=track??previewRoute(path==='turn'?'cancel':path);
  const {stop}=route;
  const states=Object.fromEntries(endings.map(reason=>[reason,record(seed,route,reason)]));
  const length=states.hit.length,release=states.hit[stop].sample;
  const end=flight(seed,stop,release,orb);
  const cool=detach(end.bare,seed,release.path);
  const burst=coolingBurst(seed,{delay:0,rise:14});
  // Only cache the current sample. A whole sequence of three full-size
  // comparisons otherwise retains hundreds of MB when the tab is idle.
  let current=-1,shot,impact,original;
  function read(n,reason='hit',layer='all',style='cool',legacy=false){
    if(!Number.isInteger(n)||n<0||n>=length||!endings.includes(reason)||
      !['all','wake','effect'].includes(layer)||!['cut','fade','cool','columns'].includes(style))
      throw RangeError('Invalid fire ending sample');
    const state=states[reason][n];
    if(current!==n){current=n;shot=impact=original=null}
    if(state.active){
      shot??=flight(seed,n,state.sample,orb);
      return combine(null,layer==='wake'?shot.bare:layer==='effect'?shot.head:shot.all);
    }
    const age=n-stop;
    const tail=layer!=='effect'&&state.trails?cool(age,reason,style):null;
    let front=null;
    if(layer!=='wake'){
      if(state.impact){
        const j=state.impact.age;
        if(!legacy)front=impact??=burst(j);
        else if(j<materials.fire.life)front=original??=render(standalone('burst','fire',seed,j));
      }else if(reason==='expire')front=spent(end.head,age,seed);
    }
    return combine(tail,front);
  }
  return {seed,path,orb,states,stop,length,read};
}
