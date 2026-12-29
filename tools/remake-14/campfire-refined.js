// A second drawing of fire/campfire, twice as fine, from its own code: nothing is scaled up from the old frames.
// Two crossed logs with their sawn ends toward us, the bed of coals under them, the eleven tongues, the puffs of brown
// smoke and the wide warm light are the original's, and so is every place and size. This is a fire on open ground, not
// one in a bowl: the logs are round timber laid in space, with furrowed bark, yearly rings and drying cracks, burnt
// to black blocks where they cross; the coals are broken lumps that lie heaped between them. The flames come up from
// behind and between the wood, lean with the air, part into two points, neck and let go of pieces that burn out alone.
// What flies is of four weights: quick sparks, embers that wander, bits of char that drop and hop, and pale ash.
// 90 frames; every clock turns a whole number of times in them.
// Second reading of campfire.js, which stays as it is. Wood, coals, ash and sparks are the same; the fire has a body now.
// The flames neck less, and inside the seven that stand in front there is a heart of gold, swelling from below. One beat
// drives how high the heart stands, how the wood is lit and how far the light lies on the ground, between the shadows of the logs.
import {Relief,block,chain,clamp,dice,glow,grain,keep,smooth,turn} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=256,H=256,OX=128,OY=224,T=90,TAU=Math.PI*2,{sin,cos,floor,ceil,min,max,abs,sqrt,hypot,exp,atan2,PI}=Math;
const STEP=256/T,TALL=44,CROSS=.56,TILT=.3;
const F=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffc23d #ffe26b #fff3a6 #ffffff'),BARK=ramp('#0e080a #190d0d #24130f #301a13 #3b2216 #4a2b1b #5a3520 #72472a #8a5a34'),CUT=ramp('#24130f #3b2216 #5a3520 #8a5a34 #a06e40 #b9884f #d6ab70');
const CHAR=ramp('#0a070a #130d10 #1e1619 #2c2123 #40302f #5c4844 #8a7670'),WARM=ramp('#2a100c #4a1d10 #743016 #a04a1c #cf6c26 #f2953a #ffc264'),ASH=ramp('#2a2530 #4a4350 #6b6270 #9a909a');
const FIRE=[255,138,52],GOLD=[255,196,92],SMOKE=ramp('#342c36 #493e48 #62525a #80676a');
// The fire, twice the original's numbers: x, foot above the ground, share of the height, half its width.
const BEHIND=[[-15,14,.42,3.8],[15,14,.46,3.8],[-6,18,.8,4.4],[6.4,18,.84,4.4]],BEFORE=[[-24,8,.17,3],[25,8,.19,3],[-19,10,.32,4],[19,10,.36,4],[-10,13,.62,5.6],[10.4,13,.68,5.6],[0,14,1.02,7.2]];
const pick=(set,v)=>set[clamp(floor(v*set.length),0,set.length-1)];

