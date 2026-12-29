// The four pieces of the first Studio, redrawn: the burning body, the flash, the embers and the puffs of smoke. Their colours come as nine
// steps of a palette, dark to white.
import {TAU,clamp,grain,mix,smooth} from './bench.js';
import {billows} from './smoke.js';
import {smokeTones} from './ink.js';
import {skin,stream} from './travel.js';

const {atan2,ceil,cos,exp,floor,hypot,max,min,round,sin,sqrt,PI}=Math;
/** How far a thing gets that the air slows down, as a part of the way it would have made. */
const dragged=(t,k)=>(1-exp(-t*k))/k;

export const pieces={
  // a burning ball with its own tail, what the tail leaves as smoke, and sparks that fall behind
  fireball(x){
    const {o,X,Y,T}=x,R=o.radius*2.7,L=36+o.speed*.78+R*2,rate=o.speed/120,bob=1.2*sin(x.turns(2.6)*TAU),way=u=>bob*(1-u)-u*u*7+3*sin(x.turns(1.6*rate)*TAU*-1+u*7)*u;
    const old=x.f,heads=[];
    for(let i=0;i<11;i++){
      const r=x.roll(i,2),p=x.turns(.8*rate+.1)+i*.618,u=p-floor(p),z=.62+u*.72;if(u<.06)continue;
      const m=R*r.in(.3,.64)*(.55+.9*u),a=X-L*z,b=Y+way(min(1.2,z))-u*u*18+r.in(-1,1)*R*.5;
      for(let k=0;k<3;k++)heads.push({x:a+cos(k*2.1+i)*m*.8*k*.6,y:b+sin(k*2.1+i)*m*.6*k*.6,r:m*(1-.2*k),z:i+k,gone:smooth(.3,1,u),key:i+k,shade:-1.2+.5*(k===0),spin:0,turn:0});
    }
    billows(x,heads,x.soot);
    stream(x,X,Y+bob,L,R*1.16,{way:u=>way(u)-bob,flow:max(.1,rate*.95),dense:1.05});
    const y=Y+bob;x.lamp=x.lamp;skin({...x,X,Y:y},X,y,R,{core:.86,motion:max(.2,rate)});
    for(let i=0;i<14;i++){
      const r=x.roll(i,4),p=x.turns((.9+.9*r())*rate+.1)+r(),u=p-floor(p),z=.1+u*1.02,side=r()<.5?-1:1,l=r.in(3,9)*(1-u*.6),b=y+side*R*r.in(.5,1.4)*(.7+.5*u)+u*u*R*1.2;
      x.thread([[X-L*z-l,b-1],[X-L*z,b]],()=>i%4===0&&u<.5?.9:.4,v=>7.6-u*5-(1-v)*2);
    }
    if(o.glow){const beat=.93+.07*sin(x.turns(3)*TAU);x.halo(X,y,R*4.4+10,.62*o.glow*beat);for(let i=1;i<5;i++)x.halo(X-L*i*.16,Y+way(i*.16),R*(3-i*.35)+6,.4*o.glow*beat*(1-i*.18),1.3);}
  },
  // two pictures of white, then spikes that shoot out and let go of their root. The torn ring opens only inside of them, so it never looks like a wheel
  flash(x){
    const {o,X,Y,T}=x,q=T/o.lifetime;if(q>=1)return;
    const S=o.size*2,wide=1-(1-q)**2.4,r=x.roll(0),turn=r()*TAU;
    // the ring
    const R=S*(.3+2.2*wide),h=max(1.2,S*.27*(1-q)**1.4),M=ceil(R+h)+1,part=.52+(q-.24)*.95,side=turn+1,open=q>.24;
    if(open)for(let j=-M;j<=M;j++)for(let i=-M;i<=M;i++){
      const d=R-hypot(i+.5,j+.5);if(d<-1||d>h*2.4)continue;const a=atan2(j+.5,i+.5),n=grain(a*31,q*50),fine=grain(a*120,d*2+q*60),k=d/(h*(.5+.8*n));
      if(part>0&&n*.7+fine*.3<part*(.6+.6*(.5+.5*cos(a-side))))continue;if(k>1&&fine<.84)continue;
      x.put(X+i,Y+j,clamp(6.8-k*3.4-q*4.2+(fine-.5)*2,0,8));
    }
    const N=13;for(let i=0;i<N;i++){
      const a=turn+(i+.7*r())*TAU/N,long=S*(i%4===0?3.5:i%4===2?2.5:1.6)*r.in(.8,1.15),to=long*(1-(1-min(1,q*3+.3))**2),from=max(long*smooth(.1,.62,q)*.95,open?R*1.12+S*.1:0);
      if(to-from>S*.22)x.needle(X,Y,a,from,to,S*(i%4===0?.2:.12)*(1-q)**.7+.4,{hot:8-q*4,cool:5-q*3.6,solid:.8});
    }
    // the white heart: a lens with four points, gone by the middle
    const c=S*(q<.12?1.05:1.12*(1-q)**3.6);
    for(let j=-ceil(c*1.8);j<=c*1.8;j++)for(let i=-ceil(c*1.8);i<=c*1.8;i++){
      const a=Math.abs(i+.5)/c,b=Math.abs(j+.5)/c,n=grain(i*2+70,j*2+20)-.5,d=hypot(a,b)*(1+.3*n),s=(a+b+4.6*min(a,b))/1.8;
      const e=min(d/.98,s);if(e<1)x.put(X+i,Y+j,e<.62?8:e<.76?7:e<.88?5.6:3.8-q*2);
    }
    if(o.glow)x.halo(X,Y,min(152,S*(3.1+1.6*wide)),min(1,1.1*o.glow)*max(0,1-q*1.12)**2.2);
  },
  // embers of unlike weight: the light ones are soon stopped by the air and float, the heavy ones fly on and fall
  embers(x){
    const {o,X,Y,T}=x;
    for(let i=0;i<o.count;i++){
      const r=x.roll(i),heavy=i%6===0?1:i%6<3?.55:.25,life=o.lifetime*(.68+.32*r()),u=T/life;r();if(u>=1)continue;
      const a=(i+r())*2.399963+r()*.6,v=o.speed*2*(.3+1.5*r())*(1.08-.1*heavy),k=(1.9-1.1*heavy)/max(.25,o.lifetime),sway=(1-heavy)*7,phase=r()*TAU;
      const at=t=>{const d=dragged(t,k)*1.7;return [X+cos(a)*v*d+sin(t*7+phase)*sway*min(1,t*2),Y+sin(a)*v*d-(24+18*(1-heavy))*dragged(t,1.2)+(40+50*heavy)*t*t*.62];};
      const m=o.size*(.72+1.1*heavy),tail=.028+.07*(1-u)*(.6+heavy),P=Array.from({length:9},(_,j)=>at(max(0,T-tail*(1-j/8)))),[px,py]=P[8];
      const flick=u>.45&&sin(T*31+phase*5)<-.2+(u-.45)*1.2,heat=8.2-u**1.7*5.1-(flick?1.8:0);
      x.thread(P,s=>m*(1-u*.5)*(s<.8?(s/.8)**1.4:1),(s,d)=>clamp(heat-(1-s)*3.6-Math.abs(d)*1.2,0,8));
      x.blob(px,py,m*(1-u*.45),heat);if(m>1.4&&u<.6)x.blob(px-m*.15,py-m*.2,m*.45,heat+1.4);
      if(o.glow&&(heavy>.5||i%4===0))x.halo(px,py,5+m*3.4+5*heavy,.52*o.glow*(1-u)*(flick?.4:1));
    }
  },
  // puffs that swell while they rise and are torn from one side
  smoke(x){
    const {o,X,Y,T}=x,heads=[],lean=x.roll(0,3)()<.5?-1:1;
    for(let i=0;i<o.count;i++){
      const r=x.roll(i),big=i%3===0?1:i%3===1?.78:.56,late=o.lifetime*.1*r()*(i>2),life=o.lifetime-late,u=(T-late)/life;if(u<=0||u>=1)continue;
      const a=r()*TAU,far=r.in(7,21),side=cos(a)*far*(.3+u)*.9+sin(i*2)*u*9,size=o.size*r.in(.72,1.16)*(.62+.6*big)*(1+u*o.growth)*(.5+.5*smooth(0,.12,u));
      const px=X+side*2,py=Y+2*(sin(a)*far*.5*(1-.5*u)-o.speed*r.in(.8,1.15)*life*dragged(u,.55)*1.25),gone=smooth(.4+.2*r()-.08*lean*Math.sign(side),1.08,u),z=r()*20,spin=side>0?1:-1,shade=.4-(i%3===2)*.9;
      heads.push({x:px,y:py,r:size*1.8,z,gone,key:i*1.7,shade,spin,turn:a+u*.8});
      for(let k=0;k<5;k++){const c=-PI*1.08+(k+.5*r())*PI*1.16/4+spin*u*.5,m=size*(k%2?r.in(1.05,1.42):r.in(.7,.95));heads.push({x:px+cos(c)*size*1.4,y:py+sin(c)*size*1.3,r:m,z:z+m*.5-2,gone:min(1,gone*1.12),key:i+k,shade:shade+.2,spin:0,turn:0});}
    }
    if(heads.length)billows(x,heads,x.soot);
  }
};
export const PIECES=Object.freeze({fireball:[320,128],flash:[160,160],embers:[160,160],smoke:[160,160]});
/** The steps of smoke of a palette: the first one keeps its grey, the others take their own colour. */
export const sootOf=palette=>palette[4]==='#ff8a2a'?smokeTones('#8f8683','#ffffff'):smokeTones(palette[3],palette[7]);
