// Implosion. Four contracting fronts, a suspended point, then two outward
// shocks. All distances here are in the 2x frame, relative to the same centre.
import {clamp,dice,glow,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const {PI,cos,sin,sqrt,hypot,abs,min,max,floor,ceil,round,atan2,exp}=Math;
const W=416,H=368,X=208,Y=184,T=PI*2,CRUSH=24,BREAK=30.6;
const C=ramp('#05040a #0a0614 #120d23 #1c1236 #2a1854 #3a2470 #533294 #6a44c0 #8358dd #a080f0 #b99aff #d8c8ff #efe4ff #ffffff');
const rock=ramp('#100e23 #28213e #463e5f #70668b #9082a9 #c7bbeb');
const lilac=[160,111,255],white=[246,231,255];
const plan=keep(seed=>{
  const random=dice(seed,182);
  // A short-lived streak arriving almost radially and a slower spinning stone
  // follow separate paths. The fragments stay tangible up to the last moment.
  const grit=Array.from({length:70},(_,i)=>{
    const birth=random.in(0,12),heavy=i%4===0;
    return {birth,heavy,end:random.in(birth+9,23.6),r:random.in(85,167),
      size:heavy?random.in(2.2,4.2):random.in(.8,2),a:T*random(),
      spin:random.in(.35,1.25)*(i%5?-1:1),flip:random.in(-.8,.8)};
  });
  const darts=Array.from({length:48},(_,i)=>{
    const birth=16*(i/48)**.68;
    return {birth,life:random.in(4.4,7.4),a:random()*T,r:random.in(86,161),bend:random.in(-.15,.36)};
  });
  const arcs=Array.from({length:13},(_,i)=>({
    a:T*(i+random.in(-.23,.23))/13,r:random.in(.72,1.14),
    delay:random.in(-2,7),twist:random.in(.65,1.43),weight:random.in(1,3.8)
  }));
  const scatter=Array.from({length:34},(_,i)=>({
    a:T*(i+random.in(-.45,.45))/34,drag:random.in(.055,.16),
    speed:random.in(9,21),life:random.in(6,14.5),star:i%3===0,phase:T*random()
  }));
  return {grit,darts,arcs,scatter,phase:random()*T};
});
function spot(f,x,y,r,c,a=1){
  if(r<.6){dot(f,x,y,c,a);return}
  for(let j=floor(y-r);j<=y+r;j++)for(let i=floor(x-r);i<=x+r;i++){
    if((i+.5-x)**2+(j+.5-y)**2<=r*r)dot(f,i,j,c,a);
  }
}
function star(f,x,y,len,a,phase){
  for(let i=0;i<4;i++){
    const c=cos(phase+i*PI/2),s=sin(phase+i*PI/2);
    for(let d=0;d<len;d++)dot(f,x+c*d,y+s*d,C[d<2?13:11],a*(1-d/len));
  }
}
// Fold the outer edge of the void. The rim overtakes the inner veils as the
// sphere shrinks. The centre absorbs its rim light, leaving room for the seed.
function cavity(f,n,k,r,phase){
  const twist=phase+n*.072+k**3*1.8,rad=ceil(r+9);
  for(let j=-rad;j<rad;j++)for(let i=-rad;i<rad;i++){
    const x=i+.5,y=j+.5,d=sqrt(x*x+y*y);
    if(d>r+7)continue;
    const a=atan2(y,x),u=d/r;
    const b=sin(a*5+twist),lobe=cos(a*3-twist*.52);
    const v=r-d+(b*1.9+lobe*1.3+sin(a*12+phase+n*.3)*.8)*(1-k*k);
    const at=(Y+j)*W+X+i,light=(.5+.5*cos(a*3+twist+.7*b));
    if(v>=0){
      const ripple=sin(7*a+twist*2+u*8+1.4*lobe+u*b);
      const fold=clamp(.21*ripple*sin(2*a+phase+u*4)*u+u**3*(.34+.42*light+.18*b));
      const value=1+floor(5*fold);
      over(f.color,at,C[value],.59+.23*k+.12*u);
    }
    const dist=abs(v),rich=light*.65+.35*k;
    if(dist<1.45+.8*rich){
      const edge=v<-.25?6:dist<.89?9:7;
      over(f.color,at,C[edge+round(3*rich)],.66+.3*rich);
    }else if(v>2&&v<5+3*light)over(f.color,at,C[6],.47*(1-smooth(2,8,v)));
    if(dist<7){
      const h=(1-dist/7)**2*(.18+.21*rich);
      f.light[at]=floor(136*h)|(floor(80*h)<<8)|(floor(255*h)<<16);
    }
  }
}
// A front is a sheet seen edge on. A sharp bevel faces the direction of
// travel, with a broken wake on the trailing side.
function front(f,r,phase,width,hot,fade,inward){
  if(r<2||fade<=0)return;
  const lim=ceil(r+width*1.35+10),inner=max(0,2*r-lim);
  for(let j=-lim;j<lim;j++)for(let i=-lim;i<lim;i++){
    const x=i+.5,y=j+.5,rr=x*x+y*y;
    if(rr<inner*inner||rr>lim*lim)continue;
    const a=atan2(y,x),d=sqrt(rr);
    const u=sin(3*a+phase),v=cos(7*a-phase+u),rib=.5+.5*sin(11*a+phase*2+v);
    const caustic=clamp(.32+.25*u+.2*v+.27*rib+.32*hot);
    const b=r+min(1,r/30)*(1.3*u+.65*v),len=width*(.34+caustic*caustic);
    const z=(inward?1:-1)*(d-b),at=(j+Y)*W+X+i;
    if(z>=-1.45&&z<-.53)over(f.color,at,C[4],fade*.83);
    if(z>=-.53&&z<len){
      const h=z/len;
      const value=z<.76?round(6+4*caustic+2*hot):round(3+5*caustic+hot-2*h);
      over(f.color,at,C[value],fade*clamp(1-.84*h));
    }
    if(rib>.8&&r>21&&abs(z-len-1.5-rib*3)<.52)over(f.color,at,C[8],.65*fade);
    if(abs(z)<7){
      const old=f.light[at],k=(1-abs(z)/7)**2*fade*caustic*.21;
      f.light[at]=min(255,(old&255)+136*k)|min(255,(old>>>8&255)+80*k)<<8|min(255,(old>>>16&255)+255*k)<<16;
    }
  }
}
function streams(f,n,r,arcs){
  for(const {a,r:reach,delay,twist,weight} of arcs){
    const age=(n-delay)/18;
    if(age<=0||age>=1)continue;
    const strength=sin(PI*age),len=1.2*strength;
    if(age<.06)continue;
    // An advected trail. Its leading end descends into a tight spiral first.
    const steps=ceil(r*len*1.75)+3;
    for(let j=0;j<=steps;j++){
      const q=j/steps,t=age*(1-.64*q);
      const d=r*reach*(1-.98*t*t)*(1-.18*(1-q));
      const angle=a-twist*t*t*2.5+.13*q-.09*n;
      const c=cos(angle),s=sin(angle),w=weight*strength*(1-q);
      for(let h=0;h<w*2;h++){
        dot(f,X+(d+h)*c,Y+(d+h)*s,C[h===0?9:5],(.28+.42*strength)*(1-q)*(1-h/(w*2)));
      }
    }
  }
}
function collect(f,n,k,r,S){
  cavity(f,n,k,r,S.phase);
  streams(f,n,r,S.arcs);
  for(let i=0;i<4;i++){
    const u=(n-5.1*i)/min(10.2,CRUSH-5.1*i);
    if(u<=0||u>=1)continue;
    const d=(140-i*16)*(1-u*u)+4;
    front(f,d,i*2+n*.16,3+4*u,u,smooth(0,.18,u),true);
  }
  for(const q of S.darts){
    const t=(n-q.birth)/q.life;
    if(t<=0||t>=1)continue;
    const head=q.r*(1-t*t),tail=q.r*(1-max(0,t-.31)**2);
    for(let j=0;j<=tail-head;j+=.8){
      const u=j/(tail-head),a=q.a+q.bend*(t*t-j/q.r);
      const x=X+cos(a)*(head+j),y=Y+sin(a)*(head+j);
      dot(f,x,y,C[round(12-5*u)],(1-u*u)*smooth(0,.25,t));
      if(j<3&&t>.35)dot(f,x+sin(a),y-cos(a),C[10],.6);
    }
  }
  for(const q of S.grit){
    const age=n-q.birth,t=age/(q.end-q.birth);
    if(t<=0||t>=1)continue;
    const a=q.a+q.spin*t*t*1.6,c=cos(a),s=sin(a),d=q.r*(1-t**3);
    const x=X+c*d,y=Y+s*d,fade=smooth(0,.12,t);
    const size=q.size*(1-.63*t**4),roll=age*q.flip,co=cos(roll),si=sin(roll);
    const u=cos(a-.77*q.spin),v=sin(a-.77*q.spin),len=1+t*t*(q.heavy?12:21);
    for(let h=0;h<len;h++)dot(f,x+h*u,y+h*v,C[q.heavy?7:10],fade*(1-h/len)*.75);
    if(q.heavy){
      for(let j=-ceil(size);j<=size;j++)for(let i=-ceil(size);i<=size;i++){
        const l=(i*co+j*si)/size,b=(j*co-i*si)/size;
        if(abs(l)*.65+abs(b)>.88||abs(l)>.84)continue;
        const lit=(b+.38*l>0?co:-co);
        dot(f,x+i,y+j,rock[(i*c+j*s<-.41*size)?5:lit>.2?3:lit<-.5?1:2],fade);
      }
    }else spot(f,x,y,size,C[d<r?11:8],fade);
  }
}
function release(f,t,S){
  const q=clamp(t/15),fade=1-smooth(.16,1,q);
  const outer=8+148*(1-(1-q)**3),inner=4+80*(1-(1-clamp(q*1.4))**3);
  front(f,outer,S.phase+.23*t,2+5*fade,fade,fade,false);
  front(f,inner,2-.15*t,2+4*fade,.69*fade,.82*fade,false);
  for(const {a,drag,speed,life,star:s,phase} of S.scatter){
    if(t>=life)continue;
    const age=t/life,b=1-smooth(.37,1,age),d=min(speed,166*drag/(1-exp(-drag*life)))*(1-exp(-drag*t))/drag;
    const u=cos(a),v=sin(a),x=X+d*u,y=Y+d*v;
    const l=min(d,speed)*b;
    for(let i=0;i<l;i++)dot(f,x-i*u,y-i*v,C[9],.85*b*(1-i/l));
    if(s&&t>1)star(f,x,y,(3+3*cos(phase+t))*b,b,age);
    spot(f,x,y,1.7*b,C[age<.58?12:10],b);
    glow(f,x,y,11,lilac,.42*b*smooth(.7,3,t));
  }
  if(t<5.25){
    const intensity=1-t/5.25;
    for(let i=0;i<8;i++){
      const a=i*T/8,l=4+intensity*(i%2?73:29),u=cos(a),v=sin(a);
      for(let j=0;j<l;j+=.75){
        const h=1-j/l,w=(i%2?4:1.8)*intensity*h*h;
        if(i%2)dot(f,X+u*j+v*(floor(w)+1),Y+v*j-u*(floor(w)+1),C[5],.82*h*intensity);
        for(let z=-floor(w);z<=floor(w);z++)dot(f,X+u*j+v*z,Y+v*j-u*z,C[abs(z)>.5*w?10:j<l*.62?13:11],min(1,h*2.8)*intensity);
      }
    }
    spot(f,X,Y,11*intensity**3,C[13]);
  }
  glow(f,X,Y,142,lilac,.37*(1-smooth(0,11,t)));
  glow(f,X,Y,42,white,.52*(1-smooth(0,3,t)));
}
export function render(n,seed=2){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=50)return f;
  const S=plan(seed);
  if(n>=BREAK){
    release(f,n-BREAK,S);
    return f;
  }
  const k=clamp(n/CRUSH),still=n>=CRUSH;
  if(!still)collect(f,n,k,128*(1-k**3)+6,S);
  const pulse=sin(n*2),x=X+(still?round(pulse):0);
  const core=still?3.2+.52*pulse:2+28*(1-k)*k;
  spot(f,x,Y,core+5,C[0],.9);
  spot(f,x,Y,core+2,C[8]);
  spot(f,x,Y,core,C[13]);
  if(!still)star(f,x,Y,core*2.2,.86,k*.9);
  glow(f,x,Y,still?26:28+38*k,lilac,still?.38+.12*pulse:.55+.24*k);
  glow(f,x,Y,core*3,white,.42);
  return f;
}
