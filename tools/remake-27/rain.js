// Rain on a shallow pool. Coordinates and time are in double pixels and frames.
// Match water/rain-splash's landing times, seeds and projected depth. Resolve the
// sheet of each crown, its ballistic rim beads, and the reflected sky separately.
import {rand} from '../../upstream/src/core/math.js';
import {clamp,smooth} from '../remake-1/relief-forge.js';
import {ramp,dot} from '../remake-2/quiet-ink.js';

const water=ramp('#060f25 #0c2041 #103363 #174980 #2166a3 #2c85c1 #46ace0 #83d3f4 #b8edff #e5fbff #ffffff');
const {max,min,sin,cos,abs,sqrt,round,ceil,floor,exp,pow}=Math;
const W=352,H=160,X=176,Y=100,S=.30,TAU=2*Math.PI,gravity=1280/900;

const skyTones=Array.from({length:13},(_,k)=>{
  const i=1+floor(k/6),m=k%6;
  const tone=s=>round(((6-m)*(water[i]>>s&255)+m*(water[i+1]>>s&255))/6);
  return (0xff000000|tone(0)|(tone(8)<<8)|(tone(16)<<16))>>>0;
});

function glimmer(f,x,y,r,v){
  if(v<1)return;
  for(let j=max(0,ceil(y-r));j<=min(H-1,y+r);j++)
    for(let i=max(0,ceil(x-r));i<=min(W-1,x+r);i++){
      const p=1-((i-x)**2+(j-y)**2)/(r*r);
      if(p<=0)continue;
      const k=round(v*p*p*p),z=j*W+i,b=f.light[z];
      if(k)f.light[z]=min(255,(b&255)+(k>>3))|(min(255,(b>>8&255)+(k>>1))<<8)|(min(255,(b>>16&255)+k)<<16);
    }
}

function drops(t,seed){
  const list=[];
  for(let i=0;i<8;i++){
    const x=240*(rand(i,seed)-.5),z=100*(rand(i,seed+1)-.5);
    const age=(72+t-9*(i+.25*rand(i,seed+2)))%72;
    list.push({i,x,z,age,h:20+8*rand(i,seed+3),jet:14+8*rand(i,seed+4),
      angle:TAU*rand(i,seed+5),radius:6+68*pow(age/54,.7),
      energy:pow(max(0,1-age/54),1.3)*smooth(0,1.8,age)});
  }
  return list.sort((a,b)=>a.z-b.z);
}

// Precompute a cut across each travelling wave. A steep outer lip is followed by
// two shallow troughs. Sample the combined surface slope to refract the lamp.
function profile(q){
  const r=q.radius,width=2.45+q.age*.071;
  const strip=new Float32Array(193);
  for(let i=0;i<strip.length;i++){
    const d=(i/4-30)/width;
    strip[i]=q.energy*(1.52*exp(-1.2*d*d)-.98*exp(-.82*(d+1.54)**2)
      +.46*exp(-.83*(d+3.25)**2)-.23*exp(-1.6*(d-1.58)**2));
  }
  return {...q,strip,extent:r+18,inner:max(0,r-30)};
}
function surface(f,t,list){
  const phase=TAU*t/72;
  const waves=list.filter(q=>q.energy>.002).map(profile);
  for(let j=-49;j<=49;j++){
    const z=j/S,far=(j+49)/98;
    const w0=sqrt(max(0,1-(j/49)**2))*168;
    const row=waves.filter(q=>abs(z-q.z)<q.extent);
    const drift=sin(j*.48+phase*2)+.48*sin(j*1.05-phase*3);
    const lamp=68+1.8*drift+1.8*sin(j*.18+phase);
    const band=.5+.5*sin(j*1.57+.86*sin(j*.33+phase*2)+sin(j*.91)*1.8);
    const width=(3.5+far*10)*(.23+.92*band);
    const sky=.55+.23*sin(.38*j+phase)+.12*drift;
    for(let i=-floor(w0);i<=w0;i++){
      const edgeD=w0-abs(i)+1.8*sin(i*.18+j*.45)+drift*.62;
      if(edgeD<0)continue;
      const edge=smooth(0,18,edgeD)*smooth(49,44,abs(j));
      if(edge<.006)continue;
      let h=0,sx=0,sz=0;
      for(const q of row){
        const dx=i-q.x,dz=z-q.z,dist=dx*dx+dz*dz;
        if(dist>=q.extent*q.extent||dist<=q.inner*q.inner)continue;
        const r=sqrt(dist),k=round(4*(r-q.radius+30));
        const slope=(q.strip[max(0,k-3)]-q.strip[min(192,k+3)])/(r+1);
        h+=q.strip[k];sx+=slope*dx;sz+=slope*dz;
      }
      const curl=sin(.062*i+.081*j+phase+drift*.84);
      const bank=clamp(.38-.63*far+.22*curl+.10*sky);
      const level=1.72+bank*2.3+.11*drift+.09*sin(.30*j-phase+.13*i);
      const face=-.64*sx-.93*sz;
      const crest=h*2.95+face*2.6;
      let value=clamp(round(level+crest),0,8);
      if(crest>1.15&&curl+sky>1.02)value=min(9,value+1);
      if(j<0&&edgeD<5+drift&&sky>.42)value=max(4,value);
      const x=X+i,y=Y+j;
      // Broken reflections expose strips of the darker surface between wavelets.
      const d=abs(i-lamp-17*sx-5.6*sz-1.5*h);
      if(d<width+16){
        const glare=clamp((1-d/(width+1.4))*(.6+.59*band)+.3*sz);
        if(glare>.07)value=max(value,min(9,3+round(6*glare)));
        else if(band>.58&&d<width+7+drift*4)value=max(value,4);
        const glow=round(24*max(0,1-d/(width+16))**2*edge);
        f.light[y*W+x]=(glow<<16)|((glow>>1)<<8)|(glow>>3);
      }
      const density=edge*min(.99,.65+.18*far+.12*abs(crest)+.05*value);
      // Blend the low-contrast sky bands, keep the crests cut on the pixel grid.
      if(value>0&&value<4&&abs(crest)<.55&&d>width+8){
        dot(f,x,y,skyTones[round(6*clamp(level+crest-1,0,2))],density);
      }else dot(f,x,y,water[value],density);
    }
  }
}

