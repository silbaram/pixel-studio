// A second drawing of critters/snake, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: length, colours, green back with dark diamonds, golden belly, raised head that nods with the
// rhythm, two bends a loop running from neck to tail, two bursts of the tongue, dust, and other seeds entering elsewhere.
// The upright humps are gone. We look down on it a little, and it does what snakes do: it lies in one winding track on
// the ground, every part of the body slides through the bends the head has made, and the bends stay where they are
// while the ground passes by. It pushes against the outer side of each bend; that is where the dust comes from.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=272,H=112,OX=136,T=72,SUB=3,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,atan2,PI}=Math,TAU=PI*2;
// The ground's middle line on the picture, and how much of the ground's depth is seen from above.
const GY=84,S=.6,K=sqrt(1-S*S);
const SKIN=ramp('#081410 #0e2717 #123a1e #184c24 #1d5e2a #267430 #2f8a36 #459f3f #5cb848 #82cc5c #a8e070 #c8f098 #e8ffc0'),GOLD=ramp('#2e240e #4a3a14 #7d6224 #b08a34 #d0b156 #f0d878 #fff2b4'),RED=ramp('#5a0f22 #a01c38 #e8304a #ff7a84'),DUST=ramp('#565060 #746b7e #8a7f92 #aba1b2');
const SUN=[-.45,.74,.5];
const WAVE=60,FLOW=WAVE*2/T,HEAD=57,LONG=212;
const wrap=(t,n=T)=>((t%n)+n)%n;
// The track is a river's winding: its direction swings evenly along its own length, up to 78 degrees to either side.
// One bend and its counterpart take BEND cells of body, and 60 cells of ground, as in the original.
const TURNS=360,LINE=(()=>{let x=0,z=0;const xs=[0],zs=[0];for(let i=0;i<TURNS;i++){const a=1.36*sin((i+.5)/TURNS*TAU);x+=cos(a);z+=sin(a);xs.push(x);zs.push(z);}const k=WAVE/x,mid=(max(...zs)+min(...zs))/2;return {bend:TURNS*k,x:xs.map((v,i)=>(v-x*i/TURNS)*k),z:zs.map(v=>(v-mid)*k)};})(),BEND=LINE.bend,RATE=WAVE/BEND;
const off=(list,q)=>{const u=wrap(q,1)*TURNS,i=floor(u);return mix(list[i],list[i+1],u-i);};
// How far from its middle it swings, s cells behind the head: the neck hardly, all the rest fully.
const free=s=>smooth(-6,46,s);
const BACK=(()=>{const out=[0];for(let i=0;i<300;i++)out.push(out[i]+mix(.98,RATE,free(i+.5)));return out;})();
const turnOf=(s,t)=>2*t/T-s/BEND+.36;
const place=(s,t)=>{const q=turnOf(s,t),k=free(s),i=clamp(floor(s),0,298);return [HEAD-mix(BACK[i],BACK[i+1],s-i)+k*off(LINE.x,q),k*off(LINE.z,q)];};
const nod=t=>1.6*sin(TAU*2*t/T);

// The middle line of the body from the head back: x, height, depth, and how far behind the head.
const spine=t=>{
  const out=[];
  for(let s=0;s<=LONG;s++){const [x,z]=place(s,t),up=s<44?(14.5+nod(t))*(1-smooth(0,1,s/44))**1.25:0,lie=1.1*abs(sin(turnOf(s,t)*TAU))**3*smooth(30,60,s);out.push([x,radius(s)*.94+up+lie,z,s]);}
  return out;
};
const radius=s=>s<34?mix(5.2,7.1,smooth(0,34,s)):s<84?7.1:mix(7.1,.7,((s-84)/(LONG-84))**1.25);
const flick=t=>{for(const a of [9,45]){const k=(t-a)/15;if(k>=0&&k<1)return max(0,sin(k*PI*3))**.6;}return 0;};
// From the world (x to the right, y up, z to us) to the picture; the third value is nearness.
const seen=([x,y,z])=>[OX+x,GY+z*S-y*K,y*S+z*K];

