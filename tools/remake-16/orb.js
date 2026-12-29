// Void orb. In screen coordinates the angle decreases as a mote spirals in.
// The edge of each stream, its luminous knots and the falling particles share
// the same winding function. At constant area flux the radial speed grows as 1/r.
import {clamp,dice,glow,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const {PI,sin,cos,abs,max,min,hypot,sqrt,atan2,floor,round,log}=Math;
const W=336,H=320,X=168,Y=176,R=24,T=2*PI;
const C=ramp('#06040b #11091d #200e39 #2a1150 #361562 #461a84 #5920a2 #6f2cc0 #8641da #9d5cec #b578fb #cfa6ff #e1caff #f6eaff #ffffff');
const lilac=[165,92,255],iris=[114,45,213];
const wrap=x=>x-floor(x);
const twist=r=>2.11*log(r/R)+.0028*(r-R);
const arm=(i,t)=>i*T/3-t+.15*sin(t+i*2.4)+.085*sin(2*t-1.6*i);
const beats=[.2,.68];
function inhale(time){
  let g=0;
  for(const p of beats){const q=wrap(time-p+.5)-.5;g+=Math.exp(-((q/.024)**2));}
  return g;
}
function shine(f,i,c,k){
  const v=f.light[i];
  f.light[i]=min(255,(v&255)+c[0]*k)|min(255,(v>>>8&255)+c[1]*k)<<8|min(255,(v>>>16&255)+c[2]*k)<<16;
}

// A shallow cone seen almost head on. The radius and angle are measured
// across the fold. The opening rounds off right where it meets the ball.
let field;
function measure(){
  const sky=[],ball=[];
  for(let dy=-108;dy<108;dy++)for(let dx=-108;dx<108;dx++){
    const x=dx+.5,y=dy+.5,d=hypot(x,y),a=atan2(y,x),i=(Y+dy)*W+X+dx;
    if(d<R+14)ball.push({i,d,a,x,y});
    if(d<=R||d>=108)continue;
    const b=smooth(R,96,d);
    const v=y*(1+.12*b)+.06*x*b;
    const r=hypot(x,v);
    if(r>108)continue;
    const phi=atan2(v,x)-twist(r);
    sky.push({i,r,d,a,phi,q:(r*r-R*R)/9600});
  }
  return {sky,ball};
}
function currents(f,sky,t,p,g,u){
  const axes=[0,1,2].map(j=>arm(j,t)+p);
  // A compressing front runs ahead of each surge and vanishes under the lip.
  const fronts=beats.map(b=>wrap(b-u)).filter(k=>k<.16).map(k=>[R+79*(k/.16)**.7,smooth(0,.04,k)*smooth(.16,.1,k)]);
  for(const e of sky){
    const {i,r,d,a,phi,q}=e,hot=1-smooth(28,73,r);
    const haze=(1-d/108)**2*(.25+.14*g)+hot*hot*.14;
    if(haze>.004)shine(f,i,iris,haze);
    const depth=.88+.12*sin(a-.6),l=phi-p+t;
    const j=((round(l*3/T)%3)+3)%3;
    let m=phi-axes[j];m-=T*round(m/T);
    const clock=q*256+u*512,off=84*j;
    const wake=grain(clock+off,off+24);
    const taper=smooth(98+9*sin(j*4-t),46,r);
    const width=(.28+.23*wake+.07*sin(3*t+j))*(.29+.71*taper);
    const z=m/width+.33*(wake-.5)+.15*sin(10*q+t*5+j);
    const side=abs(z);
    if(side<1.76&&taper>.01){
      const vein=grain(clock+off,z*37+off);
      const body=clamp(1-side*.62+(vein-.5)*.61);
      const v=taper*depth*smooth(1.76,.29,side);
      const light=clamp((body+.07)*(.65+.48*vein+.27*hot+.2*g));
      // Dark lanes between the sheets. One broken silver crest on the
      // leading edge, finer threads behind. Knots move inward along the crest.
      const ridge=z+.44+.17*sin(11*q+5*t+j)+.14*(vein-.5);
      const edge=clamp(1-abs(ridge)*5.3);
      const hair=clamp(1-abs(z-.26-.44*(vein-.5))*9);
      const streak=max(edge*(.47+.67*wake),hair*(.2+.72*vein));
      const energy=(light*.58+streak*.73+.20*hot)*(.52+.48*v);
      const tint=clamp(floor(1.5+energy*9.9),2,13);
      over(f.color,i,C[tint],clamp((.30+.76*body+.42*streak)*v));
      shine(f,i,lilac,v*(.1*light+.19*streak+.11*g));
    }
    for(const [radius,power] of fronts){
      if(abs(radius-d)>4)continue;
      const k=power*clamp(1-abs(radius-d+1.25*sin(3*a+t*3))/1.8)*clamp(.22+.61*cos(3*a+3*t)+.18*sin(7*a+t));
      if(k>.015)over(f.color,i,C[9],k*.66);
    }
  }
}

// Each birth is fixed on the 96-frame clock. Sample earlier positions on
// the very same orbit for the tapered tail, including across frame zero.
const births=keep(seed=>{
  const random=dice(seed,737),range=random.in;
  const dust=Array.from({length:14},(_,j)=>({
    start:(j+random())/14,life:range(.47,.75),x:range(-79,79),z:range(-6,6),
    size:range(1.15,3.2),turn:range(0,T)
  }));
  const motes=Array.from({length:39},(_,j)=>{
    const fast=j>=30;
    return {fast,start:random(),life:fast ? .148 : range(.34,.57),lane:j%3,side:range(-.6,.6),
      r:fast?range(110,140):range(69,116),tone:floor(range(8,13)),size:range(.58,1.56)};
  });
  return {dust,motes,p:range(-.32,.32)};
});
function orbit(b,age,t,p){
  const h=clamp(age),r=sqrt(R*R+(b.r*b.r-R*R)*(1-(b.fast?h*h:h**1.36)));
  const a=arm(b.lane,t)+p+twist(r)+b.side*(1.27-.55*h)+(b.fast ? -.35*(1-h) : 0);
  const w=smooth(R,96,r),x=r*cos(a),y=(r*sin(a)-.06*x*w)/(1+.12*w);
  return [X+x,Y+y];
}
function infall(f,state,u,t,g){
  glow(f,X,298,84,iris,.20+.12*g,.174);
  for(const b of state.dust){
    const h=wrap(u-b.start)/b.life;
    if(h>=1)continue;
    const k=h**2.36,fade=smooth(0,.13,h),turn=b.turn+6*h;
    const y=298-98*k+b.z*(1-k),x=X+b.x*(1-k)**1.3-19*sin(PI*k)+3*sin(turn);
    const size=b.size*(.72+.28*cos(turn)),far=b.z<0;
    if(h<.38)glow(f,X+b.x,298+b.z,11,lilac,fade*.4*(1-h/.38),.26);
    for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
      const a=i*cos(turn)-j*sin(turn),v=i*sin(turn)+j*cos(turn);
      if(abs(a)+1.45*abs(v)>size)continue;
      dot(f,x+i,y+j,C[(j<0?9:j>0?3:6)+(far?-1:0)+floor(k*4)],fade);
    }
    if(h>.4){
      glow(f,x,y,6,lilac,.46*k);
      for(let j=1;j<2+9*k;j++)dot(f,x-.25*j,y+j,C[7],k*(1-j/(2+9*k)));
    }
  }
  for(const b of state.motes){
    const h=wrap(u-b.start)/b.life;
    if(h>=1)continue;
    const alpha=smooth(0,.17,h)*smooth(1,.97,h),age=min(h,b.fast ? .095 : .043);
    const n=round((b.fast?70:27)*(.46+h));
    const [x,y]=orbit(b,h,t,state.p);
    for(let j=n;j>=0;j--){
      const a=j/n,dt=a*age;
      const [xx,yy]=orbit(b,h-dt,t-T*dt*b.life,state.p);
      const tint=clamp(floor(b.tone+3*h-7*a),3,14);
      dot(f,xx,yy,C[tint],alpha*(1-a));
      if(b.size>1.14&&a<.4)dot(f,xx,yy+1,C[tint-2],alpha*(1-a*2));
    }
    const power=alpha*(.25+.27*h+.35*g);
    glow(f,x,y,4+h*6,lilac,power);
    if(b.size>1.26||b.fast){
      dot(f,x+1,y,C[11],alpha);
      dot(f,x,y-1,C[11],alpha);
      dot(f,x,y,C[14],alpha);
    }
  }
}

