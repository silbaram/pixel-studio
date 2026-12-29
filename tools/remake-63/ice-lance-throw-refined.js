// A revision of the second drawing of moves/ice-lance-throw (tools/remake-61/ice-lance-throw.js), which stays as it was.
// Kept: the caster and the target stand where they stood, the hand, the way of the lance and the wound; the blow on frame 35,
// the thaw on frame 83, a hundred and thirty-one frames, once; the lance, the rosette, the flakes and the crystals at the
// target's feet with their sizes, angles and faces; every number of the first drawing is drawn in the same order.
// New: the ground. In the first drawing all that lay on the floor lay on one line, one row above the edge of the picture, and
// made smaller it ran together into a pale bar. Now nothing comes lower than row 265, six rows clear of the edge. The floor has depth:
// each piece lies in a lane of its own, the crystals stand in two rows, narrow at the root, the far row darker, and the frost
// between them is thin and full of holes. What lies there melts from its ends, so that the floor empties by and by.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
// Outside the hundred and thirty-one frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=620,H=272,LAST=131,OX=172,OY=268,{sin,cos,floor,ceil,round,min,max,abs,sign,hypot,sqrt,exp,asin,atan2,PI}=Math,TAU=PI*2;
const ICE=ramp('#151a3d #212f6b #2c58aa #3a8bd8 #62c8f4 #a6ecff #dcfbff #ffffff');
const MIST=ramp('#4f86b4 #86b8dc #b8def2 #e4f7ff');
const LAMP=[14,112,255];
// frames: the hand opens, the throw, the strike, the thaw; the hand, the tip as it leaves, the wound
const OPEN=1.8,THROW=24,HIT=34.2,THAW=82.5,HX=OX+30,HY=OY-46,V=26.67,SX=OX+68,LY=OY-48,TX=OX+340,WX=TX-26,WY=OY-50,LONG=80,LAND=OY-5;

