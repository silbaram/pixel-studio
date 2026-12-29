// Ink, glass and crushed stone. Pixel centres on the sky are mapped back to
// an inclined annulus. Its near edge cuts across the shadow. The far streams
// arch above it and return as a faint, compressed image under the shadow.
import {clamp,dice,glow,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const {sin,cos,abs,PI,hypot,floor,round,min,max,sqrt,atan2,exp}=Math;
const T=PI*2,W=368,H=264,X=184,Y=108,R=28,tilt=-.14,C=cos(tilt),S=sin(tilt);
const violet=ramp('#0a0716 #190d32 #261148 #371762 #48208a #6426b4 #833ad8 #9c52f3 #b976ff #da9cff #eec6ff #ffebff #ffffff');
const blue=ramp('#0c081d #180d37 #231254 #341973 #44259c #5a36cc #7649ed #956aff #ad90ff #c7b7ff #dce4ff #effaff #ffffff');
const basalt=ramp('#0c0814 #221937 #392758 #634680 #9774bc #d8b4ff');
const lily=[153,64,255],pearl=[161,140,255];
const wrap=x=>x-floor(x),project=(u,v)=>[X+u*C-v*S,Y+v*C+u*S];

// A single screen-space lookup for the tilted, foreshortened disk. The bend
// is stronger near the centre, so the ends meet the direct image tangentially.
function farHeight(r,u){
  const m=sqrt(max(0,1-u*u/(r*r)));
  return m*(r*.24+(24+.136*r)*exp(-.32*u*u/(r*r)));
}
let atlas;
function trace(){
  const sky=[],rim=[],echo=[];
  for(let y=Y-84;y<=Y+84;y++)for(let x=X-136;x<=X+136;x++){
    const i=y*W+x,dx=x+.5-X,dy=y+.5-Y,u=dx*C+dy*S,v=dy*C-dx*S,d=hypot(u,v);
    if(d<R+10)rim.push({i,d,phi:atan2(v,u)});
    if(v>0&&d>R&&d<R+10)echo.push({i,d,a:atan2(v,u)});
    let r;
    if(v<0){
      let lo=max(32,abs(u)),hi=129;
      if(-v>farHeight(hi,u)||-v<farHeight(lo,u)||lo>hi)continue;
      for(let j=0;j<12;j++){
        const mid=(lo+hi)*.5;
        if(farHeight(mid,u)<-v)lo=mid;else hi=mid;
      }
      r=(lo+hi)*.5;
    }else{
      r=hypot(u,v/.24);
      if(r>129||r<32)continue;
    }
    // Positive phase is from the far half through the left edge toward us.
    const a=atan2((v<0?1:-1)*sqrt(max(0,r*r-u*u)),u);
    const front=v>=0,approach=-u/r;
    sky.push({i,r,a,front,approach,screen:d});
  }
  return {sky,rim,echo};
}
function add(f,i,c,k){
  const l=f.light[i];
  f.light[i]=min(255,(l&255)+c[0]*k)|min(255,(l>>8&255)+c[1]*k)<<8|min(255,(l>>16&255)+c[2]*k)<<16;
}
function glowAt(f,u,v,r,k,shade=lily){
  const [x,y]=project(u,v);glow(f,x,y,r,shade,k);
}
function lens(f,t,pulse,phase){
  const {rim,sky,echo}=atlas??=trace();
  glow(f,X,Y,104,lily,.55+.16*pulse);
  glow(f,X,Y+1,161,lily,.28,.32);
  glowAt(f,-47,9,63,.53,pearl);
  glowAt(f,39,-21,49,.26);
  glowAt(f,-7,-36,48,.27,pearl);
  for(const {i,d,phi} of rim){
    if(d<R-1){
      f.color[i]=0xff0b0405;
      if(sin(phi)<0||hypot(d*cos(phi),d*sin(phi)/.24)<32)f.light[i]=0;
    }else{
      const h=cos(phi*2+t*2),r=d-R;
      if(r<.7)f.color[i]=blue[round(10.7+h)];
      else if(r<3.1)f.color[i]=violet[round(6.4+h-1.2*r)];
      else if(r>3.8&&r<4.8)f.color[i]=violet[4];
      add(f,i,pearl,(.6+.15*h+.34*pulse)*exp(-abs(r)*.5));
    }
  }
  for(const {i,d,a} of echo){
    const bar=(d-R-3.1)/6,streak=cos(21*bar+3*a-2*t);
    if(bar>=0&&bar<1&&streak>-.65){
      over(f.color,i,violet[clamp(round(5.6+2*streak+cos(6*a-t)),1,9)],.72*(1-bar));
    }
  }
  // Slowly drifting grooves carry faster luminous filaments. Each angular
  // frequency takes a whole number of turns to meet the next four-second loop.
  for(const {i,r,a,front,approach,screen} of sky){
    const m=clamp((r-32)/97),speed=r<52?5:r<74?3:r<99?2:1;
    const z=a-speed*t,twist=phase+r*.076;
    const g=r+1.16*sin(3*a-2*t+twist)+2.65*sin(2*a-t+r*.132)+.42*cos(4*a+t*2);
    const u=g+.77*sin(g*.68+2*z)+.31*cos(6*z+g*.43);
    const heat=1-m,side=1+.171*approach;
    const vein=.5+.5*cos(1.46*u+3.7*sin(u*.27)+.49*sin(3*z+twist));
    const stream=.5+.5*cos(.443*g+.4*sin(.14*r+2*a-2*t)-.7);
    const froth=.5+.5*sin(5*z+twist+sin(z*3+u*.4)+u*.64);
    const fine=.5+.5*sin(z*11-u*1.47+.98*cos(2*z+g*.83));
    const wind=.5+.5*cos(2*z+u*.178+phase);
    const strength=clamp((129-g)/20)*smooth(32,36,r);
    let value=side*(.14+.34*heat+.052*pulse*heat+.24*stream+.16*vein+.13*froth+.087*fine+.115*wind);
    value-=.26*(1-stream)*(.5+.5*(1-vein))+.12*m;
    value+=.2*vein**6*(.4+.6*froth);
    const seam=min(abs(r-52),abs(r-74),abs(r-99));
    value*=.74+.26*smooth(0,2,seam);
    value*=strength*(front ? 1.045 : .94);
    if(front&&screen<R+12){
      const light=smooth(R+12,R,screen);
      add(f,i,lily,.22*light*strength);
      value+=.048*light*strength;
    }
    if(value<.16)continue;
    const color=approach>.27?blue:violet;
    const band=clamp(round(value*9.3-1),1,12);
    over(f.color,i,color[band],smooth(.13,.4,value));
    if(value>.54)add(f,i,approach>.22?pearl:lily,min(.5,(value-.54)*.42));
  }
}

const swarm=keep(seed=>{
  const rnd=dice(seed,419);
  function series(count,fn){
    return Array.from({length:count},(_,i)=>({birth:(i+rnd()*.83)/count,p:T*rnd(),...fn(i)}));
  }
  return {phase:rnd()*T,
    chunks:series(28,j=>({life:rnd.in(.38,.69),r:rnd.in(132,163),h:rnd.in(-22,22),
      spin:T*rnd(),size:j%4?rnd.in(1.6,3.9):rnd.in(4,6.1)})),
    sparks:series(94,()=>({life:rnd.in(.16,.34),r:rnd.in(107,165),height:rnd.in(.29,.61)})),
    floor:series(14,i=>({life:rnd.in(.46,.62),x:rnd.in(-96,96),size:rnd.in(1.3,4.1),dest:(i%2?1:-1)*rnd.in(69,114)}))};
});
function rock(f,x,y,size,a,bright){
  if(size<.36)return;
  const r=Math.ceil(size*1.32),c=cos(a),s=sin(a),dist=max(1,hypot(X-x,Y-y));
  for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    const u=(i*c+j*s)/size,v=(j*c-i*s)/size;
    if(v>1.03||v<-.8||u>1||u<-.93||abs(u+.43*v)>.98||abs(.85*v-.74*u)>1.04)continue;
    const cast=(i*(X-x)+j*(Y-y))/(size*dist);
    const l=2+.55*bright+1.58*cast+(v<-.09-u*.36 ? .92 : u>.25 ? .42 : -.5);
    dot(f,x+i,y+j,basalt[clamp(round(l),0,5)]);
  }
}
function orbit(b,k){
  const u=k**1.8,r=b.r-(b.r-31)*u,a=b.p+1.7*k+3.4*u+1.15*u*u;
  const z=sin(a),v=b.h*(1-k)-z*r*.24;
  const [x,y]=project(r*cos(a),v);
  return {x,y,z,r};
}
function chips(f,state,time,near){
  for(const b of state.chunks){
    const q=wrap(time-b.birth)/b.life;
    if(q>=1)continue;
    const {x,y,z,r}=orbit(b,q);
    if(near!==(z<=0))continue;
    const heat=smooth(80,34,r),on=smooth(0,.1,q)*(1-smooth(.934,1,q));
    const size=b.size*on*(1-.82*heat);
    for(let j=11;j>0;j--){
      const u=j/11,k=max(0,q-u*(.024+.037*heat));
      const p=orbit(b,k);
      if(p.z>0&&hypot(p.x-X,p.y-Y)<R)continue;
      dot(f,p.x,p.y,violet[round(5+6*heat-3*u)],.86*on*(1-u));
    }
    if(heat>.55){
      dot(f,x,y,blue[11],on);
      glow(f,x,y,13,pearl,.48*heat*on);
    }else rock(f,x,y,size,b.spin+q*T,near?1:0);
  }
}

