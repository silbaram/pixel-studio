// A glass dome built from the dual of a subdivided icosahedron. Each pane can
// recoil separately. Distance and crack propagation are measured on the shell.
import {clamp,dice,glow,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const {PI,cos,sin,sqrt,hypot,acos,atan2,abs,min,max,round,floor,ceil,exp}=Math;
const TAU=2*PI,W=368,H=208,X=152,Y=168,R=88,tilt=.13,up=sqrt(1-tilt*tilt);
const C=ramp('#0b1030 #152a63 #1d4f9e #2069bf #2582d2 #279de4 #36b9ee #62def8 #8ae8ff #d4fbff #ffffff');
const fire=ramp('#f2561d #ff8a2a #ffe26b #fff3a6 #ffffff'),blue=[31,142,255],gold=[255,137,28];
const unit=p=>{const r=hypot(...p);return p.map(v=>v/r)};
const mul=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const view=([x,y,z],r=R)=>[X+r*x,Y-r*(y*up-z*tilt),y*tilt+z*up];
const shots=[[12.6,.66,.62,1],[45,.95,.26,.61]].map(([time,a,b,power])=>{
  const dir=[sin(a)*cos(b),sin(b),cos(a)*cos(b)];
  return {time,power,dir,pos:view(dir),side:[cos(a),0,-sin(a)],top:[-sin(a)*sin(b),cos(b),-cos(a)*sin(b)]};
});
function dome(){
  const sites=new Map(),v=[[0,1,0],[0,-1,0]],N=4;
  for(let j=0;j<10;j++){
    const a=j*PI/5+.21;
    v.push([2*sin(a)/sqrt(5),j%2?-1/sqrt(5):1/sqrt(5),2*cos(a)/sqrt(5)]);
  }
  function tile(a,b,c){
    const centre=unit(a.map((x,i)=>x+b[i]+c[i]));
    for(const p of [a,b,c]){
      const key=p.map(x=>round(x*1e5)).join(',');
      if(!sites.has(key))sites.set(key,{p,points:[]});
      sites.get(key).points.push(centre);
    }
  }
  for(let i=0;i<10;i++){
    const a=v[i%2],b=v[i+2],c=v[(i+2)%10+2],d=v[(i+1)%10+2];
    for(const apex of [a,d]){
      const at=(x,y)=>unit(apex.map((k,j)=>(N-x-y)*k+x*b[j]+y*c[j]));
      for(let x=0;x<N;x++)for(let y=0;y<N-x;y++){
        tile(at(x,y),at(x+1,y),at(x,y+1));
        if(x+y<N-1)tile(at(x+1,y+1),at(x,y+1),at(x+1,y));
      }
    }
  }
  const out=[];
  for(const {p,points} of sites.values()){
    const [x,y,z]=p,a=atan2(x,z),side=[cos(a),0,-sin(a)],top=[-sin(a)*y,hypot(x,z),-cos(a)*y];
    const angle=q=>atan2(mul(q,side),mul(q,top));
    points.sort((l,r)=>angle(l)-angle(r));
    const poly=[];
    for(let i=0;i<points.length;i++){
      const q=points[i],r=points[(i+1)%points.length];
      if(q[1]>=0)poly.push(q);
      if(q[1]*r[1]<0)poly.push(unit(blend(q,r,q[1]/(q[1]-r[1]))));
    }
    if(poly.length<3)continue;
    const pos=view(p);
    out.push({poly,p,pos,dist:shots.map(s=>acos(clamp(mul(p,s.dir),-1,1)))});
  }
  return out.sort((a,b)=>a.pos[2]-b.pos[2]);
}
const glass=dome();
function stroke(f,x,y,u,v,c,a=1){
  const count=max(1,ceil(max(abs(x-u),abs(y-v))));
  for(let i=0;i<=count;i++)dot(f,mix(x,u,i/count),mix(y,v,i/count),c,a);
}
function panes(f,n,ph){
  for(const {p,poly,pos:[cx,cy,z],dist} of glass){
    const [nx,ny]=p,back=z<0,rim=1-abs(z);
    let kick=0,hot=0,wave=0;
    for(let i=0;i<2;i++){
      const age=n-shots[i].time,d=dist[i],power=shots[i].power;
      if(age<0||age>=26)continue;
      const t=age-9*d,pulse=power*max(0,1-d*.45);
      const hit=power*exp(-d*d*10);
      kick+=hit*8*exp(-age*.24)*sin(age*1.2)+pulse*1.9*exp(-.24*t*t);
      hot+=hit*exp(-age*.23);
      wave+=pulse*(exp(-.39*t*t)+.33*exp(-.24*(t-3.5)**2));
    }
    const face=.5+.5*sin(nx*15+ny*7-ph*2),sweep=clamp(1-abs(ny+.13*nx-(.47+.62*cos(ph)))*10);
    const glint=clamp(1-abs(nx+.45*ny+.1+.25*sin(ph))*7)*smooth(.36,.82,ny);
    const charge=clamp(wave+.65*hot),shine=clamp(.13+.17*face+.28*rim+.16*ny+.32*sweep+.55*glint+charge);
    const density=back?.16:.92,reach=R-kick;
    // Separate the hot pane from its socket as the pressure front passes.
    const pts=poly.map(q=>view(blend(q,p,.035+.075*charge),reach));
    const ys=pts.map(q=>q[1]),first=ceil(min(...ys)-.5),last=max(...ys);
    for(let y=first;y+.5<last;y++){
      let lo=W,hi=0;
      for(let i=0;i<pts.length;i++){
        const [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%pts.length];
        if((y1>y+.5)===(y2>y+.5))continue;
        const x=mix(x1,x2,(y+.5-y1)/(y2-y1));
        lo=min(x,lo);hi=max(x,hi);
      }
      for(let x=ceil(lo-.5);x+.5<hi;x++){
        const facet=(x-cx)*.45+y-cy,bevel=x-lo<1.5||y===first;
        const light=shine+(facet<0?.08:0)+(bevel?.17:0);
        const streak=glint>.36&&abs(x+.45*y-170+19*sin(ph))<4;
        const opacity=clamp(.075+.26*rim**2+.12*ny+.29*charge+.13*glint+(bevel?.16:0)+(streak?.3:0));
        over(f.color,y*W+x,C[streak?8:min(8,1+floor(light*5))],opacity*density);
      }
    }
    for(let i=0;i<pts.length;i++){
      const [x,y]=pts[i],[u,v]=pts[(i+1)%pts.length],lit=(x+u-2*cx)*.42+y+v<2*cy;
      const k=clamp(shine+(lit?.13:-.1));
      stroke(f,x,y,u,v,C[2+round(7*k)],density*(.34+.65*k));
      if(!back&&lit&&k>.52)dot(f,x,y,C[charge>.65?10:8],k);
    }
    if(!back&&glint>.48)glow(f,cx,cy,20,blue,.23*glint);
    if(!back&&charge>.14)glow(f,cx,cy,22,blue,.22*charge);
  }
}

// The rear half of the generator ring is seen through the field.
function foot(f,ph,near){
  for(let i=0;i<=380;i++){
    const a=(near?1:-1)*PI*i/380,x=X+cos(a)*90,y=Y+sin(a)*12;
    const beam=cos(a-ph*2),lit=beam>.75?1:0;
    dot(f,x,y+2,C[1],.88);
    dot(f,x,y+1,C[lit?5:3],.95);
    dot(f,x,y,C[lit?8:6],near?.95:.6);
    if(i%38<23)dot(f,X+cos(a)*82,Y+sin(a)*10,C[lit?6:4],.7);
  }
  for(let i=0;i<10;i++){
    const a=TAU*(i+.5)/10;
    if((sin(a)>0)!==near)continue;
    const x=X+cos(a)*89,y=Y+sin(a)*12,w=2+3*abs(sin(a)),u=cos(a-ph*2);
    for(let j=-2;j<=3;j++){
      const b=w-(abs(j-.5)>2?1:0);
      stroke(f,x-b,y+j,x+b,y+j,C[[3,5,1,1,2,0][j+2]]);
    }
    stroke(f,x-w*.55,y,x+w*.55,y,C[u>.62?9:6]);
    glow(f,x,y,15,blue,.34+.19*u);
  }
}
const plan=keep(seed=>{
  const roll=dice(seed,130);
  return shots.map(({dir,side,top,power})=>{
    const sprays=Array.from({length:round(27*power)},(_,i)=>{
      const a=roll.in(-1.74,.75),fine=i%4!==0,s=roll.in(6,14)*power;
      return {vx:cos(a)*s,vy:sin(a)*s,drag:fine?.14:.058,g:fine?.055:.125,
        life:roll.in(7,16),delay:roll.in(0,1.7),fine};
    });
    const branches=[];
    // March along tangent directions on the sphere, not along screen-space rays.
    const crack=(x,y,angle,len,delay,fork)=>{
      const project=(u,v)=>unit(dir.map((k,i)=>k+side[i]*u+top[i]*v));
      for(let i=0;i<len;i++){
        const a=angle+roll.in(-.88,.88),l=roll.in(.034,.094),old=project(x,y);
        x+=cos(a)*l;y+=sin(a)*l;
        const q=project(x,y);
        if(q[1]<.012||view(q)[2]<.11)break;
        branches.push({from:view(old),to:view(q),at:delay+i*.36,fork});
        if(!fork&&i===3)crack(x,y,angle+(roll()<.5?-1:1)*1.1,4,delay+1.44,true);
      }
    };
    if(power===1)for(let i=0;i<6;i++)crack(0,0,TAU*i/6+roll.in(-.18,.18),round(roll.in(7,13)),0,false);
    return {branches,sprays};
  });
});
function strike(f,n,{time,pos:[x,y],power},{branches,sprays}){
  const t=n-time;
  if(t< -3||t>24)return;
  if(t<0){
    const u=mix(x,W-8,-t/3),v=mix(y,y-24,-t/3),slope=24/(W-8-x),tail=min(49,W-6-u);
    for(let i=0;i<tail;i++){
      const b=v-i*slope;
      dot(f,u+i,b,fire[i<6?4:i<17?2:1],1-i/tail);
      if(i<24)dot(f,u+i,b+1,fire[i<6?2:0],1-i/24);
    }
    glow(f,u,v,min(18,W-u-1),gold,.65);
    return;
  }
  const heat=1-smooth(3,20,t);
  for(const {from:[x1,y1],to:[x2,y2],at,fork} of branches){
    const dt=t-at;
    if(dt<0||heat===0)continue;
    const u=mix(x1,x2,min(1,dt/.36)),v=mix(y1,y2,min(1,dt/.36));
    stroke(f,x1,y1+1,u,v+1,C[2],heat*.7);
    stroke(f,x1,y1,u,v,C[dt<1.8?10:dt<6?8:6],heat*(fork?.62:1));
    if(dt<1)glow(f,u,v,9,blue,.42);
  }
  for(const {vx,vy,drag,g,life,delay,fine} of sprays){
    const a=t-delay;
    if(a<0||a>life)continue;
    const travel=u=>(1-exp(-u*drag))/drag;
    const tail=max(0,a-(fine?2.15:1.1)*(1-a/life)),l=travel(a),l0=travel(tail);
    const xx=x+vx*l,yy=y+vy*l+g*a*a;
    const b=(1-smooth(life*.55,life,a))*(1-smooth(Y-7,Y+10,yy))*smooth(9,24,yy)*(1-smooth(W-32,W-10,xx));
    if(b<=.02)continue;
    stroke(f,x+vx*l0,y+vy*l0+g*tail*tail,xx,yy,fire[fine?1:0],b);
    dot(f,xx,yy,fire[a<3?4:a<6?3:2],b);
    if(!fine){dot(f,xx-1,yy,fire[2],b);glow(f,xx,yy,9,gold,.37*b)}
  }
  if(t<5){
    const size=power*max(0,1-t/5);
    for(let k=0;k<8;k++){
      const a=k*PI/4-.15,r=size*(k%2?9:k%4?14:23);
      for(let j=0;j<r;j++){
        const u=x+j*cos(a),v=y+j*sin(a),b=1-j/r;
        dot(f,u,v,C[j<6?10:9],sqrt(b));
        if(j<r*.37)dot(f,u-sin(a),v+cos(a),fire[3],b*.86);
      }
    }
  }
  glow(f,x,y,52,blue,exp(-t*.22)*power*.49);
  glow(f,x+4,y,25,gold,exp(-t*.46)*power*.67);
}
export function render(n,seed=5){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  n=(n%72+72)%72;
  const ph=TAU*n/72,events=plan(seed);
  glow(f,X,Y,108,blue,.25,.24);
  foot(f,ph,false);
  panes(f,n,ph);
  // A thin continuous edge spans the foreshortened panes at the silhouette.
  for(let j=0;j<=340;j++){
    const a=PI*j/340,u=cos(a),v=sin(a),h=.5+.5*cos(a*5-ph);
    const q=clamp(.42*v-.2*u+.64*h);
    dot(f,X+u*R,Y-v*R,C[5+round(q*4)],.95);
    if(q>.78)dot(f,X+u*(R-1),Y-v*(R-1),C[7],.76);
    if(j%8===0)glow(f,X+u*R,Y-v*R,14,blue,.16*q);
  }
  foot(f,ph,true);
  for(let i=0;i<2;i++)strike(f,n,shots[i],events[i]);
  return f;
}
