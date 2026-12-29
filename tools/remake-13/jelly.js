// A second drawing of critters/jellyfish, twice as fine, from its own code: nothing is scaled up from the old frames.
// Its violet and teal, its size, the two beats of the bell in 96 frames, the rise and the sinking back are the
// original's. The bell is now a body in space, seen a little from above: a far wall, a glowing stomach and four looped
// organs, frilled arms that hang from it, and a near wall, each of them clear, one laid over the other. The squeeze runs
// from the crown to the margin, which comes after. Arms and tentacles are chains in real water: every link is dragged by
// the one above it, held back by the water, and turned by the ring of water that each beat throws down.
// Two warm-up rounds settle the chains. Carry their motion over the wrap for a quarter cycle.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=192,H=240,OX=96,OY=76,T=96,BEAT=48,TAU=Math.PI*2,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,PI}=Math;
const S=.2,K=.98,STEP=256/T,WIDE=32,TALL=36,SPAN=1.64;
const C=ramp('#140b2b #2a1650 #4b2386 #7a3cb8 #b066e0 #e09cf5 #ffd6ff #ffffff'),G=ramp('#0b3550 #1f7fa8 #4fd2e8 #b8fbff');
const VIOLET=[122,60,184],MAUVE=[176,102,224],ROSE=[255,214,255],SEA=[79,210,232];

const wrap=(v,m)=>((v%m)+m)%m,ease=k=>1-(1-k)**3,wave=k=>.5-.5*cos(PI*k);
// How hard the bell is squeezed in the course of a beat, below 0 when it opens past its rest; and how high that lifts it.
const squeeze=u=>{u=wrap(u,1);return u<.16?ease(u/.16):u<.22?1:u<.72?mix(1,-.14,wave((u-.22)/.5)):mix(-.14,0,wave((u-.72)/.28));};
const lift=u=>12*(u<.42?ease(clamp((u-.04)/.38)):1-wave((u-.42)/.58));
const body=n=>{const ph=n/T*TAU,u=wrap(n,BEAT)/BEAT;return {x:OX+4*sin(ph),y:OY-lift(u),u,ct:cos(.075*cos(ph)),st:sin(.075*cos(ph)),spin:.3*sin(ph),c:squeeze(u)};};
// Radius and height of the bell at `a`, 0 at the crown and 1 at the margin. The margin lags, and flares as it opens.
const ring=(B,a)=>{const c=squeeze(B.u-.075*a),w=a*SPAN,hem=smooth(.74,1,a);return [WIDE*(1-.3*c)*sin(w)**.86*(1-.12*max(0,c)*hem)+18*max(0,-c)*hem,TALL*(1+.24*squeeze(B.u-.02))*cos(w)];};
const put=(B,r,h,f)=>{const X=r*sin(f+B.spin),Z=r*cos(f+B.spin);return [B.x+X*B.ct+h*B.st,B.y-(h*B.ct-X*B.st)*K+Z*S,Z];};
// The ring of water a beat has thrown down: it rolls, in the middle downward and outside up, sinks, widens and tires.
const vortex=(b,n)=>{const age=wrap(n-b*BEAT-3,T),k=1-exp(-age/15);return {age,x:OX+4*sin((b*BEAT+3)/T*TAU),y:OY-2+38*k,a:15+13*k,power:30*smooth(0,5,age)*exp(-age/19)};};

