// Pulsed plasma cell. Original 2.4 second double beat and ground pivot (112,176).
import {clamp,dice,glow} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const {sin,cos,abs,sqrt,hypot,atan2,exp,round,PI}=Math;
const TAU=PI*2,W=224,H=200,X=112,Y=104;
const steel=ramp('#0e0d14 #1e1c27 #312e3e #4b4759 #6f6a82 #9d98b0 #d2cde0 #ffedfc');
const plasma=ramp('#1a0516 #3d0a33 #701560 #b0228f #f53cd1 #ff86e6 #ffd2f6 #ffffff');
const pink=[255,39,172], lilac=[225,102,255];
const cell=(f,x,y,c,a=1)=>{if(a>0)dot(f,X+x+.5,Y+y+.5,c,a)};
const light=(f,x,y,r,c,k,flat)=>glow(f,X+x,Y+y,r,c,k,flat);
const age=(n,b,d=72)=>(n+d-b)%d;
function beat(n){
  const env=t=>t<.9?t/.9:exp(-((t-.9)/3.6));
  return Math.max(env(age(n,1.5,36)),.5*env(age(n,7.5,36)));
}

// Elliptical castings. The stepped collar casts a shadow down its cylindrical side.
// Bright facets are offset to one side, where the curved metal catches a strip light.
function casting(f,y,r,rise,depth,cap,pulse){
  for(let u=-r;u<=r;u++){
    const k=u/r,z=sqrt(1-k*k),front=round(z*rise),back=-front;
    const h=abs(k+.51),glint=h<.047?3:h<.14?1:0;
    const face=abs(k)>.96?0:abs(k)>.86?1:k>.58?2:k>.3?3:k>.12?2:3+glint;
    for(let v=back;v<=front+depth;v++){
      const j=v-front,top=k*k+v*v/(rise*rise);
      let c;
      if(j<=0){
        const idx=top>.92?1:top>.67?4+(u<0?1:0):top>.54?1:cap?2:3;
        c=steel[idx];
        if(!cap&&top<.7&&abs(u)<36)c=plasma[top<.15?5:top<.48?3:2];
        if(j===0)c=steel[abs(k)>.95?2:clamp(face+1,3,6)];
      }else{
        c=steel[j===depth||j===depth-3?0:j===depth-2?Math.max(face-2,1):j===1?Math.max(1,face-1):face];
        if(j===2&&face>0)c=steel[clamp(face+1,0,6)];
        if(j>2&&j<depth-3&&abs(u)%15<2)c=steel[1];
        if(j===depth-1&&abs(u)<r-6&&abs(u)%15>3)c=plasma[pulse>.48?5:3];
      }
      cell(f,u,y+v,c);
    }
  }
}
function rail(f,x,top,bottom,width,back,pulse){
  const dir=Math.sign(x);
  for(let y=top;y<=bottom;y++){
    const end=Math.min(bottom-y,y-top);
    const w=width+(end<5?3:end<10?2:end<14?1:0);
    for(let i=-w;i<=w;i++){
      const v=i*dir,k=abs(i);
      let c=steel[k===w?0:i===-w+1?back?2:5:i<0?3:1];
      if(end===5||end===11)c=steel[0];
      if(end===4||end===10)c=steel[k===w?0:back?2:4];
      if(end>13&&v===-w+1)c=plasma[back?2:abs(y)<13&&pulse>.3?6:abs(y)<32?5:3];
      if(end<5&&k<w-1)c=steel[k===1?4:2];
      if(end===2&&i===0)c=steel[6];
      cell(f,x+i,y,c);
    }
  }
}
function machine(f,t,pulse){
  casting(f,54,58,8,11,false,pulse);
  for(let i=-3;i<=3;i++){
    const x=12*i,y=67-round(i*i*.2),k=.5+.5*cos(2*t-i*TAU/7);
    for(let j=-2;j<=2;j++)for(let h=-2;h<=1;h++)
      cell(f,x+j,y+h,h===-2||h===1||abs(j)===2?steel[0]:plasma[k>.8?6:k>.55?4:2]);
    if(k>.55)light(f,x,y,6,pink,k*.42);
  }
  casting(f,-58,50,7,9,true,pulse);
  // Raised cap with a cutout for the indicator lamp.
  for(let y=-14;y<=0;y++)for(let x=-32;x<=32;x++){
    const k=x/32,h=y/15,d=k*k+h*h;
    if(d>1)continue;
    const spec=abs(k+.44+h*.18);
    let c=steel[d>.89?0:spec<.06?6:spec<.14?5:k<0?4:k<.31?3:2];
    if(abs(x)<6)c=steel[abs(x)>4?0:2];
    if(y===0||abs(x)===19)c=steel[1];
    cell(f,x,-58+y,c);
  }
  for(let j=-5;j<=4;j++)for(let i=-6;i<=6;i++){
    const d=i*i+2*j*j;
    if(d<38)cell(f,i,-71+j, d>23?steel[0]:d>10?plasma[3]:plasma[pulse>.25?7:5]);
  }
  light(f,0,-71,15,pink,.35+.65*pulse);
  for(const dir of [-1,1]){
    rail(f,dir*47,-47,53,4,false,pulse);
    rail(f,dir*29,-43,58,2,false,pulse);
    for(const v of [-1,1])light(f,dir*22,v*44,24,lilac,.08+.16*pulse,.42);
  }
  // Reflected pulse spreads from the middle of each conductor to both ends.
  const q=age(t*72/TAU,1.5,36);
  if(q<12)for(const s of [-1,1])for(const v of [-1,1]){
    const h=3.5*q*v,bright=(1-q/12)**2;
    for(let j=-5;j<=5;j++)cell(f,28*s,h+j,plasma[7],bright*(1-abs(j)/6));
    light(f,28*s,h,19,lilac,.63*bright);
  }
  for(let i=-22;i<=22;i++){
    const z=sqrt(1-(i/22)**2);
    cell(f,i,54-round(3*z),plasma[3]);
    cell(f,i,54+round(3*z),plasma[6]);
    if(abs(i)<20)cell(f,i,54,plasma[pulse>.5?6:4]);
  }
  light(f,0,55,43,pink,.25+pulse*.3,.3);
}

