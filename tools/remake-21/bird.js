// A second drawing of critters/bird, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the songbird that flies in place, four beats in 45 frames and a glide until 72, the quick
// downstroke that lifts the body, the slower folded upstroke, the fanning tail, the path of the loose feather, the blue
// back, rust breast, pale belly and golden beak, and a loop that other seeds enter elsewhere.
// New is a bird in space, turned a little toward us, so that both wings are seen. A wing is an upper arm, a forearm and
// a hand; seven primaries hang on the hand, five secondaries on the forearm, and coverts lie over their roots. The hand
// follows the arm, the feathers follow the hand and bend against the air. We look from a little below: the raised wing
// shows its paler lower side with the light coming through, the lowered one its blue upper side. In the glide the primaries stand apart like fingers.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=224,H=160,OX=112,OY=80,T=72,BEAT=11.25,GLIDE=45,SUB=3,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,PI}=Math,TAU=PI*2,RAD=PI/180;
const BLUE=ramp('#0a0e1e #111a36 #18244a #1e3262 #24407a #2c5392 #3466aa #477dc0 #5a94d4 #7baee2 #9cc8f0 #c4e0f8 #eaf6ff'),UNDER=ramp('#0f1734 #1a2a58 #26427a #35609e #4a7fc0 #689fda #8cbcec #b0d4f6 #d2e7fb #f0f8ff');
const RUST=ramp('#4a1a0e #7a2e14 #a8441c #c85e2a #e8783a #f7944e #ffb070 #ffd0a0'),PALE=ramp('#24407a #3f6aa4 #5a94d4 #84b4e2 #aacdf0 #cfe4f8 #eaf6ff #ffffff'),GOLD=ramp('#5c3410 #a86a18 #d08c22 #f0b030 #ffd468 #fff0b0');
const SUN=[-.2,.8,.565];
const wrap=(t,n=T)=>((t%n)+n)%n,ease=k=>.5-.5*cos(PI*clamp(k)),lit=(x,y,z)=>x*SUN[0]+y*SUN[1]+z*SUN[2];
const add=(p,d,k)=>[p[0]+d[0]*k,p[1]+d[1]*k,p[2]+d[2]*k],between=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)],blend=(a,x,b,y)=>[a[0]*x+b[0]*y,a[1]*x+b[1]*y,a[2]*x+b[2]*y];

// How far the wing is raised (degrees) and folded (0 to 1): the beats of the original, then its glide.
const UP=72,DOWN=-56,SAIL=30;
const gliding=t=>{const g=(wrap(t)-GLIDE)/(T-GLIDE);return g<0?0:smooth(0,.17,g)*(1-smooth(.85,1,g));};
const beat=t=>{
  t=wrap(t);
  if(t<GLIDE){const u=t/BEAT%1;if(u<.4){const k=ease(u/.4);return [mix(UP,DOWN,k),0];}const k=ease((u-.4)/.6);return [mix(DOWN,UP,k),.72*sin(PI*k)**.8];}
  const k=gliding(t);return [mix(UP,SAIL+2.5*sin((t-GLIDE)/9*PI),k),.05*k];
};
// Each push of the wings lifts the body; in the glide it sinks a little.
const pushing=t=>{t=wrap(t);return t<GLIDE&&t/BEAT%1<.4?1:0;};
const lift=t=>{let y=-2.4;for(let k=0;k<12;k++)y+=.45*pushing(t-k*.3);t=wrap(t);return t<GLIDE?y:y-4.4*sin(PI*(t-GLIDE)/(T-GLIDE));};

