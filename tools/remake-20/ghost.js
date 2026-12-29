// A second drawing of critters/ghost, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the round little figure, its size and height over the floor, the slow drift and the two
// bobs of a loop, glances to the right and left, the blink, the mouth that opens twice, motes, blues and whites.
// New is the cloth. The sheet is a real skin around an empty middle: rings of cloth hang under the head, each one
// follows the ring above it later. When the ghost rises, the skirt is drawn long and its folds are deep; when it
// sinks, air gets under it, the skirt widens and the hem rolls up and outward, tongue after tongue, and rolls out
// again. Through the gaps in the hem one looks at the dark inner side.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=192,H=200,OX=96,OY=180,T=72,SUB=3,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,PI}=Math,TAU=PI*2;
const C=ramp('#10142a #1a2140 #232c52 #303d6c #3e4f86 #5469a0 #6b84bb #879ecf #a3b8e2 #bdcef2 #d8e4ff #eef4ff #ffffff');
const LAMP=[-.52,.64,.56],TILT=.17,LEVEL=sqrt(1-TILT*TILT),R=21,TOP=60,FALL=7*256/7/T;
const wrap=(t,n=T)=>((t%n)+n)%n;
const drift=t=>{const a=t/T*TAU;return [8*sin(a),28+6*sin(2*a+.8)];};
// How fast it rises (1) or sinks (-1).
const climb=t=>cos(2*t/T*TAU+.8);
const glance=t=>smooth(19,23,t)*(1-smooth(37,41,t))-smooth(37,41,t)*(1-smooth(55,59,t));
const mouthing=t=>.5+.5*sin(2*t/T*TAU),lids=t=>max(0,1-abs(t-59.7)/2.4)**.6;
const greet=t=>smooth(18,23,t)*(1-smooth(36,41,t));

