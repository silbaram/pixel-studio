// A scanned, rotating hexagonal bipyramid. Projection and metal are separate:
// a horizontal loss of sync can displace the light without moving the projector.
import {clamp, dice, glow, mix} from '../remake-1/relief-forge.js';
import {dot, over, ramp} from '../remake-2/quiet-ink.js';

const W=224,H=208,X=112,Y=184,period=120;
const {PI,cos,sin,sqrt,abs,floor,ceil,round,max,min}=Math,tau=2*PI;
const blue=ramp('#050c1e #0a1f48 #123b80 #1551a3 #1d64b8 #2186dc #2e98e8 #46b8fa #6cd0ff #94eeff #c8f0ff #f2ffff');
const steel=ramp('#090913 #151423 #1e1c27 #312e3e #454256 #57546b #6f6a82 #9d98b0 #cacadd');
const split=ramp('#9a3e9c #ff4fd8 #ffa0ec');
const packet=[18,118,255],ice=[45,197,255];
const frame=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)});
const fract=x=>x-floor(x);

function beam(f,a,b,c,alpha=1,thick=1){
  const dx=b[0]-a[0],dy=b[1]-a[1],span=max(abs(dx),abs(dy)),n=max(1,ceil(span));
  for(let j=0;j<=n;j++){
    const x=a[0]+dx*j/n,y=a[1]+dy*j/n;
    dot(f,x,y,c,alpha);
    if(thick>1)dot(f,x+(abs(dy)>=abs(dx)?1:0),y+(abs(dy)<abs(dx)?1:0),c,alpha*.8);
  }
}

function projector(f,t){
  // Stack three machined drums. The top cap has a lens sunk inside a split collar.
  glow(f,X,Y,48,packet,.32,.26);
  for(let y=-4;y<=12;y++)for(let x=-39;x<=39;x++){
    const r=(x/39)**2+((y-3)/9)**2;
    if(r<1)dot(f,X+x,Y+y,steel[0],.58*(1-r));
  }
  function drum(rx,ry,top,depth,base){
    for(let x=-rx;x<=rx;x++){
      const u=x/rx,v=sqrt(max(0,1-u*u)),edge=round(ry*v);
      const sheen=abs(u+.57),rim=abs(u)>.94;
      for(let y=-edge;y<=edge+depth;y++){
        let c;
        if(y<=edge){
          const r=sqrt(u*u+(y/ry)**2),q=fract(Math.atan2(y/ry,u)/tau*8+.5);
          c=r>.97?steel[y<0?7:2]:r>.86?steel[x<0?6:5]:r>.79?steel[2]:steel[4];
          if(q<.065&&r>.7)c=steel[1];
          if(r<=.68&&!base)c=r>.59?steel[1]:blue[r>.47?3:r>.38?7:r>.22?9:11];
          if(y===edge&&edge>0)c=steel[x<0?7:5];
        }else{
          const d=y-edge;
          const shine=sheen<.05?3:sheen<.17?1:0;
          c=steel[rim||d===depth?0:d===1?1:x>rx*.22?2+shine:3+shine];
          if(base && d===depth-1)c=steel[1];
          if(!base && d>=3 && d<=5){
            const slot=round((x+18)/12),a=abs(x+18-slot*12);
            if(slot>=0&&slot<=3 && a<5)c=steel[0];
            if(a<4 && slot>=0&&slot<=3 && d===4)c=blue[cos(2*t-slot*PI/2)>.25?10:5];
          }
        }
        dot(f,X+x,Y+top+y,c);
      }
    }
  }
  drum(31,7,-5,5,true);drum(29,7,-12,7,false);
  for(let i=0;i<4;i++){
    const k=.5+.5*cos(2*t-i*PI/2);
    glow(f,X-18+12*i,Y-2,7,packet,.35*k,.55);
  }
  glow(f,X,Y-12,28,ice,.68+.07*sin(t*4),.55);
}