// Axes of the bird on the screen: x to the right, y up, z to us. It is turned to us by YAW and seen from slightly below.
const YAW=22*RAD,TILT=-9*RAD;
const seen=([x,y,z])=>{const X=x*cos(YAW)-z*sin(YAW),Z=x*sin(YAW)+z*cos(YAW);return [X,y*cos(TILT)-Z*sin(TILT),Z*cos(TILT)+y*sin(TILT)];};
const pose=t=>{
  const g=gliding(t),y=lift(t),nose=(mix(7,1,g)+3*(lift(t)-lift(t-1.6))/2)*RAD,F=seen([cos(nose),sin(nose),0]),U=seen([-sin(nose),cos(nose),0]),S=seen([0,0,1]),o=[0,y,0];
  const at=(f,u,s)=>[o[0]+F[0]*f+U[0]*u+S[0]*s,o[1]+F[1]*f+U[1]*u+S[1]*s,F[2]*f+U[2]*u+S[2]*s],calm=-.4*(y+1)*(1-g*.5);
  // The head is held steadier than the body.
  return {t,g,y,F,U,S,at,head:(f,u,s)=>{const p=at(f,u,s);return [p[0],p[1]+calm,p[2]];}};
};
const wing=(P,s)=>{
  // The far wing keeps clear of the breast below and of the head in the glide, so that it is read as a wing.
  const {t,F,U,S,at}=P,far=a=>s>0?a:max(5,a)+20*P.g*(1-a/UP),a0=far(beat(t)[0]),f=beat(t)[1],a1=far(beat(t-.25)[0]),a2=far(beat(t-.55)[0]),a3=far(beat(t-.95)[0]),speed=clamp((beat(t+.4)[0]-beat(t-.4)[0])/.8/30,-1.3,1.3),back=F.map(v=>-v);
  // A direction in the wing: `w` turns it from straight out (0) to straight back (90), `a` raises it, `tw` twists its rear edge up.
  const out=a=>blend(S,s*cos(a*RAD),U,sin(a*RAD)),up=a=>blend(U,cos(a*RAD),S,-s*sin(a*RAD));
  const way=(w,a,tw=0)=>blend(out(a),cos(w*RAD),blend(back,cos(tw),up(a),sin(tw)),sin(w*RAD)),bend=(x,y)=>mix(x,y,f);
  const shoulder=at(3.5,4,s*5.4),elbow=add(shoulder,way(bend(30,66),a0),8.5),wrist=add(elbow,way(bend(-22,-48),a1),12),hand=add(wrist,way(bend(12,82),a2),7.5);
  return {s,f,speed,a1,a2,a3,way,up,bend,shoulder,elbow,wrist,hand,twist:-.34*speed};
};