function bead(f,x,y,r,vx,vy,alpha=1){
  const len=Math.hypot(vx,vy),s=len>0?vx/len:0,c=len>0?vy/len:1;
  const stretch=1+min(1.35,len*.113),lim=ceil(r*stretch);
  x=round(x);y=round(y);
  for(let j=-lim;j<=lim;j++)for(let i=-lim;i<=lim;i++){
    const u=(c*i-s*j)/r,v=(s*i+c*j)/(r*stretch),d=u*u+v*v;
    if(d>1.1)continue;
    const bright=i+j*.56;
    dot(f,x+i,y+j,water[d>.73?(bright<0?8:1):bright<-.25?9:bright>.3?5:7],alpha);
  }
  if(r>=1.4)dot(f,x,y,water[9],alpha);
}

function plink(f,x,y,u,intensity){
  if(u<0||u>=1)return;
  const r=2+10*sqrt(u);
  for(let i=-floor(r);i<=r;i++){
    const z=round(sqrt(r*r-i*i)*S);
    dot(f,round(x)+i,round(y)-z,water[6],.56*intensity*(1-u));
    dot(f,round(x)+i,round(y)+z,water[8],intensity*(1-u));
  }
  if(u<.22)bead(f,x,y-1,1,0,0,intensity*(1-u/.22));
}

// Look through the far wall of the crown, then across the hollow, then at the near wall.
// The same scallop drives the surface rim and the flight of each torn-off bead.
function shape(a){
  return pow(max(0,sin(Math.PI*clamp(a/9))),.8);
}
function finger(q,j){return .74+.26*rand(q.i,(j+10)%10,7)}
function wall(f,q,near){
  const x=X+q.x,y=Y+q.z*S,a=q.age,h=shape(a)*q.h;
  if(h<.25)return;
  const base=3+9*sqrt(a/9),radius=base+.43*h;
  const alpha=(near ? 0.92:.77)*smooth(0,.72,a)*(1-smooth(7,9,a));
  // Traverse horizontal samples in each row of the flared water sheet.
  for(let j=0;j<=ceil(h);j++){
    const v=j/h,r=base+(radius-base)*v*v;
    for(let i=-floor(r);i<=r;i++){
      const p=i/r,z=(near?1:-1)*sqrt(1-p*p);
      const theta=Math.atan2(z,p);
      const k=((theta-q.angle)/TAU+2)*10%10,b=round(k),tooth=1-2*abs(k-b);
      const high=finger(q,b)*(.52+.48*tooth*tooth);
      if(v>high)continue;
      const t=round(y-j+r*S*z),u=round(x)+i;
      const flash=cos(4*theta+q.angle+.53*v)+.7*sin(theta*7-q.angle);
      const c=v>high-2.25/h?(near?9:7):abs(p)>.89?6:
        clamp(round((near?4.35:2.95)+1.87*flash+2*v),1,8);
      dot(f,u,t,water[c],alpha*(v<.1 ? 0.69:1));
    }
  }
  for(let j=0;j<10;j++){
    const theta=q.angle+j*TAU/10,s=sin(theta);
    if((s>0)!==near)continue;
    const k=finger(q,j),height=h*k;
    const xx=x+cos(theta)*(base+.43*h*k*k),yy=y+s*(base+.43*h*k*k)*S-height;
    for(let i=0;i<height*.53;i++){
      const u=k-i/h,rr=base+.43*h*u*u;
      dot(f,round(x+cos(theta)*rr),round(y+s*rr*S-height+i),water[i<2?9:near?7:5],alpha);
    }
    if(a>1&&a<4.8)bead(f,xx,yy,1.48,0,0,alpha);
  }
}