// In a tilted ring the data tabs travel in front of and behind the crystal.
// Angular samples use the same clock on both halves.
function orbit(f,x,y,rx,ry,tilt,phase,front,platform){
  const count=platform?12:9;
  let prev;
  for(let i=0;i<=360;i++){
    const u=i/360,a=u*tau+phase,z=sin(a),dx=rx*cos(a);
    const b=[x+dx,y+ry*z+dx*tilt],p=fract(u*count),slot=floor(u*count);
    if(prev && (z>0)===front && p<.76){
      const marker=slot%3===0,head=p<.14&&marker;
      const c=blue[front?(head?11:p<.2?9:platform?6:7):head?6:4];
      beam(f,prev,b,c,front?0.94 : 0.48,head?2:1);
      if(!platform&&marker&&p>.22&&p<.52)
        dot(f,x+1.08*dx,b[1]+z*2,c,front?0.86 : 0.44);
      if(head&&i%(360/count)===2)glow(f,...b,8,ice,front?0.44 : 0.15);
    }
    prev=b;
  }
}

function column(f,t,bottom,seed){
  const roll=dice(seed,113);
  for(let j=0;j<Y-12-bottom;j++){
    const y=Y-13-j,v=j/(Y-12-bottom),w=mix(9,39,v),intensity=(1-v)**1.5;
    for(let i=-floor(w);i<=floor(w);i++){
      const q=abs(i/w),ray=.5+.5*cos(16*i/w+2*t);
      const line=fract(j/9-11*t/tau)<.11;
      const a=(.16+.23*intensity+.18*ray**6)*(1-.5*q)+(line?0.085:0);
      dot(f,X+i,y,blue[q>.95?8:line?7:5],q>.95?0.55+.19*intensity:a);
    }
  }
  for(let i=0;i<18;i++){
    const base=roll(),v=fract(base+round(roll.in(3,5))*t/tau),x=X+roll.in(-.83,.83)*mix(8,38,v),y=mix(Y-13,bottom,v);
    const a=min(1,v*9,(1-v)*6);
    beam(f,[x,y+roll.in(1,5)],[x,y],blue[6],a*.43);
    dot(f,x,y,blue[i%3?8:11],a);
  }
  glow(f,X,bottom,38,packet,.42,.22);
}

// Project the two poles and the six girdle vertices. Face normals select the
// visible ribs. On the back we show only the hidden wires, not a second fill.
function crystal(f,t,x,y,scan){
  const c=cos(.32),s=sin(.32);
  const pos=(h,z,u)=>[x+u,y-c*h+s*z,s*h+c*z];
  const poles=[pos(46.4,0,0),pos(-46.4,0,0)];
  const belt=Array.from({length:6},(_,i)=>{
    const a=tau*i/6-t;
    return pos(3.84,28.8*sin(a),28.8*cos(a));
  });
  const wires=new Map(),faces=[];
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){
    const a=poles[j],b=belt[i],d=belt[(i+1)%6];
    const bx=b[0]-x,by=b[1]-a[1],dx=d[0]-x,dy=d[1]-a[1],cross=bx*dy-dx*by;
    const visible=(j===0?cross:-cross)>0;
    for(const [id,p,q] of [[6*j+i,a,b],[6*j+(i+1)%6,a,d],[12+i,b,d]]){
      if(!wires.has(id))wires.set(id,{p,q,front:0});
      if(visible)wires.get(id).front++;
    }
    if(visible)faces.push({a,b,d,bx,by,dx,dy,cross,i,j});
  }
  glow(f,x,y,59,packet,.27,1.15);
  for(const {p,q,front} of wires.values())if(!front)beam(f,p,q,blue[5],.55);
  for(const {a,b,d,bx,by,dx,dy,cross,i,j} of faces){
    const angle=(i+.5)*tau/6-t;
    const shine=clamp(.52+.46*sin(angle-.9)-.17*j);
    const base=2+floor(3.9*shine);
    const xlo=floor(min(x,b[0],d[0])),xhi=ceil(max(x,b[0],d[0]));
    for(let v=floor(min(a[1],b[1],d[1]));v<ceil(max(a[1],b[1],d[1]));v++){
      const distance=abs(v+.5-scan),bright=distance<1.4;
      for(let u=xlo;u<xhi;u++){
        const U=u+.5-x,V=v+.5-a[1],r=(U*dy-V*dx)/cross,l=(bx*V-by*U)/cross,k=1-l-r;
        if(min(k,r,l)<0)continue;
        // The leading scan briefly exposes the structure inside a facet.
        const rail=min(l,r,k),sub=rail>.065&&rail<.1;
        const streak=fract((v-y)/5.5+t/tau*3)<.21;
        const level=bright?9:distance<4?base+3:sub?base+2:streak?base+1:base;
        dot(f,u,v,blue[level],bright?0.93:streak?0.84 : 0.54+.17*shine);
        if(rail>.16&&distance<10 && fract(8*k)<.12)dot(f,u,v,blue[9],.5);
      }
    }
  }
  for(const {p,q,front} of wires.values()){
    if(!front)continue;
    const hot=(p[2]+q[2])*.5>10;
    const edge=front===1;
    if(edge)beam(f,[p[0]-.9,p[1]],[q[0]-.9,q[1]],blue[2],.93,2);
    beam(f,p,q,blue[edge?9:hot?8:6],1,edge?2:1);
    if((p[1]-scan)*(q[1]-scan)<=0 && abs(q[1]-p[1])>.01){
      const u=mix(p[0],q[0],(scan-p[1])/(q[1]-p[1]));
      glow(f,u,scan,9,ice,.48);
      beam(f,[u-2,scan],[u+2,scan],blue[11]);
    }
  }
  for(const [u,v,z] of [...poles,...belt]){
    if(z<0&&abs(u-x)>1)continue;
    const k=clamp(1-abs(v-scan)/12)*clamp((48-abs(scan-y))/7);
    glow(f,u,v,9+4*k,ice,.44+.4*k);
    beam(f,[u-1-k,v],[u+1+k,v],blue[11]);
    beam(f,[u,v-1-2*k],[u,v+1+2*k],blue[10]);
  }
  if(abs(scan-y)<45)glow(f,x,scan,32,ice,.26,.22);
}