// the lane a piece comes to rest in: up to fifteen rows behind the front of the floor
const plan=keep(seed=>{
  const lane=dice(seed,977),lay=list=>list.map((p,i)=>({...p,lane:floor((i%5+lane())*3)}));
  const q=dice(seed,629),puff=o=>({u:q()*256,v2:q()*256,...o});
  const arms=()=>{const n=2+floor(q()*2);return {b:Array.from({length:n},(_,i)=>[.3+.62*(i+q.in(.1,.7))/n,q.in(.2,.42)*(1-i*.16)]),hub:q()<.6?q.in(.16,.3):0,tip:q()<.5};};
  const all={
    sliver:Array.from({length:46},(_,i)=>{const at=1+i/46*17;return {at,life:q.in(5,9),a:q.in(2.5,6.2),d:q.in(40,96),spin:q.in(-1,1),l:q.in(7,15),end:q.in(-1,1),turn:q.in(-.4,.4)};}),
    hoops:[[0,.94,0],[8,.36,.5],[14.5,.42,-.6]].map(([at,flat,tilt])=>({at,flat,tilt,k:q()*99})),
    sink:Array.from({length:26},(_,i)=>puff({at:4+i*.86,x:q.in(-26,24),vx:q.in(-.7,.7),r:q.in(7,13),life:q.in(20,34)})),
    push:Array.from({length:18},()=>puff({vx:q.in(-3,9),r:q.in(6,11),life:q.in(15,28),at:q.in(0,1.6),up:q.in(.02,.2)})),
    wake:Array.from({length:62},(_,i)=>{const b=(i+q.in(0,.9))/62*10;return puff({b,v:q.in(1,8),y:q.in(-7,7),r:q.in(8,16),life:q.in(14,27),down:q.in(.1,.7)});}),
    shed:Array.from({length:30},(_,i)=>{const b=(i+q.in(0,.9))/30*10;return {b,vx:V*q.in(.1,.5),vy:q.in(-1.6,2.6),y:q.in(-6,6),l:q.in(2.4,6),ph:q()*TAU,turn:q.in(-.6,.6),life:q.in(18,40)};}),
    bloom:Array.from({length:19},(_,i)=>{const a=PI+(i-9)/9*1.62+q.in(-.12,.12);return {a,l:q.in(26,58)*(1-.32*abs(i-9)/9)*(i&1?.62:1),w:q.in(5,9)*(i&1?.8:1),at:q.in(0,1)+(i&1?.8:0),x:q.in(-3,5),y:q.in(-5,5),f:i%3===0};}),
    burst:Array.from({length:38},(_,i)=>{const a=i<26?PI+q.in(-1.35,1.1):q.in(-1.2,1.2),v=q.in(5,17);return {vx:cos(a)*v,vy:-sin(a)*v+4.4,l:q.in(5,15)*(i<14?1.25:.8),w:q.in(2,4.4),ph:q()*TAU,turn:q.in(-.55,.55),life:q.in(48,86)};}),
    dust:Array.from({length:70},()=>{const a=q()*TAU,v=q.in(4,24);return {vx:cos(a)*v-1,vy:-sin(a)*v+2,life:q.in(8,24),at:q.in(0,1)};}),
    cloud:Array.from({length:26},()=>{const a=q()*TAU,v=q.in(2,9);return puff({vx:cos(a)*v-1,vy:sin(a)*v*.8,r:q.in(12,22),life:q.in(20,38),at:q.in(0,1.4)});}),
    flakes:Array.from({length:11},(_,i)=>{const z=[2,0,1,0,2,0,1,0,1,2,0][i],r=(z===2?q.in(19,24):z===1?q.in(12,15.5):q.in(6.5,9.5)),a=-PI/2+(i-5)/5*1.5+q.in(-.16,.16),v=q.in(14,20)*(1.45-r/30);return {r,vx:cos(a)*v*(a>-PI/2?.82:1.15),vy:sin(a)*v-1.6,rot:q()*TAU,w0:(q()<.5?-1:1)*q.in(.3,.5),w1:(q()<.5?-1:1)*q.in(.012,.04),fall:q.in(.5,1.15),sway:q.in(4,9),ph:q()*TAU,rate:q.in(.05,.09),lean:q.in(.4,1.05),at:q.in(.4,3.4),life:q.in(70,92),d:arms(),k:i};}),
    snow:Array.from({length:64},()=>{const a=q.in(-2.9,.1),v=q.in(3,16);return {vx:cos(a)*v,vy:sin(a)*v,fall:q.in(.35,1),sway:q.in(2,8),ph:q()*TAU,rate:q.in(.06,.16),at:q.in(0,6),life:q.in(36,84),big:q()<.35};}),
    base:Array.from({length:17},(_,i)=>{const d=(i-8)/8;return {x:d*56+q.in(-4,4),l:(30-16*abs(d))*q.in(.6,1.15),a:-PI/2+d*.62+q.in(-.12,.12),w:q.in(3.6,6.4),at:2+abs(d)*8+q.in(0,2),f:q()<.55};}),
    plates:Array.from({length:34},()=>({x:q.in(-36,36),y:q.in(12,106),l:q.in(5,13),w:q.in(3,6.4),ph:q()*TAU,turn:q.in(-.3,.3),vx:q.in(-2.6,2.6),vy:q.in(-.6,1.1),at:q.in(0,9),life:q.in(26,40)})),
    crumbs:Array.from({length:40},()=>({x:q.in(-38,38),y:q.in(10,108),at:q.in(4,44),life:q.in(14,28),s:q.in(.5,1.4)})),
  };
  for(const k of ['bloom','burst','dust','plates'])all[k]=lay(all[k]);
  return all;
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.1,c0=g-OPEN,a=g-THROW,h=g-HIT,m=g-THAW,slow=(a,k)=>(1-exp(-a*k))/k,end=1-smooth(112,128,g);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y);if(e<2||y>LAND+2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink,fat=1)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y)))),up=abs(X-x)>abs(Y-y);for(let i=0;i<=L;i++){const u=i/L,c=ink(u),q=k*(1-u*.6),w=round(fat*(1-u*.7));for(let d=0;d<max(1,w);d++)put(f,mix(x,X,u)+(up?0:d),mix(y,Y,u)+(up?d:0),c,q);}};
  // a cloud: puffs [x,y,radius,how far gone,two numbers for its grain,tag] add up, so that it is thick where many meet and thins at the rim
  const smoke=(L,ink)=>{
    let a=W,b=0,c=H,d=0;for(const p of L)if(p[2]>=.8&&p[3]<1){a=min(a,p[0]-p[2]);b=max(b,p[0]+p[2]);c=min(c,p[1]-p[2]);d=max(d,p[1]+p[2]);}
    a=max(1,floor(a)-2);b=min(W-2,ceil(b)+2);c=max(1,floor(c)-2);d=min(H-2,ceil(d)+2);if(b<=a||d<=c)return;
    const w=b-a+1,Z=new Float32Array(w*(d-c+1)),D=new Float32Array(Z.length),Q=new Uint8Array(Z.length);
    for(const [x,y,r,thin,u,v,tag] of L){
      if(r<.8||thin>=1)continue;
      const s=max(.9,20/r);
      for(let j=max(c+1,floor(y-r));j<=min(d-1,y+r);j++)for(let i=max(a+1,floor(x-r));i<=min(b-1,x+r);i++){
        const X=i+.5-x,Y=j+.5-y,q=(X*X+Y*Y)/r/r;if(q>=1)continue;
        const g=grain(X*s+u,Y*s+v),m=(1-q)*(.35+1.2*g)-thin*1.05;if(m<=0)continue;
        const o=(j-c)*w+i-a,z=(1-q)*r*(.55+.7*g);D[o]+=m;if(z>Z[o]){Z[o]=z;Q[o]=tag;}
      }
    }
    for(let j=c+1;j<d;j++)for(let i=a+1;i<b;i++){
      const o=(j-c)*w+i-a,m=D[o];if(m<.09)continue;
      const p=Z[o+1]-Z[o-1],q=Z[o+w]-Z[o-w];ink(i,j,(.45*p+.72*q+1.9)/sqrt(p*p+q*q+12),m<.2?.2:m<.36?.4:m<.6?.62:.82,Q[o]);
    }
  };
  // thrown up at `vy` from `h` above the floor: how far along it is after `g` frames and how high; it bounces with what is left
  const toss=(vx,vy,h,G,b,g)=>{
    let x=0;for(let i=0;i<4;i++){const v=sqrt(vy*vy+2*G*h),T=(vy+v)/G;if(g<T)return [x+vx*g,h+vy*g-G*g*g/2,i];x+=vx*T;g-=T;vy=v*b;h=0;vx*=.55;if(vy<.35)break;}
    return [x,0,9];
  };
  // a turning star of light: four long rays that taper, four short ones
  const glint=(f,x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(f,x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
  };
  // a crystal: it grows from (x,y) along `r`, its two faces meet in a ridge, the one turned to the light is the paler
  const shard=(f,x,y,r,l,w,k=1,cold=0,root=.72)=>{
    const c=cos(r),s=sin(r),lit=s*.5-c*.86>0?1:-1,R=ceil(l+w)+1,cx=x+c*l/2,cy=y+s*l/2,B=ceil(l/2+w)+1;
    for(let j=-B;j<=B;j++)for(let i=-B;i<=B;i++){const X=cx+i-x,Y=cy+j-y,u=(X*c+Y*s)/l,v=(Y*c-X*s)*lit;if(u<0||u>1)continue;const e=w*(u<.66?root+(1-root)*(u/.66)**(root<.7?.6:1):(1-u)/.34);if(abs(v)>e+.5)continue;const z=v/max(.6,e);
      put(f,x+X,y+Y,ICE[clamp((abs(v)>e-.4&&l>9?(z>0?6:1):z>.12?(grain(u*l*2.2,k*9+l)>.62?7:5):z>-.12?7:z>-.6?3:2)-cold,0,7)],k);}
  };
  // the lance: a six-sided bar turning about its length `spin`, with a long cutting point; `from` and `to` say how much of it is there
  const lance=(x,y,r,spin,from,to,grow)=>{
    const c=cos(r),s=sin(r);
    for(let j=-52;j<=52;j++)for(let i=-96;i<=14;i++){const u=i*c+j*s,v=j*c-i*s,q=(u+LONG)/LONG;if(q<from||q>to)continue;const e=(u>-32?7*(-u/32)+.5:u<-LONG+7?7*(.62+.38*(u+LONG)/7):7)*grow*(grow<1?.7+.5*grain(u*3,40):1);if(abs(v)>e+1||e<.4)continue;
      let p;if(abs(v)>e)p=ICE[1];else{const th=asin(clamp(v/e,-1,1))+spin,w=((th/(TAU/6))%1+1)%1,n=(floor(th/(TAU/6))+.5)*TAU/6-spin,b=cos(n+.75);p=ICE[w<.13?7:clamp(round(3+b*3.3+(grain(u*2.6,n*9+v)-.5)*1.9-(u<-60?.7:0)),1,7)];if(u>-4)p=ICE[7];}
      put(front,x+i,y+j,p);}
  };

  // ---- cold air: it sinks out of the hand, lies along the way of the lance, and rolls off the target
  const low=[],add=(x,y,r,thin,p,b,tag=0)=>{if(thin<1)low.push([x,y,r,thin,p.u+b*.35,p.v2,tag]);};
  for(const p of P.sink){const b=c0-p.at,u=b/p.life;if(b<=0||u>=1||p.at>THROW-OPEN)continue;const d=min(1,b/15)**2,e=max(0,b-13);add(HX+p.x+p.vx*b+(p.x>0?1:-1)*e*1.1,mix(HY+8,OY-5,d),p.r*(.5+.7*sqrt(u)),.1+u*.95,p,b);}
  if(a>0){
    for(const p of P.push){const b=a-p.at,u=b/p.life;if(b>0&&u<1)add(OX+24+p.vx*slow(b,.13),OY-3-p.up*b,p.r*(.45+.75*sqrt(u)),u*1.12-.06,p,b);}
    for(const p of P.wake){const b=a-p.b-1.6,u=b/p.life;if(b>0&&u<1)add(SX+p.b*V-LONG+p.v*slow(b,.14),LY+p.y+p.down*slow(b,.03),p.r*(.45+.75*sqrt(u)),.2+u*.85,p,b);}
  }
  if(h>0)for(const p of P.cloud){const b=h-p.at,u=b/p.life;if(b>0&&u<1)add(WX+p.vx*slow(b,.17),min(OY-5,WY+p.vy*slow(b,.17)+b*b*.05),p.r*(.5+.7*sqrt(u)),.04+u*1.04,p,b,1);}
  if(m>-1)for(const p of P.plates){const b=m-p.at,u=b/22;if(b>0&&u<1&&p.l>8)add(TX+p.x,min(OY-5,OY-p.y+b*2),6+u*8,.3+u*.75,{u:p.ph*30,v2:p.x},b);}
  if(low.length)smoke(low,(x,y,l,e)=>{if(y<=LAND)put(back,x,y,MIST[l>.72?3:l>.4?2:l>.12?1:0],e*.92*(1-smooth(LAND-9,LAND+2,y)));});

  // ---- in the hand
  if(c0>0&&a<0){
    const k=clamp(c0/19),pull=smooth(20,23.6,g),x=HX-pull*3,y=HY,tilt=-.1*k-.05*pull,c=cos(tilt),s=sin(tilt),r=10*sin(PI*clamp(c0/15)**.8)+1.5;
    for(const p of P.hoops){const u=(c0-p.at)/7;if(u<=0||u>=1)continue;const D=8+44*(1-u*u),C=cos(p.tilt),S=sin(p.tilt),N=ceil(D*7);for(let i=0;i<N;i++){const A=i/N*TAU,z=grain(A*34+p.k,p.k+t);if(z<.34-u*.25)continue;for(let d=0;d<1+2.6*u*z;d++){const X=cos(A)*(D+d),Y=sin(A)*(D+d)*p.flat,py=y+X*S+Y*C;if(py<LAND)put(sin(A)<0?back:front,x+X*C-Y*S,py,ICE[clamp(round(3.6+u*3.6-d*1.4),2,7)],min(1,u*3.4));}}}
    // slivers fly in from all round, and each one sets where there is still something wanting
    for(const p of P.sliver){const b=c0-p.at,u=b/p.life;if(u<=0||u>=1)continue;const e=u*u,L=p.end*k*38,gx=x+c*(L-5),gy=y+s*L,X=mix(gx+cos(p.a+p.spin*u)*p.d,gx,e),Y=mix(gy+sin(p.a+p.spin*u)*p.d*.9,gy,e);if(Y>LAND-3)continue;const w=mix(atan2(gy-Y,gx-X)+p.turn*6*(1-u),tilt,smooth(.72,1,u));shard(cos(p.a*5)>0?front:back,X-cos(w)*p.l/2,Y-sin(w)*p.l/2,w,p.l*(.6+.4*u),1.1+p.l*.1,min(1,u*4));}
    if(k>.16){const L=.5*smooth(.1,1,k);lance(x+c*38,y+s*38,tilt,g*.16,.5-L,.5+L,.55+.45*k);}
    if(r>2)for(let j=-13;j<=13;j++)for(let i=-13;i<=13;i++){const d=hypot(i,j)/r+(grain(i*4+t*9,j*4)-.5)*.5;if(d<1)put(front,x+i,y+j,ICE[d<.42?7:d<.66?6:d<.85?5:4]);}
    const w=smooth(17,21,g);if(w>0&&w<1)glint(front,x+c*mix(-40,38,w),y+s*mix(-40,38,w)-3,13*sin(PI*w),t*.5,ICE[7],ICE[5]);
    shine(x,y,40+30*k,.4+.16*k);shine(x,OY-2,50,.2*k,1.7);
  }

  // ---- thrown
  if(a>0&&h<0){
    const x=SX+a*V,y=LY-1.5*sin(PI*a/10.2),s0=max(SX-10,x-LONG-150);
    // the wake: two thin sheets of frost that wind round each other behind it
    for(let X=floor(s0);X<x-LONG+8;X++){const u=(x-LONG+8-X)/150;for(const e of [0,PI]){const v=sin(X*.085+e+t*.3),w=(3.4-2.6*u)*(.5+.5*abs(cos(X*.085+e+t*.3))),yy=y+v*(4+7*u);if(grain(X*2.4,e*9+t*3)<u*1.05)continue;for(let d=-w/2;d<=w/2;d++)put(cos(X*.085+e+t*.3)>0?front:back,X,yy+d,ICE[u<.25?7:u<.5?6:u<.75?5:4],1-u*.5);}}
    lance(x,y,0,g*.31,0,1,1);
    for(const [b,l,w] of [[-2.72,27,3],[2.78,24,2.8],[-2.98,33,2.6],[3.04,19,2.4]])shard(front,x-LONG+7,y+sin(b)*3,b,l,w);
    // collars of cold air that slip off the point and run back along the shaft
    for(let i=0;i<3;i++){const u=((a*.23+i/3)%1+1)%1,X=x-6-u*(LONG+34),ry=10+u*17,rx=3+u*6;if(u>.88||a<u*5)continue;for(let j=0;j<120;j++){const A=j/120*TAU,py=y+sin(A)*ry;if(grain(A*22+i*40,floor(a*.23+i/3)*7)<u*1.1)continue;for(let d=0;d<2.6*(1-u);d++)put(cos(A)>0?front:back,X+cos(A)*(rx-d),py,ICE[cos(A)>0?(u<.4?7:5):4],1-u*.45);}}
    shine(x-6,y,42,.6);shine(x-46,y,72,.4,1.5);shine(x-40,OY-2,60,.2,2);
  }
  if(a>0)for(const p of P.shed){const b=a-p.b,u=b/p.life;if(b<=0||u>=1||p.b>10.2)continue;const x=SX+p.b*V-46+p.vx*slow(b,.14),y0=LY+p.y+p.vy*slow(b,.1)+.09*b*b;if(y0>LAND)continue;const r=p.ph+p.turn*b,k=1-smooth(.6,1,u);if(cos(r*2)>.86)glint(front,x,y0,5,0,ICE[7],ICE[5],k);else shard(front,x-cos(r)*p.l/2,y0-sin(r)*p.l/2,r,p.l,1.3,k);}

  // ---- it strikes and breaks; crystals shoot out of the wound
  if(h>0){
    const f=t-35,held=m<0?1:0;
    // hoarfrost that creeps out over the floor, with a rim of its own
    const sp=smooth(1,15,h)*(1-smooth(20,42,m));
    if(sp>.02)for(let j=-7;j<=7;j++)for(let i=-78;i<=78;i++){const d=hypot(i/74,j/7),e=d/sp+(grain(i*2.2+50,j*5)-.5)*.5;if(e>1)continue;const v=grain(i*3.4,j*11+20),rim=e>.86;if(v<(rim?.44:.5))continue;put(back,TX+i,LAND-7+j,ICE[rim?5:v>.74?5:v>.6?4:3],rim?.7:.62);}
    for(const p of P.base){const e=clamp((h-p.at)/4),k=e*(2-e)*(1+.14*sin(PI*e));if(k<=0||m>p.at*.5)continue;shard(p.f?front:back,TX+p.x,p.f?LAND-2:LAND-9,p.a,p.l*k,p.w*(.5+.5*k),1,p.f?0:1,.46);}
    // the rosette
    for(const pass of [1,0])for(const p of P.bloom){if(p.f!==!!pass&&true){} if((p.l<26?1:0)!==pass)continue;const e=clamp((h+.9-p.at)/1.7);if(e<=0||m>0)continue;const k=e<1?e*(2-e)*1.12:1+.12*exp(-(h-1)/2)*cos(h*1.3),j=h<44?sin(t*2.7+p.a)*.7*exp(-h/20):0;shard(front,WX+8+p.x+j,WY+p.y,p.a,p.l*k,p.w*(.6+.4*k),1,h<1?-1:0);}
    // the stump of the lance goes on through while the rest of it bursts
    if(h<1)lance(TX+6,LY,0,g*.31,.42,.84,1);
    if(f<3){const k=[1,.86,.5][f];glint(front,WX,WY,62*k,.12+f*.2,ICE[7],ICE[5]);}
    if(h<9){const u=h/9,D=16+66*(1-(1-u)**2.4);for(let i=0;i<D*8;i++){const A=i/(D*8)*TAU,z=grain(A*36+9,3+u*4);if(z<u*1.1-.2)continue;const y=WY+sin(A)*D;if(y>LAND)continue;for(let d=0;d<4.4*(1-u)*(.5+z);d++)put(cos(A)>.2?back:front,WX+4+cos(A)*(D*.62-d)-u*6,WY+sin(A)*(D-d),ICE[clamp(round(7-u*3-d*.9),3,7)],1-u*.45);}}
    for(const p of P.dust){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const at=s=>[WX+p.vx*s,min(LAND-p.lane,WY-p.vy*s+.22*s*s)],[x,y]=at(slow(b,.13)),[X,Y]=at(slow(max(0,b-1.2),.13));trail(front,x,y,X,Y,1-u*.4,v=>ICE[clamp(round(7-u*2.6-v*2),3,7)],u<.3?2:1);}
    // pieces of the shaft: thrown back, they ring on the floor and slide a long way
    for(const p of P.burst){if(h>=p.life)continue;const [x,y,z]=toss(p.vx,p.vy,LAND-p.lane-WY,.88,.36,h),k=min(1,(p.life-h)/12),melt=z>1?1-.55*smooth(.35,1,h/p.life):1,r=z>1?(p.ph>PI?.06:PI-.06):p.ph+p.turn*h,X=WX+x+(z>2?p.vx*.4:0),Y=LAND-1-p.lane-y;if(X<10||X>W-10)continue;shard(z>1&&p.lane>6?back:front,X-cos(r)*p.l*melt/2,Y-sin(r)*p.l*melt/2,r,p.l*(z>2?k:1)*melt,p.w*(z>1?.6*melt:1),k,z>1&&p.lane>6?1:0);if(z===1&&y<1.4&&h<40)glint(front,X,Y-2,6,.4,ICE[7],ICE[5]);}
    shine(WX,WY,132,h<1?.62:.6*exp(-h/8));if(m<20)shine(TX,OY-60,92,.24*(1-smooth(0,20,m)),1);

    // ---- the flakes: six arms with their own branches, tipping as they sink
    const flake=(x,y,r,rot,lean,d,hot,k)=>{const L=cos(lean),dir=rot*.3;for(const [ox,oy,sh] of [[1,1,1],[0,0,0]])for(let i=0;i<6;i++){const A=rot+i*TAU/6,ray=(bx,by,ang,len,fat)=>{for(let s=0;s<=len;s+=.6){const X=bx+cos(ang)*s,Y=by+sin(ang)*s,c=cos(dir),z=sin(dir),px=(X*c+Y*z),py=(Y*c-X*z)*L,qx=px*c-py*z,qy=px*z+py*c;for(let e=0;e<fat;e++)put(front,x+qx+ox+e,y+qy+oy,sh?ICE[2]:ICE[clamp(round((s/len>.75?5:6.4)+hot*2-(sin(A)>.5?1:0)),4,7)],sh?k*.75:k);}};
        ray(0,0,A,r,r>16?2:1);for(const [at,l] of d.b)for(const e of [-1,1])ray(cos(A)*r*at,sin(A)*r*at,A+e*1.05,r*l,1);if(d.hub)for(let s=0;s<=1;s+=.08){const B=mix(A,A+TAU/6,s);ray(cos(B)*r*d.hub,sin(B)*r*d.hub,B,1,1);}}};
    for(const p of P.flakes){const b=h-p.at;if(b<=0||b>=p.life)continue;const grow=clamp(b/5),r=p.r*grow*(2-grow)*(1-smooth(p.life-13,p.life,b)*.45),x=WX+12+p.vx*slow(b,.15)+p.sway*sin(b*p.rate+p.ph)*min(1,b/20),y=WY-18+p.vy*slow(b,.15)+p.fall*max(0,b-6)*(1+.25*sin(b*p.rate*2+p.ph));if(y>LAND-2)continue;const k=(1-smooth(p.life-12,p.life,b)),lean=p.lean*sin(b*p.rate*1.3+p.ph),tw=max(0,sin(b*.19+p.ph*3))**10;flake(x,y,r,p.rot+p.w1*b+(p.w0-p.w1)*slow(b,.1),b<5?0:lean,p.d,max(tw,1-b/6),k);if(tw>.6)glint(front,x,y,r*.9*tw,0,ICE[7],ICE[6],k);shine(x,y,r*1.9,.2*k);}
    for(const p of P.snow){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const x=WX+10+p.vx*slow(b,.16)+p.sway*sin(b*p.rate+p.ph)*min(1,b/14),y=WY-14+p.vy*slow(b,.16)+p.fall*b;if(y>LAND)continue;const k=1-smooth(.7,1,u);put(front,x,y,ICE[u<.5?7:6],k);if(p.big){put(front,x+1,y,ICE[5],k);put(front,x-1,y,ICE[5],k);put(front,x,y-1,ICE[5],k);put(front,x,y+1,ICE[4],k);}else put(front,x+1,y+1,ICE[3],k*.7);}
    // frost shaken off it while it shivers
    for(const p of P.crumbs){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const y=OY-p.y+p.s*b*.7+b*b*.05;if(y<LAND)put(front,TX+p.x+sin(b*.7+p.x)*1.4,y,ICE[p.s>1?7:5],1-u*.5);}
  }

  // ---- the thaw: the crust cracks and comes away in plates, the rosette with it
  if(m>-7&&m<0){const e=1+m/7;for(let i=0;i<5;i++){let x=TX-26+i*13,y=OY-44-i*19%60;for(let j=0;j<9*e;j++){const A=i*1.7+grain(i*40+j*9,seed)*5;for(let d=0;d<4;d++){x+=cos(A);y+=sin(A)*.9;if(abs(x-TX)<34)put(front,x,y,ICE[7]);}}}}
  if(m>0){
    if(m<4)shine(TX,OY-66,96,.5*(1-m/4));
    for(const p of P.plates){const b=m-p.at*.6;if(b>p.life)continue;const [x,y,z]=b<=0?[0,p.y-LAND+OY,0]:toss(p.vx,p.vy,p.y-LAND+OY-p.lane,.85,.26,b),r=z>1?.05:p.ph+p.turn*max(0,b),k=min(1,(p.life-b)/10)*end;{const Y=LAND-1-y-(b>0?p.lane:0),q=z>1&&p.lane>6;shard(q?back:front,TX+p.x+x-cos(r)*p.l/2,min(Y,LAND-1)-sin(r)*p.l/2,r,p.l,p.w*(z>1?.6:1),k,q?1:0);}}
    for(const p of P.bloom){const b=m-p.at*5-(p.l<26?0:2);if(b>34)continue;if(b<=0){shard(front,WX+8+p.x,WY+p.y,p.a,p.l,p.w);continue;}const x0=WX+8+p.x+cos(p.a)*p.l*.5,y0=LAND-p.lane-WY-sin(p.a)*p.l*.5,[x,y,z]=toss(cos(p.a)*1.5,.5-sin(p.a)*.7,y0,.85,.26,b),r=z>1?PI-.04:p.a-b*.05*sign(sin(p.a)||1),L=p.l*(1-.35*min(1,b/4)),k=min(1,(34-b)/9);shard(z>1&&p.lane>6?back:front,x0+x-cos(r)*L/2,LAND-1-p.lane-y-sin(r)*L/2,r,L,p.w*(z>1?.6:.9),k,z>1&&p.lane>6?1:0);}
  }
  for(let y=1,o=W;y<H-1;y++)for(let x=0;x<W;x++,o++){let v=glow[o];if(v<=.01)continue;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