const plan=keep(seed=>{
  const roll=dice(seed,1301),chains=[];
  const chain=o=>{const m=max(5,round(o.long/3.3));chains.push({...o,m,link:o.long/m,way:new Float32Array(T*(m+1)*2),p:roll()*TAU,u:roll()*256});};
  // Nine long tentacles round the margin, short fine ones between them, four arms.
  for(let i=0;i<9;i++)chain({kind:0,f:i%2?PI-Math.asin(clamp((i-4)/4*.86+roll.in(-.07,.07),-1,1)):Math.asin(clamp((i-4)/4*.92+roll.in(-.07,.07),-1,1)),long:roll.in(76,102),sink:roll.in(.028,.036)});
  for(let i=0;i<9;i++)chain({kind:1,f:(i+roll.in(-.3,.3))/9*TAU,long:roll.in(20,36),sink:roll.in(.034,.044)});
  for(let i=0;i<4;i++)chain({kind:2,f:[-1.25,2.5,-2.4,1.1][i]+roll.in(-.15,.15),long:roll.in(60,76),sink:roll.in(.04,.05)});
  for(const c of chains){
    const N=c.m+1,x=new Float32Array(N),y=new Float32Array(N),vx=new Float32Array(N),vy=new Float32Array(N),sub=3,felt=c.kind===1?.42:1;
    const root=n=>{const B=body(n);if(c.kind===2){const [r,h]=ring(B,1);return put(B,r*.2,h+B.c*2+10,c.f);}const [r,h]=ring(B,.985);return put(B,r*.97,h,c.f);};
    const [x0,y0]=root(0);for(let j=0;j<N;j++){x[j]=x0+(x0-OX)*.01*j;y[j]=y0+j*c.link*.95;}
    const overlap=T/4;
    for(let f=-2*T;f<T+overlap;f++){
      for(let q=0;q<sub;q++){
        const n=f-1+(q+1)/sub,ph=n/T*TAU,R=[vortex(0,n),vortex(1,n)];[x[0],y[0]]=root(n);
        for(let j=1;j<N;j++){
          // The water here: the rolling rings and a slow drift of its own.
          let wx=.13*sin(ph*2-j*.21+c.p)+.08*sin(ph*3+j*.33+c.p*2),wy=.05*sin(ph*2+j*.17+c.p);
          for(const v of R)for(const s of [-1,1]){const dx=x[j]-v.x-s*v.a,dy=y[j]-v.y,g=s*v.power/(dx*dx+dy*dy+70);wx+=g*dy*felt;wy-=g*dx*felt;}
          const light=1-.35*j/N,hold=.105;
          vx[j]+=((wx-vx[j])*hold)*3/sub;vy[j]+=((wy-vy[j])*hold+c.sink*light)*3/sub;
          x[j]+=vx[j]/sub;y[j]+=vy[j]/sub;
        }
        const ox=x.slice(),oy=y.slice();
        for(let it=0;it<7;it++)for(let j=1;j<N;j++){
          const dx=x[j]-x[j-1],dy=y[j]-y[j-1],d=hypot(dx,dy)||1e-3,most=c.link,least=c.link*.86,e=d>most?(d-most)/d:d<least?(d-least)/d:0,up=j===1?0:.42;
          x[j]-=dx*e*(1-up);y[j]-=dy*e*(1-up);x[j-1]+=dx*e*up;y[j-1]+=dy*e*up;
          if(j<N-1){const k=c.kind===2?.05:.022;x[j]+=((x[j-1]+x[j+1])/2-x[j])*k;y[j]+=((y[j-1]+y[j+1])/2-y[j])*k;}
        }
        for(let j=1;j<N;j++){vx[j]+=(x[j]-ox[j])*sub*.55;vy[j]+=(y[j]-oy[j])*sub*.55;}
      }
      if(f<0)continue;
      // A free end may still drift between rounds. Cross the seam on its actual
      // trajectory, then ease back to the stored chain without blending any pixels.
      const frame=f%T,carry=f<T?1:1-smooth(0,overlap-1,frame);
      for(let j=0;j<N;j++){
        const i=(frame*N+j)*2;
        c.way[i]=mix(c.way[i],x[j],carry);
        c.way[i+1]=mix(c.way[i+1],y[j],carry);
      }
    }
  }
  const bubbles=Array.from({length:8},(_,i)=>{const r=i%3===2?roll.in(3,4.6):roll.in(1.1,2.6),v=1.15+.36*r,y=roll.in(20,120);return {at:(i+roll())*T/8,x:roll.in(-62,62),y,r,v,life:min(92,(y+56)/v),p:roll()*TAU};});
  for(let b=0;b<2;b++)for(let i=0;i<4;i++){const r=roll.in(1.1,2.6),s=i%2?1:-1,v=.95+.36*r,y=roll.in(2,9);bubbles.push({at:b*BEAT+3+i*1.5,x:s*roll.in(25,33),y,r,v,life:min(roll.in(40,58),(y+54)/v),p:roll()*TAU,out:s*roll.in(6,14)});}
  const motes=Array.from({length:18},()=>({x:roll.in(-84,84),y:roll.in(-60,140),v:round(roll.in(1,3.4))*2,p:roll()*TAU,w:1+floor(roll()*2),sea:roll()<.5}));
  return {chains,bubbles,motes,u:roll()*256,v:roll()*256};
});

