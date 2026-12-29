// A second drawing of moves/sword-combo, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: three strokes walking forward, a blue slash, a rose double cut whose cross flashes when it closes,
// and an ember cleave from over the head into the floor with cracks, rolling dust, grit and stones; ninety frames, once.
// New: the three weigh differently. The first is the whip of the real blade, thin and gone at once, and its wind reaches
// the target as fine lines. The second is two lenses of light; where they cross they part into threads and drift asunder.
// The third is slow: heat is drawn to the raised blade, the arc gathers speed and sheds tongues of fire, the floor splits
// along one long crack that runs out to the target, and dust and stones settle by their own weight.
// `halves` gives what lies behind him and what lies before him; `render` puts the one over the other.
// Outside the ninety frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=528,H=300,LAST=90,OX=144,OY=260,{sin,cos,floor,ceil,round,min,max,abs,sign,hypot,sqrt,exp,pow,PI}=Math,TAU=PI*2;
const STEEL=ramp('#212f6b #2c58aa #3a8bd8 #62c8f4 #b8c9e8 #e8f1ff #ffffff');
const ROSE=ramp('#2a0a22 #5e1238 #a01f4e #e0386a #ff86a6 #ffd2dd #ffffff');
const EMBER=ramp('#2a0c10 #5c1414 #a3241a #e0481c #ff8a2a #ffc23d #fff0a0 #ffffff');
const STONE=ramp('#1f1a2c #2f2843 #4a3f69 #6f6296 #8f84ae');
const DUST=ramp('#4a4160 #6a5e85 #8b80a2 #b0a6c0');
// frames: the slash, the two cuts of the cross and the moment it closes, the raised blade, the swing and the floor
const B=15,B2=19.2,CLOSE=19.56,C=31.2,OVER=37.2,FLOOR=41.25,XX=OX+88,XY=OY-46,FX=OX+116,TX=OX+236;
// fist and angle of the sword at the turning points of the first stroke and of the last
const WHIP=[[0,-15,-35,-2.65],[.42,16,-37,-1.45],[1,22,-21,.62]],HEAVE=[[0,17,-42,-2.45],[.4,30,-44,-1.45],[.72,38,-34,-.45],[1,37,-21,.72]];
const blade=(K,near)=>u=>{
  let i=0;while(i<K.length-2&&u>K[i+1][0])i++;
  const p=K[i],q=K[i+1],k=clamp((u-p[0])/(q[0]-p[0])),x=OX+2*mix(p[1],q[1],k),y=OY+2*mix(p[2],q[2],k),w=mix(p[3],q[3],k);
  return [x+cos(w)*near,y+sin(w)*near,x+cos(w)*57,y+sin(w)*57];
};
// the three strokes that end in the air: the frame of the hit, its height, where its wave sets out
const EDGE=OX+205,WAVES=[[2,-52,OX+118,STEEL],[17,-50,OX+124,ROSE],[20,-56,OX+134,ROSE]];
const whip=blade(WHIP,20),heave=blade(HEAVE,14);
// one cut of the cross: an arc of a wide circle through its middle
const cut=(th,way)=>{const a=th-way*PI/2,cx=XX-cos(a)*124,cy=XY-sin(a)*124;return (s,d)=>{const b=a+way*(s-.55)*.88;return [cx+cos(b)*(124-d),cy+sin(b)*(124-d)];};};
const CUTS=[[cut(.72,1),B,21],[cut(-.66,-1),B2,23]];