// The bench: a sheet three times finer than the picture, with depth, where every feather keeps its own number. A cell
// takes the colour of the one feather that fills most of it, so that feathers stay apart.
const BX=66,BY=64,BW=126,BH=118,FW=BW*SUB,FH=BH*SUB,Z=new Float32Array(FW*FH),NX=new Float32Array(FW*FH),NY=new Float32Array(FW*FH),NZ=new Float32Array(FW*FH),ID=new Uint8Array(FW*FH),VAL=new Float32Array(FW*FH);
const BODY=1,BREAST=2,BELLY=3,BILL=4,FOOT=5,TAIL=10,FAR=20,NEAR=100,LOOK=[];
const clear=()=>{Z.fill(-1e6);ID.fill(0);VAL.fill(0);LOOK.length=0;for(const [k,v] of [[BODY,BLUE],[BREAST,RUST],[BELLY,PALE],[BILL,GOLD],[FOOT,GOLD]])LOOK[k]=v;};
// A net of nu by nv points, `at(u,v)` in space, `tint(u,v,day)` its value.
function net(id,at,nu,nv,tint){
  const g=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)g.push(at(i/nu,j/nv));
  const n1=nu+1,day=g.map((p,k)=>{
    const i=k%n1,j=(k/n1)|0,a=g[j*n1+min(nu,i+1)],b=g[j*n1+max(0,i-1)],c=g[min(nv,j+1)*n1+i],d=g[max(0,j-1)*n1+i],x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2],p1=c[0]-d[0],q1=c[1]-d[1],r1=c[2]-d[2];
    let nx=y*r1-z*q1,ny=z*p1-x*r1,nz=x*q1-y*p1;const l=(hypot(nx,ny,nz)||1)*(nz<0?-1:1);return lit(nx/l,ny/l,nz/l);
  });
  const tri=(a,b,c)=>{
    const ax=(g[a][0]+BX)*SUB,ay=(BY-g[a][1])*SUB,bx=(g[b][0]+BX)*SUB,by=(BY-g[b][1])*SUB,cx=(g[c][0]+BX)*SUB,cy=(BY-g[c][1])*SUB,area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(abs(area)<1e-6)return;
    const x0=max(0,floor(min(ax,bx,cx))),x1=min(FW-1,ceil(max(ax,bx,cx))),y0=max(0,floor(min(ay,by,cy))),y1=min(FH-1,ceil(max(ay,by,cy)));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const q=((x+.5-ax)*(cy-ay)-(cx-ax)*(y+.5-ay))/area,r=((bx-ax)*(y+.5-ay)-(x+.5-ax)*(by-ay))/area,p=1-q-r;if(p<-1e-4||q<-1e-4||r<-1e-4)continue;
      const z=g[a][2]*p+g[b][2]*q+g[c][2]*r,o=y*FW+x;if(z<=Z[o])continue;
      Z[o]=z;ID[o]=id;VAL[o]=tint((a%n1*p+b%n1*q+c%n1*r)/nu,(((a/n1)|0)*p+((b/n1)|0)*q+((c/n1)|0)*r)/nv,day[a]*p+day[b]*q+day[c]*r);
    }
  };
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*n1+i;tri(a,a+1,a+n1);tri(a+1,a+n1+1,a+n1);}
}
function limb(a,b,r0,r1,id,v0,v1,up=0){
  const ax=(a[0]+BX)*SUB,ay=(BY-a[1])*SUB,dx=(b[0]-a[0])*SUB,dy=(a[1]-b[1])*SUB,L=dx*dx+dy*dy||1e-3,R=max(r0,r1)*SUB+1;
  for(let y=max(0,floor(min(ay,ay+dy)-R));y<=min(FH-1,max(ay,ay+dy)+R);y++)for(let x=max(0,floor(min(ax,ax+dx)-R));x<=min(FW-1,max(ax,ax+dx)+R);x++){
    const u=clamp(((x+.5-ax)*dx+(y+.5-ay)*dy)/L),r=mix(r0,r1,u)*SUB,px=x+.5-ax-dx*u,py=y+.5-ay-dy*u,d=px*px+py*py;if(d>r*r)continue;
    const h=sqrt(1-d/(r*r)),z=mix(a[2],b[2],u)+up+h*r/SUB,o=y*FW+x;if(z<=Z[o])continue;Z[o]=z;ID[o]=id;VAL[o]=mix(v0,v1,u)+3*lit(px/r,-py/r,h)-1.2;
  }
}
// A lump of down: an ellipsoid along the axes `ax`. Neighbours run into each other softly.
function lump(c,ax,rad,id,soft=3){
  const R=max(...rad),cx=(c[0]+BX)*SUB,cy=(BY-c[1])*SUB;
  for(let y=max(0,floor(cy-R*SUB));y<=min(FH-1,cy+R*SUB);y++)for(let x=max(0,floor(cx-R*SUB));x<=min(FW-1,cx+R*SUB);x++){
    const dx=(x+.5-cx)/SUB,dy=(cy-y-.5)/SUB;let ee=-1,ef=0,ff=0;const e=[0,0,0],f=[0,0,0];
    for(let k=0;k<3;k++){e[k]=(dx*ax[k][0]+dy*ax[k][1])/rad[k];f[k]=ax[k][2]/rad[k];ee+=e[k]*e[k];ef+=e[k]*f[k];ff+=f[k]*f[k];}
    const q=ef*ef-ff*ee;if(q<=0)continue;
    const w=(sqrt(q)-ef)/ff,z=c[2]+w,o=y*FW+x,n=[0,0,0];for(let k=0;k<3;k++){const v=(e[k]+w*f[k])/rad[k];n[0]+=v*ax[k][0];n[1]+=v*ax[k][1];n[2]+=v*ax[k][2];}
    const l=hypot(...n)||1;for(let k=0;k<3;k++)n[k]/=l;
    if(ID[o]!==id){if(z<=Z[o])continue;Z[o]=z;ID[o]=id;VAL[o]=0;NX[o]=n[0];NY[o]=n[1];NZ[o]=n[2];continue;}
    const k=clamp(.5+(z-Z[o])/(2*soft));Z[o]=max(Z[o],z);NX[o]+=(n[0]-NX[o])*k;NY[o]+=(n[1]-NY[o])*k;NZ[o]+=(n[2]-NZ[o])*k;
  }
}
const pick=(set,v)=>set[clamp(floor(v),0,set.length-1)];
function print(f){
  const kind=new Uint8Array(W*H),ids=new Uint8Array(9),num=new Uint8Array(9),sum=new Float32Array(9);
  for(let y=0;y<BH;y++)for(let x=0;x<BW;x++){
    let n=0,any=0;
    for(let b=0;b<SUB;b++)for(let a=0;a<SUB;a++){const o=(y*SUB+b)*FW+x*SUB+a,m=ID[o];if(!m)continue;any++;let k=0;while(k<n&&ids[k]!==m)k++;if(k===n){ids[n]=m;num[n]=0;sum[n++]=0;}num[k]++;sum[k]+=VAL[o];}
    if(any<5)continue;
    let k=0;for(let i=1;i<n;i++)if(num[i]>num[k])k=i;
    const i=(y+OY-BY)*W+x+OX-BX;f.color[i]=pick(LOOK[ids[k]],sum[k]/num[k]);kind[i]=ids[k];
  }
  // A cell that belongs to nothing beside it takes the colour of its neighbour.
  const part=k=>k<TAIL?k:k<FAR?TAIL:k<NEAR?FAR:NEAR;
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x,k=kind[i];if(!k)continue;const a=[i-1,i+1,i-W,i+W].filter(j=>kind[j]);if(a.length>2&&a.every(j=>part(kind[j])!==part(k))){f.color[i]=f.color[a[0]];kind[i]=kind[a[0]];}}
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!kind[i]&&(kind[i-1]||kind[i+1]||kind[i-W]||kind[i+W]))over(f.color,i,BLUE[0],.92);}
  return kind;
}