// The bench: a sheet three times finer than the picture, with depth. Every cell takes what most of its nine parts show.
const FW=W*SUB,FH=H*SUB,Z=new Float32Array(FW*FH),NX=new Float32Array(FW*FH),NY=new Float32Array(FW*FH),NZ=new Float32Array(FW*FH),AT=new Float32Array(FW*FH),MAT=new Uint8Array(FW*FH),VAL=new Float32Array(FW*FH);
const day=o=>{const l=hypot(NX[o],NY[o],NZ[o])||1;return (NX[o]*SUN[0]+NY[o]*SUN[1]+NZ[o]*SUN[2])/l;};
// An ellipsoid with axes in the world. `soft` lets neighbours run into each other.
function lump(c,ax,rad,m,s=0,soft=0){
  const [X,Y,D]=seen(c),R=max(...rad),view=ax.map(a=>[a[0],a[1]*K-a[2]*S,a[1]*S+a[2]*K]),cx=X*SUB,cy=Y*SUB;
  for(let y=max(0,floor(cy-R*SUB));y<=min(FH-1,cy+R*SUB);y++)for(let x=max(0,floor(cx-R*SUB));x<=min(FW-1,cx+R*SUB);x++){
    const dx=(x+.5-cx)/SUB,dy=(cy-y-.5)/SUB,e=[0,0,0],f=[0,0,0];let ee=-1,ef=0,ff=0;
    for(let k=0;k<3;k++){e[k]=(dx*view[k][0]+dy*view[k][1])/rad[k];f[k]=view[k][2]/rad[k];ee+=e[k]*e[k];ef+=e[k]*f[k];ff+=f[k]*f[k];}
    const q=ef*ef-ff*ee;if(q<=0)continue;
    const w=(sqrt(q)-ef)/ff,z=D+w,o=y*FW+x;if(z<=Z[o]-(MAT[o]===m?soft*2:0))continue;
    const n=[0,0,0];for(let k=0;k<3;k++){const v=(e[k]+w*f[k])/rad[k];for(let j=0;j<3;j++)n[j]+=v*ax[k][j];}
    const l=hypot(...n)||1;
    if(soft&&MAT[o]===m){const k=clamp(.5+(z-Z[o])/(2*soft));Z[o]=max(Z[o],z);NX[o]+=(n[0]/l-NX[o])*k;NY[o]+=(n[1]/l-NY[o])*k;NZ[o]+=(n[2]/l-NZ[o])*k;continue;}
    Z[o]=z;MAT[o]=m;NX[o]=n[0]/l;NY[o]=n[1]/l;NZ[o]=n[2]/l;AT[o]=s;
  }
}
// The body: balls laid close along the middle line. Each part remembers which place of the body it belongs to.
function tube(P){
  for(let i=P.length-1;i>=6;i--){
    const [x,y,z,s]=P[i],r=radius(s),X=(OX+x)*SUB,Y=(GY+z*S-y*K)*SUB,D=y*S+z*K,R=r*SUB,RR=R*R;
    for(let b=max(0,floor(Y-R));b<=min(FH-1,Y+R);b++)for(let a=max(0,floor(X-R));a<=min(FW-1,X+R);a++){
      const dx=a+.5-X,dy=Y-b-.5,q=RR-dx*dx-dy*dy;if(q<=0)continue;
      const h=sqrt(q),d=D+h/SUB,o=b*FW+a;if(d<=Z[o])continue;
      Z[o]=d;MAT[o]=1;AT[o]=i;NX[o]=dx/R;NY[o]=(dy*K+h*S)/R;NZ[o]=(h*K-dy*S)/R;
    }
  }
}
// Skin of the body: scales in slanting rows, dark diamonds with a pale border along the back, golden plates below.
function paint(P,A){
  const N=P.length-1;
  for(let o=0;o<Z.length;o++){
    if(MAT[o]!==1)continue;
    const i=AT[o],a=P[max(0,i-2)],b=P[min(N,i+2)],p=P[i],r=radius(p[3]);let tx=a[0]-b[0],ty=a[1]-b[1],tz=a[2]-b[2];const l=hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;
    // Across the back: 0 on the spine, 1.57 on the flank.
    const ux=-ty*tx,uy=1-ty*ty,uz=-ty*tz,ul=hypot(ux,uy,uz),up=(NX[o]*ux+NY[o]*uy+NZ[o]*uz)/ul,sx=(ty*uz-tz*uy)/ul,sy=(tz*ux-tx*uz)/ul,sz=(tx*uy-ty*ux)/ul,side=NX[o]*sx+NY[o]*sy+NZ[o]*sz,w=atan2(side,up),s=p[3]+(NX[o]*tx+NY[o]*ty+NZ[o]*tz)*-r;
    const lit=day(o),far=abs(w);
    if(far>1.58+.05*sin(s*1.9)){const plate=wrap(s,3.4);MAT[o]=2;VAL[o]=2.5+3.3*clamp(lit+.25)+(plate<1?-1.3:plate>2.4?.7:0);continue;}
    const scale=(sin((s*1.05+w*r*1.15)*1.5)*sin((s*1.05-w*r*1.15)*1.5))*.75;
    let v=6.3+5.6*(lit-.42)+scale;
    const m=abs(wrap(s-4,15)-7.5)/7.5+far/1.02,big=smooth(LONG-6,LONG-50,s);
    if(m<.98){v=m<.52?2.7+2.2*lit+scale*.5:1.5+1.6*lit;if(m<.2)v+=1.2*big;}
    else if(m<1.24)v+=1.5*big;
    // A light stripe low on the flank, where green meets gold.
    if(far>1.3)v-=1.5;
    if(lit>.93&&m>1.24)v+=1.6;
    VAL[o]=v-1.6*A[o%FW];
  }
}
function print(f){
  const kind=new Uint8Array(W*H);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const n=[0,0,0,0,0],v=[0,0,0,0,0];let any=0;
    for(let b=0;b<SUB;b++)for(let a=0;a<SUB;a++){const o=(y*SUB+b)*FW+x*SUB+a,m=MAT[o];if(m){any++;n[m]++;v[m]+=VAL[o];}}
    if(any<4)continue;
    let m=1;for(let k=2;k<5;k++)if(n[k]>n[m])m=k;
    const set=m===2||m===4?GOLD:SKIN;f.color[y*W+x]=set[clamp(floor(v[m]/n[m]),1,set.length-1)];kind[y*W+x]=m;
  }
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!kind[i]&&(kind[i-1]||kind[i+1]||kind[i-W]||kind[i+W]))over(f.color,i,SKIN[0],kind[i-W]?.95:.85);}
}

