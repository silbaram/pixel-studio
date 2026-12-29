// A second drawing of spawn/coin-drop, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a pop of light, a poof of violet smoke, seven gold coins thrown up out of it, how high, how
// far and how fast each one flies until it first strikes the floor (the dice of the original, number for number), the
// tink of light and the dust at each strike, the glints on the coins that lie still, and the moments at which they
// wink out one after another. 90 frames, once.
// New: the coins are solid discs with a star struck into them and a milled edge, and they tumble in the round. From
// the first strike on each has a temper of its own: one slaps down, one bounces on and on, two land on their edge and
// roll away before they topple, one spins like a top, all of them ring down in ever quicker circles. At the end a coin
// hops up, turns its edge to us and is gone in a flash. The smoke is made of curls that unroll, tear and drift apart.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=320,H=176,OX=160,OY=156,T=90,R=7.4,HALF=1.7,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,exp,imul,atan2,PI}=Math,TAU=PI*2;
const GOLD=ramp('#2a1606 #43240a #5c3208 #7b460a #9a5a0c #b77310 #d48c14 #e59f1f #f5b82a #facc48 #ffe066 #ffeb95 #fff6c4 #fffbe2 #ffffff'),SMOKE=ramp('#3a3450 #4f4a68 #6c6688 #8a84a4 #a8a2c0 #c2bdd6 #dcd8ea #f1eff8');
const pick=v=>GOLD[clamp(round(v),0,14)];
// The generator of the original: with it the coins start as they did there.
const rolls=seed=>{let s=seed>>>0||1;return (a=0,b=1)=>{s=(s+0x6d2b79f5)>>>0;let t=imul(s^s>>>15,s|1);t^=t+imul(t^t>>>7,t|61);return a+(b-a)*(((t^t>>>14)>>>0)/4294967296);};};

// 3x3 matrices by rows: the columns are the coin's right, its up and its axis, in the world (y up, z to us).
const mul=(a,b)=>[0,3,6].flatMap(r=>[0,1,2].map(c=>a[r]*b[c]+a[r+1]*b[c+3]+a[r+2]*b[c+6]));
const about=(x,y,z,w)=>{const l=hypot(x,y,z),a=x/l,b=y/l,c=z/l,p=cos(w),q=sin(w),k=1-p;return [a*a*k+p,a*b*k-c*q,a*c*k+b*q,b*a*k+c*q,b*b*k+p,b*c*k-a*q,c*a*k-b*q,c*b*k+a*q,c*c*k+p];};
// How a coin stands: `lean` from lying flat to upright, `way` where its axis points, `roll` round its axis.
const stand=(lean,way,roll)=>{
  const s=sin(lean),c=cos(lean),p=cos(way),q=sin(way),a=[s*p,c,s*q],e=[-q,0,p],g=[a[1]*e[2]-a[2]*e[1],a[2]*e[0]-a[0]*e[2],a[0]*e[1]-a[1]*e[0]],k=cos(roll),l=sin(roll),u=e.map((v,i)=>v*k+g[i]*l),v=g.map((w,i)=>w*k-e[i]*l);
  return [u[0],v[0],a[0],u[1],v[1],a[1],u[2],v[2],a[2]];
};
const middle=lean=>R*sin(lean)+HALF*cos(lean);
// Heights are those of the original; only what touches the floor is foreshortened.
const rise=y=>y-min(y,R)*(1-CP);