const FA=new Float32Array(W*H),FF=new Float32Array(W*H),FN=new Float32Array(W*H),FX=new Float32Array(W*H),FH=new Float32Array(W*H),BA=new Float32Array(W*H),BF=new Float32Array(W*H),BN=new Float32Array(W*H),LAMP=new Float32Array(W*H);
const RA=66,RF=344,SIN=Float32Array.from({length:RF},(_,i)=>sin(i/RF*TAU)),COS=Float32Array.from({length:RF},(_,i)=>cos(i/RF*TAU));

export function render(n,seed=1){
  n=wrap(floor(n)+round((seed-1)*.618*T),T);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},P=plan(seed),inks=out.color,ph=n/T*TAU,B=body(n),c=B.c,turn=n*STEP,glowing=.5+.5*max(0,c);

  // 1. Specks in the water.
  for(const m of P.motes){
    const tw=.5+.5*sin(ph*m.w*2+m.p),y=m.y+m.v*sin(ph+m.p)*1.5,x=m.x+4*sin(ph*m.w+m.p*2);if(tw<.35)continue;
    dot(out,OX+x,OY+y,m.sea?G[tw>.85?2:1]:C[tw>.85?4:3],tw>.6?.85:.5);
  }

  // A tentacle: from the margin two cells thick, then one, knotted with stinging cells that gleam one after another.
  const tentacle=(q,near)=>{
    const N=q.m+1,at=n*N*2,X=j=>q.way[at+j*2],Y=j=>q.way[at+j*2+1],fine=q.kind===1;
    for(let j=0;j<q.m;j++){
      const x0=X(j),y0=Y(j),x1=X(j+1),y1=Y(j+1),m=max(1,ceil(max(abs(x1-x0),abs(y1-y0))));
      for(let k=0;k<m;k++){
        const e=k/m,u=(j+e)/q.m,x=mix(x0,x1,e),y=mix(y0,y1,e),knot=!fine&&(j*2+(e>.5?1:0))%4===0,steep=abs(x1-x0)>abs(y1-y0),tone=(near?(u<.16?5:u<.44?4:u<.78?3:2):u<.4?3:2)-(fine&&u>.4?1:0);
        const fat=!fine&&(u<.34||knot&&u<.86);
        dot(out,x,y,C[min(6,tone+(knot&&near?1:0))],near?(fine?.7:.96):.72);
        if(fat)dot(out,steep?x:x+1,steep?y+1:y,C[max(1,tone-1)],near?.92:.6);
      }
      if(!near||fine||j%3!==2)continue;
      const tw=sin(ph*2-j*.42+q.p);if(tw<.25)continue;
      const x=X(j),y=Y(j);dot(out,x,y,G[tw>.7?3:2]);if(tw>.7)dot(out,x+1,y,G[2]);glow(out,x+.5,y+.5,7,SEA,.3*tw);
    }
  };
  // An arm: a ribbon that hangs in folds. The folds run down it, and its two hems are gathered, each in its own time.
  const arm=(q,near)=>{
    const N=q.m+1,at=n*N*2,X=j=>q.way[at+j*2],Y=j=>q.way[at+j*2+1],most=q.m*4;
    for(let j=0;j<=most;j++){
      const u=j/most,p=min(q.m-.001,u*q.m),i=floor(p),e=p-i,x=mix(X(i),X(i+1),e),y=mix(Y(i),Y(i+1),e),dx=X(i+1)-X(i),dy=Y(i+1)-Y(i),l=hypot(dx,dy)||1,nx=dy/l,ny=-dx/l,s=u*q.long;
      const w=(1.6+3.9*sin(PI*min(1,.2+u*.86))**.8)*(1-.5*u),f=s*.4-ph*2+q.p+5*grain(q.u+s*1.7-turn,q.p*20),e2=s*.33-ph*2+q.p*3+6*grain(q.u+90+s*1.5-turn,q.p*30),lw=w*(.7+.46*sin(f)+.22*sin(s*.9+q.p)),rw=w*(.7+.46*sin(e2)+.22*sin(s*.8+2));
      for(let o=-lw;o<=rw;o+=.6){
        const hem=o<-lw+1||o>rw-1,fold=sin((o<0?f:e2)+o*.6),v=.5+.42*fold-.3*o/w+(o<0?.1:-.06)-.2*u;
        if(hem&&grain(q.u+s*9,o*20+90)<.2)continue;
        const k=hem?(v>.35?6:v>.05?5:4):v>.75?5:v>.4?4:3;
        dot(out,x+nx*o,y+ny*o,C[near?k:max(2,k-2)],near?(hem?.95:.82):.6);
      }
    }
  };
  const z=q=>cos(q.f+B.spin),far=q=>z(q)<0;
  for(const q of P.chains)if(q.kind<2&&far(q))tentacle(q,false);

  // 2. The bell, cast as a skin: for each cell the place on the far wall and on the near one.
  FA.fill(-1);BA.fill(-1);
  const tall=TALL*(1+.24*c),cs=cos(B.spin),ss=sin(B.spin);let x0=W,x1=0,y0=H,y1=0;
  for(let i=0;i<=RA;i++){
    const a=i/RA,[r,h]=ring(B,a),hem=smooth(.9,1,a);
    for(let k=0;k<RF;k++){
      const f=k/RF*TAU,sf=SIN[k]*cs+COS[k]*ss,cf=COS[k]*cs-SIN[k]*ss,H_=hem?h-2.6*abs(cos(f*8))**.7*hem:h,X=r*sf,Z=r*cf,x=floor(B.x+X*B.ct+H_*B.st),y=floor(B.y-(H_*B.ct-X*B.st)*K+Z*S),at=y*W+x;
      const nx=X/900,nh=max(0,h)/(tall*tall),nz=Z/900,l=hypot(nx,nh,nz)||1,face=(nz*K+nh*S)/l;
      if(face>=0){if(FA[at]<0||a<FA[at]-.02||a>.93){FA[at]=a;FF[at]=f;FN[at]=face;FX[at]=nx/l;FH[at]=nh/l;}}else{BA[at]=a;BF[at]=f;BN[at]=-face;}
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
    }
  }
  // Canals: sixteen from the crown, each of them forked toward the margin. How far a place is from the next one, in cells.
  const canal=(a,f,r)=>{const g=wrap(f/TAU*16+.5,1)-.5,fork=max(0,a-.6)*.62,d=min(abs(g),abs(abs(g)-fork))/16*TAU*r;return a<.14?9:d;};
  const run=.12+1.05*smooth(.0,.36,B.u),pulse=a=>B.u<.5?max(0,1-abs(a-run)/.13)*(1-smooth(.36,.5,B.u)):0;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const i=y*W+x,a=BA[i];if(a<0)continue;
    const f=BF[i],r=WIDE*sin(a*SPAN),edge=1-BN[i];
    over(inks,i,C[a>.5?2:3],.34+.2*edge);
    if(canal(a,f,r)<.5)over(inks,i,pulse(a)>.4?G[1]:C[4],.34);
    if(a>.955)over(inks,i,C[a>.985?4:3],.7);
  }

  for(const q of P.chains)if(q.kind===2&&far(q))arm(q,false);

  // 3. What glows in it: the stomach, and round it four organs, each a loop laid on the hollow under the bell.
  const by0=max(0,y0),by1=min(H-1,y1+4);
  for(let y=by0;y<=by1;y++)LAMP.fill(0,y*W+x0,y*W+x1+1);
  const spark=(x,y,w,p)=>{for(let j=floor(y-w);j<=y+w;j++)for(let i=floor(x-w);i<=x+w;i++){const v=p*(1-(hypot(i+.5-x,j+.5-y)/w)**1.5),at=j*W+i;if(v>LAMP[at])LAMP[at]=v;}};
  for(let k=0;k<4;k++)for(let j=0;j<=30;j++){
    const w=(j/30*1.62+.19)*PI,a=.45+.17*cos(w),f=k*PI/2+PI/4+.44*sin(w),[r,h]=ring(B,a),[x,y,Z]=put(B,r*.76,h*.8-1,f);
    spark(x,y,2.5,(Z>0?.8:.52)*(.72+.34*glowing)*(.82+.3*grain(P.u+j*8+k*60,turn*2)));
  }
  const [mx,my]=put(B,0,tall*.45,0),rx=10.5*(1-.22*c),ry=6.8*(1+.25*c);
  for(let y=-11;y<=11;y++)for(let x=-14;x<=14;x++){
    const d=hypot((x+.5)/rx,(y+.5)/ry),g=grain(x*5+P.v,y*6-turn*2),v=(1.12-d*.92+(g-.5)*.36)*(.7+.36*glowing),at=floor(my+y)*W+floor(mx+x);if(d<1.15&&v>LAMP[at])LAMP[at]=v;
  }
  for(let j=0;j<16;j++){const [x,y]=put(B,0,tall*.4-j,0);spark(x,y,3.4-j*.1,.52);}
  for(let y=by0;y<=by1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x,v=LAMP[i];if(v>.14)over(inks,i,C[v>1.02?7:v>.74?6:v>.52?5:v>.32?4:3],v>.74?.96:v>.52?.85:v>.32?.6:.34);}

  for(const q of P.chains)if(q.kind===2&&!far(q))arm(q,true);

  // 4. The near wall. Nearly clear where one looks straight through it, dense where the skin turns away.
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const i=y*W+x,a=FA[i];
    if(a<0){
      // A dark line round the crown and the flanks holds the shape on a bright ground.
      if(BA[i]<0&&(FA[i+W]>=0||y<B.y&&(FA[i+1]>=0||FA[i-1]>=0)))over(inks,i,C[1],.85);
      continue;
    }
    const f=FF[i],r=WIDE*(1-.3*c)*sin(a*SPAN),turned=1-FN[i],lit=-FX[i]*.62+FH[i]*.7,g=grain(f*81.5*1.2+P.u,a*46-turn+P.v),lap=abs(cos(f*8));
    over(inks,i,C[3],.13+.2*turned*turned);
    if(turned>.52)over(inks,i,C[lit>.35?5:4],turned>.72?.42:.24);
    if(g>.74&&a>.2)over(inks,i,C[4],.2);
    // The ring muscle on the hollow side gathers in fine folds as it pulls.
    if(a>.56&&a<.93&&abs(sin(a*47))>.9)over(inks,i,C[5],.1+.26*max(0,c));
    const p=pulse(a),d=canal(a,f,r);
    if(d<.55)over(inks,i,p>.55?G[3]:p>.2?G[2]:C[5],p>.2?.85:.34+.12*a);else if(d<1.4&&p>.6)over(inks,i,G[1],.4);
    if(turned>.8)over(inks,i,C[lit>.25?6:lit>-.2?5:4],turned>.9?.95:.7);
    // Gloss: a bent window high on the left, and a thin crescent along the flank.
    const gx=FX[i]+.44,gh=FH[i]-.72,w1=gx*.86+gh*.5,w2=gh*.86-gx*.5;
    if((w1/.2)**2+(w2/.1)**2<1)over(inks,i,C[(w1/.2)**2+(w2/.1)**2<.45?7:6],(w1/.2)**2+(w2/.1)**2<.45?1:.7);
    if(FX[i]<-.72&&FX[i]>-.86&&FH[i]>.16&&FH[i]<.62&&g>.2)over(inks,i,C[6],.62);
    // The hem: a bright edge on every lappet, dim in the notches between them.
    if(a>.945)over(inks,i,C[a>.978?(lap>.35?6:4):lap>.5?4:3],a>.978?.95:.55);
  }
  // Little lamps in every other notch.
  for(let k=0;k<8;k++){
    const [r,h]=ring(B,.99),[x,y,Z]=put(B,r,h-.2,(k+.25)/8*TAU),tw=.6+.4*sin(ph*3+k*2.4);
    if(Z<0){dot(out,x,y,G[1],.8);continue;}
    dot(out,x,y,G[tw>.8?3:2]);dot(out,x,y+1,G[tw>.8?2:1]);glow(out,x+.5,y+.5,8,SEA,.36*tw);
  }
  for(const q of P.chains)if(q.kind<2&&!far(q))tentacle(q,true);

  // 5. Fine things caught in the rolling ring of water show how it turns.
  for(let b=0;b<2;b++){
    const v=vortex(b,n);if(v.age>30)continue;
    const k=v.age/30;
    for(let j=0;j<12;j++){
      const s=j%2?1:-1,a=j*1.9+s*v.age*.27*(1-.4*k),r=2.5+(j%5)*1.5+3*k;if(grain(j*37+b*90,40)<k*1.1-.1)continue;
      const x=v.x+s*(v.a+2)+cos(a)*r,y=v.y+4+sin(a)*r*.8;dot(out,x,y,G[j%3?2:3],1);if(j%3===0){dot(out,x-s*cos(a+1.57),y-s*sin(a+1.57),G[1],.8);glow(out,x,y,6,SEA,.24*(1-k));}
    }
    glow(out,v.x-v.a,v.y,17,MAUVE,.13*(1-k));glow(out,v.x+v.a,v.y,17,MAUVE,.13*(1-k));
  }
  // 6. Bubbles: a bright skin, a clear inside. They wobble as they climb, the big ones flatter and faster, and burst.
  for(const b of P.bubbles){
    const age=wrap(n-b.at,T),k=age/b.life;if(k>=1.05)continue;
    const born=smooth(0,.12,k),r=b.r*(.5+.5*born),x=OX+b.x+(b.out??0)*(1-exp(-age/16))+sin(age*(.15+.09/r)*2+b.p)*(1+r*.45)*born,y=OY+b.y-b.v*age;
    if(k>=1){for(let j=0;j<5;j++)dot(out,x+cos(j*1.26+b.p)*(b.r+1.6),y+sin(j*1.26+b.p)*(b.r+1.6),G[2],.8);continue;}
    if(r<1.3){dot(out,x,y,G[3]);dot(out,x+1,y+1,G[1],.9);if(r>.9)dot(out,x+1,y,G[2]);continue;}
    const q=1+.1*sin(age*.6+b.p)*min(1,r/3)+.05*r/3,X=r*q,Y=r/q,m=ceil(r+1);
    for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){
      const d=hypot((floor(x)+i+.5-x)/X,(floor(y)+j+.5-y)/Y);if(d>1)continue;
      const s=(-i-j*1.1)/r,skin=d>1-1.05/r;dot(out,x+i,y+j,G[skin?(s>.5?3:s>-.7?2:1):1],skin?.95:.16);
    }
    if(r>2){dot(out,x-r*.35,y-r*.4,C[7]);if(r>3)dot(out,x+r*.35,y+r*.4,G[2],.8);}
    glow(out,x,y,r+5,SEA,.12);
  }
  // 7. Its own light, in and about it.
  glow(out,mx,my,60,MAUVE,.2+.1*glowing);glow(out,mx,my,22,ROSE,.1+.14*glowing);glow(out,B.x,B.y+14,86,VIOLET,.2);
  // The outer glow can just touch the top at the peak of a stroke.
  for(let y=0;y<7;y++){
    const fade=smooth(0,7,y);
    for(let i=y*W;i<(y+1)*W;i++){
      const v=out.light[i];
      if(v)out.light[i]=round((v&255)*fade)|(round(((v>>>8)&255)*fade)<<8)|(round((v>>>16)*fade)<<16);
    }
  }
  return out;
}