// The head: a flat wedge with swollen cheeks, turned a little to us, carried level while the neck moves under it.
const skull=(P,t)=>{
  const yaw=.4+.12*sin(turnOf(0,t)*TAU),nose=-.1+.05*sin(TAU*2*t/T+.8),c=cos(yaw),s=sin(yaw),p=cos(nose),q=sin(nose);
  const F=[c*p,q,s*p],U=[-c*q,p,-s*q],R=[-s,0,c],o=[P[4][0]+3,P[4][1]+1.2,P[4][2]];
  return {F,U,R,at:(a,b,d)=>[0,1,2].map(k=>o[k]+F[k]*a+U[k]*b+R[k]*d)};
};
function head(Q,gape){
  const {F,U,R,at}=Q,ax=[F,U,R];
  lump(at(3.4,-3.5-gape*.5,0),ax,[10.8,2.6,5.6],4,0,1.5);lump(at(-3.8,-2.7,0),ax,[6.8,3.6,6.3],4,0,1.5);
  lump(at(0,.5,0),ax,[9.7,5.4,6.5],3,0,2);lump(at(5,.2,0),ax,[7.6,4.7,5.7],3,0,2.5);lump(at(9.2,-.6,0),ax,[6.6,3.8,4.7],3,0,2.5);
  for(const s of [-1,1]){lump(at(-3.8,-.4,s*4.3),ax,[5.7,4.2,3.4],3,0,2);lump(at(3.6,2.6,s*3.7),ax,[4.4,2.5,2.3],3,0,1.6);}
  for(let o=0;o<Z.length;o++){
    const m=MAT[o];if(m!==3&&m!==4)continue;const lit=day(o),x=(o%FW)/SUB,y=((o/FW)|0)/SUB,g=grain(x*17,y*17);
    VAL[o]=m===4?2.6+3.1*clamp(lit+.3)+(g-.5)*.6:6.8+5.4*(lit-.42)+(g-.5)*1.1+(lit>.95?1:0);
  }
}
function face(f,Q,gape){
  const to=(a,b,d)=>{const p=seen(Q.at(a*1.13,b*1.13,d*1.13));return [floor(p[0]),floor(p[1])];},put=(p,i,j,c,a)=>dot(f,p[0]+i,p[1]+j,c,a);
  // A shaded mark on the crown, a dark band from the eye to the neck; lips; a pit and a nostril.
  for(let u=0;u<=1;u+=.05){{const q=to(-6+7*u,4.4-.9*(1-u)**2,.6+1.6*sin(PI*u));put(q,0,0,SKIN[6]);put(q,0,1,SKIN[u<.6?6:7]);}put(to(-9+9*u,1.6-.6*(1-u),5.2),0,0,SKIN[u>.8?1:3]);put(to(-9+9*u,1.6-.6*(1-u),5.2),0,1,SKIN[3],.7);}
  for(let u=0;u<=1;u+=.03){const a=mix(-6.5,13.3,u),b=-2.3-.5*sin(PI*u)+(u<.12?.8:0),d=mix(5.6,.8,u**1.8);put(to(a,b,d),0,0,SKIN[1]);if(u>.12&&round(u*33)%3)put(to(a,b,d),0,-1,SKIN[9],.75);}
  if(gape>.3)for(const i of [0,1])put(to(12.6,-2.2,1),i,1,RED[0]);
  put(to(12,.6,1.9),0,0,SKIN[1]);put(to(8.4,.2,3.6),0,0,SKIN[2]);
  const e=to(3.6,2.5,4.7);
  for(const [i,j,c] of [[-2,0,1],[-1,-2,2],[0,-2,2],[1,-2,2],[-2,-1,2],[2,-1,2],[2,0,1],[-1,1,1],[0,1,1],[1,1,1]])put(e,i,j,SKIN[c]);
  for(const [i,j,c] of [[-1,-1,5],[1,-1,4],[-1,0,4],[1,0,3]])put(e,i,j,GOLD[c]);
  put(e,0,-1,SKIN[0]);put(e,0,0,SKIN[0]);put(e,-1,-1,GOLD[6]);
  // The other eye is only a bulge with a glint behind the brow.
  const h=to(4.8,3.4,-4.2);put(h,-1,0,SKIN[2]);put(h,0,0,SKIN[1]);put(h,1,0,SKIN[1]);
  return e;
}
function tongue(f,Q,t,e){
  if(e<.05)return;
  const [x0,y0]=seen(Q.at(15,-2.5,.5)),long=15.5*e,n=ceil(long*2),bend=sin(t*1.25)*3.2,at=u=>[x0+long*u,y0+1.4*u-bend*u*u+.7*sin(u*5-t*1.6)*u];
  const put=(x,y,c)=>dot(f,x,y,c);
  for(let i=0;i<=n*.68;i++){const [x,y]=at(i/n);put(x,y+1,RED[1]);put(x,y,RED[i<3?1:2]);}
  // The two tips part, the longer the tongue is out.
  for(const s of [-1,1])for(let i=floor(n*.64);i<=n*1.02;i++){const u=i/n,[x,y]=at(u),w=s*4.6*e*max(0,(u-.64)/.36)**1.15,k=y+.5+w;put(x,k,RED[u>.9?3:2]);if(u<.86)put(x,k+(s>0?1:-1),RED[1]);}
}

