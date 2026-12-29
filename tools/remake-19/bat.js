// A second drawing of critters/bat, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the figure of eight, six beats in 72 frames, the body lifting on each downbeat, the mauve fur,
// red eyes that leave a streak and glint twice, moonlit dust, and a loop that other seeds enter elsewhere.
// New is a bat with bones. It leans in space: it dives nose first, pulls out, glides, and climbs with its breast to us.
// Each wing is an upper arm, a forearm, a thumb and three fingers; the skin is stretched between them, so that it folds
// like a fan on the way up and opens on the way down. The hand follows the arm, the finger tips follow the hand.
// Skin that is turned to the moon is pale, skin with the moon behind it glows violet.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=224,H=160,OX=112,OY=80,T=72,HALF=36,SUB=3,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,PI}=Math,TAU=PI*2,RAD=PI/180;
const FUR=ramp('#0c0912 #1f1629 #382645 #4a3355 #5b3f66 #704f78 #866089 #a0779c #b88fb0 #d2b0ca #e8cfe0'),SKIN=ramp('#150e20 #21162f #302042 #432e5a #583e72 #70518a #8c6ba4 #ae8dc0 #d2b6dc'),GLOW=ramp('#1c1130 #2c1a48 #412763 #573582 #6f479f #8b60ba');
const EAR=ramp('#2c1a30 #54304e #84496c #b0688a #d692a8'),EYE=ramp('#3a0a16 #8a1020 #ff3b30 #ffb04a #fff0c0'),FANG=ramp('#a88fb0 #fff6ff');
const MOON=[-.5,.66,.56];
const wrap=(t,n=T)=>((t%n)+n)%n;
// A value led through moments of the half loop, without a kink, the last one running into the first.
const round36=list=>t=>{
  const n=list.length;t=wrap(t,HALF);let i=n-1;while(i>=0&&list[i][0]>t)i--;
  const at=k=>{const q=floor(k/n);return [list[k-q*n][0]+q*HALF,list[k-q*n][1]];},[z,o]=at(i-1),[a,p]=at(i),[b,q]=at(i+1),[c,r]=at(i+2),h=b-a,u=(t-a)/h,v=1-u,s0=(q-o)/(b-z),s1=(r-p)/(c-a);
  return p*(1+2*u)*v*v+s0*h*u*v*v+q*u*u*(3-2*u)-s1*h*u*u*v;
};
// Three beats in each half of the eight: out of the dive into a glide, then two full ones on the climb.
const RAISE=round36([[0,46],[2.5,34],[5,7],[7.5,-13],[9.8,-2],[13,66],[15.5,22],[18.8,-47],[21.6,-10],[25,66],[27.5,20],[30.8,-47],[33.4,-4]]);
const FOLD=round36([[0,.66],[2.5,.5],[5,.06],[8.5,0],[11,.34],[13.2,.08],[15,0],[18.6,.04],[21.6,.74],[25,.08],[27,0],[30.6,.04],[33.4,.8]]);
const LEAN=round36([[0,31],[9,50],[18,62],[27,52]]),CRY=round36([[0,.9],[4,.5],[7,.1],[14,0],[26,0],[32,.45]]);
const path=t=>{const a=t/T*TAU;return [44*sin(a),-14*sin(2*a)-.058*RAISE(t-.8)-3.6];};

