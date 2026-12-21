// Research only. One ground footprint, several overlapping sheets of fire.
// A footprint is a visual attachment, never a gameplay collision mask.
import {createFrame,createFx,painterFor} from '../../upstream/src/core/fx.js';
import {drift,ember,floorLight,noiseFor,pnoise,smokePuff} from '../../upstream/src/fx/fire/_lib.js';
import * as ring from '../../upstream/src/fx/fire/fire-ring.js';
import {validSeed} from '../../src/core/seed.js';
import {effectView} from './effect-view.js';
import {ease,fireInk,hash,noise} from './study-paint.js';
import {fps} from './combinations/forms.js';

const {abs,cos,sin,round,floor,min,max,hypot,sqrt,PI}=Math;
export const size=[248,224],origin=[124,132],radius=64,wallDepth=6;
// The loop starts after ignition and the longest detached smoke lifetime.
export const hold=90,period=90,stop=hold+period,last=stop+54;
export const floorReference='floorFlow';
const blank=()=>createFrame(...size);
const tone=k=>fireInk[min(6,max(0,round(k)))];
const sparks=[6,4,2,0].map(k=>fireInk[k]);
const phase=n=>((n%period)+period)%period;
// Seven pulses per cycle, staggered by root. Hot crests pass from
// u=.15 to u=.85 in about six frames, regardless of projection.
export const risingHeat=(crest,n,u)=>cos(crest+2*PI*(7*phase(n)/period-.66*u));
const wind=noiseFor(period/fps);
const reach=(x,z)=>hypot(x,z)/radius;
const ignite=(x,z)=>round(20*reach(x,z));

// Use the same normalised sites on the low disk and on the compressed strip.
// No new random samples are taken while scrubbing, changing angle or zooming.
function sources(seed){
  let serial=0;
  return [-49,-25,0,24,47].map((z,index)=>{
    const span=sqrt(radius*radius-z*z);
    const count=[5,8,9,8,5][index],step=span*1.86/count;
    const tongues=Array.from({length:count},(_,j)=>{
      const id=serial++,rand=k=>hash(seed,4600+id*13+k);
      const x=round(step*(j-(count-1)/2+.44*(rand(0)-.5)));
      const rise=1-abs(x)/radius,foot=baseDepth(seed,index,x,z);
      return {id,x,z:foot,start:ignite(x,foot),r:step*(.48+.37*rand(1)),bend:rand(2)*10-5,
        height:7+rise*5+rand(3)*15,crest:rand(4)*PI*2,key:round(rand(5)*65535)};
    });
    return {index,z,span,tongues};
  });
}

function baseDepth(seed,index,x,z){
  const a=seed%293+index*21;
  const b=z+10*noise(a,x*.069)+3*noise(a+7,x*.19);
  const limit=sqrt(max(0,radius*radius-x*x));
  return min(limit,max(-limit,b));
}

// Wrap the vertical coordinate of the rising texture, keeping its horizontal
// scale independent. The texture travels through the lobes across the loop.
function rising(key,frame,h,xStep,yStep,turns){
  const y=h/yStep-turns*frame/period;
  const knots=[];
  for(let i=0;i<=Math.ceil(160/xStep);i++)knots.push(pnoise(y,turns,key+i));
  return x=>{
    const u=(x+80)/xStep,i=floor(u),dx=u-i;
    return knots[i]+(knots[i+1]-knots[i])*dx*dx*(3-2*dx);
  };
}

// A small visible cross section remains when looking straight down a plume.
// Project the source and the released particles with the same vertical scale.
function elevation(view,wall,third=false){
  const thickness=wall?.105+(third?.065*ease(55,90,view.angle):0):.2;
  return hypot(view.y(1,0),view.ground(thickness));
}

