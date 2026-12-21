// A continuous jet in world space. The source has a pose, each release has
// its own clock. Seeking a frame doesn't depend on visiting earlier frames.
import {createFrame,createFx,painterFor} from '../../upstream/src/core/fx.js';
import * as original from '../../upstream/src/fx/fire/flamethrower.js';
import {drift,smokePuff,spark,noiseFor} from '../../upstream/src/fx/fire/_lib.js';
import {validSeed} from '../../src/core/seed.js';
import {ease,fireInk,hash,noise} from './study-paint.js';
import {coolingField,exposure,wisp} from './fire-jet-second.js';

const {PI,round,min,max,cos,sin,sqrt,floor,ceil}=Math;
const {fps,options}=original.meta;
const period=round(original.meta.duration*fps);
export const loop=2*period,turn=loop*2,stop=turn+72,last=stop+72;
const down=turn+47;
export const width=240,height=224;
const blank=()=>createFrame(width,height);
const phase=n=>((n%loop)+loop)%loop;
const pulse=noiseFor(loop/fps);
const sparks=[6,4,2,0].map(i=>fireInk[i]);

// Aim around a pivot. Only the mouth stays attached to this moving point.
export function nozzle(n){
  const d=n-turn;
  const angle=(-20*ease(0,14,d)+34*ease(turn+17,down,n)-14*ease(50,64,d))*PI/180;
  const dx=cos(angle),dy=sin(angle);
  return {angle,x:18+28*dx,y:126+28*dy,dx,dy};
}

function reference(seed,n){
  const f=blank();
  const {angle,x,y}=nozzle(n);
  const fx=createFx(original,{x,y,angle,seed});
  fx.update(min(n,stop)/fps);
  if(n>=stop){
    fx.stop();
    fx.update((n-stop)/fps);
  }
  if(!fx.done())fx.draw(f);
  return f;
}

// Speed and nominal reach come from the original. Once the fuel loses thrust
// the plume rolls back against the flow. Buoyancy always points upwards.
function release(seed,birth,track){
  const mouth=track?track.pose(birth):nozzle(birth);
  const t=phase(birth)/fps;
  const wind=i=>pulse(t,i===1?2.2:4.2,seed+121*i);
  return {...mouth,birth,pressure:wind(1),bend:wind(2),roll:wind(3)};
}
// This study has one downward sweep. Once the mouth turns back, the old
// stream stays exposed instead of heating back up as the angle closes.
const peakAngle=nozzle(down).angle;
function separation(q,age,aim,track){
  if(track)return track.exposure(q,age);
  return exposure(q,age,q.birth<=down&&q.birth+age>=down?peakAngle:aim);
}
function centre(q,age,exposed=0){
  const u=age/(2*options.reach*fps/options.speed),open=ease(0,18,age);
  const reach=options.speed/fps*age*(1-u/2)+q.pressure*6*open-12*ease(21,31,age)*(1-exposed)
    -exposed*11*ease(9,24,age);
  const offset=open*(q.bend*5+q.roll*2);
  return {x:q.x+q.dx*reach-q.dy*offset,
    y:q.y+q.dy*reach+q.dx*offset-23*u*u*u*(1-.72*exposed)};
}

