// Research only. The flame is fed at the foot, independent of the projectile wake.
import {createFrame,createFx,painterFor} from '../../upstream/src/core/fx.js';
import * as campfire from '../../upstream/src/fx/fire/campfire.js';
import * as torch from '../../upstream/src/fx/fire/torch.js';
import {drift,ember,floorLight,noiseFor,smokePuff} from '../../upstream/src/fx/fire/_lib.js';
import {createVfxEventRuntime} from '../../src/core/event-runtime.js';
import {validSeed} from '../../src/core/seed.js';
import {ease,fireInk,hash,noise} from './study-paint.js';
import {fireStream} from './fire-trail.js';
import {secondFireTrailStudy} from './fire-trail-second.js';
import {cycle,fps} from './combinations/forms.js';

const {min,max,abs,round,sin,PI}=Math;
export const hearthSize=[228,160],foot=[114,116];
export const loop=90, stop=120, travel=[30,84];
const phase=n=>((n%loop)+loop)%loop;
const pulse=noiseFor(loop/fps);
const sparkColors=[6,4,2,0].map(i=>fireInk[i]);
const blank=()=>createFrame(...hearthSize);
const tone=v=>fireInk[min(6,max(0,round(v)))];

// Record a preview once so backwards seeking and stepping give the same positions.
function preview(seed){
  const runtime=createVfxEventRuntime({allowedOrigins:['preview'],bodyLifetime:6});
  const positions=[];
  for(let n=0;n<=stop;n++){
    if(n)runtime.advance(1/fps);
    const event={origin:'preview',sequence:n+1,eventId:'hearth-'+n,seed,entityId:1,generation:1};
    const result=runtime.dispatch(n===stop?{...event,type:'end',reason:'completed'}:
      {...event,type:n?'move':'shot',x:120*ease(...travel,n)-60,y:0});
    if(!result.accepted)throw Error(result.reason);
    const [body]=runtime.snapshot().bodies;
    if(body)positions.push(body.x);
  }
  if(positions.length!==stop)throw Error('Unexpected torch lifetime');
  return n=>positions[max(0,min(stop-1,n))];
}

function profile(seed,n,x){
  const t=phase(n)/fps;
  const wind=(h,k)=>pulse(t-h/57,2.7,seed+71*k);
  const sway=(h,k=1)=>ease(0,37,h)*(6*wind(h,k)+3*wind(h*.63,k+9));
  // The hotter foot follows immediately. As height increases, sample older
  // positions, including the last few moving samples during braking.
  function spine(h){
    const delay=h*.23,whole=Math.floor(delay),f=delay-whole;
    return x(n-whole)*(1-f)+x(n-whole-1)*f+sway(h);
  }
  return {spine,sway,wind,breath:pulse(t,2,seed+403)};
}

// A parcel only observes the source through its release frame. All velocities
// here are in px/s, not distance per rendered frame.
function releases(seed,x,end){
  const births=[];
  for(const smoke of [true,false]){
    const spacing=smoke?5:3;
    for(let b=-loop;b<end;b+=spacing){
      const id=phase(b)+(smoke?100:0);
      const rand=k=>hash(seed,2400+id*9+k);
      const birth=b+Math.floor(rand(0)*spacing);
      if(birth>=end)continue;
      const h=smoke?24+rand(1)*6:14+rand(1)*12;
      const from=profile(seed,birth,x).spine(h);
      const speed=(from-profile(seed,birth-1,x).spine(h))*fps;
      const sign=rand(2)<.5?-1:1;
      births.push({birth,smoke,x:from+sign*rand(3)*3,y:-h,
        vx:speed+sign*(smoke?4:11+rand(4)*13),vy:-(smoke?21:42+rand(5)*21),
        life:round(smoke?40+rand(6)*13:18+rand(6)*15),
        size:smoke?2.2+rand(7)*2:1+rand(7)*.7,phase:rand(8)*2*PI});
    }
  }
  return n=>births.flatMap(q=>{
    const age=n-q.birth;
    if(age<0||age>=q.life)return [];
    const [px,py]=drift(q.x,q.y,q.vx,q.vy,age/fps,0,q.smoke?-16:-25,3.3,1.2);
    return [{...q,age,px,py,k:1-age/q.life}];
  });
}