// The tempers. `keep`: what a bounce leaves of the speed, one number for each bounce. Then `lean` at the last strike,
// how long the coin stays up, how long it takes to fall, how fast it circles first and last, how far it rolls.
const TEMPER=[
  {keep:[.4,.36],lean:1.5,up:15,fall:13,turn:[.02,.95],roll:30},
  {keep:[.27],lean:.62,up:0,fall:13,turn:[.7,1.1],roll:3},
  {keep:[.43],lean:1.46,up:15,fall:15,turn:[.62,1.15],roll:2},
  {keep:[.58,.52,.45],lean:.5,up:0,fall:9,turn:[.8,1.1],roll:2},
  {keep:[.46,.42],lean:1.05,up:0,fall:16,turn:[.45,1.1],roll:7},
  {keep:[.36,.4],lean:1.5,up:12,fall:14,turn:[-.02,-.95],roll:24},
  {keep:[.5,.38],lean:.8,up:0,fall:13,turn:[-.6,-1.1],roll:5}
];
const G=820*2/900;
const plan=keep(seed=>{
  const S=rolls(seed),own=dice(seed,2402),balls=[],coins=[];
  for(let i=0;i<10;i++){const a=i/10*TAU+S(-.25,.25),v=S(60,100)*2/30,life=S(.55,.85)*30,r=S(4,6)*2;balls.push({a,x:cos(a)*4,y:32-sin(a)*4,vx:cos(a)*v,vy:-sin(a)*v*.7+.67,life:life*1.45,r:r*1.12,turn:own()<.5?-1:1,p:own()*TAU,u:own()*256,v:own()*256,z:own.in(-3,3)});}
  const order=[0,1,2,3,4,5,6].map(k=>[own(),k]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);
  for(let i=0;i<7;i++){
    const a=-PI/2+(i/6-.5)*1.6+S(-.1,.1),v=S(230,300)*2/30,x0=S(-3,3)*2,ph=S(0,TAU),spin=S(9,15)/30*(S()<.5?-1:1),out=(2.15+i*.07+S(0,.1))*30,glint=S(1.2,1.9)*30,born=S(.04,.12)*30;
    const q=TEMPER[order[i]],deep=[-2,3,0,-3,2,-1,4][i],flights=[];let t=ceil(born),x=x0,y=32,vx=cos(a)*v*.4,vy=-sin(a)*v-G/2;
    for(let k=0;k<=q.keep.length;k++){
      const last=k===q.keep.length,ground=last?middle(q.lean):R*.8,go=(vy+sqrt(max(0,vy*vy+2*G*(y-ground))))/G;
      flights.push({t,x,y,vx,vy,end:t+go,ground});
      t+=go;x+=vx*go;y=ground;const hit=G*go-vy;vy=hit*(q.keep[k]??0);vx*=.7*(abs(x)>96&&x*vx>0?clamp((128-abs(x))/32,.08,1):1);
    }
    // Backwards from how it lands: before each strike it turned about an axis of its own.
    const side=vx<0?-1:1,way=q.lean>1.4&&q.roll>9?PI/2+.12*side:own()*TAU;let m=stand(q.lean,way,ph);
    for(let k=flights.length-1;k>=0;k--){const w=own()*PI,z=own.in(-.5,.5);flights[k].m=m;flights[k].axis=[cos(w),sin(w),z];flights[k].spin=spin*(k?1.15:1)*(k&1?-1:1);m=mul(about(...flights[k].axis,-flights[k].spin*(flights[k].end-flights[k].t)),m);}
    const roll=q.roll*side;
    coins.push({q,deep,flights,rest:t,x,way,ph,side,roll,out,glint,born:ceil(born),done:t+q.up+q.fall,u:own()*200,motes:Array.from({length:6},()=>({a:own.in(-PI,0),v:own.in(1.7,3.8),life:own.in(8,14),big:own()<.4}))});
  }
  // They come to lie side by side: whoever would end on top of another rolls a little less or further.
  for(let n=0;n<24;n++){const row=[...coins].sort((a,b)=>a.x+a.roll-b.x-b.roll);for(let i=1;i<7;i++){const a=row[i-1],b=row[i],gap=18.5-(b.x+b.roll-a.x-a.roll);if(gap>0){a.roll-=gap*.5;b.roll+=gap*.5;}}for(const c of coins)c.roll=clamp(c.x+c.roll,-128,128)-c.x;}
  return {balls,coins,u:own()*200,sparks:Array.from({length:11},()=>{const a=own()*TAU,v=own.in(3.4,8);return {vx:cos(a)*v,vy:-sin(a)*v+1.3,life:own.in(9,18),big:own()<.4};})};
});