// Bend short streaks across the slow field rather than following its grid.
// Only remap the ink of an existing cell. No new coverage, light or events.
function bedLight(seed,n,view){
  const power=ease(15,61,view.angle)*ease(32,56,n)*(1-ease(0,7,n-stop));
  if(!power)return null;
  const angle=phase(n)*2*PI/period;
  const key=hash(seed,4550)*128;
  const dx=cos(angle)*.95,dz=sin(angle)*.95;
  const u=cos(2*angle)*1.2,v=sin(2*angle)*1.2;
  return (x,z,r,k,coal,fine)=>{
    if(r>=.82)return k;
    const fold=noise(key+x*.08+dx,z*.092+dz);
    const vein=noise(.073*x-.174*z+v,key+.128*z+.12*x-u+.37*fold);
    const curl=noise(key+.143*x+.097*z+u+.58*fold+.48*vein,.252*z-.166*x+v+.43*coal);
    const ribbon=curl+.31*vein+.12*fine;
    const streak=ease(.12,.81,ribbon);
    const shade=ease(1.9,5.6,k);
    const base=min(4+.5*vein,k-.48*max(0,k-1.8)+.54*vein+.33*fine-.26*fold);
    const line=1.03+4.47*streak-.72*fold+.19*vein+.39*fine-.94*shade;
    const next=max(base,line);
    return k+power*(1-ease(.66,.82,r))*(next-k);
  };
}

function ground(p,seed,n,view,depth,bed=false,balance=null){
  const ry=view.ground(depth),offset=hash(seed,4550)*128;
  const a=phase(n)*2*PI/period,t=n-stop;
  const front=ease(0,24,n),power=1-ease(0,26,t);
  if(!front||!power)return;
  floorLight(p,0,0,(radius+23)*front,2+(ry+12)*front,fireInk[3],.42*power);
  // Inverse projection leaves no holes between sample rows, even near 90°.
  for(let y=-floor(ry);y<=floor(ry);y++){
    const z=ry?y*radius/ry:0;
    const half=floor(sqrt(max(0,radius*radius-z*z)));
    for(let x=-half;x<=half;x++){
      const r=reach(x,z);
      const coal=noise(offset+x*.108,z*.12),fine=noise(x*.29,offset+z*.31);
      // Leave a hot inner edge with short irregular inlets. The nominal
      // footprint still ends at r=1; no extra disk grows outside the zone.
      const d=r+.067*coal+.035*fine+(bed?.048*ease(.78,1,r):0);
      const age=n-20*d;
      if(age<=0||d>1)continue;
      const heat=ease(0,4,age)*(1-ease(0,19+6*coal+3*fine,t));
      if(heat<=0)continue;
      const flow=noise(x*.088+cos(a)*.8+offset,z*.1+sin(a)*.8);
      const vein=1-ease(.04,.22,abs(coal+.26*flow));
      const edge=ease(.8,1,d);
      const flare=1-ease(2,10,age);
      const k=1.25+1.45*coal+.94*fine+1.38*flow+2.7*vein-1.5*edge+2.7*flare;
      if(heat<.7&&k+heat*6<3.8)continue;
      const ink=k-5*(1-heat)-(bed?.64+.6*vein:0);
      p.px(x,y,tone(balance?balance(x,z,r,ink,coal,fine):ink));
    }
  }
}