// One feather: `d` runs from root to tip, `lead` to its front edge, `n` out of its upper side.
function feather(id,set,root,d,lead,n,long,wide,curl,base,dark,far=0,rim=1){
  LOOK[id]=set;
  net(id,(u,v)=>{
    const c=u*2-1,half=wide*(v<.2?.5+2.5*v:1)*(v>.62?sqrt(max(0,1-((v-.62)/.38)**2.4)):1),k=curl*v*v+.3*(1-c*c);
    return [0,1,2].map(i=>root[i]+d[i]*long*v+n[i]*k+lead[i]*c*half);
  },4,6,(u,v,day)=>{const c=(u*2-1)*rim,k=day<0?-.7*day:day;return base+3.4*(k-.4)+(c<-.1&&c>-.5?.6:0)-(c>.55?2:0)-dark*smooth(.55,1,v)-far;});
}
function plumage(P,w){
  const {way,up,bend,s,speed,a1,a2,a3,twist,shoulder,elbow,wrist,hand}=w,far=s<0?1.9:0,first=s<0?FAR:NEAR;let id=first;
  const top=up(a2)[2]>0,set=top?BLUE:UNDER,over_=top?1:-1,curl=-3.6*speed,lagged=mix(a2,a3,.7);
  const put=(root,turn,a,tw,long,wide,k,base,dark,lay)=>{const n=up(a);feather(id++,set,add(root,n,lay),way(turn,a,tw),way(turn-90,a,tw),n,long,wide,k,base,dark,far,over_);};
  // Primaries: the outermost first. When the wing glides they stand apart.
  const PRIME=[20,23.5,24.5,23.5,21.5,19.5,17.5];
  for(let i=0;i<7;i++){const q=i/6,turn=bend(mix(4+4*P.g,76,q**.92),mix(80,98,q));put(between(hand,wrist,q),turn,mix(lagged,a2,q),twist*q,PRIME[i]*(1-.12*w.f),2.75-.35*P.g*(1-q),curl*(1.15-.5*q)+(1-q)*1.8*P.g,(top?5.6:5)+(i?0:1.2),top?1.9:1.3,.2*i);}
  for(let j=0;j<5;j++){const q=(j+.5)/5;put(between(wrist,elbow,q),bend(mix(79,97,q),mix(92,99,q)),a1,twist,mix(17,14.5,q),2.8,curl*.4,top?6.3:5.5,1.1,1.9+.2*j);}
  for(let j=0;j<2;j++){const q=(j+.5)/2;put(between(elbow,shoulder,q),101+4*j,a1,twist*.7,mix(13.5,11,q),2.3,0,top?6.7:5.6,.7,3.3+.2*j);}
  // Coverts over their roots, with a pale hem, on the side that we see.
  for(let i=0;i<5;i++){const q=i/4;put(between(hand,wrist,q),bend(mix(14,78,q),mix(82,96,q)),a2,twist*q,8.5,2.5,0,top?7.4:6.2,-1,over_*(1.1+.2*i)+1.6*(top?1:0));}
  for(let j=0;j<5;j++){const q=(j+.5)/5;put(between(wrist,elbow,q),bend(mix(80,96,q),94),a1,twist,8.8,2.8,0,top?7.9:6.5,-1.1,over_*(1.4+.12*j)+3.4*(top?1:0));}
  // The arm under small scales, brightest along the front edge.
  LOOK[id]=set;const n=up(a1),line=u=>u<.3?between(shoulder,elbow,u/.3):u<.74?between(elbow,wrist,(u-.3)/.44):between(wrist,hand,(u-.74)/.26),rear=way(95,a1,twist);
  net(id++,(u,v)=>{const p=line(u),k=(5.4-1.6*u)*v;return [0,1,2].map(i=>p[i]+rear[i]*k+n[i]*(over_*(2+1.6*sin(PI*min(1,v*.9+.1)))+(top?3.4:0)));},14,4,(u,v,day)=>{const row=floor(v*2.4),c=wrap(u*11+(row&1)*.5,1)-.5,e=wrap(v*2.4,1);return (top?8.2:6.6)+3*((day<0?-.7*day:day)-.4)+(v<.22?1.1:0)-(e>.62+abs(c)*-.5&&e>.5?1.5:0)-far;});
  LOOK[id]=set;const e=top?0:2.9;limb(shoulder,elbow,1.6,1.4,id,8.6-far-e,9-far-e,1.2);limb(elbow,wrist,1.35,1.1,id,9.2-far-e,9.6-far-e,1.2);limb(wrist,hand,1,.7,id,9.8-far-e,8.8-far-e,1.2);
}

