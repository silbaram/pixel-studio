// A second drawing of nature/vine-whip, twice as fine, from its own code: nothing is scaled up from the old frames.
// How the vine stands, rears back, lashes out and when its tip cracks are the original's, angle for angle; added are a
// tip that rolls up before the blow, a swelling that runs up from the root ahead of it, and a kick back after it.
// The stem is three strands wound about each other, with hooked brown thorns and ribbed leaves that drag behind it.
// What it loses has weight: soil thumps down, sap flies far and falls fast, a torn leaf rocks its way to the floor.
// 42 frames, once.
import {Relief,block,clamp,dice,glow,grain,keep,mix,smooth,turn} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';
import {haze} from '../remake-3/vapor-ink.js';

const W=432,H=256,OX=120,OY=228,T=42,TAU=Math.PI*2,{sin,cos,floor,ceil,min,max,abs,sqrt,hypot,atan2,asin,exp,PI}=Math;
const N=24,LS=6.6,LASH=.36,LAG=.0052,SOFT=.055,OMEGA=TAU/.21,CRACK=LASH+LAG*N+(PI-Math.atan(OMEGA*SOFT))/OMEGA,HIT=ceil(CRACK*30),SINK=1.08,TEAR=6;
const C=ramp('#0c1a10 #173a1a #24582a #357a34 #52a03e #86c84e #c4ec7a #f4ffd0'),STEM=ramp('#0c1a10 #122a15 #173a1a #1d491f #24582a #2c6930 #357a34 #438d39 #52a03e #6bb446 #86c84e #a5da63 #c4ec7a');
const THORN=ramp('#2a1410 #5e2a1a #a04c2e #e89a6a'),SOIL=ramp('#120c0c #251917 #3b2a24 #553d31 #715440 #8f6e52 #b8966e #e6d0a8'),GREEN=[134,200,78],PALE=[196,236,122];
const spring=u=>u<=0?0:1-exp(-u/SOFT)*(cos(OMEGA*u)+sin(OMEGA*u)/(OMEGA*SOFT));
const grown=t=>(1-(1-clamp(t/.14))**3)*(1-clamp((t-1)/.3)**3);