// The outer lip occasionally throws off a hot drop. Smoke breaks away much
// later on the rising curl. Integrate the velocity at separation, never the
// current angle of the nozzle.
function debris(seed,plume=false,track){
  const pieces=[];
  for(const smoke of [false,true]){
    const spacing=smoke?3:1;
    for(let b=0;b<stop;b+=spacing){
      const rand=i=>hash(seed,8100+phase(b)*17+(smoke?8:0)+i);
      // Stratify the second smoke study in pairs of irregularly spaced
      // releases, without moving sparks or breaking the 96-frame loop.
      const grouped=plume&&smoke;
      const birth=grouped?b-b%6+floor(rand(0)*6):b+floor(rand(0)*spacing);
      const q=release(seed,birth,track);
      let delay=smoke?19+floor(rand(1)*6):4+floor(rand(1)*12);
      const drag=age=>grouped?separation(q,age,track?0:nozzle(birth+age).angle,track):0;
      if(grouped){
        for(let a=15;a<delay;a++)if(a>=24-9*drag(a)){delay=a;break}
      }
      const at=centre(q,delay,drag(delay)),prev=centre(q,delay-1,drag(delay-1));
      const side=rand(2)<.5?-1:1;
      const offset=side*(smoke?rand(3)*7:delay*.8);
      pieces.push({start:birth+delay,birth,smoke,
        x:at.x-q.dy*offset,y:at.y+q.dx*offset,
        vx:(at.x-prev.x)*fps,vy:(at.y-prev.y)*fps+side*(smoke?6:40+rand(4)*46),
        life:smoke?28+floor(rand(5)*16):9+floor(rand(5)*8),
        size:grouped?2.4+rand(6)**1.4*6.2:3+rand(6)*3.6,spin:rand(7)*2*PI});
    }
  }
  return n=>pieces.flatMap(q=>{
    const age=n-q.start;
    if(age<0||age>=q.life)return [];
    const [x,y,vx,vy]=drift(q.x,q.y,q.vx,q.vy,age/fps,0,q.smoke?-30:116,q.smoke?4:3.6,q.smoke?4:1.8);
    return [{...q,x,y,vx,vy,age,k:1-age/q.life}];
  });
}