// Everything about the pose at one moment. x to the right, y up, z to us.
const turned=(yaw,roll)=>{const c=cos(yaw),s=sin(yaw),p=cos(roll),q=sin(roll);return ([x,y,z])=>{const X=x*c+z*s,Z=z*c-x*s;return [X*p-y*q,X*q+y*p,Z];};};
const pose=t=>{
  const a=t/T*TAU,[x,y]=path(t),lean=LEAN(t)*RAD,yaw=34*RAD*cos(a),roll=(14*sin(a)-9*cos(a))*RAD,out=turned(yaw,roll),face=turned(yaw*.72,roll*.45);
  const R=out([1,0,0]),D=out([0,cos(lean),-sin(lean)]),F=out([0,sin(lean),cos(lean)]);
  const at=(r,d,f)=>[x+R[0]*r+D[0]*d+F[0]*f,y+R[1]*r+D[1]*d+F[1]*f,R[2]*r+D[2]*d+F[2]*f];
  const neck=at(0,.5,8.5),hp=-.1-.12*(LEAN(t)-46)/20,cp=cos(hp),sp=sin(hp);
  const head=(X,Y,Z)=>{const v=face([X,Y*cp-Z*sp,Z*cp+Y*sp]);return [neck[0]+v[0],neck[1]+3+v[1],neck[2]+v[2]+2];};
  return {t,x,y,R,D,F,at,head,cry:clamp(CRY(t)),drop:path(t)[1]-path(t-1.5)[1]};
};
const wing=(P,s)=>{
  const {t,R,D,F,at}=P,f=FOLD(t),raise=[RAISE(t),RAISE(t-1.2),RAISE(t-2.6)].map(v=>v*RAD),lag=FOLD(t-1);
  // A direction in the wing: `b` turns it forward from straight out, `a` lifts it.
  const way=(b,a)=>{const c=cos(b)*cos(a)*s,d=cos(b)*sin(a),e=sin(b);return [0,1,2].map(k=>R[k]*c+D[k]*d+F[k]*e);},go=(p,w,l)=>[p[0]+w[0]*l,p[1]+w[1]*l,p[2]+w[2]*l],bend=(x,y,k=f)=>mix(x,y,k)*RAD;
  const shoulder=at(s*4.4,1.4,4.5),elbow=go(shoulder,way(bend(-20,-56),raise[0]),10),wrist=go(elbow,way(bend(32,78),mix(raise[0],raise[1],.6)),15.5);
  const finger=(open,shut,long,more)=>v=>{const a=mix(raise[1],raise[2],v),b=bend(open,shut,lag)-more*RAD*v*v;return go(wrist,way(b,a),long*v);};
  const f3=finger(5,-74,24,15),f4=finger(-37,-90,24.5,8),f5=finger(-76,-103,22,0);
  return {s,f,shoulder,elbow,wrist,fingers:[f3,f4,f5],hip:at(s*3,-.3,-8),thumb:go(wrist,way(bend(74,60),raise[0]+.5),4),press:(RAISE(t+.6)-RAISE(t-.6))/1.2};
};