// The body has depth as well as height. At 90 degrees only its depth is
// visible. Detached particles instead project their own release offset.
function projection(angle){
  const rad=angle*PI/180,depth=sin(rad),up=Math.cos(rad);
  return {depth,up,scale:Math.hypot(up,.22*depth)};
}

// Near overhead the hot foot has a front as well as a back. Sample the
// same curved, flickering heat field on the coals and the first flame rows.
function footprint(seed,field,half,off,tilt){
  const heat=1-ease(0,17,off);
  return (base,x,z)=>{
    const d=Math.hypot(x,z),r=d/half;
    const weight=tilt*(1-ease(9,17,off))*(1-ease(.54,1,r))*(1-ease(0,5,-z));
    if(!weight)return base;
    // Widen the moving streaks away from the centre. Leave darker fissures
    // between the tips so the footprint doesn't become a glowing disk.
    const flow=field(d*1.65+z*.6);
    const grain=flow(5,x*5.4/(7+d)-z*.10),fine=flow(11,x*.42+z*.18);
    const coal=noise(seed%251+x*.42,z*.36);
    const core=5.9-6*r**1.36+(1.35+2*r)*grain+.7*fine+1.6*r*coal-5*(1-heat);
    return base+weight*(core-base);
  };
}

function coalBed(p,seed,footX,half,off,wind,breath,depth,revised,root){
  const loss=ease(0,21,off);
  if(loss===1)return;
  const reflected=revised?1-.40*depth:1;
  floorLight(p,footX,0,36,1+depth*24,fireInk[3],(.57+.06*breath)*(1-loss)*reflected);
  for(let i=-half;i<=half;i++){
    const radius=round(half*depth*Math.sqrt(1-(i/half)**2));
    // A narrow, broken lip of charcoal in front of the fire at low angles.
    const lip=revised&&abs(i)<half-1?round((1-depth)*(1.43+.93*noise(seed%251,i*.3))):0;
    let edge=-1;
    for(let j=-radius;j<=radius;j++){
      const z=j/(depth||1),rim=Math.hypot(i,z)/half;
      const coal=noise(seed%251+i*.42,z*.36);
      if(rim>.83+.22*coal&&abs(j)>1)continue;
      if(loss>ease(0,1,1-.46*min(1,rim)-.14*coal))continue;
      let hot=5.5-4.3*rim+1.7*coal+wind(i+j,4);
      if(revised){
        const flicker=wind(i+z,7);
        // The foreground stays darker than the moving patches near the core.
        hot+=depth*(1.25*flicker+1.1*coal)-.85*ease(0,half,z)-1.15*ease(.55,.94,rim);
      }
      const shade=hot-5*loss;
      p.px(footX+i,j,tone(root?root(shade,i,z):shade));
      edge=max(edge,j);
    }
    const lipHeight=edge<0?0:round(lip*(1-loss));
    for(let j=1;j<=lipHeight;j++){
      const ember=noise(seed%251+i*.52,j*.6);
      p.px(footX+i,edge+j,tone(.7+1.6*ember+.45*wind(i,4)-.34*j-1.9*loss));
    }
  }
}

