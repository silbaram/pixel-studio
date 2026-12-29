// 획득 섬광 · The two shock fronts pass through the sparks, then break into arcs.
// Positions are evaluated at a frame, never accumulated by the viewer.
import {clamp,smooth,dice} from '../remake-1/relief-forge.js';
import {ramp,dot} from '../remake-2/quiet-ink.js';

const berry=ramp('#360935 #710d61 #af1787 #ed32bd #ff69da #ffa7ea #ffe2fb #fff9ff');
const X=112,Y=128,T=Math.PI*2;
const {cos,sin,abs,floor,round,ceil,max,min,sqrt}=Math;

// A warm magenta halo with almost no green. Keep the sharp shapes on the colour plane.
function shine(f,x,y,r,power){
  if(power<1||r<1)return;
  const rr=r*r;
  for(let j=max(0,floor(y-r));j<=min(f.h-1,ceil(y+r));j++)
    for(let i=max(0,floor(x-r));i<=min(f.w-1,ceil(x+r));i++){
      const t=1-((i-x)**2+(j-y)**2)/rr;
      if(t<=0)continue;
      const k=round(power*t*t*t);
      if(!k)continue;
      const z=j*f.w+i,v=f.light[z];
      f.light[z]=min(255,(v&255)+k)|(min(255,(v>>8&255)+(k>>4))<<8)|(min(255,(v>>16&255)+round(k*.67))<<16);
    }
}

// A four-point cut with a dark lip on the lower facets.
function jewel(f,x,y,r,a,tilt,stretch=1){
  if(r<.48||a<.025)return;
  const c=cos(tilt),s=sin(tilt),h=ceil(r*max(1,stretch))+1;
  x=round(x);y=round(y);
  for(let j=-h;j<=h;j++)for(let i=-h;i<=h;i++){
    const u=(i*c+j*s)/stretch,v=j*c-i*s;
    const d=abs(u)+abs(v)+abs(u*v)*5/max(2,r*1.4);
    if(d>r+.7)continue;
    const shade=d>r-.65&&r>1.7?1:d<r*.36?7:v>abs(u)?3:u>0?6:5;
    dot(f,x+i,y+j,berry[shade],a);
  }
  dot(f,x,y,berry[7],a);
  shine(f,x,y,r*2.05,38*a);
}

function wave(f,age,duration,reach,index){
  if(age<0||age>=duration)return;
  const u=age/duration,fast=index===0,k=1-smooth(.27,1,u);
  const r=5+reach*(1-(1-u)**(fast?5:3)),w=(fast?2:4)*(1-u)+.65;
  const limit=ceil(r+w+1);
  for(let j=-limit;j<=limit;j++)for(let i=-limit;i<=limit;i++){
    const d=sqrt(i*i+j*j)-r;
    if(d>1||d< -w)continue;
    const angle=Math.atan2(j,i);
    // Open gaps at different angles so the second wave can still read through the first.
    const breaks=sin(angle*(fast?6:4)+index*2+u*.85)+.44*sin(angle*9-2*u);
    const a=k*(fast ? 0.93:.76)*(1-smooth(.32,.97,u)*smooth(-.8,.28,breaks));
    if(a<.025)continue;
    const band=d>.15?1:d>-.94?(fast?7:5):d> -w*.68?4:3;
    dot(f,X+i,Y+j,berry[band],a);
  }
}

// A slice of the actual curved trajectory, wider at the advancing end.
function trail(f,path,alpha,size){
  const start=max(0,path.length-6),end=path.length-1;
  for(let t=start;t<end;t++){
    const [x,y]=path[t],[xx,yy]=path[t+1],dx=xx-x,dy=yy-y;
    const dist=Math.hypot(dx,dy);
    if(dist<.35)continue;
    const steps=ceil(dist*1.25);
    for(let m=0;m<steps;m++){
      const u=m/steps,v=1-(end-t-u)/5,b=size*v*(.65+min(1,dist/8)),opacity=alpha*(.21+.79*v);
      const px=x+dx*u,py=y+dy*u;
      for(let z=-floor(b);z<=floor(b);z++)
        dot(f,round(px-z*dy/dist),round(py+z*dx/dist),berry[z===0?(v>.53?6:4):z<0?3:2],opacity);
    }
  }
}

export function render(n,seed=3){
  const w=224,h=216,f={w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)};
  if(n<0||n>=35)return f;
  const R=dice(seed,26),pick=R.in;
  const flash=1-smooth(0,5,n);
  shine(f,X,Y,55+15*flash,84*flash+24*(1-smooth(3,13,n)));
  wave(f,n,10,48,0);
  wave(f,n-1.2,15,33,1);
  const sparks=[];
  for(let i=0;i<14;i++){
    const main=i%3===0,angle=T*(i+pick(-.18,.18))/14;
    const life=pick(23,34.8),phase=pick(0,T),turn=(i%3===1?-1:1)*pick(.86,1.6);
    const speed=pick(10.6,13.4)*(main?1.21:i%3===1?.67:1.05),size=main?pick(8.1,10.9):pick(4.4,6.2);
    if(n===0||n>=life)continue;
    let x=X,y=Y;
    const path=[[x,y]],heading=t=>angle+turn*(1-Math.exp(-t*(main ? 0.075:.119)));
    // The light splinters turn sooner. Low rays lose vertical speed as they approach the ground.
    for(let t=1;t<=n;t++){
      const a=heading(t);
      const v=speed*Math.exp(-t*(main ? 0.154:.174));
      const dx=cos(a)*v,dy=sin(a)*v+.015*t;
      x+=dx;y+=dy*(dy>0?1-smooth(160,188,y):1);
      path.push([x,y]);
    }
    const fade=1-smooth(life*.61,life,n),brake=smooth(3,12,n);
    const wink=.5+.5*cos(phase+n*.61);
    const r=size*(.85+.22*flash+brake*(.56*wink-.41))*sqrt(fade);
    if(n<15)trail(f,path,(1-smooth(7,15,n))*.83,main?2.1:1.15);
    sparks.push([x,y,r,fade*(1-brake*.27*(1-wink)),(.12+.20*sin(phase))*brake+heading(n)*(1-brake),1.32-.58*brake]);
  }
  for(const s of sparks)jewel(f,...s);
  if(flash>0){
    const r=12*flash+1;
    for(let j=-ceil(r);j<=ceil(r);j++)for(let i=-ceil(r);i<=ceil(r);i++){
      const d=Math.hypot(i,j);
      if(d<=r)dot(f,X+i,Y+j,berry[d<r*.72?7:d<r*.9?6:4],flash);
    }
    jewel(f,X,Y,27*flash+1,flash,0,1.79);
  }
  // Delayed embers rise freely from the hollow centre.
  for(let i=0;i<7;i++){
    const x=pick(-16,16),y=pick(-8,12),speed=pick(.95,1.86),life=pick(16,26),age=n-pick(2,7);
    if(age<=0||age>=life)continue;
    const u=age/life,a=smooth(0,.18,u)*(1-smooth(.54,1,u));
    jewel(f,X+x+4*sin(i+6*u),Y+y-speed*age,(1.5+1.6*sin(u*3.14))*a,a,.25,.83);
  }
  return f;
}