// The bench: a sheet three times finer than the picture, with depth. Near things hide far ones; then every cell takes
// what most of its nine parts show.
const FW=W*SUB,FH=H*SUB,Z=new Float32Array(FW*FH),NX=new Float32Array(FW*FH),NY=new Float32Array(FW*FH),NZ=new Float32Array(FW*FH),MAT=new Uint8Array(FW*FH),VAL=new Float32Array(FW*FH);
const clear=()=>{Z.fill(-1e6);MAT.fill(0);};
const light=(x,y,z)=>x*MOON[0]+y*MOON[1]+z*MOON[2];
// Skin: a net of nu by nv points, `at(u,v)` in space, `tint(u,v,nx,ny,nz)` its value and material.
function net(at,nu,nv,tint){
  const g=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)g.push(at(i/nu,j/nv));
  const id=(i,j)=>j*(nu+1)+i,N=g.map((p,k)=>{
    const i=k%(nu+1),j=(k/(nu+1))|0,a=g[id(min(nu,i+1),j)],b=g[id(max(0,i-1),j)],c=g[id(i,min(nv,j+1))],d=g[id(i,max(0,j-1))],x=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],y=[c[0]-d[0],c[1]-d[1],c[2]-d[2]];
    let n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];const l=hypot(...n)||1;if(n[2]<0)n=n.map(v=>-v);return n.map(v=>v/l);
  });
  const tri=(a,b,c)=>{
    const [A,B,C]=[a,b,c].map(k=>[(g[k][0]+OX)*SUB,(OY-g[k][1])*SUB,g[k][2]]),area=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(abs(area)<1e-6)return;
    const uv=[a,b,c].map(k=>[(k%(nu+1))/nu,((k/(nu+1))|0)/nv]),x0=max(0,floor(min(A[0],B[0],C[0]))),x1=min(FW-1,ceil(max(A[0],B[0],C[0]))),y0=max(0,floor(min(A[1],B[1],C[1]))),y1=min(FH-1,ceil(max(A[1],B[1],C[1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const q=((x+.5-A[0])*(C[1]-A[1])-(C[0]-A[0])*(y+.5-A[1]))/area,r=((B[0]-A[0])*(y+.5-A[1])-(x+.5-A[0])*(B[1]-A[1]))/area,p=1-q-r;if(p<-1e-4||q<-1e-4||r<-1e-4)continue;
      const z=A[2]*p+B[2]*q+C[2]*r,o=y*FW+x;if(z<=Z[o])continue;
      const nx=N[a][0]*p+N[b][0]*q+N[c][0]*r,ny=N[a][1]*p+N[b][1]*q+N[c][1]*r,nz=N[a][2]*p+N[b][2]*q+N[c][2]*r,[m,v]=tint(uv[0][0]*p+uv[1][0]*q+uv[2][0]*r,uv[0][1]*p+uv[1][1]*q+uv[2][1]*r,nx,ny,nz);
      if(!m)continue;Z[o]=z;MAT[o]=m;VAL[o]=v;NX[o]=nx;NY[o]=ny;NZ[o]=nz;
    }
  };
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=id(i,j),b=id(i+1,j),c=id(i,j+1),d=id(i+1,j+1);tri(a,b,c);tri(b,d,c);}
}
function limb(a,b,r0,r1,m,v0,v1,up=.9){
  const A=[(a[0]+OX)*SUB,(OY-a[1])*SUB],B=[(b[0]+OX)*SUB,(OY-b[1])*SUB],dx=B[0]-A[0],dy=B[1]-A[1],L=dx*dx+dy*dy||1e-3,R=max(r0,r1)*SUB+1;
  for(let y=max(0,floor(min(A[1],B[1])-R));y<=min(FH-1,max(A[1],B[1])+R);y++)for(let x=max(0,floor(min(A[0],B[0])-R));x<=min(FW-1,max(A[0],B[0])+R);x++){
    const u=clamp(((x+.5-A[0])*dx+(y+.5-A[1])*dy)/L),r=mix(r0,r1,u)*SUB,px=x+.5-A[0]-dx*u,py=y+.5-A[1]-dy*u,d=px*px+py*py;if(d>r*r)continue;
    const h=sqrt(1-d/(r*r)),z=mix(a[2],b[2],u)+up+h*r/SUB,o=y*FW+x;if(z<=Z[o])continue;
    Z[o]=z;MAT[o]=m;VAL[o]=mix(v0,v1,u)+2.6*light(px/r,-py/r,h)-.9;
  }
}
// A furry lump: an ellipsoid with the axes `ax` in space. Neighbours run into each other softly.
function lump(c,ax,rad,m,soft=2.5){
  const R=max(...rad),cx=(c[0]+OX)*SUB,cy=(OY-c[1])*SUB;
  for(let y=max(0,floor(cy-R*SUB));y<=min(FH-1,cy+R*SUB);y++)for(let x=max(0,floor(cx-R*SUB));x<=min(FW-1,cx+R*SUB);x++){
    const dx=(x+.5-cx)/SUB,dy=(cy-y-.5)/SUB;let ee=-1,ef=0,ff=0;const e=[0,0,0],f=[0,0,0];
    for(let k=0;k<3;k++){e[k]=(dx*ax[k][0]+dy*ax[k][1])/rad[k];f[k]=ax[k][2]/rad[k];ee+=e[k]*e[k];ef+=e[k]*f[k];ff+=f[k]*f[k];}
    const q=ef*ef-ff*ee;if(q<=0)continue;
    const w=(sqrt(q)-ef)/ff,z=c[2]+w,o=y*FW+x,n=[0,0,0];for(let k=0;k<3;k++){const v=(e[k]+w*f[k])/rad[k];n[0]+=v*ax[k][0];n[1]+=v*ax[k][1];n[2]+=v*ax[k][2];}
    const l=hypot(...n)||1;for(let k=0;k<3;k++)n[k]/=l;
    if(MAT[o]!==m){if(z<=Z[o])continue;Z[o]=z;MAT[o]=m;VAL[o]=0;NX[o]=n[0];NY[o]=n[1];NZ[o]=n[2];continue;}
    const k=clamp(.5+(z-Z[o])/(2*soft));Z[o]=max(Z[o],z);NX[o]+=(n[0]-NX[o])*k;NY[o]+=(n[1]-NY[o])*k;NZ[o]+=(n[2]-NZ[o])*k;
  }
}
const pick=(set,v)=>set[clamp(floor(v),0,set.length-1)];
const SETS=[null,SKIN,GLOW,FUR,FUR,FUR,EAR,FUR],HEAVY=[0,1,1,1.75,1,1,1,1];
function print(f){
  const kind=new Uint8Array(W*H);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const n=[0,0,0,0,0,0,0,0],v=[0,0,0,0,0,0,0,0];let any=0;
    for(let b=0;b<SUB;b++)for(let a=0;a<SUB;a++){const o=(y*SUB+b)*FW+x*SUB+a,m=MAT[o];if(m){any++;n[m]+=HEAVY[m];v[m]+=VAL[o]*HEAVY[m];}}
    if(any<5&&n[3]<4)continue;
    let m=1;for(let k=2;k<8;k++)if(n[k]>n[m])m=k;
    f.color[y*W+x]=pick(SETS[m],v[m]/n[m]);kind[y*W+x]=m;
  }
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!kind[i]&&(kind[i-1]||kind[i+1]||kind[i-W]||kind[i+W]))over(f.color,i,FUR[0],.92);}
}