function body(P,S){
  const {at,head,F,U,t,g}=P,ax=[F,U,P.S];
  // The tail: six feathers. It fans twice a loop and most when it glides, and its end lags behind the body.
  const open=.13+.16*(1+sin(t/T*TAU*2))+.12*g,sink=clamp(-(lift(t)-lift(t-2.2))*.05,-.2,.2),wide=blend(P.S,.78,U,.62),flat=blend(U,.78,P.S,-.62);
  for(let i=0;i<6;i++){
    const k=i<3?i:8-i,b=(k-2.5)*open*.62,d=blend(blend(F,-cos(b),wide,-sin(b)),1,U,sink+.05),lead=blend(F,sin(b),wide,-cos(b));LOOK[TAIL+i]=BLUE;
    feather(TAIL+i,BLUE,add(at(-13,1.4,(2.5-k)*.5),flat,-.25*abs(k-2.5)),d,lead,flat,20.5-abs(k-2.5)*.9,2.2,1.6*sink*8,6.2+(k===0?1.2:0)-(k>2.5?.5:0),1.2);
  }
  // Feet, tucked into the down.
  for(const s of [-1,1]){const a=at(-5,-8.6,s*3),b=at(-11,-8.8,s*3.2);limb(a,b,.8,.6,FOOT,.6,.5);limb(b,at(-13,-7.8,s*3.4),.6,.4,FOOT,1.2,.6);}
  lump(at(-2,.2,0),ax,[16,9.4,8.6],BODY);lump(at(5.5,-1.6,0),ax,[10.6,9.2,8.8],BODY,4);lump(at(-12,1.6,0),ax,[7.5,5,5.2],BODY,4);
  lump(head(9.5,4,0),ax,[8,7.4,7],BODY,4);lump(head(14,7,0),ax,[8.6,8.4,7.9],BODY,3);lump(head(17,4.8,2.4),ax,[5,4.6,4.4],BODY,3);
  for(const s of [-1,1])lump(at(1.5,3.6,s*5.2),ax,[7.4,5,4],BODY,3);
  // The beak: two halves, a dark seam between them.
  limb(head(20.5,6.3,1),head(28.8,4.9,1),2,.5,BILL,2.7,2.6);limb(head(20.5,4.6,1),head(26.6,4.2,1),1.4,.45,BILL,.9,.8,.4);
  // Plumage. The place on the bird decides the colour, the edges between colours are toothed like laid feathers.
  const o0=at(0,0,0),calm=(head(0,0,0)[1]-o0[1])/U[1];
  for(let o=0;o<Z.length;o++){
    if(ID[o]!==BODY)continue;
    const x=(o%FW+.5)/SUB-BX-o0[0],y=BY-((o/FW|0)+.5)/SUB-o0[1],z=Z[o]-o0[2],a=x*F[0]+y*F[1]+z*F[2],b=x*U[0]+y*U[1]+z*U[2],l=hypot(NX[o],NY[o],NZ[o])||1,day=lit(NX[o],NY[o],NZ[o])/l,rim=NZ[o]/l;
    const row=floor(a/3.1+40),tooth=abs(wrap(b*.36+(row&1)*.5,1)-.5)*2,scale=wrap(a/3.1+40+.45*tooth,1),h=grain(a*9+S.u,b*16+S.v)-.5;
    if(b<1.4+.9*tooth+.05*(a-6)&&a>-5.5+1.5*tooth-.35*b){ID[o]=BREAST;VAL[o]=3.5+3.9*(day-.12)+h*.8+(a>7&&b>-5?.6:0)-(scale<.2?.5:0);}
    else if(b<-2.4+.9*tooth&&a<=-3){ID[o]=BELLY;VAL[o]=4+3.6*(day-.05)+h*.7;}
    else{
      let v=5.1+5.6*(day-.3)+h*1.1-(scale<.22&&a<9?.9:0);
      // The dark line over the eye, the pale brow above it, the light cheek below.
      if(a>8.5){const e=b-calm-8.4-.13*(a-14);if(e>2.6&&e<4.7)v-=2.8;else if(e>1&&e<=2.6&&a>10.5)v+=2.1;}
      if(rim<.3&&day>.4)v+=1.1;VAL[o]=v;
    }
  }
}
function face(f,P){
  const p=P.head(17.6,8,7.2),x=round(OX+p[0]),y=round(OY-p[1]),shut=clamp(1.6-abs(wrap(P.t)-57)*.8),put=(i,j,c,a)=>dot(f,x+i,y+j,c,a);
  if(shut>.5){for(const [i,j] of [[-2,-1],[-1,0],[0,0],[1,-1]])put(i,j,BLUE[0]);return;}
  for(let j=-2;j<=1;j++)for(let i=-2;i<=1;i++)if(!((i===-2||i===1)&&(j===-2||j===1)))put(i,j,BLUE[0]);
  put(0,-1,BLUE[12]);put(-1,1,BLUE[3]);
}