function pose(t){
  const rear=smooth(.1,LASH,t),relax=smooth(.82,1,t),e=t-CRACK,pts=[[0,(1-grown(t))*(N*LS+12)]];
  for(let i=0;i<N;i++){
    const s=i/N,stand=-PI/2+.25*sin(s*3+t*7)*s,back=-PI/2-.3-1.65*s**1.3-1.15*smooth(.6,1,s)**1.5,out=-1+.9*s**.6,kick=e*25-(1-s)*2.4;
    let a=mix(stand,back,rear);
    a=mix(a,out,spring(t-LASH-LAG*i));
    if(kick>0)a-=.42*s*s*exp(-e/.13)*sin(kick);
    a=mix(a,stand,relax);
    const [x,y]=pts[i];pts.push([x+cos(a)*LS,y+sin(a)*LS]);
  }
  return pts;
}
// A round line through all the points, four pieces to each step.
function round(pts){
  const out=[];
  for(let i=0;i<pts.length-1;i++){
    const a=pts[max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[min(pts.length-1,i+2)];
    for(let j=0;j<4;j++){const k=j/4,k2=k*k,k3=k2*k,f=m=>.5*(2*b[m]+(c[m]-a[m])*k+(2*a[m]-5*b[m]+4*c[m]-d[m])*k2+(3*b[m]-a[m]-3*c[m]+d[m])*k3);out.push([f(0),f(1)]);}
  }
  out.push(pts[pts.length-1]);
  return out;
}
const thick=s=>(1.3+4.9*(1-s)**.7)*(1-.75*smooth(.9,1,s));

// A round stem along `pts`, `rad(s)` thick, wound of strands that turn once round it in `wind` cells.
const DEEP=new Float32Array(W*H).fill(9),ACROSS=new Float32Array(W*H),LONG=new Float32Array(W*H),WAY=new Float32Array(W*H),FAT=new Float32Array(W*H);
function stem(out,pts,rad,{wind=30,phase=0,tone=0,set=STEM,floorAt=OY}={}){
  const seen=[],n=pts.length-1;let far=0;
  for(let i=0;i<n;i++){
    const ax=OX+pts[i][0],ay=OY+pts[i][1],dx=pts[i+1][0]-pts[i][0],dy=pts[i+1][1]-pts[i][1],L=hypot(dx,dy)||1,r0=rad(i/n),r1=rad((i+1)/n),R=max(r0,r1)+1,way=atan2(dy,dx);
    for(let y=max(0,floor(min(ay,ay+dy)-R));y<=min(H-1,floorAt,ay+max(0,dy)+R);y++)for(let x=max(0,floor(min(ax,ax+dx)-R));x<=min(W-1,ax+max(0,dx)+R);x++){
      const X=x+.5-ax,Y=y+.5-ay,u=clamp((X*dx+Y*dy)/(L*L)),ex=X-dx*u,ey=Y-dy*u,r=mix(r0,r1,u),d=hypot(ex,ey)/(r+.25),at=y*W+x;
      if(d>1||d>=DEEP[at])continue;
      if(DEEP[at]>8)seen.push(at);
      DEEP[at]=d;ACROSS[at]=(ey*dx-ex*dy>0?1:-1)*d;LONG[at]=far+u*L;WAY[at]=way;FAT[at]=r;
    }
    far+=L;
  }
  for(const at of seen){
    const v=clamp(ACROSS[at],-1,1),A=LONG[at],r=FAT[at],c=cos(WAY[at]),s=sin(WAY[at]),th=asin(v),p=(th/TAU+A/wind*(1+.5*(1-r/6.2))+phase+.035*sin(A*.21))*3,b=((floor(p)%3)+3)%3,w=(p-floor(p))*2-1,k=smooth(1.4,3.2,r);
    // Each strand is round in itself; between two of them runs a dark crease.
    const t=clamp(v*(1-.35*k)+w*.55*k,-1,1),nz=sqrt(1-t*t),lit=s*t*.52-c*t*.7+nz*.5;
    let q=.36+.44*lit+tone+[.05,-.035,0][b]*k-(abs(w)>[.84,.78,.9][b]?.15*k:0)+(grain(A*.9+b*37,w*11+20)-.5)*.2*k;
    const side=s*v*.6-c*v*.8;
    if(abs(v)>.74)q+=side>0?.13:-.12;
    out.color[at]=set[clamp(floor(q*set.length),0,set.length-1)];DEEP[at]=9;
  }
}
// A hooked thorn: a broad foot, a point that rakes back to the root.
function thorn(out,x,y,nx,ny,tx,ty,len){
  if(y>OY-1)return;
  const steps=ceil(len*2.4);
  for(let k=0;k<=steps;k++){
    const u=k/steps,q=len*(1.15*u-.15*u*u),b=len*(.12*u-.85*u*u),X=x+nx*q+tx*b,Y=y+ny*q+ty*b,r=(.7+len*.2)*(1-u)**.8;
    for(let j=-ceil(r*1.5);j<=r*1.5;j++){const o=j/1.5,X1=X+tx*o,Y1=Y+ty*o,lit=o*(-tx*.6-ty*.8);if(Y1<OY)dot(out,X1,Y1,THORN[u>.86?3:lit>.35?2:lit<-r*.45?0:u>.6?2:1]);}
  }
}
// A leaf held at its stalk. `open` from 1 to -1 shows its face, its edge, its back; `curl` bends it; `worn` eats it away.
function leaf(out,x,y,long,wide,way,open,curl=0,worn=0){
  const c=cos(way),s=sin(way),R=ceil(long+3),w=max(.7,abs(open)*wide),back=open<0;
  const at=(i,j)=>{
    const u=(i*c+j*s)/long;
    if(u<-.24||u>1)return 0;
    const v=j*c-i*s-curl*long*u*u;
    if(u<0)return abs(v)<.6?5:0;
    const half=w*sin(PI*u**.72)**.85*(1+.1*sin(u*long*2.1));
    if(abs(v)>half)return 0;
    if(abs(v)<.5&&u<.88)return 3;
    if(w>2.4&&half>1.8&&(((u*long-abs(v)*.9)%3.6)+3.6)%3.6<.95)return v<0?4:6;
    return v<0?1:2;
  };
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
    const k=at(i,j);
    if(!k||y+j>=OY||worn&&grain(i*9+way*3,j*9+50)<worn)continue;
    const low=!at(i,j+1)||!at(i+1,j),top=!at(i,j-1)||!at(i-1,j);
    const up=(k===1||k===4)!==(c<0);
    dot(out,x+i,y+j,C[k===5?3:low&&!top?1:k===3?(back?4:6):top&&up?(back?4:6):k===4||k===6?(up?4:2):up?(back?3:5):back?2:3]);
  }
}