function skin(P,w,S){
  const {s,f,shoulder,elbow,wrist,fingers,hip,press}=w,n0=P.D,puff=-clamp(press/14,-1,1);
  // The wind fills the skin: it bellies up when the wing goes down.
  const fill=(p,k)=>[p[0]+n0[0]*k,p[1]+n0[1]*k,p[2]+n0[2]*k],lerp=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)];
  const tint=(near,salt)=>(u,v,nx,ny,nz)=>{
    const day=light(nx,ny,nz),crease=sin((u*(near?5:3)+salt)*TAU+v*2)*(.25+1.1*f),vein=grain(u*70+salt*40+S.u,v*22+S.v),edge=v>.93?.9:0;
    // Lit from our side it is mauve; with the moon behind it the light comes through, deep violet.
    if(day>.16)return [1,1.6+7*(day-.16)+crease*.7+(vein-.5)*1.1+edge-(near?1.1*(1-u):0)];
    return [2,1.7+3.4*min(.8,.16-day)+crease*.7+(vein-.5)*1.1+edge-(near?.9*(1-u):0)+(v>.45?.5:0)];
  };
  const span=(A,B,deep,salt)=>net((u,v)=>{const r=v*(1-deep*4*u*(1-u));return fill(lerp(A(r),B(r),u),puff*3.4*4*u*(1-u)*v+.5*sin(u*9+salt)*f);},9,9,tint(false,salt));
  span(fingers[0],fingers[1],.2,.1);span(fingers[1],fingers[2],.22,.6);
  const arm=u=>u<.42?lerp(shoulder,elbow,u/.42):lerp(elbow,wrist,(u-.42)/.58),tip=fingers[2](1);
  net((u,v)=>{const a=arm(u),b=lerp(hip,tip,u),r=v*(1-.26*4*u*(1-u));return fill(lerp(a,b,r),puff*4.2*4*u*(1-u)*sin(PI*min(1,v*.8)));},12,9,tint(true,.3));
  net((u,v)=>{const a=lerp(shoulder,wrist,u),b=arm(u);return lerp(b,a,v*.62);},8,3,tint(true,.8));
  // Bones: pale ridges under the skin, thinner toward the tips.
  limb(shoulder,elbow,1.7,1.3,3,5.6,6);limb(elbow,wrist,1.25,.95,3,6.2,7);
  for(const [k,g] of fingers.entries())for(let i=0;i<6;i++)limb(g(i/6),g((i+1)/6),.78-.045*i,.735-.045*i,3,7.2-i*.42-k*.4,6.8-i*.42-k*.4);
  limb(wrist,w.thumb,.85,.45,3,8,9.6);
  lump(elbow,[P.R,P.D,P.F],[1.6,1.6,1.6],5);
}

