// Preview inputs are separate from flight art. One history is shared by the
// three outcomes; even the last strip uses only moves already received.
import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {createVfxEventRuntime} from '../../src/core/event-runtime.js';
import {validSeed} from '../../src/core/seed.js';
import {cycle,fps,previewRoute,standalone,wake} from './combinations/forms.js';
import {electricOrbStudy} from './electric-orb.js';
import {electricWake} from './electric-trail.js';
import {electricBurstStudy} from './electric-burst.js';
import {facetStudy} from './ice-facet.js';
import {iceWake} from './ice-trail.js';
import {withOrb} from './trail-overlay.js';
import {releasePainter} from './projectile-release.js';
import {ease} from './study-paint.js';

export const endings=['hit','expire','cancel'];
export const elements=['lightning','ice'];
export const routes=['normal','bend'];
export const stage={width:428,height:228};
const {round,hypot}=Math;
const {width,height}=stage;
const empty=()=>createFrame(width,height);

// A fixed input tape for scrubbing. Moving the signal never retimes a turn.
function record(route,seed,stop,reason){
  const rt=createVfxEventRuntime({allowedOrigins:['preview'],trailLifetime:20/fps});
  const samples=[];
  let distance=0,sequence=0;
  function send(type,fields){
    const ev={type,seed,origin:'preview',entityId:1,generation:1,sequence:++sequence,
      eventId:'projectile-'+sequence,...fields};
    const result=rt.dispatch(ev);
    if(!result.accepted)throw Error(result.reason);
  }
  for(let n=0;n<=stop;n++){
    if(n)rt.advance(1/fps);
    const pos=route.at(n);
    send(n?'move':'shot',{x:pos.x-16,y:pos.y});
    const {bodies:[body],trails}=rt.snapshot();
    const {x,y}=body;
    // A held display pose can have zero displacement at confirmation.
    const released=n===stop&&route.releaseVelocity;
    const vx=released?released.x:n?x-samples[n-1].x:0,vy=released?released.y:n?y-samples[n-1].y:0;
    distance+=hypot(vx,vy);
    samples.push({x,y,vx,vy,distance,...wake(body,trails)});
  }
  const {x,y,vx,vy}=samples.at(-1);
  const speed=hypot(vx,vy),ux=vx/speed,uy=vy/speed;
  // The projectile (radius 16) touches the test disk (radius 13) at its leading pole.
  const front=route.contact??{x:x+round(16*ux),y:y+round(16*uy)};
  const target={x:front.x+round(13*ux),y:front.y+round(13*uy)};
  if(reason==='hit'){
    send('contact',{...front,confirmed:true,attachment:'snapshot',duration:1});
    send('end',{reason:'hit'});
  }else send(reason,{x,y});
  const {impacts,bodies,lifecycles}=rt.snapshot();
  if(bodies.length||impacts.length!==Number(reason==='hit'))throw Error('Unexpected projectile state');
  return {samples,target,contact:impacts[0]??null,reason:lifecycles[0].endReason};
}

// The source frames share the original 88,72 pivot. An opaque head
// replaces the strip underneath, including its light (as in withOrb).
function place(out,source,x,y){
  const dx=x-88,dy=y-72;
  const p=painterFor(out);
  for(let i=0;i<source.color.length;i++){
    const c=source.color[i],l=source.light[i];
    if(!c&&!l)continue;
    const u=i%source.w+dx,v=Math.floor(i/source.w)+dy;
    if(u<0||v<0||u>=width||v>=height)continue;
    const k=v*width+u;
    if(c){out.color[k]=c;out.light[k]=l}
    else p.add(u,v,l);
  }
}

// Scale only the additive plane near contact. No target, paper or mode input.
function softenLight(out,contact,ice,age,core){
  const reduction=(ice?[.64,.55]:[.59,.7,.53])[age];
  if(!reduction)return;
  const {x,y}=contact,r=ice?33:38;
  // Ease off the existing attenuation only along the rim of the hot
  // centre and inside it. No new light source or change to the branches.
  const radius=[6,8,5][age],restore=core?[.08,.21,.06][age]:0;
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
    const k=(y+j)*out.w+x+i,c=out.light[k];
    if(!c)continue;
    const d=hypot(i,j);
    const factor=1-reduction*(1-ease(9,r,d))+restore*(1-ease(radius,radius+4,d));
    const ch=d=>round(((c>>>d)&255)*factor)<<d;
    out.light[k]=(c&0xff000000)|ch(0)|ch(8)|ch(16);
  }
}

export function projectileStudy(material,seed=53,path='normal',signal,track){
  if(!elements.includes(material)||!validSeed(seed)||!routes.includes(path))throw RangeError('Invalid shot');
  // The combat study supplies a recorded input tape, including a delayed contact.
  const route=track??previewRoute(path),stop=signal??route.stop;
  if(!Number.isInteger(stop)||stop<1||stop>route.stop)throw RangeError('Invalid signal');
  const events=Object.fromEntries(endings.map(e=>[e,record(route,seed,stop,e)]));
  const {samples,target,contact}=events.hit;
  const ice=material==='ice',orb=ice?facetStudy(seed):electricOrbStudy(seed);
  const strip=ice?iceWake:electricWake(seed);
  const burst=ice?null:electricBurstStudy(seed);
  const flight=new Map();
  function live(n){
    if(flight.has(n))return flight.get(n);
    const move=samples[n];
    const part={...standalone('trail',ice?'ice':'electric',seed,n),...move,age:n};
    const trail=n?strip(part,move.distance):createFrame(176,144);
    const head=ice?orb.read(n%cycle).third:orb.compareCharge(n%cycle)[1];
    const shot={head,trail,all:withOrb(trail,head)};
    flight.set(n,shot);
    return shot;
  }
  const last=samples.at(-1);
  let release,sideways;
  const length=stop+33;
  function read(n,end='hit',layer='all',version='first'){
    const core=version==='core'&&!ice&&end==='hit';
    if(!Number.isInteger(n)||n<0||n>=length||!endings.includes(end)||
       !['all','trail','front'].includes(layer)||(!core&&!['first','glow','shape','second'].includes(version)))
      throw RangeError('Invalid projectile frame');
    const out=empty(),age=n-stop;
    if(age<0){
      const {x,y}=samples[n];
      place(out,live(n)[layer==='front'?'head':layer],x,y);
      return out;
    }
    release??=releasePainter({ice,seed,last,geometry:orb.geometry,
      trail:live(stop).trail,head:live(stop-1).head});
    const revised=version==='shape'||version==='second'||core;
    if(layer!=='front')release.wake(out,end,age,revised);
    if(layer!=='trail'){
      release.front(out,end,age,events[end].contact,revised);
      if(burst&&end==='hit'&&age<burst.length){
        if(revised)sideways??=electricBurstStudy(seed,'burst',Math.atan2(last.vy,last.vx));
        place(out,(revised?sideways:burst).reference(age),contact.x,contact.y);
      }
      if(end==='hit'&&(version==='glow'||version==='second'||core))softenLight(out,contact,ice,age,core);
    }
    return out;
  }
  return {material,seed,path,stop,length,events,target,read};
}