function flame(p,seed,n,x,half,off,ground,revised,tilt){
  const {spine,sway,wind,breath}=profile(seed,n,x);
  const field=fireStream(seed,phase(n)*cycle/loop);
  const heat=1-ease(0,17,off);
  const loss=revised?ease(0,16,off):0;
  const view=projection(ground??0);
  const scale=revised?view.scale:1;
  const footX=x(n);
  const root=tilt?footprint(seed,field,half,off,tilt):null;
  if(ground!==null)coalBed(p,seed,footX,half,off,wind,breath,view.depth,revised,root);
  const rise=scale*(1-loss);
  p.glow(footX,-9*rise,31,fireInk[3],(.24+.035*breath)*heat);
  p.glow(footX,-3*rise,13,fireInk[5],.26*heat);
  const sign=hash(seed,2301)<.5?-1:1;
  // Clusters are specified as root fraction, height, shoulder radius, curl.
  const tongues=[[0,41,8,2],[-.63,27,4.8,-6],[.64,21,4,6],[.32,33,3.7,4]]
    .map(([root,height,r,bend],j)=>({
      root:sign*root*half,r,bend:sign*bend,
      height:height+(j?7:5)*wind(height,j+3)+breath*3
    }));
  // Sample the old vertical field at the projected height, one destination
  // row at a time. The crest settles while the root stays hot and attached.
  for(let row=0;rise>0&&row<=52*rise;row++){
    const h=row/rise;
    const cool=revised?ease(1,19,off+4*ease(0,7,off)*h/43):ease(0,9,off-h/2.6);
    if(cool===1)continue;
    const a=h?spine(h):round(footX),open=ease(0,10,h)*(1-.7*loss);
    const stream=field(h);
    const lobes=[];
    for(const [j,q] of tongues.entries()){
      const u=h/q.height;
      if(u>=1)continue;
      const center=q.root*(1-.65*u)+q.bend*u+open*(2.8*wind(h,8+j)+.45*sway(h,j+6));
      const radius=(1-open)*(j?.26:1)*(half+.35)+open*q.r*(1-u*u)*(.93+.14*wind(h,j+11));
      lobes.push({center,radius,u});
    }
    if(!lobes.length)break;
    for(let i=round(a)-24;i<=round(a)+24;i++){
      const dx=(i-a)/(1-.56*loss);
      const grain=stream(5,dx*.20),fine=stream(11,dx*.44);
      let depth=-Infinity;
      for(const l of lobes){
        const d=abs(dx-l.center+open*(1.6*grain+.65*fine));
        depth=max(depth,(l.radius-d)/max(2,l.radius)-.20*l.u);
      }
      depth+=open*(.34*grain+.17*fine)-cool*(revised?.38:.99);
      if(depth<0)continue;
      const color=.8+5.15*depth-1.45*h/43+1.05*grain+.45*fine-3.8*cool;
      p.px(i,-row,tone(root?root(color,i-footX,-row/view.depth):color));
    }
  }
  // The feed has stopped. Only a short bank of hot pixels remains at the foot.
  if(off>0&&off<17){
    const r=round(half*heat);
    for(let i=-r;i<=r;i++){
      const residual=4*heat-abs(i)/(r||1);
      p.px(footX+i,0,tone(root?root(residual,i,0):residual));
    }
  }
}

const still=()=>0;
function source(seed,moving,shutdown=moving){
  const x=moving?preview(seed):still;
  const particles=releases(seed,x,shutdown?stop:loop);
  function draw(n,half,angle=null,layer='all',revision=false,smokePass){
    if(!shutdown)n=phase(n);
    const revised=Boolean(revision);
    const frame=blank(),p=painterFor(frame).place(...foot);
    const ash=layer==='flame'?[]:particles(n);
    const view=revised&&angle!==null?projection(angle):null;
    const tilt=revision==='overhead'?ease(60,90,angle):0;
    if(view)for(const q of ash){
      const z=sin(q.phase)*(4+9*(1-q.k));
      q.py=q.py*view.up+z*view.depth;
      if(q.smoke&&tilt){
        // Keep a small upward cue when true vertical lift projects to zero.
        // Spread released puffs sideways instead of stacking them on the ash.
        const age=1-q.k;
        q.px+=tilt*Math.cos(q.phase)*(4+12*age);
        q.py-=tilt*(.72*z+6+14*age);
      }
    }
    for(const q of ash)if(q.smoke){
      // Offset two lobes along the parcel's own curl, never toward the live torch.
      const curl=sin(q.phase+.12*q.age)*q.size;
      const size=q.size*(1+.24*tilt),density=1-.6*tilt;
      smokePuff(p,q.px,q.py,q.k,size,fireInk[0],false,.28*density);
      smokePuff(p,q.px+curl,q.py-3,q.k,.74*size,fireInk[0],false,.19*density);
    }
    // Research seam after the native smoke, before the opaque fire and sparks.
    smokePass?.(frame,ash,tilt);
    const off=shutdown?n-stop:-1;
    if(layer!=='ash'&&off<30)flame(p,seed,n,x,half,off,angle,revised,tilt);
    for(const q of ash)if(!q.smoke)ember(p,q.px,q.py,q.k,q.size,sparkColors,q.phase+q.age*.64);
    return frame;
  }
  return {draw,particles,x,tip:n=>profile(seed,n,x).spine(34)};
}