// Thin folds peel off the rim, slip behind the disc and rejoin the flow.
// Sampling the same bent orbit here keeps the glints travelling with the gas.
function ribbons(f,t,phase){
  for(let j=0;j<17;j++){
    const d=42+(j*7%17)*4.9,speed=d<52?5:d<74?3:d<99?2:1;
    const a0=phase+j*2.398+speed*t,length=.36+.58*(.5+.5*cos(j*29));
    const bright=cos(j*7+phase+t)*.24+.71;
    for(let i=0;i<=96;i++){
      const k=i/96,a=a0-k*length,r=d+7*k+1.6*sin(3*a-2*t+d*.08),u=r*cos(a);
      const v=sin(a)>0?-farHeight(r,u):-r*.24*sin(a);
      const [x,y]=project(u,v);
      const alpha=bright*(1-k)**1.7;
      if(i<2)glow(f,x,y,6,j%2?pearl:lily,.22*alpha);
      dot(f,x,y,(u<0?blue:violet)[round(11.8-3.8*k)],alpha);
    }
  }
}
function lift(f,state,time){
  for(const b of state.floor){
    const q=wrap(time-b.birth)/b.life;
    if(q>=1)continue;
    const u=q**1.7;
    const [tx,ty]=project(b.dest,8);
    const x=X+b.x+(tx-X-b.x)*u+sin(q*PI)*13*cos(b.p);
    const y=246+(ty-246)*u-19*sin(PI*u);
    const fade=smooth(0,.12,q)*(1-smooth(.84,1,q));
    if(q<.21){
      glow(f,x,246,16,lily,.21*(1-q/.21),.23);
      for(let j=-5;j<=5;j++)dot(f,x+j,247,basalt[3],(.64-abs(j)*.11)*(1-q/.21));
    }
    rock(f,x,y,b.size*fade,b.p+q*4,.47);
    for(let j=0;j<3;j++)dot(f,x+sin(j*4+b.p)*5,y+5+3*j,basalt[4-j],fade*.76);
  }
}
function sparks(f,state,time){
  for(const b of state.sparks){
    const q=wrap(time-b.birth)/b.life;
    if(q<=0||q>=1)continue;
    const alpha=smooth(0,.21,q)*(1-smooth(.8,1,q));
    const kmax=round(4+16*q*q);
    for(let i=0;i<kmax;i++){
      const s=i/kmax,u=max(0,q-s*.046)**1.66;
      const r=b.r-(b.r-33)*u,a=b.p+.32*q+1.6*u;
      const [x,y]=project(r*cos(a),-r*b.height*sin(a));
      if(hypot(x-X,y-Y)<R+1)continue;
      const shade=clamp(round(8+3*q-5*s),1,12);
      dot(f,x,y,blue[shade],alpha*(1-s));
      if(i===0&&q>.32)glow(f,x,y,6,lily,.37*alpha);
    }
  }
}
export function render(n,seed=4){
  const time=wrap(((n%120)+120)%120/120),t=T*time;
  const state=swarm(seed),pulse=max(0,cos(t*2))**12;
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  glow(f,X,246,78,lily,.13+.046*pulse,.18);
  lift(f,state,time);
  chips(f,state,time,false);
  lens(f,t,pulse,state.phase);
  ribbons(f,t,state.phase);
  chips(f,state,time,true);
  sparks(f,state,time);
  return f;
}