const plan=keep(seed=>{
  const q=dice(seed,592),split=(way,long)=>{const p=[[0,0]];let x=0,y=0;while(x<long){const s=q.in(7,17);x+=s;y=clamp(y+q.in(-5.5,6.5),-3,13);p.push([way*x,y]);}return {p,long,forks:p.slice(1,-1).filter(()=>q()<.6).map(([a,b])=>({a,b,x:way*q.in(7,20),y:q.in(5,14)*(q()<.75?1:-.7),at:abs(a)}))};};
  return {
    gust:Array.from({length:18},(_,i)=>({hit:i%3,y:q.in(-19,19),long:q.in(26,92),late:q.in(0,16)})),
    chips:Array.from({length:18},()=>{const u=q.in(.3,1),[x,y,X,Y]=whip(u),l=hypot(X-x,Y-y),v=q.in(2.4,8);return {x:X,y:Y,vx:(X-x)/l*v+q.in(-1,1),vy:(Y-y)/l*v-1,life:q.in(7,16),at:1+u*.8,s:q()};}),
    scuff:[1.8,16.8,20.1].flatMap((at,j)=>Array.from({length:[9,6,5][j]},(_,i)=>({at:at+q.in(0,.7),s:i%3?1:-1,x:[4,34,30][j]+(i%3?22:-22),v:q.in(1,4.6),up:q.in(.1,.7),r:q.in(8,14),life:q.in(9,16),u:q()*256,v2:q()*256}))),
    slivers:Array.from({length:6},(_,i)=>({a:-2.5+i*1.03+q.in(-.2,.2),r:q.in(12,20),v:q.in(5,9),half:q.in(.18,.32)})),
    sparks:Array.from({length:26},()=>{const a=q.in(-PI,PI)*.8,v=q.in(8,22);return {vx:cos(a)*v,vy:-sin(a)*v+2.4,life:q.in(5,13),at:q.in(0,.8)};}),
    draw:Array.from({length:22},()=>({a:q()*TAU,d:q.in(26,64),at:q.in(0,3.4),life:q.in(4,6)})),
    lick:Array.from({length:20},(_,i)=>({u:(i+q())/20,long:q.in(12,30),w:q.in(4,8),life:q.in(4,8),ph:q()*9,back:q.in(.3,1)})),
    cracks:[split(1,124),split(-1,66),split(1,48),split(-1,32)],
    roll:Array.from({length:34},(_,i)=>{const s=i%2?-1:1;return {s,x:q.in(0,22),v:q.in(1.6,9.6)*(s<0?.85:1),up:q.in(.05,.55),r:q.in(13,24),life:q.in(22,43),at:q.in(0,2.4),u:q()*256,v2:q()*256};}),
    plume:Array.from({length:9},()=>({s:1,x:q.in(-8,8),v:q.in(-.8,.8),up:q.in(1.6,4.2),r:q.in(12,19),life:q.in(20,38),at:q.in(.4,3),u:q()*256,v2:q()*256})),
    grit:Array.from({length:54},()=>{const a=-PI/2+q.in(-.7,1),v=q.in(3.6,13);return {vx:cos(a)*v,vy:-sin(a)*v,life:q.in(24,43),c:floor(q.in(1,5))};}),
    stones:Array.from({length:11},()=>{const r=q.in(2.6,7.6);return {vx:q.in(-3,7),vy:q.in(8,16)*(1.16-r*.06),r,turn:q.in(-.5,.5),ph:q()*TAU,s:floor(q()*99),life:q.in(36,46)};}),
    fan:Array.from({length:34},()=>{const a=-PI/2+q.in(-1.2,1.35),v=q.in(9,24);return {vx:cos(a)*v,vy:-sin(a)*v,life:q.in(5,14),at:q.in(0,.7)};}),
    embers:Array.from({length:30},(_,i)=>({x:q.in(-26,i<12?120:36),vx:q.in(-1.4,1.8),up:q.in(.9,3.2),at:i<16?q.in(0,3):q.in(3,17),life:q.in(16,32),ph:q()*9})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.2,slow=(a,k)=>(1-exp(-a*k))/k;
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink,fat=1)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y)))),up=abs(X-x)>abs(Y-y);for(let i=0;i<=L;i++){const u=i/L,c=ink(u),q=k*(1-u*.6),w=round(fat*(1-u*.7));for(let d=0;d<max(1,w);d++)put(f,mix(x,X,u)+(up?0:d),mix(y,Y,u)+(up?d:0),c,q);}};
  // fills a shape row by row; `pick` gives the colour of a cell, or 0
  const poly=(f,P,pick,k=1)=>{
    let a=1e9,b=-1e9;for(const p of P){a=min(a,p[1]);b=max(b,p[1]);}
    for(let y=max(1,ceil(a-.5));y<=min(H-2,floor(b-.5));y++){
      const X=[];for(let i=0,j=P.length-1;i<P.length;j=i++){const p=P[i],q=P[j];if(p[1]>y+.5!==q[1]>y+.5)X.push(p[0]+(y+.5-p[1])*(q[0]-p[0])/(q[1]-p[1]));}
      X.sort((p,q)=>p-q);for(let i=0;i+1<X.length;i+=2)for(let x=max(1,ceil(X[i]-.5));x<=min(W-2,ceil(X[i+1]-.5)-1);x++){const c=pick(x,y);if(c)put(f,x,y,c,k);}
    }
  };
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
  // a broken lump of stone turned by `a`: every side of it takes the light its own way
  const rock=(f,x,y,r,a,s,T,k=1)=>{
    if(r<1.7){put(f,x,y,T[2],k);put(f,x+1,y,T[1],k);if(r>1.1)put(f,x,y-1,T[3],k);return;}
    const n=5+s%3,C=[],R=ceil(r);for(let i=0;i<n;i++){const b=a+(i+.3*sin(s*7.3+i*2.1))/n*TAU,l=r*(.84+.2*sin(s*3.1+i*4.7));C.push([cos(b)*l,sin(b)*l]);}
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      let m=1e9,l=0;for(let e=0;e<n;e++){const p=C[e],q=C[(e+1)%n],X=q[0]-p[0],Y=q[1]-p[1],L=hypot(X,Y),d=(X*(j-p[1])-Y*(i-p[0]))/L;if(d<m){m=d;l=(-Y*.5+X*.86)/-L;}}
      if(m<0)continue;put(f,x+i,y+j,T[m>r*.42?2:m<1&&l<-.2?0:l>.35?3:l>-.35?2:1],k);
    }
  };
  // thrown up at `vy` from `h` above the floor: how far along it is after `g` frames and how high; it bounces with what is left
  const toss=(vx,vy,h,G,b,g)=>{
    let x=0;for(let i=0;i<4;i++){const v=sqrt(vy*vy+2*G*h),T=(vy+v)/G;if(g<T)return [x+vx*g,h+vy*g-G*g*g/2,i];x+=vx*T;g-=T;vy=v*b;h=0;vx*=.55;if(vy<.35)break;}
    return [x,0,9];
  };
  // the face that a blade cuts through the air: `at(u)` gives its two ends; every cell learns when it was cut and how far along the blade
  const sweep=(at,a,b,ink)=>{
    let L=0,p=at(a);for(let i=1;i<=24;i++){const q=at(mix(a,b,i/24));L+=max(hypot(q[2]-p[2],q[3]-p[3]),hypot(q[0]-p[0],q[1]-p[1]));p=q;}
    const U=new Float32Array(W*H),V=new Float32Array(W*H),N=max(1,ceil(L/.6));let x0=W,x1=0,y0=H,y1=0;
    for(let i=0;i<=N;i++){const u=mix(a,b,i/N),[x,y,X,Y]=at(u),l=hypot(X-x,Y-y);for(let d=0;d<=l;d+=.6){const e=d/l,c=floor(mix(x,X,e)),r=floor(mix(y,Y,e));if(c<2||r<2||c>W-3||r>H-3)continue;const o=r*W+c;U[o]=u+2;V[o]=e;x0=min(x0,c);x1=max(x1,c);y0=min(y0,r);y1=max(y1,r);}}
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const o=y*W+x;if(U[o])ink(x,y,U[o]-2,V[o]);}
  };
  // a turning star of light: four long rays that taper, four short ones
  const glint=(f,x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(f,x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
  };
  const FL=FX,FY=OY-1;

  // ---- dust under the feet at every stroke, and the bank that rolls away from the last
  const thin=[],bank=[],puff=(L,x,y,r,p,a,tag)=>{const u=a/p.life;if(a>=0&&u<1)L.push([x,min(OY-r*.3,y),r*(.6+.8*sqrt(u)),max(0,u*1.12-.1),p.u+a*.5,p.v2,tag]);};
  for(const p of P.scuff){const a=g-p.at;puff(thin,OX+p.x+p.s*p.v*slow(a,.18),OY-3-p.up*a,p.r,p,a,1);}
  const h=g-FLOOR;
  if(h>0){for(const p of P.roll){const a=h-p.at;puff(bank,FL+p.s*(p.x+p.v*slow(a,.085)),OY-5-p.up*a,p.r,p,a,0);}for(const p of P.plume){const a=h-p.at;puff(bank,FL+p.x+p.v*a,OY-8-p.up*slow(a,.06),p.r,p,a,0);}}
  const warm=h>0?exp(-h/7):0,dust=(x,y,l,m)=>{if(y>OY+1)return;const near=warm*clamp(1-hypot(x-FL,(y-OY)*1.4)/84),c=near>.34&&l<.62?EMBER[near>.6?4:3]:DUST[l>.76?3:l>.5?2:l>.16?1:0];put(back,x,y,c,m);};
  if(thin.length)smoke(thin,dust);
  if(bank.length)smoke(bank,dust);

  // ---- one: the whip of the blade. It is thin, it is over in two frames, its wind goes on to the target
  if(t<11){
    const u1=[.52,.88,1][t]??1,tail=t<2?0:smooth(1,10,t)*.98;
    sweep(whip,max(0,tail-.02),u1,(x,y,u,v)=>{
      const w=(u-tail)/max(.05,u1-tail),inner=1-.8*pow(sin(PI*min(1,.06+w*.9)),.8)*(1-smooth(1,10,t)*.6),hair=grain(v*170,u*18+40),e=(v-inner)/(1-inner);
      if(e<0||hair<(1-w)*.85-.14+t*.035)return;
      put(front,x,y,STEEL[clamp(round(e>.82?6.4:2+e*2.7+(hair-.5)*2.4)-floor(t*.45+(1-w)*1.8),0,6)],min(1,.3+w*1.5));
    });
    if(t<3){const [,,x,y]=whip(u1);shine(x,y,52,.6);shine(x-20,y-10,44,.4);}
  }
  for(const p of P.chips){const a=g-p.at;if(a<=0||a>=p.life)continue;const u=a/p.life,s=slow(a,.12),x=p.x+p.vx*s,y=min(OY-2,p.y+p.vy*s+.09*a*a);put(front,x,y,STEEL[u<.35?6:u<.7?4:3]);if(u<.6)put(front,x-sign(p.vx),y,STEEL[3]);}
  // the edge of each stroke runs on through the air: one frame on its way, and at the target on the very frame of the hit
  for(const [i,[at,y,x0,ink]] of WAVES.entries()){
    const k=t-at;if(k<-1||k>4)continue;
    const X=k<0?mix(x0,EDGE,.56):EDGE-k*2,u=max(0,k)/5,tall=k<0?17:21+k*2.5;
    for(let j=-tall;j<=tall;j+=.5){const v=j/tall,w=3.4*(1-v*v)*(1-u);if(u>0&&grain(j*4+i*50,k*9)<u*1.1)continue;for(let d=0;d<max(1,w);d+=.7)put(front,X-v*v*(12-k*2)-d,OY+y+j,ink[d<1?(u<.3?5:4):d<2?3:2],(1-abs(v)**3)*(1-u*.8));}
    for(const p of P.gust)if(p.hit===i){const x1=X-p.late-4,x=max(x0-12,x1-p.long*(1-u*.7)+k*3);for(let q=x;q<x1;q++){const v=(q-x)/(x1-x);put(front,q,OY+y+p.y,ink[v>.7?4:v>.35?3:2],v*(1-u)*.9);}}
    // where it touches: a small mark, no larger than a hand
    if(k>=0&&k<4){const L=[8,11,8,5][k],s=[0,0,3,3][k];for(let r=0;r<6;r++){const b=r/6*TAU+.3+i*.5,l=L*(r&1?.6:1);for(let d=s;d<l;d+=.6)put(front,EDGE+9+cos(b)*d,OY+y+sin(b)*d,ink[d<l*.4?5:d<l*.75?3:2],1-k*.15);}if(k<2)for(let j=-2;j<=2;j++)for(let q=-2;q<=2;q++)if(abs(j)+abs(q)<3)put(front,EDGE+9+q,OY+y+j,ink[abs(j)+abs(q)<2?6:4]);}
  }

  // ---- two: a cut down and a cut up. Each is a lens of light; when the cross is closed both go white, and part into threads
  const z=g-CLOSE;
  for(const [arc,at,fat] of CUTS){
    const a=g-at;if(a<=0||a>17)continue;
    const s1=1-2**(-9*min(1,a/1.9)),u=clamp((a-3.8)/12),hot=z>0&&z<2.2,age=max(0,a-2),part=smooth(.05,1,u);
    for(let s=.004;s<s1;s+=.0046){
      const v=s/s1,w=fat*pow(sin(PI*pow(v,.86)),.75)*(1-u*.35);if(w<.5)continue;
      for(let d=-1;d<=w+.5;d+=.6){
        const q=d/w,hair=grain(q*46+at*9,s*26+3),lane=min(2,floor(clamp(q)*3)),ends=abs(v-.5)*2;
        if(u>0&&hair<u*1.1+(ends-.45)*u*.9)continue;
        const [x,y]=arc(s,d+(lane-1)*part*15);if(y>OY-1)continue;
        const c=hot?(q<0||q>1?3:q>.84?4:q>.5&&hair>.58?5:6):q<0||q>.97?2:clamp(round((q<.2?6:5-q*2.6+(hair-.5)*1.6)-age*.24-ends*.8),1,6);
        put(front,x,y,ROSE[c],q<0||q>1?.8:1);
      }
    }
    if(a<5)for(let s=.15;s<s1;s+=.18){const [x,y]=arc(s,6);shine(x,y,40,.34*(1-a/6));}
  }
  if(z>0&&z<13){
    if(z<6){const L=z<1?62:58*(1-z/6)**1.2;glint(front,XX,XY,L,.05,ROSE[6],ROSE[5]);if(z<2.4)for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){const d=abs(i)+abs(j);if(d<(z<1?11:8))put(front,XX+i,XY+j,ROSE[d<(z<1?8:5)?6:5]);}shine(XX,XY,92,.7*(1-z/6.5));}
    for(const p of P.slivers){const u=z/7;if(u>=1)continue;const r=p.r+p.v*slow(z,.09),half=p.half*(1-u*.5)*18/r**.5/4;for(let b=-half;b<=half;b+=.6/r){const e=2.6*(1-(b/half)**2)*(1-u);for(let d=0;d<e;d+=.7)put(front,XX+cos(p.a+b)*(r-d),XY+sin(p.a+b)*(r-d),ROSE[u<.4?6:u<.7?5:4]);}}
    for(const p of P.sparks){const a=z-p.at;if(a<=0||a>=p.life)continue;const at=s=>[XX+p.vx*s,min(OY-1,XY-p.vy*s+.15*s*s)],[x,y]=at(slow(a,.11)),[X,Y]=at(slow(max(0,a-1.4),.11)),u=a/p.life;trail(front,x,y,X,Y,1,v=>u<.35?ROSE[v<.5?6:5]:EMBER[clamp(round(6-u*3-v*2),2,6)],u<.4?2:1);}
  }

  // ---- three: heat runs together on the raised blade
  const r=g-C;
  if(r>-1&&h<=0){
    const [bx,by,ex,ey]=heave(0),k=clamp(r/5),mx=mix(bx,ex,.78),my=mix(by,ey,.78),up=g<OVER+.6;
    for(const p of P.draw){const a=r-p.at;if(a<=0||a>=p.life||!up)continue;const u=a/p.life,d=p.d*(1-u*u),D=p.d*(1-max(0,u-.2)**2),w=p.a+u*.7;trail(front,mx+cos(w)*d,my+sin(w)*d,mx+cos(w-.16)*D,my+sin(w-.16)*D,.95,v=>EMBER[clamp(round(4+u*2.4-v*2.4),2,6)]);}
    if(up){for(let i=0;i<=40;i++){const v=i/40,x=mix(bx,ex,v),y=mix(by,ey,v),q=grain(i*3,t*21);if(v<k*1.25){put(front,x,y,EMBER[q>.55?7:6]);put(front,x+(q>.4),y-1-q*4*k,EMBER[q>.6?5:4],.9);}}
      glint(front,ex-1,ey,6+18*k*(1+.14*sin(t*2.4)),.35+t*.05,EMBER[7],EMBER[5]);shine(mx,my,30+40*k,.36+.3*k);}
  }
  // the arc: slow over the top, then all at once. Fire is torn off its back and stays behind
  const w0=g-OVER;
  if(w0>0&&h<13){
    const K=k=>clamp(k/(FLOOR-OVER))**2,u1=h>-.35?1:K(w0),fall=max(0,h),tail=smooth(1.2,9.5,fall)*.97,when=u=>OVER+(FLOOR-OVER)*sqrt(u);
    if(u1>.015)sweep(heave,max(0,tail-.02),u1,(x,y,u,v)=>{
      const w=(u-tail)/max(.04,u1-tail),age=g-when(u),inner=1-.98*pow(sin(PI*min(1,.1+w*.86)),.55)*(1-smooth(1,9.5,fall)*.5),hair=grain(v*92-age*2.4,u*30+70),e=(v-inner)/(1-inner);
      if(e<0||hair<(1-w)*.75-.1+fall*.05)return;
      put(front,x,y,EMBER[clamp(round((e>.86?7.4:3.4+e*2.7)+(hair-.5)*2.6-age*.42-(1-w)*1.2),1,7)],min(1,.4+w*1.6));
    });
    for(const p of P.lick){
      if(p.u>u1)continue;const a=g-when(p.u),u=a/p.life;if(u<=0||u>=1)continue;
      const [x,y,X,Y]=heave(p.u),L=hypot(X-x,Y-y),nx=(X-x)/L,ny=(Y-y)/L,px=mix(x,X,.97),py=mix(y,Y,.97)-u*8,long=p.long*sin(PI*min(1,u*1.2+.15));
      for(let i=0;i<=long;i++){const v=i/long,wd=p.w*(1-v)**.8*(1-u*.4),sx=px+nx*i*.45+ny*i*.8*p.back+sin(v*4+p.ph-a)*3*v,sy=py+ny*i*.45-nx*i*.8*p.back-i*.35;for(let d=-wd;d<=wd;d++)put(front,sx+d,sy,EMBER[clamp(round(6.2-abs(d)/max(1,wd)*1.5-v*2.4-u*2.6),2,6)]);}
    }
    if(h<3)for(let i=0;i<4;i++){const u=max(0,u1-i*.13),[,,x,y]=heave(u);shine(x,y,60-i*8,(.6-i*.12)*(h>0?1-h/3:1));}
  }

  // ---- the floor: it splits white hot, one crack goes on to the target, and all of it cools to a dark seam
  if(h>0){
    const fade=1-smooth(34,46,h),hot=h/36;
    for(const [ci,c] of P.cracks.entries()){
      const run=ci?14:134,reach=min(c.long,h*run),line=(x0,y0,x1,y1,d0,d1,thin)=>{const L=max(1,ceil(max(abs(x1-x0),abs(y1-y0))));for(let i=0;i<=L;i++){const d=mix(d0,d1,i/L);if(d>reach)return;const e=clamp(1.18-(h-d/run)/26-d/c.long*.34-thin*.2),x=FL+mix(x0,x1,i/L),y=OY+1+mix(y0,y1,i/L),wide=(1-d/c.long)*2.4*(1-hot*.5)+(thin?0:.6);
        for(let k=0;k<wide;k++)put(back,x,y+k,e>.12?EMBER[clamp(round(e*7.4-k*.8),1,7)]:STONE[0],fade);put(back,x,y-1,STONE[3],fade*.8);if(e>.3&&(i&7)===0)shine(x,y,18,.34*e*fade);}};
      for(let i=1;i<c.p.length;i++){const [a,b]=c.p[i-1],[x,y]=c.p[i];line(a,b,x,y,abs(a),abs(x),0);}
      for(const f of c.forks)line(f.a,f.b,f.a+f.x,f.b+f.y,f.at,f.at+hypot(f.x,f.y),1);
    }
    // a second, smaller burst: the crack is under the target on the frame of the hit
    const e=h-.7;if(e>0&&e<15)for(let i=0;i<13;i++){const p=P.fan[i],b=P.grit[i],[x,y]=toss(p.vx*.22,abs(p.vy)*.42+1,0,.8,.3,e);if(e<8)trail(front,TX-9+x,OY-y-2,TX-9+x*.7,OY-y*.6-1,1,v=>EMBER[clamp(round(6.4-e*.4-v*2),2,6)]);else put(front,TX+x+b.vx,OY-y-1,STONE[3]);}
    if(e>0&&e<9){shine(TX-6,OY-8,34,.42*(1-e/9));if(e<4)for(const [b,l] of [[-2.9,20],[-2.3,15],[-1.7,24],[-1.1,14],[-.3,17]])for(let d=e*2;d<l*(1+e*.14);d+=.6){const w=1.7*(1-d/l/1.6);for(let q=-w;q<=w;q+=.7)put(front,TX-9+cos(b)*d-sin(b)*q,OY-2+sin(b)*d+cos(b)*q,EMBER[d<l*.35?6:d<l*.7?5:3]);}}
    // white where it struck: a flat star along the floor
    if(h<4){const k=[1,1.25,1.15,.9][floor(h)],th=[1,.8,.5,.26][floor(h)];
      for(const [grow,sh,c] of [[2,1,3],[.6,.84,5],[-.8,.6,7]])for(const [a,l,w] of [[-3.1,56,6],[-2.62,30,5],[-2.1,26,5],[-1.6,44,6],[-1.08,28,5],[-.5,34,5],[-.04,62,6]]){const L=l*k*sh,b=L*.25,X=cos(a),Y=sin(a),q=w*th+grow;if(q>.5)poly(front,[[FL,FY],[FL+X*b-Y*q,FY+Y*b+X*q],[FL+X*L,FY+Y*L],[FL+X*b+Y*q,FY+Y*b-X*q]],(x,y)=>y<=OY+3?EMBER[h<2?c:max(2,c-1)]:0);}
    }
    shine(FL,OY-10,104,h<1?.72:.62*exp(-h/7));shine(FL+6,OY-2,70,.44*exp(-h/12),1.6);
    for(const p of P.fan){const a=h-p.at;if(a<=0||a>=p.life)continue;const at=s=>[FL+p.vx*s,min(OY-1,FY-p.vy*s+.42*s*s)],[x,y]=at(slow(a,.07)),[X,Y]=at(slow(max(0,a-1.4),.07)),u=a/p.life;trail(front,x,y,X,Y,1,v=>EMBER[clamp(round(7-u*3.4-v*2),2,7)],u<.35?2:1);}
    for(const p of P.grit){if(h>=p.life)continue;const [x,y]=toss(p.vx,p.vy,0,.72,.3,h),k=min(1,(p.life-h)/6),q=h<5&&y>2;put(front,FL+x,OY-1-y,q?EMBER[5]:STONE[p.c],k);if(p.c>2)put(front,FL+x+1,OY-1-y,STONE[p.c-1],k);}
    for(const p of P.stones){if(h>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,0,.78,.3,h),k=min(1,(p.life-h)/7);rock(front,FL+x,OY-y-p.r*.7,p.r,p.ph+p.turn*(b>2?20:h),p.s,STONE,k);}
    for(const p of P.embers){const a=h-p.at;if(a<=0||a>=p.life)continue;const u=a/p.life,x=FL+p.x+p.vx*slow(a,.05)+sin(a*.24+p.ph)*4,y=OY-3-p.up*slow(a,.03);if(sin(a*.9+p.ph)>-.5){put(front,x,y,EMBER[u<.35?6:u<.7?4:3]);if(u<.45)put(front,x,y+1,EMBER[3]);}}
  }
  // the light is blue for the first stroke, rose for the cross, ember for the last
  const LAMPS=g<13?[8,84,190]:g<C-2?[190,12,70]:[255,112,4];
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMPS[0]*v)|round(LAMPS[1]*v)<<8|round(LAMPS[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