// Accumulate heat in one field before quantizing. A changing radius and
// offset on either side let tongues merge back into the core.
function jet(frame,p,seed,n,{cooling,motion},track){
  const {w:width,h:height}=frame;
  const heat=new Float32Array(width*height);
  // For the aim experiment the strongest release owns the local grain and
  // cooling coordinates. Turning the nozzle cannot rotate old fuel.
  const owners=track?new Array(heat.length):null;
  let parcel;
  const aim=track?0:nozzle(n).angle;
  const erode=cooling&&n>stop+3?coolingField(seed,n-stop):null;
  function add(x,y,r,hot){
    if(r<.5||hot<=0)return;
    const inv=1/(r*r);
    for(let j=max(0,ceil(y-r));j<=min(height-1,floor(y+r));j++){
      const row=(j-y)**2;
      for(let i=max(0,ceil(x-r));i<=min(width-1,floor(x+r));i++){
        const d=(row+(i-x)**2)*inv;
        if(d>=1)continue;
        const index=j*width+i;
        const value=hot*(1-d);
        if(owners&&value>heat[index])owners[index]=parcel;
        heat[index]=max(heat[index],value);
      }
    }
  }
  // Fill the swept cross-section (both lips as well as the core) only
  // between live neighbours. Project texture across the moving ribbon so
  // its transverse grain doesn't reset at each quarter-frame pivot.
  const prior=[];
  function sweep(slot,q,x,y,r,fuel){
    parcel=q;
    if(track?.bridge){
      const a=prior[slot],rawX=x,rawY=y;
      // A fast source leaves less fuel per pixel. Form coherent wisps
      // along the release history, rather than a new knot per sample.
      if(track.limit&&a&&n<stop){
        const dx=x-a.rawX,dy=y-a.rawY;
        const d=Math.hypot(dx,dy),fast=ease(6,12,d);
        if(d>0){
          const grain=track.limit==='grain'?noise(seed+q.birth*1.26,slot+phase(n)*.09):0;
          const meander=grain*ease(3,10,d)*min(6,r*1.3);
          x+=meander*dy/d;y-=meander*dx/d;
          r*=1-fast*(.15-.39*grain);
          fuel*=1-fast*(.4-.4*grain);
        }
      }
      prior[slot]=r>.5&&fuel>0?{x,y,r,fuel,q,rawX,rawY}:null;
      if(a&&prior[slot]){
        const len=Math.hypot(x-a.x,y-a.y);
        const count=Math.min(32,Math.ceil(len/1.2));
        for(let i=1;i<count;i++){
          const t=i/count;
          const birth=a.q.birth+(q.birth-a.q.birth)*t;
          parcel={...track.pose(birth),birth,axis:q.axis};
          const radius=a.r+(r-a.r)*t,power=a.fuel+(fuel-a.fuel)*t;
          const u=a.x+(x-a.x)*t,v=a.y+(y-a.y)*t;
          if(!track.limit||n>=stop){add(u,v,radius,power);continue}
          // Bound the span of a new bridge to the scale of its live
          // neighbours. Never stretch one release across a camera-sized jump.
          const span=min(t,1-t)*len,reach=min(6.25,.7*radius+4.3);
          if(span>reach)continue;
          const shear=ease(4,12,len),middle=sin(t*PI)*shear;
          const grain=track.limit==='grain'?noise(seed+parcel.birth*.74,slot+phase(n)*.055):0;
          const squeeze=1-middle*(.24-.16*grain);
          const offset=middle*grain*min(2.7,radius*.6);
          add(u+offset*(y-a.y)/len,v-offset*(x-a.x)/len,radius*squeeze,
            power*(1-middle*(.25-.22*grain)));
        }
      }
      parcel=q;
    }
    add(x,y,r,fuel);
  }
  for(let step=0;step<=30*4;step++){
    const age=step/4,birth=n-age;
    if(birth<0)break;
    if(birth>=stop)continue;
    const q=release(seed,birth,track);
    parcel=q;
    const exposed=motion?separation(q,age,aim,track):0;
    const {x,y}=centre(q,age,exposed);
    const spread=ease(0,12,age),curl=ease(10,25,age);
    const cool=1-ease(16-5*exposed,30-9*exposed,age);
    const core=9-3.9*ease(0,11,age)-2.65*curl;
    const radius=(2.25+min(age,13)*.8+spread*(2*q.pressure+1.4*q.bend))*sqrt(cool);
    const fuel=core*sqrt(cool);
    if(track?.bridge&&prior[0]){
      const a=prior[0],u=x-a.x,v=y-a.y,len=Math.hypot(u,v);
      const shear=len?Math.abs(u*q.dy-v*q.dx)/len:0;
      const turn=ease(.12,.7,shear)*ease(.9,3,len);
      if(turn)q.axis={x,y,dx:u/len,dy:v/len,turn:track.limit==='grain'&&n<stop?turn*.78:turn};
    }
    sweep(0,q,x,y,radius,fuel);
    for(const side of [-1,1]){
      const wave=pulse(phase(birth)/fps,3.6,seed+side*337);
      const lip=spread*(.95+.42*wave+.14*side*q.bend)*radius*side;
      const lift=spread*(3.5+7*wave+curl*5);
      const wide=radius*(.42+.22*wave)*spread;
      sweep(side<0?1:2,q,x-q.dy*lip+q.dx*(lift-3),y+q.dx*lip-lift*.64,wide,(4.4+wave-1.8*curl)*cool);
    }
    if(step%8===0){
      const light=erode?1-.45*ease(4,18,n-stop):1;
      p.glow(x,y,12+radius*1.3,fireInk[4],(.23-.1*curl)*cool*light);
    }
  }
  // Irregular side jets develop out of the stream and taper before they
  // separate. Each one stays on the bearing it had when it left the mouth.
  for(let birth=max(0,n-25);birth<min(stop,n);birth++){
    const id=phase(birth);
    const rand=i=>hash(seed,10400+id*7+i);
    if(rand(0)>.53)continue;
    const age=n-birth,side=rand(1)<.56?-1:1;
    const q=release(seed,birth,track);
    parcel=q;
    const exposed=motion?separation(q,age,aim,track):0;
    const k=ease(1,6,age)*(1-ease(13-3*exposed,24-6*exposed,age));
    if(!k)continue;
    const {x,y}=centre(q,age,exposed);
    const length=(12+rand(2)*14)*k,tip=(7+rand(3)*11)*k;
    const curl=ease(7,20,age),r=(2.8+rand(4)*3.2)*k,phaseOffset=rand(5);
    for(let j=0;j<=24;j++){
      const t=j/24;
      const u=length*(t-.28)-curl*9*t*t;
      const v=side*(.51*min(age,14)+tip*(t+.22*sin(t*PI*2+phaseOffset)))-t*t*(4+curl*10);
      add(x+u*q.dx-v*q.dy,y+v*q.dx+u*q.dy,
        r*(1-t*t),k*(4.9-2.7*t-1.4*curl));
    }
  }
  const a=2*PI*phase(n)/loop;
  const shift=hash(seed,82)*256;
  for(let i=0;i<heat.length;i++){
    if(!heat[i])continue;
    let x=i%width,y=floor(i/width);
    if(track){
      const q=owners[i],u=x-q.x,v=y-q.y;
      x=46+u*q.dx+v*q.dy;
      y=126+v*q.dx-u*q.dy;
      if(q.axis){
        const a=q.axis;
        const across=(floor(i/width)-a.y)*a.dx-(i%width-a.x)*a.dy;
        y+=a.turn*(126+across-y);
      }
    }
    const along=x-46,rough=ease(1,44,along);
    // Two scales of downstream grain, bending upwards at the slow end.
    const t=a-along*.017;
    const roll=ease(68,116,along),v=y+roll*13;
    const streak=noise(shift+6*sin(t)+v*.042,v*.18+3*cos(t));
    const eddy=noise(shift+x*.14+2*cos(t),v*.109+3*sin(t));
    const grain=streak+(eddy-streak)*roll*.8;
    const fine=noise(shift+11*sin(t+.6)-v*.09+(along-92)*.19*roll,v*.42+7*cos(t+.6));
    // Grain can break the edge, but cannot light up a patch of cold fuel.
    const tone=heat[i]+rough*min(1,heat[i]*.65)*(2.3*grain+1.1*fine)-.55;
    const value=erode?erode(x,y,tone):tone;
    if(value<0)continue;
    frame.color[i]=fireInk[min(8,round(value))];
  }
  if(n<stop){
    const q=track?track.pose(n):nozzle(n);
    p.glow(q.x,q.y,18,fireInk[5],.4);
  }
}