// Low flame moves across the coal bed between the taller tongues. Sample
// the same disk in world coordinates, so the clear patches follow the tilt.
function surface(p,seed,n,view,third,balance,lick){
  const ry=view.ground(radius),off=n-stop;
  if(ry<1||off>=16)return;
  const a=phase(n)*2*PI/period,offset=hash(seed,4550)*128;
  const dx=cos(a)*.93,dz=sin(a)*.93;
  const fill=.11*ease(22,55,view.angle);
  const intensity=third?ease(12,60,view.angle)*(1-ease(0,10,off)):0;
  const sweep=cos(2*a)*1.4,roll=sin(2*a)*1.4;
  for(let y=-floor(ry);y<=floor(ry);y++){
    const z=y*radius/ry;
    const half=floor(sqrt(max(0,radius*radius-z*z)));
    for(let x=-half;x<=half;x++){
      const r=reach(x,z),age=n-20*r;
      if(age<1||r>.95)continue;
      const coal=noise(offset+x*.108,z*.12),fine=noise(x*.29,offset+z*.31);
      const edge=ease(.79,1,r);
      const current=noise(offset+x*.052+dx,z*.086+dz);
      const cool=ease(0,14+2*coal,off);
      const hot=.63*current+.44*coal+.22*fine+fill-.65*edge-1.4*cool;
      if(hot<=0)continue;
      const rim=1-ease(.02,.13,hot);
      // Move the highlights across the low flame, never into exposed coal.
      let glint=0;
      if(intensity){
        const curl=noise(offset+x*.15+sweep,z*.19+roll+.6*current);
        const ridge=ease(.04,.26,hot)*(1-.76*ease(.36,.83,hot));
        glint=3.7*intensity*ease(-.15,.61,curl)*ridge*(1-edge);
      }
      const ink=1.2+2.35*hot+.45*fine-.85*rim-3.2*cool+glint;
      // Keep the low marbling dimmer than the moving tips. This changes
      // only the surface layer, not the visible charcoal under its holes.
      const value=balance?balance(x,z,r,ink,coal,fine):ink;
      p.px(x,y,tone(value-lick*ease(1.5,5,value)*.66));
    }
  }
}

// Foreshortened tongues on the near lip break the smooth ellipse. They
// share the front sites' seeds, but catch only after the fire reaches them.
function fringe(p,rows,n,view){
  const start=ease(19,29,n),cool=ease(0,13,n-stop);
  if(!start||cool>=1)return;
  const t=phase(n)/fps,scale=elevation(view,false);
  for(const {tongues} of rows.slice(-2))for(const q of tongues){
    const x0=round(q.x+q.bend),k=wind(t,1.65,q.key+217);
    const height=(8+5*sin(q.crest)+5*k)*scale*start*(1-cool);
    const r=q.r*(.46+.13*wind(t,2,q.key))*(1-cool);
    const bend=wind(t,1.3,q.key)*4;
    for(let h=0;h<height;h++){
      const u=h/height,w=r*(1-u*u);
      const center=x0+u*bend+sin(q.crest+u*5-2*PI*t/3)*1.4;
      for(let x=Math.ceil(center-w);x<=center+w;x++){
        if(abs(x)>=radius)continue;
        const edge=sqrt(radius*radius-x*x);
        const z=edge-2+2*noise(q.key,x*.19)-4*ease(45,90,view.angle);
        const grain=wind(t-h*.021,2.7,q.key+3,x*.33);
        const v=1-abs(x-center)/max(w,1)-.32*u+.44*grain;
        if(v<=0)continue;
        p.px(x,round(view.ground(z))-h,tone(4.6*v+.4-1.4*u-3*cool));
      }
    }
  }
}

// Keep the moving crest in the middle of the wall. At its ends, blend the
// exposed tips toward a shared wave instead of amplifying a single tall site.
function zoneCrest(q,wall,height,r,high,rise,swell,breath,off,third){
  if(wall&&third){
    // The last two sites trade height on the same traveling wave. Keep the
    // taller of the pair from leaning across its neighbour in a single frame.
    const end=ease(24,43,abs(q.x));
    const target=(15.5-1.3*end)*high*rise*(1+.13*swell+.09*breath);
    height+=(target-height)*.94*end;
    r*=1+.08*end;
  }else if(wall){
    const end=ease(28,54,abs(q.x));
    const target=(17.5-3*end)*high*rise*(1+.16*swell+.13*breath);
    height+=(target-height)*.88*end;
  }else{
    const rim=ease(.64,1,reach(q.x,q.z));
    const patch=sin(q.crest+breath*.65);
    height*=.69+.21*patch+rim*(.23+.16*patch);
    r*=.73+.15*patch-.18*rim;
  }
  // The tip recedes while its root is still hot. Once supply stops, the
  // contraction lasts slightly longer in the middle of the wall.
  const delay=wall&&third?1.2*sin(q.crest)+.65*swell:0;
  const loss=ease(0,(wall?17:14)+2*breath-2*abs(q.x)/radius+delay,off);
  return {...q,height:height*(1-loss),r:r*(1-.22*loss)};
}