// A shed feather that lies on the air: it rocks, turns its edge to us and rolls on.
function shed(f,x,y,long,wide,way,roll,a,set){
  const c=cos(way),s=sin(way),open=cos(roll),w=max(wide*.52,abs(open)*wide),R=ceil(long/2+3),bow=long*.13*sin(roll+.6);
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
    const u=(i*c+j*s)/long+.5;if(u<-.02||u>1)continue;
    const v=j*c-i*s-bow*4*u*(1-u),half=u<.16?.5:w*sin(PI*min(1,(u-.1)*.98))**.62;if(abs(v)>half)continue;
    const quill=abs(v)<.5,split=u>.6&&u<.68&&v*open>half*.55;if(split)continue;
    dot(f,x+i,y+j,set[quill?3:u<.3?4:(v<0)===(open>0)?2:1],a);
  }
}
const gleam=(f,x,y,r,[a,b,c],k,air)=>{for(let j=max(2,floor(y-r));j<=min(H-3,y+r);j++)for(let i=max(2,floor(x-r));i<=min(W-3,x+r);i++){const d=hypot(i+.5-x,j+.5-y)/r;if(d>=1)continue;const o=j*W+i,q=(1-d*d)**2*k*mix(air,1,(f.color[o]>>>24)/255),l=f.light[o];f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;}};