// Where a coin is at `t`, and how it is turned.
function where(c,t){
  if(t<c.rest){
    let f=c.flights[0];for(const g of c.flights)if(t>=g.t)f=g;const s=t-f.t;
    return {x:f.x+f.vx*s,y:f.y+f.vy*s-.5*G*s*s,m:mul(about(...f.axis,f.spin*(t-f.end)),f.m),still:false};
  }
  const {q}=c,s=min(t-c.rest,q.up+q.fall),fall=clamp((s-q.up)/q.fall),lean=q.lean*(1-.06*min(1,s/max(1,q.up)))*(1-fall)**.72;
  const slow=q.turn[0]*min(s,q.up),quick=fall*q.fall,way=c.way+c.side*(slow+q.turn[0]*quick+(q.turn[1]-q.turn[0])*quick*fall*.5)+(q.roll>9?c.side*.5*smooth(0,1,s/(q.up+1)):0);
  const far=c.roll*(1-(1-s/(q.up+q.fall))**2.1),stop=c.out-5;
  let y=middle(lean),m=stand(lean,way,c.ph-far/R*(q.lean>1.4?1:.3)),lit=0;
  // its last hop, on to its edge
  if(t>stop){const k=clamp((t-stop)/5);y+=11*sin(k*PI*.62);m=mul(about(0,1,0,k*2.2),mul(about(1,0,.2,1.5*smooth(0,.8,k)),m));lit=k*k;}
  return {x:c.x+far,y,m,still:t>=c.done&&t<=stop,lit};
}

const LX=-.552,LY=.452,LZ=.702,HL=hypot(LX,LY,LZ+1),HX=LX/HL,HY=LY/HL,HZ=(LZ+1)/HL,PITCH=.44,CP=cos(PITCH),SP=sin(PITCH);
const FAR=5.1,NEAR=2.2,FIFTH=TAU/5,NX=NEAR*cos(FIFTH/2),NY=NEAR*sin(FIFTH/2),SIDE=hypot(FAR-NX,NY),SX=NY/SIDE,SY=(FAR-NX)/SIDE;
function coin(f,cx,cy,w,lit){
  // the camera looks down a little
  const ux=w[0],vx=w[1],ax=w[2],uy=w[3]*CP-w[6]*SP,vy=w[4]*CP-w[7]*SP,ay=w[5]*CP-w[8]*SP,uz=w[3]*SP+w[6]*CP,vz=w[4]*SP+w[7]*CP,az=w[5]*SP+w[8]*CP,S=11,N=2*S+1,step=new Float32Array(N*N).fill(-1),side=az<0?-1:1;
  const X=floor(cx),Y=floor(cy),light=(a,b,c)=>{const x=a*ux+b*vx+c*ax,y=a*uy+b*vy+c*ay,z=a*uz+b*vz+c*az,l=hypot(x,y,z);return [(x*LX+y*LY+z*LZ)/l,max(0,(x*HX+y*HY+z*HZ)/l)];};
  const lam=light(0,0,side)[0];let shine=0;
  for(let j=-S;j<=S;j++)for(let i=-S;i<=S;i++){
    const x=X+i+.5-cx,y=cy-Y-j-.5;let c=-1;
    const z=abs(az)<1e-4?1e9:(side*HALF-ax*x-ay*y)/az,u=x*ux+y*uy+z*uz,v=x*vx+y*vy+z*vz,r=hypot(u,v);
    if(r<=R&&abs(az)>.05){
      let a=atan2(u*side,v);const arm=round(a/FIFTH);a-=arm*FIFTH;const p=r*cos(a),q=r*sin(a),deep=(FAR-p)*SX-abs(q)*SY;let n=[0,0],lift;
      if(r>R-1.9){n=[u/r*(r>R-.95?.75:-.35),v/r*(r>R-.95?.75:-.35)];lift=1.7;}
      else if(deep>0){const k=cos(arm*FIFTH),l=sin(arm*FIFTH),b=q<0?-SY:SY;n=[(b*k+SX*l)*side*.6,(SX*k-b*l)*.6];lift=2.7;}
      else lift=-1.7;
      const [d,h]=light(n[0],n[1],side),[,g]=light(u/R*.22,v/R*.22,side),sp=g**60;shine=max(shine,sp);
      c=4+5.6*max(0,lam)+7.5*(d-lam)+lift+4.6*sp+(deep>0?1.4*h**10:0);
    }else{
      const A=1-az*az;if(A<1e-4)continue;const e=ax*x+ay*y,B=-az*e,C=x*x+y*y-e*e-R*R,D=B*B-A*C;if(D<0)continue;
      const Z=(-B+sqrt(D))/A,h=e+az*Z;if(abs(h)>HALF)continue;
      const p=(x*ux+y*uy+Z*uz)/R,q=(x*vx+y*vy+Z*vz)/R,ring=atan2(q,p)*22/TAU,[d,k]=light(p,q,0);
      c=3.4+6*max(0,d)+3.4*k**12+(ring-floor(ring)<.5?-.9:.4);
    }
    step[(j+S)*N+i+S]=clamp(mix(c,12.4+(c-7)*.3,lit),2,14);
  }
  const at=(i,j)=>i>=0&&j>=0&&i<N&&j<N&&step[j*N+i]>=0;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i;if(step[o]>=0)dot(f,X+i-S,Y+j-S,pick(step[o]));else if(at(i-1,j)||at(i+1,j)||at(i,j-1)||at(i,j+1))dot(f,X+i-S,Y+j-S,GOLD[1]);}
  return shine;
}