// The bench: a sheet three times finer than the picture, with depth. Every cell takes what most of its nine parts show.
const FW=W*SUB,FH=H*SUB,Z=new Float32Array(FW*FH),NX=new Float32Array(FW*FH),NY=new Float32Array(FW*FH),NZ=new Float32Array(FW*FH),ADD=new Float32Array(FW*FH),MAT=new Uint8Array(FW*FH);
const seen=([x,y,z])=>[OX+x,OY-y*LEVEL+z*TILT,z*LEVEL+y*TILT];
function net(at,nu,nv,extra){
  const w=nu+1,g=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)g.push(at(i/nu,j/nv));
  const N=g.map((p,k)=>{
    const i=k%w,j=(k/w)|0,a=g[j*w+(i<nu?i+1:1)],b=g[j*w+(i>0?i-1:nu-1)],c=g[min(nv,j+1)*w+i],d=g[max(0,j-1)*w+i],x=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],y=[c[0]-d[0],c[1]-d[1],c[2]-d[2]];
    const n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=hypot(...n)||1;return n.map(v=>v/l);
  }),S=g.map(seen),V=g.map((p,k)=>extra((k%w)/nu,((k/w)|0)/nv));
  const tri=(a,b,c)=>{
    const [A,B,D]=[S[a],S[b],S[c]].map(p=>[p[0]*SUB,p[1]*SUB,p[2]]),area=(B[0]-A[0])*(D[1]-A[1])-(D[0]-A[0])*(B[1]-A[1]);if(abs(area)<1e-6)return;
    const x0=max(0,floor(min(A[0],B[0],D[0]))),x1=min(FW-1,ceil(max(A[0],B[0],D[0]))),y0=max(0,floor(min(A[1],B[1],D[1]))),y1=min(FH-1,ceil(max(A[1],B[1],D[1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const q=((x+.5-A[0])*(D[1]-A[1])-(D[0]-A[0])*(y+.5-A[1]))/area,r=((B[0]-A[0])*(y+.5-A[1])-(x+.5-A[0])*(B[1]-A[1]))/area,p=1-q-r;if(p<-1e-4||q<-1e-4||r<-1e-4)continue;
      const z=A[2]*p+B[2]*q+D[2]*r,o=y*FW+x;if(z<=Z[o])continue;
      let nx=N[a][0]*p+N[b][0]*q+N[c][0]*r,ny=N[a][1]*p+N[b][1]*q+N[c][1]*r,nz=N[a][2]*p+N[b][2]*q+N[c][2]*r;
      // Which side of the cloth is seen: 1 the outer one, 2 the inner one.
      const inner=nz*LEVEL+ny*TILT<0;if(inner){nx=-nx;ny=-ny;nz=-nz;}
      Z[o]=z;MAT[o]=inner?2:1;NX[o]=nx;NY[o]=ny;NZ[o]=nz;ADD[o]=V[a]*p+V[b]*q+V[c]*r;
    }
  };
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*w+i;tri(a,a+1,a+w);tri(a+1,a+w+1,a+w);}
}
// A round piece under the same cloth. It melts into what is already there.
function lump(c,rx,ry,rz,soft,add=0){
  const [X,Y,D]=seen(c),R=max(rx,ry);
  for(let y=max(0,floor((Y-R)*SUB));y<=min(FH-1,(Y+R)*SUB);y++)for(let x=max(0,floor((X-R)*SUB));x<=min(FW-1,(X+R)*SUB);x++){
    const p=((x+.5)/SUB-X)/rx,q=(Y-(y+.5)/SUB)/ry,d=p*p+q*q;if(d>=1)continue;
    const h=sqrt(1-d),z=D+h*rz,o=y*FW+x;if(z<=Z[o]-(MAT[o]===1?soft:0))continue;
    const nx=p/rx,ny=q/ry,nz=h/rz,l=hypot(nx,ny,nz);
    if(MAT[o]===1){const k=clamp(.5+(z-Z[o])/(2*soft));Z[o]=max(Z[o],z);NX[o]+=(nx/l-NX[o])*k;NY[o]+=(ny/l-NY[o])*k;NZ[o]+=(nz/l-NZ[o])*k;ADD[o]+=(add-ADD[o])*k;continue;}
    Z[o]=z;MAT[o]=1;NX[o]=nx/l;NY[o]=ny/l;NZ[o]=nz/l;ADD[o]=add;
  }
}

// The sheet at the moment t: a point for every direction round it (u) and every place from crown to hem (v).
const TONGUES=8,sheet=(t,S)=>{
  const [X,Yh]=drift(t),memo=new Map(),ring=v=>{
    let r=memo.get(v);if(r)return r;
    // The cloth hangs behind: the hem is where the head was a third of a second ago.
    const lag=13*max(0,v-.2)**1.25,[x,y]=drift(t-lag);
    memo.set(v,r=[X+(x-X)*1.7*v,Yh+(y-Yh)*.9*max(0,v-.25),climb(t-lag-1.5)]);return r;
  };
  return (u,v)=>{
    const a=u*TAU,[x0,y0,up]=ring(v),low=smooth(.4,1,v),sink=clamp(-up),rise=clamp(up);
    let r,h;
    if(v<.36){const q=v/.36*PI/2;r=R*sin(q);h=TOP-R+R*cos(q);}else{const q=(v-.36)/.64;r=mix(R,R+4.5,q**1.6)-1.4*sin(PI*q)+low*(3.4*sink-2.2*rise);h=(TOP-R)*(1-q);}
    // Folds: eight, not evenly spaced, running into the tongues of the hem. They wander a little with the ripple.
    const f=a*TONGUES+.7*sin(2*a+S.p)+.45*sin(3*a+S.q)+.5*sin(2*t/T*TAU-v*3+a);
    r+=(cos(f)+.28*cos(2*f+.5))*low**1.3*(3.1+2.2*rise-.9*sink);
    // The hem: rounded tongues that lift one after the other, longer when it rises.
    const lobe=(.5+.5*cos(f))**.7,turn=sin(2*t/T*TAU-a*2+S.p);
    h-=((5.5+2*turn+4.5*rise)*lobe-2)*smooth(.55,1,v)**1.5;
    // Rolling up: from the edge inward the cloth follows a small circle outward and up.
    const roll=max(0,2.7*sink*(.72+.28*sin(a*3+S.q+t/T*TAU))+.5*turn*sink-.15),from=mix(.93,.74,clamp(roll/2.7)),q=(v-from)/(1-from);
    if(q>0&&roll>.05){const w=roll*q,ro=((1-from)*42+4*lobe)/max(roll,.35);r+=ro*(1-cos(w))*.8;h+=(v-from)*35-ro*sin(w);}
    return [x0+cos(a)*r,y0+h,sin(a)*r*.86];
  };
};

const plan=keep(seed=>{
  const roll=dice(seed,2001);
  const motes=Array.from({length:12},(_,i)=>({born:(i+roll())*T/12,life:roll.in(32,52),x:roll.in(-21,21),v:roll.in(.34,.72),p:roll()*TAU,big:roll()<.34}));
  const veils=Array.from({length:6},(_,i)=>({u:(i+.5+roll.in(-.3,.3))/12,long:roll.in(12,20),p:roll()*TAU,w:roll.in(.8,1.5)}));
  return {shift:(((seed-1)*.618%1)+1)%1*T,motes,veils,p:roll()*TAU,q:roll()*TAU,u:roll()*200};
});

// Light mostly stays on what is drawn; clear air takes little of it, so that a pale ground is not burnt white.
function gleam(f,x,y,r,[a,b,c],k,air){
  for(let j=max(1,floor(y-r));j<=min(H-2,y+r);j++)for(let i=max(1,floor(x-r));i<=min(W-2,x+r);i++){
    const d=hypot(i+.5-x,j+.5-y)/r;if(d>=1)continue;
    const o=j*W+i,q=(1-d)**2*k*mix(air,.55,(f.color[o]>>>24)/255)*clamp(min(i,j,W-1-i,H-1-j)/14),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;
  }
}

export function render(n,seed=1){
  const S=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)+S.shift),[X,Y]=drift(t),high=clamp((Y-16)/32);
  // 1. The floor: a cold pool of light that breaks up at its rim, and the shadow in it.
  for(let j=-9;j<=9;j++)for(let i=-46;i<=46;i++){const d=hypot(i/44,j/8);if(d<1&&grain((X+i)*5+S.u,j*17+40)>d*1.12-.12)dot(f,OX+X+i,OY+j,C[d<.55?4:3],(.34-.2*d)*(1-.3*high));}
  const wide=23-6*high;for(let j=-4;j<=4;j++)for(let i=-24;i<=24;i++){const d=hypot((i+.5)/wide,(j+.5)/3.6);if(d<1)dot(f,OX+X+i,OY+j,C[0],d<.7?.62-.2*high:.36-.12*high);}

  // 2. What stays behind: soft tails of light under the tongues, where the hem has been, torn thinner as they sink.
  const now=sheet(t,S),[bx,by]=drift(t-9);
  for(const v of S.veils){
    const [hx,hy,hz]=now(v.u,.9);
    for(let k=0;k<v.long;k+=.5){
      const e=k/v.long,[px,py]=drift(t-9-k*1.6),q=seen([hx+(px-bx)*1.5+3.4*sin(k*.26+v.p-t/T*TAU*2)*e,hy+(py-by)*.5-2-k*1.15,hz]),w=v.w*3.1*(1-e)**.8;if(q[1]>OY+2)continue;
      for(let i=floor(q[0]-w);i<=q[0]+w;i++){const c=abs(i+.5-q[0])/w;if(c<1&&grain(i*13+v.p*30,(q[1]-t*FALL)*7+S.u)>e*1.05+c*.35-.22)dot(f,i,q[1],C[c<.45&&e<.5?9:e<.6?7:5],.46*(1-.6*e));}
    }
  }

  // 3. The sheet and the two hands under it.
  Z.fill(-1e6);MAT.fill(0);
  net(now,96,44,(u,v)=>v>.965?.9:0);
  const beat=2*t/T*TAU,hi=greet(t),look=glance(t),[x1,y1]=drift(t-3);
  for(const s of [-1,1]){
    const wave=s>0?hi:0,ax=x1*.6+X*.4,ay=y1*.5+Y*.5,flap=3.2*sin(beat+s*1.3)*(1-wave),swing=wave*3.2*sin((t-18)/20*TAU*2.5);
    const hand=[ax+s*(26.5+2.2*wave)+swing,ay+27+flap+13*wave,7],arm=[ax+s*17,ay+29,5];
    for(let i=0;i<=5;i++){const u=i/5;lump([mix(arm[0],hand[0],u),mix(arm[1],hand[1],u)+1.6*sin(PI*u)*wave,mix(arm[2],hand[2],u)],mix(6.6,5,u),mix(6,4.6,u),5,3);}
    // A bit of cloth hanging from the arm, late as all the rest.
    for(let i=1;i<=3;i++){const u=.35+.2*i;lump([mix(arm[0],hand[0],u)-s*.4*i-(X-x1)*i*.3,mix(arm[1],hand[1],u)-3.4-1.5*wave,4.5],3.6,4.4+1.2*wave,3.4,3,-.3);}
    lump([hand[0]+s*1.2,hand[1]+2.2*wave-.2,hand[2]+1],4.4,4.4,4.2,2.4,.35);
    // Thumb.
    lump([hand[0]-s*2.6,hand[1]+3.4,hand[2]+1.6],1.9,2.4,1.9,1.4,.2);
  }
  const kind=new Uint8Array(W*H);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    let out=0,inn=0,vo=0,vi=0;
    for(let b=0;b<SUB;b++)for(let a=0;a<SUB;a++){
      const o=(y*SUB+b)*FW+x*SUB+a,m=MAT[o];if(!m)continue;
      const l=hypot(NX[o],NY[o],NZ[o])||1,day=(NX[o]*LAMP[0]+NY[o]*LAMP[1]+NZ[o]*LAMP[2])/l,face=(NZ[o]*LEVEL+NY[o]*TILT)/l;
      // Thin cloth: light seeps through it, so its shaded side stays blue; its far rim takes light from behind.
      if(m===1){out++;vo+=5.6+6.2*max(day,day*.55)+(face<.3?(NX[o]>0?1.5:.4)*(1-face/.3):0)+ADD[o]+(day>.9?.6:0);}
      else{inn++;vi+=1.5+2.6*clamp(.4-day*.4)+ADD[o]*2.4+1.1*(1-face);}
    }
    if(out+inn<5)continue;
    const i=y*W+x,front=out>=inn;kind[i]=front?1:2;
    over(f.color,i,C[front?clamp(floor(vo/out),4,12):clamp(floor(vi/inn),1,6)],front?.97:.93);
  }
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(kind[i])continue;const up=kind[i-W];if(up||kind[i-1]||kind[i+1]||kind[i+W])over(f.color,i,C[up?4:3],.95);}

  // 4. The face, on the front of the round head: it turns as a whole.
  face(f,X,Y,t,look);

  // 5. Motes that trickle from the hem, and the cold light about it.
  for(const m of S.motes){
    const age=wrap(t-m.born);if(age>=m.life)continue;
    const k=age/m.life,[x0,y0]=drift(t-age),s=age/30,x=OX+x0+m.x+4.8*sin(s*2.2+m.p)*min(1,s),y=OY-(y0-3-m.v*age)-6*s*s,tw=.6+.4*sin(s*8+m.p*1.7),a=min(1,k*6)*min(1,(1-k)*2.2);
    if(a<.25&&floor(age)%2||y>OY+4)continue;
    dot(f,x,y,C[tw>.8?12:10],a>.4?1:.6);dot(f,x,y+1,C[6],.8*a);
    if(m.big||tw>.85){dot(f,x-1,y,C[8],.8*a);dot(f,x+1,y,C[8],.8*a);dot(f,x,y-1,C[8],.8*a);}
    gleam(f,x,y,8,[107,132,187],.34*a*tw,.3);
  }
  gleam(f,OX+X,OY-Y-30,80,[84,112,190],.3,.42);
  return f;
}
function face(f,X,Y,t,look){
  const shut=lids(t),open=mouthing(t),turn=look*.3+(drift(t-4)[0]-X)*.02;
  // A point on the face: how far round (angle) and how high above the hem.
  const at=(a,h)=>{const q=a+turn,p=seen([X+sin(q)*R*.98,Y+h,cos(q)*R*.86]);return [p[0],p[1],cos(q)];};
  for(const s of [-1,1]){
    const [x,y,c]=at(s*.38,38.5),w=2.9*c+.1,h=4.9*(1-shut)+.5;
    for(let j=-6;j<=6;j++)for(let i=-4;i<=4;i++){
      const px=floor(x)+i+.5-x,py=floor(y)+j+.5-y;
      if(shut>.7){const bow=1.4-.32*px*px;if(abs(px)<3.4&&abs(py-1.4+bow)<.62)dot(f,floor(x)+i,floor(y)+j,C[1]);continue;}
      const d=(px/w)**2+(py/h)**2;if(d>=1)continue;
      dot(f,floor(x)+i,floor(y)+j,C[py>h*.45&&d<.8?3:d>.72&&py>0?1:0]);
    }
    if(shut<=.7){const hx=x+look*.9-1,hy=y-h*.45;for(const [i,j,c] of [[0,0,12],[1,0,12],[0,1,12],[1,1,10]])dot(f,hx+i,hy+j,C[c]);dot(f,x+look*.9+1,y+h*.5,C[6]);}
    // A small brow, raised when it looks to the left, astonished.
    if(shut<.5&&look<-.3)for(let i=-1;i<=1;i++)dot(f,x+i,y-h-2.6-(i===0?.8:0),C[7]);
    const [bx,by]=at(s*.62,31.5);for(let i=-1;i<=1;i++){dot(f,bx+i*1.4-.5,by-i*.3,C[7]);dot(f,bx+i*1.4-.5,by+1-i*.3,C[8]);}
  }
  const [mx,my]=at(0,30),smile=greet(t);
  if(smile>.4){for(let i=-3;i<=3;i++){dot(f,mx+i,my+[2,2,1,0][abs(i)]-1,C[1]);if(abs(i)<2&&smile>.8)dot(f,mx+i,my,C[4]);}return;}
  const w=1.4+1.1*open,h=(.6+2.6*open)*(look<-.3?1.15:1);
  for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const px=floor(mx)+i+.5-mx,py=floor(my)+j+.5-my,d=(px/w)**2+(py/h)**2;if(d<1)dot(f,floor(mx)+i,floor(my)+j,C[py>h*.4&&h>1.8?4:d>.7?1:0]);}
}