// A wave crosses the high wall. The low patches have independent breaths.
// Evaluate the surface at the destination pixel, never scatter rounded texels.
function sheet(p,seed,n,view,row,profile){
  const {depth,wall,revised,third,scale}=profile;
  const curtain=wall&&third;
  const {z,index,span,tongues}=row;
  const t=phase(n)/fps,off=n-stop;
  const high=wall?[.85,2.14,2.9,1.32,.74][index]:[.88,.97,1.12,.73,.52][index];
  const key=seed%30000+index*203;
  const lean=wind(t,1.45,seed+414+index)*4;
  const crests=tongues.map(q=>{
    const age=n-q.start;
    const swell=sin(q.x*.087-t*2*PI*2/3);
    const breath=wind(t,2.3,q.key);
    const rise=ease(0,8,age)*(1+.18*ease(1,7,age)*(1-ease(7,14,age)));
    const wave=wall?.21*swell:.09*sin(q.crest+t*2*PI/3);
    const height=min(108,q.height*high*rise*(1+wave+.26*breath));
    const r=q.r*(.87+.16*breath)*ease(0,4,age)*(wall?1.12:.9);
    return revised?zoneCrest(q,wall,height,r,high,rise,swell,breath,off,third):{...q,height,r};
  });
  const top=Math.ceil(max(...crests.map(q=>q.height)));
  if(top<1||off>=29)return;
  const lick=profile.lick??0;
  const foot=[];
  for(let x=-80;x<=80;x++)foot.push(round(view.ground(baseDepth(seed,index,x,z)*depth/radius)));
  // Shrinking the flame already removes its outer pixels. Dampen turbulence
  // and keep a narrow core attached instead of cutting out its root as well.
  const settle=revised?ease(1,10,off):0;
  const afterglow=curtain?ease(2,9,off)*(1-ease(11,16,off)):0;
  for(let line=0;line<top*scale;line++){
    const h=line/scale;
    const open=ease(0,10,h)*(1-.54*settle);
    const cool=revised?ease(1,19,off+4*h/top*ease(0,7,off)):ease(0,9,off-h/(wall?5.5:2.3));
    if(cool>=1)continue;
    const grainAt=rising(key,phase(n),h,6,9,wall?16:11);
    const fineAt=rising(key+73,phase(n),h,2.8,4,wall?33:23);
    const lobes=[];
    for(const q of crests){
      if(h>=q.height||!q.r)continue;
      const u=h/q.height;
      const flick=wind(t-h/58,2.7,q.key+88);
      const arc=sin(q.crest+u*6-t*2*PI/3);
      let center=q.x+u*(q.bend+lean)+open*(3*flick+arc*(wall?3.6:2.1));
      if(curtain)center+=(q.x-center)*.75*ease(26,42,abs(q.x))*u;
      const r=q.r*(1.1-u*u)*(1+.2*arc);
      const lobe={center,r,u};
      if(lick){
        // An S-shaped hot fold rises out of the current root. The crest
        // trails the foot, the shorter flame splits off on the lee side.
        const wave=q.crest+2*PI*4*t/3-h*.31;
        const dir=q.bend>0?1:-1;
        lobe.gain=lick*ease(4,10,q.height)*ease(0,.17,u);
        lobe.fold=q.x+u*(.45*q.bend+.48*lean+1.7*flick)+
          sin(u*PI)*dir*1.2+sin(wave)*min(2.2,h*.23);
        lobe.half=min(5.15,q.r*.86)*(1-u**1.9)*(.92+.20*cos(wave))+.27;
        lobe.pulse=profile.flow ? .5+1.55*risingHeat(q.crest,n,u) : .7+.45*cos(wave+q.crest);
        lobe.side=dir;
      }
      lobes.push(lobe);
    }
    if(!lobes.length)continue;
    for(let x=-round(span)-10;x<=round(span)+10;x++){
      if(h<3&&abs(x)>span)continue;
      const grain=grainAt(x),fine=fineAt(x);
      const sway=curtain?1-.58*ease(25,51,abs(x))*ease(10,38,h):1;
      const dx=x+open*(2.6*grain+.75*fine)*sway;
      let value=-10,fold=-10;
      for(const l of lobes){
        const d=abs(dx-l.center);
        const v=(l.r-d)/max(l.r,2.6)-.28*l.u;
        value=max(value,v);
        if(l.gain){
          const s=(x+.64*grain+.31*fine-l.fold)/l.half;
          const core=1-abs(s);
          const side=.73-abs(s+l.side*(1+.63*l.u))-l.u*.94;
          const strength=max(core,side)+.07*fine+.1*grain;
          fold=max(fold,1.93+4.35*strength-1.8*l.u+l.pulse-7*(1-l.gain));
        }
      }
      const heat=revised
        ?value+(.38*grain+.18*fine)*(1-.55*settle)-cool*(.54+.66*ease(10,16,off))
        :value+.38*grain+.18*fine-cool*1.2;
      if(heat<0&&fold<.9)continue;
      const edge=1-ease(0,.3,heat);
      const feed=wall?1.4*(1-ease(0,26,h)):0;
      const k=1.05+4.4*heat+feed+.86*grain+.42*fine-.8*edge-1.32*h/top-(revised?6.8:4.4)*cool;
      // The remaining hot pockets darken independently. Keep the same
      // silhouette mask: lighting a pocket cannot create a floating flame.
      const warmth=afterglow*(2.1+1.35*grain+.48*fine)*ease(0,.38,heat);
      p.px(x,foot[x+80]-line,tone(max(k+warmth,fold)));
    }
  }
  // A few bright pockets at the foot. Never add one glow per individual tip.
  for(const q of crests)if(q.height>2&&q.id%3===1){
    const k=ease(0,9,n-q.start)*(1-ease(0,13,off));
    p.glow(q.x,foot[q.x+80]-round(q.height*.19*scale),min(26,q.height*.7*scale+7),fireInk[3],k*.22);
  }
}