// How far a thing thrown up has come after `t`, and whether it lies.
function thrown(vx,vy,g,t,bounce=.3){
  let x=0,left=t,v=vy,h=vx;
  for(let k=0;k<3;k++){const air=2*v/g;if(left<air)return [x+h*left,-(v*left-g*left*left/2),false];x+=h*air;left-=air;v*=bounce;h*=.55;if(v<30)break;}
  return [x,0,true];
}
const plan=keep(seed=>{
  const roll=dice(seed,41),clods=[],grit=[],dust=[];
  const dirt=(at,n,force)=>{
    for(let i=0;i<n;i++){const a=roll.in(-1.2,1.2),v=roll.in(130,390)*force;clods.push({at,x:roll.in(-7,7),z:roll.in(1,7),vx:sin(a)*v,vy:max(60,cos(a)*v),shape:block(roll,roll.in(2.6,4.8)),ax:roll.in(-1,1),ay:roll.in(-1,1),az:roll.in(-1,1),va:roll.in(-14,14),life:roll.in(.6,.95)});}
    for(let i=0;i<n*4;i++){const a=roll.in(-1.1,1.1),v=roll.in(100,400)*force;grit.push({at,x:roll.in(-6,6),vx:sin(a)*v,vy:max(40,cos(a)*v),c:2+floor(roll()*4),big:roll()<.3,life:roll.in(.45,.85)});}
    for(let i=0;i<n;i++)dust.push({at,x:roll.in(-8,8),y:roll.in(0,5),vx:(i%2?1:-1)*roll.in(30,105),vy:roll.in(8,34),r:roll.in(5,9),u:roll()*256,v:roll()*256,life:roll.in(.4,.75)});
  };
  dirt(0,7,1);dirt(SINK,3,.55);
  const mound=Array.from({length:8},(_,i)=>{const side=i%2?1:-1;return {x:side*(4+i*1.7)+roll.in(-1,1),z:2+(i%3)*2+roll.in(-1,1),shape:block(roll,roll.in(3.6,5.6)*(1-i*.05)),a:roll.in(-.5,.5),b:roll()*TAU};});
  const roots=[-1.02,-.42,.3,.72,1.08].map((k,i)=>({x:sin(k*1.4),z:.3+.5*cos(k*1.4),long:roll.in(19,30),wave:roll.in(-3,3),thick:roll.in(2.5,3.5)}));
  const b=pose(HIT/30),a=pose(HIT/30-.05),tip=b[N],way=atan2(b[N][1]-a[N][1],b[N][0]-a[N][0]);
  const sap=Array.from({length:20},()=>{const q=way+roll.in(-1.35,.55),s=roll.in(90,360),vx=cos(q)*s,vy=-(sin(q)*s-roll.in(0,150)),g=1500,up=-tip[1],land=(vy+sqrt(vy*vy+2*g*up))/g;return {vx,vy,g,land,r:roll.in(.9,2.1),x:tip[0]+vx*land,z:roll.in(-3,5)};});
  const torn=Array.from({length:4},(_,i)=>({x:[-9,3,-3,8][i],y:[-5,-9,5,1][i],vx:[-95,60,-20,150][i]+roll.in(-30,30),vy:roll.in(-190,-60),w:roll.in(6.4,8.6),p:roll()*TAU,sway:roll.in(8,14),long:roll.in(11,15),turn:i%2?1:-1,fall:roll.in(62,96)}));
  torn.from=pose((HIT+1+TEAR)/30)[N];
  // All of it is over before the last frame.
  for(const q of [...clods,...grit,...dust])q.life=min(q.life,1.35-q.at);
  return {clods,grit,dust,mound,roots,tip,way,sap,torn};
});
const MATS=[null,{ramp:SOIL.slice(0,7),base:.24,key:.5,shade:1,rim:.12}];