// The smoke: balls that stand out towards us, each with a curl in it that winds on as it drifts.
function smoke(f,balls,t){
  const near=new Float32Array(W*H).fill(-99),old=new Float32Array(W*H),warm=1-smooth(1,8,t);let x0=W,x1=0,y0=H,y1=0;
  for(const b of balls){
    const k=t/b.life;if(k>=1||t<=0)continue;
    const go=(1-exp(-t*.233))/.233,x=OX+b.x+b.vx*go*1.12+cos(b.a)*9*k*k,y=OY-b.y-b.vy*go-9*k*k-3*k,r=b.r*(.55+.6*(1-(1-clamp(t/6))**3)+.34*k),torn=smooth(.3,1,k),wind=b.p+b.turn*(1.2+t*.13);
    for(let j=max(2,floor(y-r*1.2));j<=min(H-3,y+r*1.2);j++)for(let i=max(2,floor(x-r*1.2));i<=min(W-3,x+r*1.2);i++){
      const a=(i+.5-x)/r,c=(j+.5-y)/r,d=hypot(a,c);if(d>1.2)continue;
      // the grain is wound up with the curl
      const w=b.turn*(1.5+1.6*k)*exp(-d*d*1.6),p=a*cos(w)-c*sin(w),q=a*sin(w)+c*cos(w),n=grain(p*22+b.u,q*22+b.v),e=1-d*d+(n-.5)*(.5+.5*k);if(e<=0)continue;
      const fine=grain(p*46+b.v,q*30+b.u);if(torn>0&&e*.75+(fine-.5)*1.25<torn*1.6-.2)continue;
      const curl=cos(atan2(c,a)*b.turn+d*6.2-wind)*d*(1.15-min(1.15,d)),h=b.z+r*(sqrt(e)*.95+.42*curl)+(n-.5)*3,o=j*W+i;
      if(h>near[o]){near[o]=h;old[o]=k;x0=min(x0,i);x1=max(x1,i);y0=min(y0,j);y1=max(y1,j);}
    }
  }
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const o=y*W+x,h=near[o];if(h<-90)continue;
    const l=near[o-1]<-90?h-3:near[o-1],r=near[o+1]<-90?h-3:near[o+1],u=near[o-W]<-90?h-3:near[o-W],d=near[o+W]<-90?h-3:near[o+W],gx=clamp((l-r)*.5,-2.2,2.2),gy=clamp((d-u)*.5,-2.2,2.2),n=hypot(gx,gy,1.15),lit=(-gx*.55+gy*.62+1.15*.5)/n;
    const c=clamp(round(2.6+3.9*lit-(y-(OY-32))*.022-.5*old[o]),0,7),a=old[o]<.55?1:old[o]<.75?.86:.68;
    over(f.color,o,SMOKE[c],a);
    // the pop still shines through it for a moment
    if(warm>.05){const g=(1-hypot(x-OX,y-OY+32)/40)*warm;if(g>.12)over(f.color,o,GOLD[g>.55?12:g>.35?10:7],min(.8,g));}
  }
}