function releases(seed,rows){
  const sites=rows.flatMap(row=>row.tongues);
  const list=[];
  for(const smoke of [true,false]){
    const count=smoke?21:57;
    for(let i=0;i<count;i++){
      const rand=k=>hash(seed,(smoke?6500:7100)+i*10+k);
      const q=sites[floor(rand(0)*sites.length)];
      for(let at=floor((i+rand(1))*period/count);at<stop;at+=period){
        if(at<q.start+6)continue;
        list.push({at,smoke,x:q.x,z:q.z,h:q.height*(.36+.42*rand(2)),
          vx:rand(3)*32-16,vy:smoke?21+rand(4)*13:42+rand(4)*28,
          life:round(smoke?36+rand(5)*16:16+rand(5)*15),
          r:smoke?3+rand(6)*3:1+rand(6)*.8,phase:rand(7)*PI*2});
      }
    }
  }
  return list.sort((a,b)=>a.at-b.at);
}

function particles(p,events,n,view,profile,smoke){
  const {depth,wall,scale}=profile;
  for(const q of events){
    const age=n-q.at;
    if(smoke!==q.smoke||age<0||age>=q.life)continue;
    const k=1-age/q.life;
    const [x,h]=drift(q.x,q.h*(wall?1.8:1),q.vx,q.vy,age/fps,0,smoke?14:21,2.4,1.35);
    const y=view.ground(q.z*depth/radius)-h*scale;
    const phase=q.phase+age*.18;
    if(smoke){
      smokePuff(p,x,y,k,q.r,fireInk[0],false,.32);
      smokePuff(p,x+sin(phase)*q.r,y-4*scale,k,.7*q.r,fireInk[0],false,.21);
    }else ember(p,x,y,k,q.r,sparks,phase);
  }
}