// Two tilted paths counter-rotate in space. Depth decides which parts are hidden by the core.
function orbit(f,t,i,front,pulse){
  const spin=i?1-2*t:t,tilt=i?-.9:1.15,r=i?38:34;
  for(let j=0;j<360;j++){
    const a=j*TAU/360+3*t,dx=r*cos(a),z0=r*sin(a),dz=z0*cos(tilt);
    const x=dx*cos(spin)+dz*sin(spin),z=-dx*sin(spin)+dz*cos(spin),y=z0*sin(tilt);
    if((z>=0)!==front)continue;
    const tail=j>330||j===0;
    const p=tail?7:front?(z>18||pulse>.55?6:5):3;
    if(j%2===0)cell(f,x,y+1,plasma[p-2],.55);
    cell(f,x,y,plasma[p],front||tail?1:.8);
    if(j===0){
      for(const k of [-1,1]){cell(f,x+k,y,plasma[6]);cell(f,x,y+k,plasma[6]);}
      light(f,x,y,11,lilac,.7);
    }
  }
}

function nucleus(f,t,r,pulse,phase){
  for(let y=-28;y<=28;y++)for(let x=-28;x<=28;x++){
    const d=hypot(x,y)/r;
    if(d>1)continue;
    const a=atan2(y,x),z=sqrt(1-d*d);
    const w=3*a+5*z-3*t+.7*sin(a*2+4*t+phase);
    const fold=sin(w)+.47*sin(3*w+4*t)+.32*cos(5*a+3*t-7*d);
    const hot=fold+.43*sin(7*a+3*z+5*t)+.83*pulse;
    let shade=hot>1.33?5:hot>.7?4:hot>.14?3:hot>-.65?2:1;
    if(d>.8)shade=Math.max(shade,d>.96?3:hot>.32?6:4);
    if(d<.46)shade=Math.max(shade,d<.18+pulse*.1?7:d<.32+pulse*.12?6:4);
    if(abs(x+r*.48)<2&&abs(y+r*.61-.7*(x+r*.48))<2)shade=7;
    cell(f,x,y,plasma[shade]);
  }
  // Threads move from the inner heart out to bright spots under the shell.
  for(let j=0;j<7;j++){
    const a=TAU*j/7+phase+t+.21*sin(4*t+j),strength=cos(5*t+j);
    for(let i=3;i<=r;i++){
      const k=i/r,b=a+.8*k+.11*sin(k*12+6*t+j)+.06*sin(22*k+7*t);
      const x=i*cos(b),y=i*sin(b);
      cell(f,x,y,plasma[strength>0&&k<.62?7:strength>-.5?6:4]);
      if(i+1>r&&strength>.3)light(f,x,y,9,pink,.57);
    }
  }
  light(f,0,0,18,lilac,.44+.32*pulse);
  light(f,0,0,87,pink,.17+.28*pulse);
}