const plan=keep(seed=>{
  const roll=dice(seed,1902);
  // Puffs: each is thrown off a bend at a set moment and stays with the ground after that.
  const puffs=Array.from({length:30},(_,i)=>{const born=(i+roll())*T/30,m=i%4;return {born,m,x:roll.in(-6,3),out:roll.in(5.5,9),go:roll.in(1,5),life:roll.in(17,31),r:roll.in(2.2,4.4),up:roll.in(3,9),u:roll()*200,v:roll()*200};});
  const grit=Array.from({length:16},(_,i)=>({born:(i+roll())*T/16,m:i%4,x:roll.in(-5,3),vz:roll.in(.25,.8),vy:roll.in(.7,1.6),c:i%3}));
  return {shift:(((seed-1)*.618%1)+1)%1*T,puffs,grit};
});
// Where the m-th bend behind the neck lies at the moment t, and the side it swings to, 1 toward us.
const bendAt=(t,m)=>{const s=wrap(turnOf(46,t),.5)*BEND+46+m*BEND/2,[x,z]=place(s,t);return [x,z,z>0?1:-1,s];};

export function render(n,seed=1){
  const M=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)+M.shift),P=spine(t),Q=skull(P,t),e=flick(t);
  // 1. The groove it leaves: the same track, going on behind the tail until it is blown over.
  for(let q=LONG-8;q<LONG+56;q+=.6){const k=(q-LONG+8)/64,[x,z]=place(q,t),X=OX+x,Y=GY+z*S;if(X<4||grain((x+FLOW*t)*8,z*6+50)<k*1.15-.1)continue;dot(f,X,Y,DUST[0],.5*(1-k*.6));if(grain((x+FLOW*t)*11,z*9+90)>.5)dot(f,X,Y-1,DUST[2],.45*(1-k));}
  // 2. The shadow on the ground, close where it lies, apart and thin where the neck is off the ground.
  const dark=new Float32Array(W*H);
  const cast=(x,y,z,r)=>{const h=max(0,y-r),X=OX+x+3+h*.5,Y=GY+z*S+1.6+h*.18,a=r*(1.05+h*.012),b=a*(S+.12),p=.62-.018*h;for(let j=floor(Y-b);j<=Y+b;j++)for(let i=floor(X-a);i<=X+a;i++){if(i<2||j<2||i>=W-2||j>=H-2)continue;const d=((i+.5-X)/a)**2+((j+.5-Y)/b)**2;if(d<1)dark[j*W+i]=max(dark[j*W+i],d<.62?p:p*.6);}};
  for(let i=8;i<P.length;i+=2)cast(P[i][0],P[i][1],P[i][2],radius(P[i][3]));
  for(const [a,r] of [[-4,5.4],[1,5.6],[6,4.6],[10,3.4]]){const c=Q.at(a,0,0);cast(c[0],c[1]+r*.3,c[2],r);}
  for(let i=0;i<dark.length;i++)if(dark[i])over(f.color,i,SKIN[0],dark[i]);
  dust(f,M,t,-1);
  // 3. Snake.
  Z.fill(-1e6);MAT.fill(0);tube(P);
  const shade=new Float32Array(FW);{const c=Q.at(0,0,0);for(let x=0;x<FW;x++)shade[x]=smooth(9,2,abs(x/SUB-OX-c[0]+3));}
  paint(P,shade);head(Q,e);print(f);
  tongue(f,Q,t,e);const [ex,ey]=face(f,Q,e);
  dust(f,M,t,1);
  for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const d=hypot(i,j)/4.5;if(d<1){const o=(ey+j)*W+ex+i,k=(1-d)**2*.16;f.light[o]=round(240*k)|round(216*k)<<8|round(120*k)<<16;}}
  return f;
}
function dust(f,M,t,front){
  for(const p of M.puffs){
    const age=wrap(t-p.born),k=age/p.life;if(k>=1)continue;
    const [bx,bz,side,s]=bendAt(p.born,p.m);if(side!==front||s>LONG-14)continue;
    // Pushed outward by the flank, then left behind with the ground.
    const ease=1-(1-k)**3,x=OX+bx+p.x-FLOW*age,z=bz+side*(p.out*.8*min(1,radius(s)/6+.2)+p.go*ease*2.2),y=GY+z*S-p.up*ease*.55,r=p.r*(.6+1.1*ease),R=ceil(r*1.5);
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const X=floor(x)+i,Y=floor(y)+j;if(X<3||X>W-4||Y<3||Y>H-3)continue;
      const a=(X+.5-x)/(r*1.35),b=(Y+.5-y)/(r*.72),g=grain((X-x)*9+p.u,(Y-y)*13+p.v),m=1-a*a-b*b+(g-.5)*1.9-.2-1.35*k*k;if(m<=0)continue;
      dot(f,X,Y,DUST[clamp(floor(1.7-b*1.2-a*.5+(g-.5)*1.4),0,3)],(m>.5?.66:.4)*(1-.45*k));
    }
  }
  for(const p of M.grit){
    const age=wrap(t-p.born);if(age>13)continue;const [bx,bz,side,s]=bendAt(p.born,p.m);if(side!==front||s>LONG-14)continue;
    const h=max(0,p.vy*age-.16*age*age),x=OX+bx+p.x-FLOW*age,y=GY+(bz+side*(6+p.vz*min(age,p.vy/.16)))*S-h;if(age>9&&age&1)continue;dot(f,x,y,DUST[p.c===0?3:2]);if(!p.c)dot(f,x+1,y,DUST[0]);
  }
}