// A darker lip only on the two exposed vertical edges. Do not extend the
// strip or outline each individual curl. Keep sparks on top of the lip.
const palette=new Map(fireInk.map((c,k)=>[c>>>0,k]));
function wallRim(frame,view,n){
  const shade=3.6*ease(60,90,view.angle)*(1-ease(0,12,n-stop));
  if(shade<.5)return;
  const {color,w}=frame;
  for(let x=origin[0]-74;x<=origin[0]+74;x++){
    let first=-1,last=-1;
    for(let y=origin[1]-65;y<=origin[1]+wallDepth;y++){
      const i=y*w+x;
      if(color[i]>>>24!==255)continue;
      if(first===-1)first=i;
      last=i;
    }
    if(last-first<3*w)continue;
    for(const i of [first,last]){
      const k=palette.get(color[i]);
      if(k!==undefined)color[i]=tone(k-shade);
    }
  }
}

function draw(seed,rows,events,n,view,shape,layer,lick=0,flow=false){
  const supplement=shape==='floorPlus';
  const third=shape.endsWith('3')||supplement,revised=third||shape.endsWith('2');
  const balance=supplement?bedLight(seed,n,view):null;
  const wall=shape.startsWith('wall'),disk=shape.startsWith('floor');
  const bed=disk&&revised,depth=disk?radius:wallDepth;
  const profile={depth,wall,third,revised,scale:revised?elevation(view,wall,third):1,lick,flow};
  const frame=blank(),p=painterFor(frame).place(...origin);
  if(layer==='all'||layer==='ground')ground(p,seed,n,view,depth,bed,balance);
  if(layer==='all'||layer==='ash')particles(p,events,n,view,profile,true);
  if(layer==='all'||layer==='flame'){
    // A compressed tongue leaves much more of the hot surface visible.
    // Release its shading before fading the ridge into the overhead view.
    if(bed)surface(p,seed,n,view,third,balance,flow?lick*(1-ease(45,55,view.angle)):lick);
    for(const row of rows)sheet(p,seed,n,view,row,profile);
    if(bed)fringe(p,rows,n,view);
    if(wall&&third)wallRim(frame,view,n);
  }
  if(layer==='all'||layer==='ash')particles(p,events,n,view,profile,false);
  return frame;
}

// The library ring is an outgoing one-shot. Keep its native projection,
// simulation clock and size. Rebuild on reverse seek without retaining frames.
function original(seed){
  let fx,frame=-1;
  return n=>{
    const out=blank();
    if(n>=round(ring.meta.duration*fps))return out;
    if(frame<0||n<frame){
      fx=createFx(ring,{seed,x:origin[0],y:origin[1]});
      frame=0;
    }
    while(frame<n){fx.update(1/fps);frame++}
    fx.draw(out);
    return out;
  };
}

export function fireZones(seed=53){
  if(!validSeed(seed))throw RangeError('Invalid zone seed');
  const rows=sources(seed),events=releases(seed,rows),reference=original(seed);
  function read(n,angle=30,shape='floor',layer='all'){
    if(!Number.isInteger(n)||n<0||n>last||!['floor','strip','wall','ring','floor2','wall2','floor3','wall3','floorPlus',floorReference].includes(shape)||
      !['all','ground','flame','ash'].includes(layer))throw RangeError('Invalid zone sample');
    const view=effectView(angle);
    if(shape===floorReference){
      const active=ease(24,44,n)*(1-ease(0,8,n-stop));
      const flow=active*(.8+.2*ease(30,45,angle)-.1*ease(45,60,angle))*(1-ease(73,90,angle));
      return draw(seed,rows,events,n,view,'floorPlus',layer,flow,flow>0);
    }
    return shape==='ring'?reference(n):draw(seed,rows,events,n,view,shape,layer);
  }
  function compareFolds(n,angle,layer='all',step='first'){
    const active=ease(24,44,n)*(1-ease(0,8,n-stop));
    const k=active*(1-ease(50,88,angle));
    const first=()=>draw(seed,rows,events,n,effectView(angle),'floorPlus',layer,k);
    return [step==='second'?first():read(n,angle,'floorPlus',layer),
      step==='first'?first():read(n,angle,floorReference,layer)];
  }
  return {read,events,compareFolds};
}