function glint(f,x,y,n,tip=8){
  x=floor(x);y=floor(y);if(n<1)return;
  for(let d=n;d>0;d--)for(const [i,j] of [[d,0],[-d,0],[0,d],[0,-d]])dot(f,x+i,y+j,GOLD[d>n*.6?tip:d>1?10:12]);
  if(n>6)for(let d=1;d<n*.45;d++)for(const e of [-1,1])for(const [i,j] of [[d,e],[-d,e],[e,d],[e,-d]])dot(f,x+i,y+j,GOLD[d>1?9:12]);
  if(n>3)for(const [i,j] of [[1,1],[-1,1],[1,-1],[-1,-1]])dot(f,x+i,y+j,GOLD[n>4?10:8]);
  dot(f,x,y,GOLD[14]);
}
// Light without blue: it tints a pale ground and does not bleach it.
function gleam(f,x,y,rx,ry,[a,b],k,air,solid){
  if(k<=0)return;
  for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i,q=(1-d*d)**2.4*k*mix(air,solid,(f.color[o]>>>24)/255)*min(1,min(i,W-1-i,j,H-1-j)/10),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|(l&0xff0000);
  }
}
// A lick of dust from under a coin that strikes: it runs along the floor and curls up.
function dust(f,x,y,t,s,k,u){
  const life=11;if(t<0||t>=life)return;const q=t/life,X=x+s*(4+15*(1-(1-q)**2.4))*k,Y=y-1-5*q*q*k,r=(2.2+4.4*sqrt(q))*k;
  for(let j=-7;j<=5;j++)for(let i=-8;i<=8;i++){const a=i/r,b=j/r*1.35,d=hypot(a,b),n=grain(i*9+u+t*4*s,j*9+u);if(d<1&&1-d*d+(n-.5)*.8>q*1.2&&X+i>5&&X+i<W-6)dot(f,X+i,Y+j,SMOKE[b<-.25?5:b<.35?4:2],.85-.4*q);}
}