function composite(f,projection,n,seed,y){
  // Three short transmission faults, at the source timings.
  const strength=n>=28&&n<=31 ? 1 : n>=77&&n<=82 ? 1.4 : n>=103&&n<=104 ? 0.7 : 0;
  const roll=dice(seed,n+400);
  const offset=strength?round((roll()<.5?-4:4)*strength):0;
  const tears=strength?[-1,1].map(side=>[floor(y+side*roll.in(4,31)),floor(roll.in(4,10)),side*round(strength*roll.in(5,11))]):[];
  const dim=strength&&roll()<.5;
  for(let row=5;row<Y-12;row++){
    const fault=tears.find(([top,h])=>row>=top&&row<top+h);
    const shift=offset*clamp((Y-13-row)/46);
    const dx=round(shift)+(fault?fault[2]:0);
    const atten=dim&&row%3===1?0.27:1;
    for(let col=39;col<185;col++){
      const k=row*W+col,a=projection.color[k]>>>24;
      if(fault && a>100){
        const rim=projection.color[k-2]>>>24;
        over(f.color,k+dx-2,split[a>215?2:1],rim<100?0.92:a>195?0.48 : 0.13);
      }
      if(a)over(f.color,k+dx,projection.color[k],a/255*atten);
      const b=projection.light[k];
      if(!b)continue;
      const i=k+dx,old=f.light[i],amp=dim?0.48:1;
      f.light[i]=min(255,(old&255)+amp*(b&255))|
         min(255,(old>>8&255)+amp*(b>>8&255))<<8|min(255,(old>>16&255)+amp*(b>>16&255))<<16;
    }
  }
}

export function render(n,seed=21){
  n=(n%period+period)%period;
  const t=n/period*tau,f=frame(),a=frame();
  const y=Y-100+3*sin(2*t),base=y+43,scan=y+48-(n%60)*2;
  projector(f,t);
  column(a,t,base,seed);
  orbit(a,X,base,40,6,0,-t,false,true);
  const lean=.068*sin(t+.8);
  orbit(a,X,y+6,50,9,lean,2*t,false,false);
  crystal(a,t,X,y,scan);
  orbit(a,X,base,40,6,0,-t,true,true);
  orbit(a,X,y+6,50,9,lean,2*t,true,false);
  composite(f,a,n,seed,y);
  return f;
}