const plan=keep(seed=>{const roll=dice(seed,2101);return {shift:(((seed-1)*.618%1)+1)%1*T,u:roll()*200,v:roll()*200,p:roll()*TAU,born:roll.in(27,33),drift:roll.in(-3,3)};});

export function render(n,seed=1){
  const S=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)+S.shift),P=pose(t),wings=[-1,1].map(s=>wing(P,s));
  // A small tuft of down, lighter than the feather, falls behind it and slower.
  const d=wrap(t-S.born);if(d<40){const e=d/30,x=-16-15*e-5*sin(e*3.4+S.p)+S.drift,y=-6-10*e+2.4*cos(e*3.4+S.p);shed(f,OX+x,OY-y,6,1.7,.9*sin(e*3.4+S.p),e*4+S.p,min(1,(40-d)/12),[BLUE[7],BLUE[8],BLUE[9],BLUE[10]]);}
  clear();plumage(P,wings[0]);body(P,S);plumage(P,wings[1]);
  // Air that slips off the feather tips on the way down.
  for(const w of wings)for(const [q,l] of w.s<0?[[.2,24]]:[[.1,22],[.55,23]]){
    let last=null;
    for(let i=0;i<=6;i++){const v=wing(pose(t-i*.3),w.s),turn=v.bend(mix(4,76,q),mix(80,98,q)),p=add(between(v.hand,v.wrist,q),v.way(turn,mix(v.a3,v.a2,.3)),l),k=clamp(-v.speed*1.2-.25);if(last&&k>.05&&i>1){const m=ceil(hypot(p[0]-last[0],p[1]-last[1]));for(let j=0;j<m;j++)dot(f,OX+mix(last[0],p[0],j/m),OY-mix(last[1],p[1],j/m),BLUE[i<4?10:8],(.6-.085*i)*k*(w.s<0?.6:1));}last=p;}
  }
  print(f);face(f,P);
  // The loose feather keeps to the path of the original.
  const e=wrap(t-13.5)/30;if(e<1.8)shed(f,OX+2*(-6-14*e-3*sin(e*5)),OY+2*(4+9*e+1.5*cos(e*5)*e),12,2.7,.8*sin(e*5),e*5+.5,min(1,(1.8-e)*2),[BLUE[4],BLUE[6],BLUE[8],BLUE[10]]);
  // A little moonlight on its back.
  gleam(f,OX+4,OY-P.y-12,36,[156,200,240],.13,.3);
  return f;
}