// Light passing behind the orb stretches into two arcs, compressed radially.
// The outer image is stronger. Nothing added outside shines through its core.
function eclipse(f,ball,t,g){
  const sources=[];
  for(const [x,y,r,p,speed] of [[0,0,9,.7,-1],[14,-4,18,2.2,-1],[-11,7,17,.5,-2]]){
    const a=p+speed*t,dx=x+r*cos(a),dy=y+r*sin(a)*.72;
    const d=max(1,hypot(dx,dy)),phase=atan2(dy,dx),root=sqrt(d*d+4*30*30);
    for(const sign of [1,-1]){
      const radius=(root+sign*d)/2;
      if(radius<R||radius>41)continue;
      sources.push({radius,phase:phase+(sign<0?PI:0),size:min(1.3,4.5/d),power:(sign<0 ? .6 : 1)*smooth(39,32,radius)});
    }
  }
  // The two pulses illuminate opposite sides. Use short rays on the lip,
  // never a full-screen flash. The rays are occluded by the sphere below.
  if(g>.02){
    const phase=-t+.42,cx=X+(R+1)*cos(phase),cy=Y+(R+1)*sin(phase);
    glow(f,cx,cy,24,lilac,.84*g);
    for(let k=0;k<4;k++){
      const a=.23+k*PI/2,n=1+g*(k%2?10:6);
      for(let j=0;j<n;j++)dot(f,cx+j*cos(a),cy+j*sin(a),C[14],g*(1-j/n));
    }
  }
  for(const {i,d,a,x,y} of ball){
    const v=d-R;
    if(v<-1){
      f.light[i]=0;
      const depth=sqrt(max(0,1-(d/R)**2));
      const crescent=cos(a-1.02);
      const k=(1-depth)*(.74+.58*crescent+.16*cos(a*3+t*2));
      let tone=k>.81?4:k>.51?3:k>.28?2:k>.16?1:0;
      const fleck=((x+10)*.68+(y+12)*.72)**2+((x+10)*.72-(y+12)*.68)**2*.14;
      if(fleck<3)tone=fleck<.82?4:2;
      f.color[i]=C[tone];continue;
    }
    const crest=.49+.26*cos(3*a+2*t)+.19*cos(7*a+5*t+1)+.1*sin(a*11+t*7);
    const heat=clamp(crest+.75*g);
    if(v<.54+.76*heat)f.color[i]=C[round(6.6+6.3*heat)];
    else if(v<4.3)over(f.color,i,C[v<2.3?6:2],.88*(1-g*.43));
    let brightest=0;
    for(const s of sources){
      if(abs(s.radius-d)>2)continue;
      const phase=(a-s.phase)/T,dist=abs(phase-round(phase))*T/s.size;
      if(dist<1)brightest=max(brightest,(1-dist*dist)*s.power*clamp(1.32-abs(d-s.radius)*.78));
    }
    if(brightest>.07)over(f.color,i,C[round(8+6*brightest)],min(1,brightest*1.7));
    shine(f,i,lilac,(.15+.32*heat+.19*g)*clamp(1-abs(v)/12)**2+.35*brightest);
  }
}

export function render(n,seed=5){
  const u=((n%96)+96)%96/96,t=T*u,g=inhale(u),state=births(seed);
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  const {sky,ball}=field??=measure();
  currents(f,sky,t,state.p,g,u);
  infall(f,state,u,t,g);
  eclipse(f,ball,t,g);
  return f;
}