function spray(f,q){
  const t=q.age-4.8;
  if(t<0||t>29)return;
  for(let j=0;j<10;j+=2){
    const k=finger(q,j),h=shape(4.8)*q.h*k;
    const theta=q.angle+j*TAU/10,c=cos(theta),s=sin(theta);
    const mass=rand(q.i,j,10),v=(22+18*rand(q.i,j,8))/15,vy=(40+30*rand(q.i,j,9))/15;
    const land=(vy+sqrt(vy*vy+2*gravity*h))/gravity;
    // Freeze the secondary rings at their point of contact.
    const r=3+9*sqrt(4.8/9)+.43*h*k+v*min(t,land);
    const x=X+q.x+r*c,y=Y+(q.z+s*r)*S;
    if(t<land){
      const height=h+t*vy-.5*gravity*t*t;
      bead(f,x,y-height,mass<.4?1.97:1.27,c*v,gravity*t-vy+s*v*S);
    }else plink(f,x,y,(t-land)/10.5,.74);
  }
}

function recoil(f,q){
  const t=q.age-7.8,x=X+q.x,y=Y+q.z*S;
  if(t<0||t>=23)return;
  const h=q.jet*sin(Math.PI*clamp(t/9));
  if(h>.6){
    for(let i=0;i<=h;i++){
      const p=i/h,half=round(1+5.8*(1-p)**3);
      for(let j=-half;j<=half;j++){
        const c=j===-half?9:j===half?2:p>.7?7:j<0?6:4;
        dot(f,round(x+j),round(y-i),water[c],.94*(1-smooth(7,9,t)));
      }
    }
    if(t<=4.5)bead(f,x,y-h-1,2.3,0,-.7);
  }
  const b=t-4.5,v=1.6,land=(v+sqrt(v*v+2*gravity*(q.jet+1)))/gravity;
  if(b>0&&b<land)bead(f,x,y-q.jet-1-v*b+.5*gravity*b*b,2.24,0,b*gravity-v);
  else if(b>=land)plink(f,x,y,(b-land)/9,.68);
}

function streak(f,x,y,age,big){
  const length=big?19:9;
  if(age<0||age>4)return;
  const by=y-age*(big?34.7:39);
  if(by<5)return;
  const alpha=smooth(5,26,by);
  for(let i=0;i<=length;i++){
    if(by-i<5)break;
    const a=alpha*(1-i/(length+1));
    dot(f,round(x),round(by-i),water[i<5?9:6],a);
    if(big)dot(f,round(x)-1,round(by-i),water[4],.84*a);
  }
  if(big&&by>10)bead(f,x,by-2,1.5,0,9,alpha);
}

export function render(n,seed=9){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  const t=(n%72+72)%72,list=drops(t,seed);
  surface(f,t,list);
  for(let i=0;i<16;i++){
    const x=X+292*(rand(seed,i,21)-.5),y=Y+28*(rand(seed,i,22)-.5);
    const a=(t+72-(i+rand(seed,i,23))*4.5)%72;
    if(a>68)streak(f,x,y,72-a,false);
    else plink(f,x,y,a/12,.71);
  }
  for(const q of list){
    const x=X+q.x,y=Y+q.z*S;
    if(q.age>68)streak(f,x,y,72-q.age,true);
    if(q.age<2){
      const a=1-q.age/2;
      bead(f,x,y-1,2.48,0,0,a);
      dot(f,x,y-2,water[10],a);
      glimmer(f,x,y,17,64*a);
    }
    if(q.age<9){
      wall(f,q,false);
      const a=shape(q.age);
      glimmer(f,x,y-q.h*.5*a,15,38*a);
    }
    recoil(f,q);
    if(q.age<9)wall(f,q,true);
    spray(f,q);
  }
  return f;
}