export function render(n,seed=23){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);if(t<0||t>=T)return f;
  const S=plan(seed),pop=1-smooth(0,11,t),list=S.coins.filter(c=>t>=c.born&&t<c.out).map(c=>({c,...where(c,t)})).sort((a,b)=>a.c.deep-b.c.deep);
  // The floor: the pop lights it; under every coin lies its shadow, the wider the nearer it is.
  if(pop>0)for(let j=-7;j<=8;j++)for(let i=-60;i<=60;i++){const d=hypot(i/58,(j+.5)/7.5),g=grain((i+OX)*4+S.u,j*17+S.u);if(d<1&&g>d*1.5-.5)dot(f,OX+i,OY+j,GOLD[d<.4?9:d<.7?7:5],(.5-.36*d)*pop);}
  for(const {c,x,y,m} of list){const k=1/(1+max(0,y-R)*.035),wide=(3.4+5*sqrt(max(0,1-m[2]*m[2])))*(.62+.38*k);for(let j=-2;j<=3;j++)for(let i=-10;i<=10;i++){const d=hypot((i+.5)/wide,j/2.4);if(d<1)dot(f,OX+x+i,OY+c.deep+j,GOLD[0],(d<.65?.7:.4)*k);}}
  gleam(f,OX,OY-32,88,80,[230,138],.62*pop,.6,.14);
  if(t<3){
    // The pop: a white heart in a jagged amber star.
    const big=[21,24,17][t];for(let j=-40;j<=40;j++)for(let i=-52;i<=52;i++){
      const a=atan2(j+.5,i+.5),d=hypot(i+.5,j+.5),ray=abs(cos(a*4+.4))**7*(.5+grain(a*20+S.u,9))*[15,12,5][t]+max(0,cos(a*2))**60*[30,16,4][t],e=d/(big+ray);
      if(e<1)dot(f,OX+i,OY-32+j,GOLD[e<.62?14:e<.74?12:e<.85?10:e<.94?8:5]);
    }
  }else smoke(f,S.balls,t-1.6);
  for(const p of S.sparks){
    const s=t-1;if(s<0||s>=p.life)continue;const k=1-s/p.life,go=drag(s,.09),x=OX+p.vx*go,y=OY-32-p.vy*go+.09*s*s;if(y>OY+6)continue;
    glint(f,x,y,round((p.big?3.4:2.2)*k),7);gleam(f,x+.5,y+.5,7,7,[200,120],.2*k,.5,.1);
  }
  for(const c of S.coins)c.flights.forEach((g,i)=>{const s=t-ceil(g.end),k=[1,.75,.55,.45][i];for(const side of [-1,1])dust(f,OX+(c.flights[i+1]?.x??c.x)+side*2,OY+c.deep+2,s,side,k,c.u+i*31+side*9);});
  for(const {c,x,y,m,still,lit} of list){
    const X=OX+x,Y=OY+c.deep-rise(y),shine=coin(f,X,Y,m,lit??0);
    gleam(f,X,Y,17,still?10:16,[170,102],.2+.3*shine,.5,.1);
    if(!still&&shine>.86&&!lit)glint(f,X-3,Y-3,round(4.5*(shine-.7)/.3));
    if(still){const g=(t-c.done+c.glint)%28.5/28.5;if(g<.2)glint(f,X-3,Y-2,round(5.4*sin(g/.2*PI)));}
  }
  // The tink at each strike.
  for(const c of S.coins)c.flights.forEach((g,i)=>{const s=t-ceil(g.end);if(s<0||s>4)return;const x=OX+(c.flights[i+1]?.x??c.x),y=OY+c.deep-1,k=(1-s/5)*(i?.7:1);glint(f,x+(c.side*3),y-3-s,round(6*k));gleam(f,x,y-3,22,14,[210,126],.4*k,.55,.12);});
  // Gone: a ring that lies on the floor, a star, and motes that rise and go out.
  for(const c of S.coins){
    const s=t-ceil(c.out);if(s<0)continue;const e=where(c,c.out),x=OX+e.x,y=OY+c.deep-rise(e.y);
    if(s<6){const q=s/6,r=5+15*(1-(1-q)**2);for(let i=0;i<72;i++){const a=i/72*TAU,b=grain(i*7+c.u,s*9);if(b>q*1.1){const u=x+cos(a)*r,v=OY+c.deep+sin(a)*r*.42;dot(f,u,v+1,GOLD[q<.5?5:4],.7);dot(f,u,v,GOLD[q<.35?9:q<.7?8:7]);}}}
    if(s<4){glint(f,x,y,[10,8,5,2][s]);gleam(f,x,y,30,24,[220,120],.36*(1-s/4),.55,.12);}
    for(const p of c.motes){
      const life=min(p.life,88-c.out);if(s>=life)continue;const k=1-s/life,go=drag(s,.13);
      const a=x+cos(p.a)*p.v*go,b=y+sin(p.a)*p.v*go-.02*s*s;if(p.big&&k>.35)glint(f,a,b,k>.7?2:1,7);else{dot(f,a,b,GOLD[k>.6?12:k>.3?9:7]);dot(f,a,b+1,GOLD[k>.6?8:5]);}
    }
  }
  return f;
}
function drag(s,k){return (1-exp(-s*k))/k;}