function body(P,S){
  const {at,R,D,F,head,t}=P,ax=[R,D,F],q=[head(1,0,0),head(0,1,0),head(0,0,1)],o=head(0,0,0),hx=q.map(v=>[v[0]-o[0],v[1]-o[1],v[2]-o[2]]),breath=1+.025*sin(t/T*TAU*6);
  lump(at(0,0,-.5),ax,[6*breath,5.6*breath,8.6],4);lump(at(0,-1.6,4),ax,[6.6,5.2,5],4);lump(at(0,-.4,-6.5),ax,[4,3.6,4.4],4);
  // Feet, tucked up when it dives, let down when it climbs.
  for(const s of [-1,1]){const a=at(s*2.4,-1.6,-9),b=at(s*3,-3.4,-11.8);limb(a,b,.95,.6,3,5,4.4,0);limb(b,at(s*3.4,-5,-12.4),.6,.4,3,6,7.5,0);}
  // Ears: two hollow leaves. They lag behind when the head drops or rises.
  for(const s of [-1,1]){
    const flick=s>0?.9*max(0,sin((t-14)/T*TAU*2))**12:.9*max(0,sin((t-46)/T*TAU*2+1))**12,lag=clamp(-P.drop*.55,-2,2);
    net((u,v)=>{
      const c=u*2-1,wide=4.7*(1-v)**.8*(.86+1.15*v),x=s*(4.6+4.7*v+flick*3*v*v)+c*wide,y=3.4+11.6*v+lag*v*v-abs(c)*1.4*(1-v),z=-1-2.4*v+2.4*c*c*(1-v*.6);return head(x,y,z);
    },10,10,(u,v,nx,ny,nz)=>{const c=(u*2-1)*s,rim=abs(c)>.66||v>.86,day=light(nx,ny,nz);return rim?[7,(c<0?5.4:4.4)+3*day]:[6,.7+3.1*day+(1-v)*-.7+(c<-.2?.8:0)];});
  }
  lump(head(0,.6,0),hx,[7.4,6.7,6.4],5);lump(head(0,4.6,.6),hx,[4.4,3.2,4],5);
  for(const s of [-1,1])lump(head(s*3.7,-2.3,2.6),hx,[3.5,3.1,3.4],5);
  lump(head(0,-1.9,5.2),hx,[3.5,2.7,3.6],5);lump(head(0,-4.4-1.5*P.cry,3.2),hx,[2.9,1.6,3.2],5);
  // Fur: strands along the body, a pale ruff on the breast, dark under the chin.
  const nk=head(0,-5.5,1);
  for(let o=0;o<Z.length;o++){
    const m=MAT[o];if(m!==4&&m!==5)continue;
    const x=(o%FW)/SUB-OX,y=OY-((o/FW)|0)/SUB,l=hypot(NX[o],NY[o],NZ[o])||1,day=light(NX[o],NY[o],NZ[o])/l,h=grain((x-P.x)*15+S.v,(y-P.y)*5.5+S.u);
    let v=3.9+4.9*(day-.3)+(h-.5)*(m===4?2.6:1.7);
    if(m===4){const b=hypot((x-nk[0])*.95,(y-nk[1]+4.5)*1.2);if(b<6.5)v+=1.9*(1-b/6.5)+.6;v-=2.2*smooth(3.5,0,nk[1]-y+.6);}
    else if(NZ[o]/l<.42)v-=.8;
    VAL[o]=v;
  }
}
// Features set by hand, cell by cell, where the head has turned to.
function face(f,P){
  const at=(x,y,z)=>{const p=P.head(x,y,z);return [floor(OX+p[0]),floor(OY-p[1])];},put=(p,i,j,c,a)=>dot(f,p[0]+i,p[1]+j,c,a),eyes=[];
  for(const s of [-1,1]){
    const e=at(s*3.35,1.1,6.2);eyes.push(e);
    // A slanting lid of dark fur, the red eye under it, one hot cell.
    for(const [i,j] of [[-2,-1],[-1,-2],[0,-2],[1,-1],[2,0],[-2,0],[-1,1],[0,2],[1,2],[2,1],[-1,2],[1,1],[2,-1],[-2,1]])put(e,s*-i,j,FUR[1],.9);
    for(const [i,j,c] of [[-1,-1,1],[0,-1,2],[-1,0,2],[0,0,3],[1,0,2],[0,1,2],[1,1,1],[-1,1,1]])put(e,s*-i,j,EYE[c]);
    put(e,0,0,EYE[4]);
  }
  const n=at(0,-.6,8.9),m=at(0,-3.3,8),gape=round(3.2*P.cry);
  for(const [i,j,c] of [[-1,0,1],[0,0,1],[1,0,1],[0,-1,8],[-1,-1,7],[1,-1,6],[0,1,2]])put(n,i,j,FUR[c]);
  for(let i=-3;i<=3;i++)put(m,i,abs(i)===3?-1:0,FUR[1]);
  for(let j=1;j<=gape;j++)for(let i=-2;i<=2;i++)if(abs(i)<2||j<gape)put(m,i,j,j===gape?EYE[1]:EYE[0]);
  if(gape)for(let i=-1;i<=1;i++)put(m,i,gape+1,FUR[2]);
  for(const i of [-2,2]){put(m,i,1,FANG[1]);put(m,i,2,FANG[gape>1?1:0]);if(gape>1)put(m,i,3,FANG[0]);}
  return eyes;
}
function shine(f,x,y,r,[a,b,c],k){for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const X=floor(x)+i,Y=floor(y)+j,d=hypot(i,j)/r;if(d>=1||X<2||Y<2||X>=W-2||Y>=H-2)continue;const o=Y*W+X,q=(1-d)**2*k,l=f.light[o];f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;}}