const variants={first:{},cooling:{cooling:true},motion:{motion:true},
  both:{cooling:true,motion:true},second:{cooling:true,motion:true,plume:true}};

export function fireJet(seed=53,track){
  if(!validSeed(seed))throw RangeError('Invalid jet seed');
  const particles=debris(seed,false,track);
  const plume=debris(seed,true,track);
  function read(n,layer='all',variant='first',smokePass){
    if(!Number.isInteger(n)||n<0||n>last||!['all','flame','ash'].includes(layer)||!Object.hasOwn(variants,variant))
      throw RangeError('Invalid jet sample');
    const settings=variants[variant];
    const f=track?createFrame(track.width,track.height):blank(),p=painterFor(f);
    const ash=layer==='flame'?[]:(settings.plume?plume:particles)(n);
    for(const q of ash)if(q.smoke&&!(track&&smokePass)){
      if(settings.plume)wisp(p,q);
      else{
        smokePuff(p,q.x,q.y,q.k,q.size,fireInk[0],false,.4);
        smokePuff(p,q.x+sin(q.spin+q.age*.12)*q.size,q.y-3,q.k,.7*q.size,fireInk[0],false,.25);
      }
    }
    smokePass?.(f,ash);
    if(layer!=='ash'&&n<stop+30)jet(f,p,seed,n,settings,track);
    for(const q of ash)if(!q.smoke)spark(p,q.x,q.y,q.vx,q.vy,q.k,sparks);
    return f;
  }
  return {read,particles,pair:(n,layer)=>[reference(seed,n),read(n,layer)]};
}