// Wood and coals do not move. They are cast once for a seed: which way a cell faces, what it is made of, where on it.
const plan=keep(seed=>{
  const roll=dice(seed,1607),a=()=>roll()*TAU,make=()=>({r:new Relief(W,H,OX,OY,TILT),u:new Float32Array(W*H),v:new Float32Array(W*H)}),far=make(),near=make(),K=far.r.c;
  const lay=(m,X,Y,Z,nx,ny,nz,made,tone,u,v)=>{
    const [x,y,z]=m.r.view(X,Y,Z),i=floor(y)*W+floor(x),Nz=nz*K+ny*TILT;if(Nz<=0||z<=m.r.z[i])return;
    m.r.put(i,z,nx,-ny*K+nz*TILT,Nz,made,tone);m.u[i]=u;m.v[i]=v;
  };
  // A log from its near sawn end to the far one. The second lies upon the first.
  const log=(P0,P1,r0,made)=>{
    const d=[0,1,2].map(k=>P1[k]-P0[k]),L=hypot(...d),D=d.map(k=>k/L),E=[-D[2],0,D[0]].map((k,_,q)=>k/hypot(q[0],q[2])),U=[D[1]*E[2]-D[2]*E[1],D[2]*E[0]-D[0]*E[2],D[0]*E[1]-D[1]*E[0]],s=U[1]<0?-1:1,u0=roll()*256,v0=roll()*256,knot=roll.in(.2,.34)*L,kw=roll.in(-.2,.7);
    const bark=(l,w)=>grain(l*1.5+u0,w*7.5+v0+5*grain(l*2.2+v0,w*2+u0)),NL=ceil(L/.55),NW=ceil(TAU*r0/.5);
    for(let j=0;j<=NL;j++)for(let q=0;q<NW;q++){
      const l=j/NL*L,w=q/NW*TAU,b=bark(l,w*r0),k=hypot((l-knot)/3.4,(w-kw-PI/2)*r0/2.6),lump=k<1?1.7*(1-k*k):0,slim=1-.07*l/L+.05*(grain(l*2+v0,90)-.5),r=r0*slim+(abs(b-.5)<.08?-.7:.35)+lump;
      const c=cos(w),t=sin(w)*s,side=(bark(l,(w+.09)*r0)-bark(l,(w-.09)*r0))*1.5,nc=c+side*sin(w),nt=t-side*c*s;
      const N=[0,1,2].map(i=>E[i]*nc+U[i]*nt),at=[0,1,2].map(i=>P0[i]+D[i]*l+(E[i]*c+U[i]*t)*r);
      lay(l/L<CROSS?near:far,...at,...N,made,(abs(b-.5)<.08?-.3:abs(b-.5)<.14?-.08:0)+(b-.5)*.22+(k<1&&k>.6?-.16:k<.35?-.2:0),l,w*r0);
    }
    // The sawn end: rings round a heart that is not in the middle, cracks that run out from it, a rim of bark.
    const ex=roll.in(-.16,.16),ey=roll.in(-.16,.16),turns=a();
    for(let j=0;j<=26;j++)for(let q=0;q<120;q++){
      const rr=j/26,w=q/120*TAU,c=cos(w),t=sin(w)*s,r=r0*rr*1.02,x=rr*c-ex*(1-rr),y=rr*t-ey*(1-rr),ring=grain(rr*41+u0,9)*.5+.5*sin(rr*r0*3.1+grain(w*20+u0,40)*2.2);
      const split=abs(sin((w+turns)*1.5))<.1*(1.15-rr)+.03&&rr>.12&&rr<.86;
      lay(near,...[0,1,2].map(i=>P0[i]-D[i]*.5+(E[i]*c+U[i]*t)*r),...D.map((k,i)=>-k+(E[i]*x+U[i]*y)*.12),made+2,rr>.84?-.4:split?-.3:.24+(ring-.4)*.26-(rr<.17?.22:0),rr,w);
    }
    return {D,L};
  };
  log([-38,6.9,33],[30,13,-30],7.2,1);log([38,6.9,33],[-30,19.5,-29],7,2);
  // The coals: broken lumps, heaped highest in the middle, small cold ones thrown out to the side.
  const lumps=[null,null,null,null,null];
  const coal=(X,Z,Y,size,hot)=>{
    const id=lumps.push({hot,p:a(),k:1+floor(roll()*3),u:roll()*256,v:roll()*256})-1,m=Z>-3?near:far,spin=chain(turn(roll()-.5,1,roll()-.5,a()),turn(1,roll.in(-1,1),roll.in(-1,1),roll.in(-.6,.6)));
    m.r.chunk(block(roll,size,{sides:5+floor(roll()*2),long:roll.in(1,1.35),thick:roll.in(1,1.45),taper:roll.in(.8,1.05)}),[X,Y,Z],spin,{top:id,side:id});
  };
  for(let i=0;i<22;i++){const t=i*2.4+roll.in(-.3,.3),q=sqrt((i+.5)/22),X=cos(t)*q*26,Z=sin(t)*q*20+1;coal(X,Z,2+6*(1-q*q)+roll.in(0,1.5),roll.in(4.4,6.4)*(1-.16*q),clamp(1.12-q*.7+roll.in(-.16,.16)));}
  for(let i=0;i<9;i++){const X=(i-4)*5.4+roll.in(-1.4,1.4),Z=25-abs(X)*.32+roll.in(-6,5)-(i%2)*7;coal(X,Z,2.9+(i%2)*2+roll.in(-.6,.8),roll.in(4.2,5.9),clamp(.86-abs(X)*.016+roll.in(-.2,.16)));}
  for(let i=0;i<11;i++){const t=roll()*TAU,q=roll.in(1.05,1.7);coal(cos(t)*q*27,abs(sin(t))*q*17+5,.8,roll.in(1.4,2.7),roll.in(-.2,.2));}
  // What of the fire's light a cell takes, by the way it is turned; what stands before it shades it.
  for(const m of [far,near]){
    const {z,nx,ny,nz,made}=m.r;m.cells=[];m.lit=new Float32Array(W*H);m.sky=new Float32Array(W*H);
    for(let i=0;i<W*H;i++){
      if(!made[i])continue;
      const x=i%W,y=i/W|0;let take=0;m.cells.push(i);
      for(const [lx,ly,lz,p] of [[0,-34,4,1],[0,-10,12,.55]]){const dx=OX+lx-x,dy=OY+ly-y,dz=lz-z[i],d=hypot(dx,dy,dz)||1;take+=p*max(0,(nx[i]*dx+ny[i]*dy+nz[i]*dz)/d*.85+.15)*max(0,1-d/74)**1.3;}
      let shade=0;for(const [dx,dy,k] of [[2,3,.1],[-2,3,.06],[4,6,.08]]){const j=(y-dy)*W+x-dx;if(made[j]&&z[j]-z[i]>3)shade+=k;}
      m.lit[i]=take*(1-shade*1.6);m.sky[i]=.3+.34*max(0,nx[i]*-.5+ny[i]*-.66+nz[i]*.5)-shade+m.r.tone[i];
    }
  }
  // The ground round it, seen as flat as the logs are: what of the light gets there past the wood, for a fire that stands
  // to the left, in the middle and to the right. Its rim is uneven and thins out to nothing, on every side.
  const pool=[],bars=[[-38,33,30,-30,0],[38,33,-30,-29,5]];
  for(let y=OY-26;y<OY+27;y++)for(let x=OX-100;x<OX+100;x++){
    const i=y*W+x,X=x+.5-OX,Z=(y+.5-OY)/TILT;if(near.r.made[i]||far.r.made[i])continue;
    const way=atan2(Z,X),d=hypot(X/98,Z/100)*(1+.34*(grain(cos(way)*24+300,sin(way)*24+40)-.5)+.16*(grain(X*2.2+90,Z*1.1+20)-.5));if(d>=1)continue;
    const pass=[-10,0,10].map(fx=>{
      let open=1;
      for(const [ax,az,bx,bz,up] of bars){
        const ex=bx-ax,ez=bz-az,px=fx-X,pz=-Z,det=px*ez-pz*ex;if(abs(det)<1)continue;
        const s=((ax-X)*ez-(az-Z)*ex)/det,t=((ax-X)*pz-(az-Z)*px)/det;
        open*=1-.72*smooth(0,.05,s)*(1-smooth(.36,.62,s-up*.01))*smooth(-.1,.06,t)*(1-smooth(.94,1.1,t));
      }
      return open;
    });
    pool.push({i,k:(1-d)**1.8*(1-smooth(66,98,abs(X)))*(1-smooth(14,88,abs(Z)))*(.85+.4*grain(X*5+7,Z*2.6+50)),pass});
  }
  const tongue=([x,y,share,wide])=>({x,y,share,wide,p:a(),q:a(),r:a(),k:3+floor(roll()*2),m:6+floor(roll()*3),b:4+floor(roll()*4),part:roll.in(.36,.56),side:roll()<.5?-1:1,heart:.6+.16*sin(x*1.7+seed)});
  const licks=[-27,-19,-12,-3,7,14,22,28].map((x,i)=>({...tongue([x+roll.in(-2,2),(i%7===0?9:abs(x)<8?7:15)-abs(x)*.12,roll.in(.16,.27),roll.in(2,2.9)]),at:roll()*T,life:roll.in(26,48)}));
  const quick=[];for(let i=0;i<5;i++){const at=(i+roll.in(.1,.8))/5*T,x=roll.in(-20,20),y=roll.in(9,19);quick.push({at,x,y,n:Array.from({length:5+floor(roll()*4)},()=>{const t=PI/2+roll.in(-.85,.85),s=roll.in(5.5,12);return {vx:cos(t)*s,vy:sin(t)*s,life:roll.in(8,18)};})});}
  const embers=Array.from({length:38},()=>({at:roll()*T,life:roll.in(32,74),x:roll.in(-15,15),y:roll.in(16,38),vx:roll.in(-.95,.95),vy:roll.in(1.7,4),p:a(),q:a(),w:1+floor(roll()*2),m:roll.in(6,15),big:roll()<.17}));
  const heavy=Array.from({length:9},()=>{const s=roll()<.5?-1:1;return {at:roll()*T,x:s*roll.in(3,17),y:roll.in(14,24),vx:s*roll.in(.7,2),vy:roll.in(2.6,4.8),z:roll.in(4,20)};});
  const flakes=Array.from({length:10},()=>({at:roll()*T,life:roll.in(60,86),x:roll.in(-14,14),y:roll.in(40,66),vx:roll.in(-.34,.42),vy:roll.in(.55,1.05),p:a(),m:roll.in(5,11)}));
  return {far,near,lumps,pool,back:BEHIND.map(tongue),fore:BEFORE.map(tongue),licks,quick,embers,heavy,flakes,p:a(),u:roll()*256,v:roll()*256};
});