// Each discharge keeps the same two contacts for three frames. After the
// current breaks, its sparks leave on independent trajectories under gravity.
function discharge(f,n,seed,r){
  for(let back=0;back<=4;back++){
    const slot=age(Math.floor(n/3),back,24),dt=n%3+3*back;
    const rand=dice(seed,slot+12),hot=slot%12===1||slot%12===2;
    if(!hot&&rand()>.43)continue;
    for(let bolt=0;bolt<(hot?2:1);bolt++){
      const side=hot?(bolt?1:-1):rand()>.5?1:-1;
      const ex=side*(rand()<.55?43:27),ey=rand.in(-35,38);
      const ray=atan2(ey,ex),sx=r*cos(ray),sy=r*sin(ray);
      let x=sx,y=sy;
      for(let j=1;j<=8;j++){
        const q=j/8,v=rand.in(-6,6)*sin(PI*q);
        const xx=sx+(ex-sx)*q+v*sin(ray),yy=sy+(ey-sy)*q-v*cos(ray);
        if(dt<3){
          const steps=Math.ceil(hypot(xx-x,yy-y)),a=[1,.86,.42][dt];
          for(let l=0;l<=steps;l++){
            const u=l/steps,px=x+(xx-x)*u,py=y+(yy-y)*u;
            cell(f,px,py+1,plasma[2],a);
            cell(f,px,py-1,plasma[4],a*.76);
            cell(f,px,py,plasma[dt===0?7:6],a);
          }
        }
        x=xx;y=yy;
      }
      if(dt<3)light(f,ex,ey,15,lilac,.63-.18*dt);
      for(let j=0;j<6;j++){
        const life=rand.in(6,13),a=dt/life;
        const dx=rand.in(-4,.8)*side,dy=rand.in(-4,2);
        if(a>=1)continue;
        const u=ex+dx*dt*(1-a*.35),v=ey+dy*dt+.17*dt*dt;
        cell(f,u,v,plasma[a<.3?7:5],1-a*a);
        if(a<.47)cell(f,u-dx*.42,v-dy*.42,plasma[5]);
      }
    }
  }
}
function shock(f,n,seed){
  const dt=age(n,1.5,36),q=dt/13.5;
  if(q>=1)return;
  const rad=22+66*(1-(1-q)**3),width=1+3*(1-q)**3;
  for(let i=0;i<640;i++){
    const a=i*TAU/640,x=cos(a),y=sin(a);
    const k=clamp(1.06-q+.28*sin(3*a+dt*.2)+.13*cos(9*a))*(1-q*q);
    if(k<.07)continue;
    const r=rad+sin(a*7+dt*.27)*q;
    cell(f,(r+1)*x,(r+1)*y,plasma[3],k*.57);
    for(let j=0;j<width;j++)cell(f,(r-j)*x,(r-j)*y,plasma[j===0?q<.42?7:6:4],k*(1-j/width));
    if(k>.41)cell(f,(r-5)*x,(r-5)*y,plasma[5],k*.39);
    if(i%12===0)light(f,x*r,y*r,7,pink,.17*k);
  }
  const rand=dice(seed,n<36?51:52);
  for(let j=0;j<22;j++){
    const a=rand()*TAU,d=24+rand.in(15,55)*(1-(1-q)**2);
    cell(f,d*cos(a),d*sin(a),plasma[6],1-q*q);
    if(j%4===0)cell(f,(d-1)*cos(a),(d-1)*sin(a),plasma[4],1-q*q);
  }
}
export function render(n,seed=35){
  n=((n%72)+72)%72;
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  const t=TAU*n/72,p=beat(n),r=22*(1+.14*p);
  for(const s of [-1,1])rail(f,23*s,-54,52,2,true,p);
  // Reflections on the inside of the chamber.
  for(let y=-47;y<54;y++)for(let x=-45;x<=45;x++){
    const k=abs(x);
    let a=k>=40?.35:k>=35?.16:.09;
    if(x<0&&k>=32&&k<36&&(y<-14||y>24))a+=.17;
    over(f.color,(Y+y)*W+X+x,steel[k>=40||x<-29?5:2],a);
  }
  for(const i of [0,1])orbit(f,t,i,false,p);
  nucleus(f,t,r,p,dice(seed,39)()*TAU);
  for(const i of [0,1])orbit(f,t,i,true,p);
  machine(f,t,p);
  discharge(f,n,seed,r);
  shock(f,n,seed);
  return f;
}