function insert(f,x,y){
  const out=blank();
  for(const key of ['color','light'])for(let j=0;j<f.h;j++){
    out[key].set(f[key].subarray(j*f.w,(j+1)*f.w),(j+y)*out.w+x);
  }
  return out;
}
function reference(mod,seed,n){
  const f=createFrame(...mod.meta.size);
  const [x,y]=mod.meta.origin;
  const instance=createFx(mod,{seed,x,y});
  instance.update(n/fps);
  instance.draw(f);
  return insert(f,foot[0]-x,foot[1]-y);
}

export function hearthStudy(seed=53,view='width'){
  if(!validSeed(seed))throw RangeError('Invalid hearth seed');
  const fixed=source(seed,false,['campEnd','campPlusEnd','campGuideEnd'].includes(view));
  const moving=['move','torch2','guide'].includes(view)?source(seed,true):null;
  const shot=view==='contrast'||view==='contrast1'?secondFireTrailStudy(seed,'normal'):null;
  // 180 frames align the 90-frame study with both the 60-frame source torch
  // and the 36-frame flight without restarting the ambient fire early.
  const lengths={width:loop,still:loop,move:stop+56,camp:loop,torch:2*loop,contrast:2*loop,
    camp2:loop,campEnd:stop+56,torch2:stop+56,guide:stop+56,
    campPlus:loop,campPlusEnd:stop+56,campGuide:loop,campGuideEnd:stop+56,contrast1:2*loop};
  if(!Object.hasOwn(lengths,view))throw RangeError('Unknown hearth view');
  const length=lengths[view];
  function read(n,angle=30,layer='all',smokePass){
    if(!Number.isInteger(n)||n<0||n>=length||!(angle>=0&&angle<=90)||
      !['all','ash','flame'].includes(layer))throw RangeError('Invalid hearth sample');
    const camp=()=>fixed.draw(n,13,angle);
    const overhead=()=>fixed.draw(n,13,angle,layer,'overhead',smokePass);
    const narrow=()=>fixed.draw(n,4);
    switch(view){
      case 'width':return [fixed.draw(n,13,null,'flame'),fixed.draw(n,4,null,'flame')];
      case 'still':return [camp(),narrow()];
      case 'move':return [fixed.draw(n,4,null,layer),moving.draw(n,4,null,layer)];
      case 'guide':return [moving.draw(n,4,null,layer,'second',smokePass)];
      case 'torch2':return [moving.draw(n,4,null,layer),moving.draw(n,4,null,layer,'second')];
      case 'camp2':
      case 'campEnd':return [fixed.draw(n,13,angle,layer),fixed.draw(n,13,angle,layer,'second')];
      case 'campPlus':
      case 'campPlusEnd':return [fixed.draw(n,13,angle,layer,'second'),overhead()];
      case 'campGuide':
      case 'campGuideEnd':return [overhead()];
      case 'camp':return [reference(campfire,seed,n),camp()];
      case 'torch':return [reference(torch,seed,n),narrow()];
      case 'contrast1':
      case 'contrast':return [view==='contrast'?overhead():camp(),insert(shot.read(n%shot.length,'trail2','flow')[1],48,8)];
    }
  }
  return {read,length,fixed,moving};
}