const DEEP=new Float32Array(W*H),CORE=new Float32Array(W*H);
const REFLEX=[255,98,24],shine=(out,i,k)=>{const v=out.light[i];out.light[i]=min(255,(v&255)+REFLEX[0]*k)|min(255,(v>>>8&255)+REFLEX[1]*k)<<8|min(255,(v>>>16&255)+REFLEX[2]*k)<<16;};
export function render(n,seed=3){
  n=((floor(n)%T)+T)%T;
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},S=plan(seed),ph=n/T*TAU,ink=out.color,up=n*STEP,clock=p=>((n-p.at)%T+T)%T;
  const beat=(.07*sin(ph*7+S.p)+.05*sin(ph*11+1)+.06*sin(ph*4+S.p*2))/.18,fl=.82+.18*beat,wind=1.5*sin(ph+S.p)+1.1*sin(ph*2+1.3);

  // 1. Smoke: one thin strip that climbs in bends, frays at both edges and wears through. Warm brown while the fire lights it.
  for(let y=20;y<OY-62;y++){
    const h=OY-62-y,u=h/138,c=OX+wind*(.8+h*.05)+(2+15*u)*sin(h*.047-ph*2+S.p)+(1+5*u)*sin(h*.1-ph*4+S.p*3),w=5.5+17*u;
    for(let x=floor(c-w*1.5);x<=c+w*1.5;x++){
      const q=(x+.5-c)/w,curl=7*sin(h*.085-ph*3+q*1.8),g=grain(q*30+curl+S.u,h*1.7-up*2+S.v),f=grain(q*62+curl*2+S.v,h*3.6-up*4+S.u),m=1.02-q*q*.95+(g-.5)*1.75+(f-.5)*.55-.62-u*1.05-(.5+1.5*f)*(1-smooth(0,.2,u));
      if(m<=0)continue;
      dot(out,x,y,SMOKE[u+(f-.5)*.3+q*q*.1<.24&&g>.4?3:clamp(floor(1.4+(g-.5)*3-q*.8),0,2)],(m>.55?.5:m>.24?.36:.2)*(1-.45*u));
    }
  }

  const solid=m=>{
    const {made}=m.r,{lit,sky,u:U,v:V}=m;
    for(const i of m.cells){
      const k=made[i],x=i%W-OX,y=i/W|0,g=grain(x*7+S.u,y*7+S.v),hot=lit[i]*fl*(1.12+.12*sin(ph*3+x*.06));let v=sky[i]+(g-.5)*.1;
      if(k>4){
        // A coal: black, ash on what is turned up, glowing in its cracks and on the sides it turns to the others.
        const L=S.lumps[k],h=L.hot*(.76+.24*sin(ph*L.k+L.p))+.07*sin(ph*5+x*.4),crack=abs(grain(x*3.4+L.u,y*4.4+L.v)-.5)*(1.75-h*.8),low=m.r.ny[i]>-.28,edge=m.r.tone[i]>.16;
        if(h>.3&&crack<.045)ink[i]=F[h>.92?6:h>.74?5:h>.52?4:2];
        else if(h>.42&&(crack<.08||low&&g>.74-h*.24))ink[i]=F[h>.84?4:h>.6?3:h>.5?2:1];
        else if(low&&h>.55)ink[i]=F[g>.4?1:0];
        else if(!low&&g>.66-.2*(1-L.hot))ink[i]=pick(ASH,v*.75+hot*.3+(edge?.14:0));
        else ink[i]=pick(CHAR,v*.72+hot*.42+(edge?.12:0));
        continue;
      }
      if(k>2){ink[i]=v+hot*.3>.86?CUT[6]:pick(CUT,v*.96+hot*.35);continue;}
      // Bark; toward the middle it is burnt to blocks, along a ragged border.
      const l=U[i],w=V[i],c=smooth(20,31,l+(grain(l*2.4+S.v,w*5+k*60)-.5)*17)*(1-smooth(62,70,l+(g-.5)*9));
      if(c>.5){
        const e=clamp(1.1-abs(l-42)/25)*(.72+.28*sin(ph*2+l*.33+w*.7+k)),row=l*.165+.5*grain(l*1.3+S.u,w*2.6+k*40),col=w*.2+(floor(row)%2)*.5+.3*grain(l*1.6+S.v,w*2+k*70),s=abs(row-floor(row)-.5)*2,t=abs(col-floor(col)-.5)*2,gap=max(s,t),low=grain(l*2.2+k*50,w*2.6+S.v);
        if(gap>.8){const b=e*(.55+.75*low);ink[i]=b>.34?F[b>.95?6:b>.8?5:b>.64?4:b>.48?3:1]:CHAR[0];continue;}
        // The blocks are black and dull; where they face up a film of ash lies on them, and next to a hot crack they are red.
        ink[i]=gap>.62&&e*low>.52?F[0]:m.r.ny[i]<-.45&&low>.58&&gap<.6?pick(ASH,.18+hot*.42):pick(CHAR,v*.7+hot*.42+(s<.4&&t<.4?.08:0));continue;
      }
      if(c>.12&&g>.5)v-=.16;
      ink[i]=hot>.27?pick(WARM,v*.72+hot*.6-.15):pick(BARK,v*1.12+hot*.5);
    }
  };
  // How deep a cell lies in the flames. Tongues that come near each other grow together; each parts into two points.
  const burn=(list,cool,thin)=>{
    let x0=W,x1=0,y0=H,y1=0;
    for(const t of list){const w=t.wide+26*t.share+7;x0=min(x0,floor(OX+t.x-w));x1=max(x1,ceil(OX+t.x+w));y0=min(y0,floor(OY-t.y-TALL*t.share*1.95-4));y1=max(y1,ceil(OY-t.y+3));}
    x0=max(2,x0);x1=min(W-3,x1);y0=max(2,y0);
    for(let y=y0;y<=y1;y++){DEEP.fill(-99,y*W+x0,y*W+x1+1);CORE.fill(-99,y*W+x0,y*W+x1+1);}
    const sink=(y,c,half,to=DEEP)=>{for(let x=max(x0,floor(c-half-5));x<=min(x1,c+half+5);x++){const i=y*W+x,a=half-abs(x+.5-c),b=to[i],h=max(0,3.4-abs(a-b))/3.4;to[i]=max(a,b)+h*h*.85;}};
    for(const t of list){
      const live=t.life?sin(PI*clamp(clock(t)/t.life)):1;if(live<=.05)continue;
      const tall=TALL*t.share*1.52*live*(.92+.15*sin(ph*t.b+t.p)+.1*sin(ph*(t.b+3)+t.q)+.12*max(0,sin(ph*2+t.r)))+2,base=OY-t.y,big=t.share>.3;
      for(let r=-2;r<=tall;r++){
        const u=max(0,r/tall),q=max(0,r)/TALL,y=floor(base-r);if(y<y0||y>y1)continue;
        // Bends and necks run upward with the flame; near the tip a neck closes and the piece above is on its own.
        // The two sides do not neck at the same height, so what is left standing ends in a slanting point.
        const deep=.08+.8*u*u,left=deep*sin(r*.2-ph*t.m+t.q),right=deep*sin(r*.2-ph*t.m+t.q+1.7*t.side),full=t.wide*(thin?1:1.24)*(.62+.55*smooth(0,.22,u))*(1-u)**(thin?.62:.74),half=full*(1+(left+right)/2)-.5*u,bend=(sin(r*.115-ph*t.k+t.p)*4.6+sin(r*.06-ph*2+t.r)*3.8)*q*(.35+u),c=OX+t.x*(1-.34*smooth(0,.8,u))+bend+wind*2.1*q*q+wind*q+full*(right-left)*.5;
        if(big&&u>t.part){const s=(u-t.part)*tall*(.2+.09*sin(ph*2+t.q)),less=1-.26*smooth(0,.16,u-t.part)-.2*(u-t.part);sink(y,c-s,half*less+(t.side<0?.5:-.6*(u-t.part)*4));sink(y,c+s,half*less+(t.side>0?.5:-.6*(u-t.part)*4));}
        else sink(y,c,half);
        // The heart: it keeps to the lower part, bulges as the heat climbs through it and stands higher on every beat.
        if(big&&!thin){const v=u/(t.heart+.19*beat);if(v<1)sink(y,c-.4*t.side*v,t.wide*.72*smooth(-.12,.3,v)*(1-v)**.95*(1+.2*beat+.4*sin(r*.17-ph*t.m+t.r)),CORE);}
      }
    }
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const i=y*W+x;if(DEEP[i]<-4)continue;
      const r=OY-12-y,q=max(0,r)/TALL,X=x-OX-wind*2*q*q,lap=13*sin(X*.46+S.p),g=grain(X*4.4+S.u,r*1.9+lap-up*2),h=grain(X*9.6+S.v,r*3.9-up*4),tear=smooth(.42,1.4,q);
      const d=DEEP[i]+(g-.5)*(2.8+5.4*q)+(h-.5)*2-tear*3.9*grain(X*6.4+S.v,r*1.6+lap-up*2);if(d<=0)continue;
      const heat=d*(1.12-.36*q)+(g-.5)*2.8+(h-.45)*1.8-1.3*q-cool,e=CORE[i]+(g-.5)*4.4+(h-.5)*1.7;
      let k=heat<-.7?1:heat<.5?2:heat<1.7?3:heat<3.3?4:heat<5.4?5:6;if(e<=-.6)k=min(k,thin?6:g+h>1.1?5:4);else k=e>1.5?6:5;if(e>4.3&&h>.5)k=7;
      over(ink,i,F[k],thin?(k>3?.94:.72):q<.16?.72+.2*(k>3):.95);
    }
  };
  solid(S.far);burn(S.back,1.1);burn(S.fore,0);solid(S.near);burn(S.licks,.5,true);

  // 2. What flies. Quick sparks out of a crack in the wood: a flash, thin streaks that fall in an arc.
  for(const b of S.quick){
    const age=clock(b);if(age>20)continue;
    if(age<2.5){dot(out,OX+b.x,OY-b.y,F[8]);for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])dot(out,OX+b.x+i,OY-b.y+j,F[6]);glow(out,OX+b.x,OY-b.y,17,GOLD,.5*(1-age/2.5));}
    for(const s of b.n){
      const k=age/s.life;if(k>=1)continue;
      const go=(1-exp(-.09*age))/.09,x=OX+b.x+s.vx*go,y=OY-b.y-s.vy*go+.19*age*age;if(y>OY+3||x<4||x>W-5||y<4)continue;
      const vx=s.vx*exp(-.09*age),vy=-s.vy*exp(-.09*age)+.38*age,v=hypot(vx,vy)||1,m=min(5,v*.8);
      for(let j=0;j<=m;j++)dot(out,x-vx/v*j,y-vy/v*j,F[max(2,(k<.3?7:k<.6?6:5)-j)],j>2?.8:1);
      glow(out,x,y,6,FIRE,.24*(1-k));
    }
  }
  // Embers: the heat takes them up, the air lets them wander while they cool from yellow to red.
  for(const p of S.embers){
    const age=clock(p),k=age/p.life;if(k>=1)continue;
    const go=(1-exp(-.055*age))/.055,x=OX+p.x+p.vx*go+wind*age*.05+p.m*(sin(age*.075*p.w+p.p)-sin(p.p))*min(1,age*.03),y=OY-p.y-p.vy*go-.62*age;if(x<5||x>W-6||y<5)continue;
    if(k>.45&&sin(age*.75+p.q)<-.6)continue;
    const c=k<.16?7:k<.34?6:k<.55?4:k<.78?3:2;dot(out,x,y,F[c]);
    if(p.big){dot(out,x+1,y,F[max(1,c-1)]);dot(out,x,y+1,F[max(1,c-1)]);if(k<.7)dot(out,x+1,y+1,F[max(1,c-2)]);}else if(k<.3)dot(out,x,y+1,F[c-2],.8);
    glow(out,x,y,p.big?10:6,FIRE,.22*(1-k));
  }
  // Bits of char: heavy, they drop short, hop once and go out on the ground.
  for(const p of S.heavy){
    const age=clock(p),g=.3,floor_=OY+p.z*TILT-2,drop=floor_-(OY-p.y),land=(p.vy+sqrt(p.vy*p.vy+2*g*drop))/g,hop=(g*land-p.vy)*.34,again=2*hop/g;let x=OX+p.x+p.vx*min(age,land),y;
    if(age<land)y=OY-p.y-p.vy*age+g*age*age/2;else if(age<land+again){const t=age-land;x+=p.vx*.45*t;y=floor_-hop*t+g*t*t/2;}else if(age<land+again+13){x+=p.vx*.45*again;y=floor_;}else continue;
    if(x<4||x>W-6)continue;
    const c=age<land*.4?5:age<land?4:age<land+again?3:age<land+again+6?2:1;
    dot(out,x,y,F[c]);dot(out,x+1,y,F[max(1,c-1)]);dot(out,x,y+1,F[max(0,c-2)]);dot(out,x+1,y+1,CHAR[1]);
    if(c>2)glow(out,x,y,8,FIRE,.16);
  }
  // Ash: it weighs nothing, turns over, and is gone in the dark.
  for(const p of S.flakes){
    const age=clock(p),k=age/p.life;if(k>=1||k<.05)continue;
    const x=OX+p.x+p.vx*age+wind*age*.045+p.m*sin(age*.06+p.p)*min(1,age*.03),y=OY-p.y-p.vy*age+3*sin(age*.11+p.p*2),f=cos(age*.21+p.p);if(x<4||x>W-5||y<4)continue;
    const c=ASH[clamp(floor(1.6+f*1.8),0,3)],e=k>.75?.45:.75;dot(out,x,y,c,e);if(abs(f)>.4)dot(out,x+1,y,c,e*.8);
  }

  // 3. Light. In the air it is wide and thin and leans with the flames; most of it lies on the ground, orange, in the gaps
  // that the logs leave, and on the sides of the wood that face the fire. All of it goes with the beat of the heart.
  glow(out,OX+wind,OY-38,122,FIRE,.37*fl,.54);glow(out,OX-7+wind,OY-30,46,FIRE,.16*fl,.8);glow(out,OX+7+wind*2,OY-44,52,FIRE,.16*fl,.9);
  const lie=.8+.3*beat,l=.33+.2*sin(ph*4+S.p*2),e=.33+.2*sin(ph*7+S.p+2);
  for(const {i,k,pass} of S.pool)shine(out,i,k*lie*.74*(pass[0]*l+pass[2]*e+pass[1]*(1-l-e)));
  for(const m of [S.far,S.near])for(const i of m.cells)shine(out,i,min(.3,m.lit[i]*m.lit[i]*.4)*lie);
  return out;
}