export function render(n,seed=3){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=T)return out;
  const S=plan(seed),t=n/30,pts=pose(t),line=round(pts),before=pose(max(0,t-1/30)),up=grown(t),shut=1-smooth(1.16,1.36,t);
  // 1. The hole, and the sap that lies on the floor and dries.
  const hole=smooth(0,.05,t+.02)*shut;
  if(hole>.04)for(let y=-4;y<=4;y++)for(let x=-15;x<=15;x++){const d=(x/(14*hole+.1))**2+(y/(4*hole+.1))**2;if(d<1)dot(out,OX+x,OY+y,SOIL[d<.55?0:1],.95);}
  for(const p of S.sap){
    const a=t-CRACK-p.land,w=p.r*(1.3+1.5*smooth(0,.09,a))*(1-smooth(.34,.62,a+max(0,t-1.1)));
    if(a<0||w<.6)continue;
    for(let y=-1;y<=1;y++)for(let x=-ceil(w);x<=w;x++)if((x/w)**2+(y/1.5)**2<1)dot(out,OX+p.x+x,OY+1+y+p.z,C[y<0?(x<0&&a<.2?6:5):y>0?2:a<.08?6:4]);
  }
  for(const d of S.dust){const a=t-d.at,k=a/d.life;if(k<0||k>=1)continue;const go=(1-exp(-3*a))/3;haze(out,OX+d.x+d.vx*go,OY-3-d.y-d.vy*go,d.r*(1+k*.9),d.r*(.7+k*.5),SOIL[k<.35?4:3],.42*(1-k*.5),d.u,d.v,k*.95);}
  // 2. The air the outer part has just torn through: lanes along its way, longest at the tip, frayed at their ends.
  if(t>LASH+.04&&t<CRACK+.03){
    const age=clamp((t-CRACK+.02)/.06),steps=26,past=Array.from({length:steps+1},(_,k)=>pose(t-k*.0021)),lanes=58;
    for(let l=0;l<=lanes;l++){
      const q=l/lanes,i=N-q*11.5,a=floor(i),f=i-a,g=grain(l*5.3+9,40),h=grain(l*15.7,90),long=steps*((1-q)**4*.93+.07)*(.6+.4*g)*(1-age*.75),at=k=>{const p=past[k],A=p[a],B=p[min(N,a+1)];return [OX+mix(A[0],B[0],f),OY+mix(A[1],B[1],f)];};
      if(q>.07&&h<.1+q*.55)continue;
      for(let k=0;k<long-1;k++){
        const A=at(k),B=at(k+1),m=ceil(hypot(B[0]-A[0],B[1]-A[1]))||1,u=k/long,c=q<.05?(u<.5?7:6):q<.22?(u<.3?6:5):q<.55?(u<.4?5:4):u<.4?4:3;
        for(let j=0;j<m;j++)dot(out,mix(A[0],B[0],j/m),mix(A[1],B[1],j/m),C[c],(1-u)*(q<.05?1:.6-.25*q)*(1-age*.6));
        if(q<.025&&u<.4)for(let j=0;j<m;j++)dot(out,mix(A[0],B[0],j/m),mix(A[1],B[1],j/m)+1,C[6],.9*(1-u));
      }
    }
  }
  // 3. Roots that grip the floor, then the stem with what grows on it.
  const hold=smooth(.02,.17,t)*(1-smooth(1.04,1.24,t)),push=t>LASH-.04?1+.5*exp(-(((t-LASH-.02)/.05)**2)):1;
  if(hold>.05)for(const r of S.roots){
    const m=9,p=Array.from({length:m+1},(_,k)=>{const u=k/m*hold;return [r.x*r.long*u,-9*(1-u)**2.4*hold+r.z*r.long*.34*u+r.wave*sin(u*PI)*.6];});
    stem(out,p,s=>r.thick*push*(1-.8*s)+.35,{wind:22,phase:r.x,tone:-.1,floorAt:OY+12});
  }
  // The blow swells the stem as it runs up it, and the stem unwinds a little under it.
  const run=(t-LASH+.05)/(CRACK-LASH+.05),wave=s=>run>0&&run<1.25?.34*exp(-(((s-run)/.13)**2)):0,spin=.9*(1-up)-.35*smooth(.1,LASH,t)+.5*smooth(LASH,CRACK,t);
  const spot=i=>{const a=floor(i),A=pts[a],B=pts[min(N,a+1)],P=pts[max(0,a-1)],l=hypot(B[0]-P[0],B[1]-P[1])||1;return {x:OX+mix(A[0],B[0],i-a),y:OY+mix(A[1],B[1],i-a),tx:(B[0]-P[0])/l,ty:(B[1]-P[1])/l,r:thick(i/N)*(1+wave(i/N))};};
  const thorns=face=>{for(let i=2;i<N-1;i+=2){const q=spot(i),side=(i/2)%2?1:-1,l=2*(1.9+2.4*(1-i/N));if((i%6===0)!==face)continue;thorn(out,q.x-q.ty*side*(q.r-(face?2.2:1)),q.y+q.tx*side*(q.r-(face?2.2:1)),-q.ty*side,q.tx*side,q.tx,q.ty,l);}};
  const leaves=(list,tornOff)=>{for(const [k,long,wide] of list){
    const q=spot(k),side=k%2?1:-1,vx=pts[k][0]-before[k][0],vy=pts[k][1]-before[k][1],v=hypot(vx,vy);
    if(q.y>OY-6||tornOff&&t>=CRACK)continue;
    // It stands off the stem; the faster the stem goes, the more it streams behind it.
    let a=atan2(q.ty,q.tx)+side*1.05+sin(t*9+k)*.16,drag=smooth(3,26,v)*.8;const b=atan2(-vy,-vx),d=((b-a+PI)%TAU+TAU)%TAU-PI;a+=d*drag;
    leaf(out,q.x-q.ty*side*q.r*.7+cos(a)*3,q.y+q.tx*side*q.r*.7+sin(a)*3,long*smooth(0,.16,t-.03)*(1-.3*smooth(1.02,1.3,t)),wide,a,cos(.35+sin(t*5+k)*.45),clamp(-d*drag*.25,-.3,.3)+side*.1);
  }};
  leaves([[13,16,4.6]]);thorns(false);
  stem(out,line,s=>thick(s)*(1+wave(s)),{wind:34,phase:spin});
  thorns(true);leaves([[7,18,5.2],[18,14,4]]);leaves([[21,10,3],[22,9,2.6]],true);
  // 4. Soil, in front of the foot.
  const R=new Relief(W,H,OX,OY,.34),heave=smooth(0,.09,t+.02)*(1-smooth(1.14,1.34,t));
  if(heave>.02)for(const m of S.mound)R.chunk(m.shape,[m.x*(.5+.5*heave),-3.4+4.2*heave,m.z],turn(.3,1,.2,m.b+m.a*heave),{top:1,side:1,size:.6+.4*heave});
  for(const c of S.clods){const a=t-c.at;if(a<0||a>=c.life)continue;const [x,y,lies]=thrown(c.vx,c.vy,1900,a);R.chunk(c.shape,[c.x+x,-y+(lies?.6:1.5),c.z],turn(c.ax,c.ay,c.az,c.va*(lies?.35:min(a,.35))),{top:1,side:1,size:1-smooth(c.life-.2,c.life,a)});}
  R.paint(out.color,MATS);
  for(const g of S.grit){const a=t-g.at;if(a<0||a>=g.life)continue;const [x,y]=thrown(g.vx,g.vy,1900,a,.2);dot(out,OX+g.x+x,OY+1+y,SOIL[g.c+1]);if(g.big&&a<g.life-.15){dot(out,OX+g.x+x+1,OY+1+y,SOIL[g.c]);dot(out,OX+g.x+x,OY+2+y,SOIL[max(1,g.c-1)]);}}
  // 5. The crack: air torn open ahead of the tip, for three frames.
  const e=n-HIT,[hx,hy]=[OX+S.tip[0],OY+S.tip[1]];
  if(e>=0&&e<4){
    for(let j=0;j<9;j++){
      if(j===2||j===7)continue;
      const a=S.way+(j-4)*.44+(grain(j*31,seed*7)-.5)*.3,ahead=1-abs(j-4)/4.6,r0=5+e*6,long=(7+15*ahead)*[1,.85,.5,.25][e];
      for(let k=0;k<long;k++){const u=k/long,x=hx+cos(a)*(r0+k),y=hy+sin(a)*(r0+k);dot(out,x,y,C[u<.55-e*.15?7:u<.8?6:5]);if(ahead>.5&&e<2&&u>.1&&u<.55)dot(out,x-sin(a),y+cos(a),C[6]);}
    }
    if(e<3)for(let k=0;k<150;k++){const a=k/150*TAU,r=9+e*7;if(grain(a*14,e*3+70)>.38+e*.13&&cos(a-S.way)>-.45)dot(out,hx+cos(a)*r,hy+sin(a)*r,C[e<1?6:5]);}
    if(e<2){const r=4-e*1.6;for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++){const d=hypot(x,y);if(d<r)dot(out,hx+x,hy+y,C[d<r*.6?7:6]);}}
  }
  // 6. Sap: heavy beads, drawn out along their way, and one string that hangs from the tip till it tears.
  for(const p of S.sap){
    const a=t-CRACK;if(a<0||a>=p.land||n===HIT&&p.r<1.4)continue;
    const x=hx+p.vx*a,y=hy-p.vy*a+p.g*a*a/2+p.z*a/p.land,vx=p.vx,vy=-p.vy+p.g*a,v=hypot(vx,vy),l=min(9,v*.016)*p.r*.6;
    for(let k=ceil(l*1.3);k>=0;k--){const u=k/(l*1.3+.01),r=p.r*(1-u)**.7,X=x-vx/v*u*l*1.3,Y=y-vy/v*u*l*1.3;if(r<.75){dot(out,X,Y,C[u>.6?4:5]);continue;}for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(hypot(i,j)<=r)dot(out,X+i,Y+j,C[i+j>1||j>=r-.4?3:i+j<0?6:5]);}
    if(p.r>1.3)dot(out,x-1,y-1,C[7]);
  }
  if(n>=HIT+1&&n<HIT+15){
    const q=n-HIT-1,own=q>TEAR?S.torn.from:pts[N],x=OX+own[0],y=OY+own[1],fall=max(0,q-TEAR),l=min(q*1.9,13)+fall*fall*.95,from=fall?l-max(3,8-fall):0;
    for(let k=from;k<l;k++)if(y+k<OY)dot(out,x,y+k,C[k>l-3?6:4]);
    if(y+l<OY-1)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)dot(out,x+i,y+l+j,C[i+j>0?4:i+j<-1?7:6],abs(i)+abs(j)>1?.6:1);
  }
  // 7. Leaves the blow tore off. They have next to no weight: they stop soon, then rock down from side to side.
  for(const l of S.torn){
    const a=t-CRACK;if(a<0||n===HIT)continue;
    const go=(1-exp(-3.2*a))/3.2,calm=smooth(.08,.35,a),w=a*l.w+l.p,x=hx+l.x+l.vx*go+sin(w)*l.sway*calm,y=hy+l.y+l.vy*go+l.fall*(a-go)*1.35-abs(sin(w))*3*calm,rest=y>OY-2;
    const way=mix(S.way+l.p,l.turn>0?0:PI,calm)+cos(w)*.75*calm*l.turn+(1-calm)*a*14*l.turn,open=rest?.35:cos(w*.9+l.p)*.8+.15;
    leaf(out,x-cos(way)*l.long/2,min(y,OY-2)-sin(way)*l.long/2,l.long,3.7,way,abs(open)<.22?.22*(open<0?-1:1):open,.12*l.turn*cos(w),smooth(1.16,1.35,t)*1.02);
  }
  // 8. Light: a breath of green along the stem as it lashes, one short flash at the crack.
  const lash=smooth(LASH,CRACK,t)*(1-smooth(CRACK,CRACK+.3,t));
  for(let i=8;i<=N;i+=4)glow(out,OX+pts[i][0],OY+pts[i][1],30,GREEN,.13*lash);
  if(e>=0){glow(out,hx,hy,64,GREEN,.36*(1-smooth(0,9,e)));glow(out,hx,hy,26,PALE,e<3?.4-.14*e:0);}
  return out;
}