const plan=keep(seed=>{
  const roll=dice(seed,1901),motes=Array.from({length:9},(_,i)=>({x:roll.in(-98,98),y:roll.in(-66,66),v:roll.in(-.13,.2),born:(i+roll())*T/9,p:roll()*TAU,q:roll()*TAU}));
  return {shift:(((seed-1)*.618%1)+1)%1*T,motes,u:roll()*200,v:roll()*200};
});

export function render(n,seed=1){
  const S=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)+S.shift),P=pose(t);
  // Moonlit dust.
  for(const m of S.motes){
    const age=wrap(t-m.born),k=min(1,age/12,(T-age)/12),tw=sin(age*.087+m.p),x=OX+m.x+6*sin(age*.037+m.q),y=clamp(OY+m.y+m.v*age,5,H-6),b=k*(.45+.55*tw);if(b<.12)continue;
    dot(f,x,y,FUR[b>.8?10:b>.45?8:6],b>.3?1:.6);if(b>.72){dot(f,x+1,y,FUR[6],.8);dot(f,x,y+1,FUR[5],.7);shine(f,x,y,5,[184,143,176],.14);}
  }
  // The streak the eyes leave: two thin threads that break up.
  for(const s of [-1,1]){
    let last=null;
    for(let k=0;k<=22;k++){const q=wrap(t-1-k*.5),Q=pose(q),p=Q.head(s*3.35,1.1,6.2),u=1-k/23;if(last){const m=ceil(hypot(p[0]-last[0],p[1]-last[1])*1.3);for(let i=0;i<m;i++)if(grain(k*9+i*4+s*30+S.u,60)>.72-1.15*u)dot(f,OX+mix(last[0],p[0],i/m),OY-mix(last[1],p[1],i/m),EYE[u>.62?2:1],.25+.7*u);}last=p;}
  }
  clear();
  const wings=[-1,1].map(s=>wing(P,s));for(const w of wings)skin(P,w,S);
  body(P,S);
  // Air that slips off the finger tips on the way down.
  for(const s of [-1,1])for(const [k,v] of [[0,1],[1,1]]){
    let last=null;for(let i=0;i<=6;i++){const q=wrap(t-i*.5),w=wing(pose(q),s),p=w.fingers[k](v),fast=clamp(-w.press/11-.25);if(last&&fast>.1&&i>1){const m=ceil(hypot(p[0]-last[0],p[1]-last[1]));for(let j=0;j<m;j++)dot(f,OX+mix(last[0],p[0],j/m),OY-mix(last[1],p[1],j/m),FUR[i<3?7:i<5?5:3],(.8-.1*i)*min(1,fast*1.6));}last=p;}
  }
  print(f);
  const eyes=face(f,P);
  for(const [x,y] of eyes){shine(f,x,y,6,[255,59,48],.2);}
  // The glint, at the moments of the original.
  for(const at of [9,45]){const k=wrap(t-at)/7.2;if(k<1){const [x,y]=eyes[0],r=round(1+4*sin(PI*k));for(let i=-r;i<=r;i++){const c=EYE[abs(i)<=r/2?4:3];dot(f,x+i,y,c);dot(f,x,y+i,c);}shine(f,x,y,8,[255,176,74],.22*sin(PI*k));}}
  return f;
}
