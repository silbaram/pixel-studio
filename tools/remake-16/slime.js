// A second drawing of critters/slime, twice as fine, from its own code: nothing is scaled up from the old frames.
// The hop is the original's: it winds up at 15, lets go of the ground at 27, stands 48 cells high half way, lands at
// 43.2 and blinks at 7; so are the greens, the size, the twelve drops and the face. The jelly is a body now, cut by
// the line of sight on its way in and on its way out: what is thick is deep green, light that came in at the upper left
// gathers low on the far side, and bubbles hang at their own depth. A squash runs through it from the foot to the
// crown, so the crown comes down late and rises late. The foot sticks: it draws a neck and threads out of the pool,
// they thin and part, one end shrinks back into the body, the other sinks. The pool lies on the ground, seen from a
// little above, and what was flung out on landing crawls home over it from all sides.
// 54 frames; every clock turns a whole number of times in them.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=224,H=176,OX=112,OY=144,T=54,TAU=Math.PI*2,{sin,cos,floor,ceil,min,max,abs,sqrt,hypot,exp,atan2,PI}=Math;
const SQUAT=15,PUSH=25.2,LIFT=27,LAND=43.2,PART=31.4,HOP=48,WIDE=60,TALL=44,TILT=.25,K=sqrt(1-TILT*TILT);
const C=ramp('#061412 #0b2f2b #0f4438 #12594a #187548 #1f8f4f #32ab50 #47c752 #76dc5c #a6f06a #cdf89c #f0ffd2'),DARK=C[0],LEAF=[71,199,82],LIME=[166,240,106];
const L=[-.5,-.66,.56],wrap=t=>((t%T)+T)%T,seg=(t,a,b)=>clamp((t-a)/(b-a));
const bend=(x,list)=>{for(let i=1;i<list.length;i++)if(x<=list[i][0])return mix(list[i-1][1],list[i][1],smooth(list[i-1][0],list[i][0],x));return list[list.length-1][1];};

// How far it is squashed (below 0) or drawn out (above 0) at a moment, and how high its foot is.
const squash=t=>{
  t=wrap(t);
  if(t>=LIFT&&t<LAND)return bend((t-LIFT)/(LAND-LIFT),[[0,.36],[.4,.02],[.55,-.05],[.85,.08],[1,.16]]);
  if(t>=PUSH&&t<LIFT)return mix(-.3,.36,1-(1-seg(t,PUSH,LIFT))**3);
  if(t>=SQUAT&&t<PUSH){const u=seg(t,SQUAT,PUSH);return -.3*(.5-.5*cos(PI*u))+.012*sin(t*3.4)*smooth(.55,1,u);}
  const age=wrap(t-LAND);let s=age<1?mix(.16,-.47,smooth(-.2,1,age)):age<2?-.47:-.47*exp(-(age-2)*.145)*cos((age-2)*.42);
  if(t<SQUAT)s+=.015*sin(t/SQUAT*TAU);
  return s;
};
const raise=t=>{t=wrap(t);if(t<LIFT||t>=LAND)return 0;const q=(t-LIFT)/(LAND-LIFT);return HOP*4*q*(1-q);};
// The body for one moment, as rings: how wide and how far aside it is at every half cell of height.
const RINGS=260,shape=t=>{
  t=wrap(t);
  const r=new Float32Array(RINGS),cx=new Float32Array(RINGS),foot=raise(t),age=wrap(t-LAND),air=t>=LIFT&&t<LAND,q=air?(t-LIFT)/(LAND-LIFT):-1,round=air?.16+.83*smooth(0,.2,q)*(1-smooth(.93,1,q)):.13;
  const sway=(air?0:1)*exp(-age*.11)*sin(age*.4)*6.5,Y=[],R=[],N=64;let y=foot;
  for(let i=0;i<=N;i++){
    const v=i/N,s=squash(t-1.7*v**1.2),s1=squash(t-.8*v),w=WIDE/2/sqrt(1+s1),c=.4-.3*clamp(-s1/.42),a=v>=c?sqrt(max(0,1-((v-c)/(1-c))**2)):sqrt(max(0,1-round*((c-v)/c)**2));
    // A second, smaller shiver between foot and crown, and the foot that clings to the ground.
    const ripple=air?0:.045*exp(-age*.12)*sin(v*7-age*.95),cling=(air?1-smooth(LIFT,LIFT+2,t):1)*(4.5+5*max(0,-squash(t)))*max(0,1-v/.2)**2.2;
    Y.push(y);R.push(w*a*(1+ripple*sin(PI*v))+cling);y+=TALL*(1+s)/N;
  }
  const top=y-TALL/N;
  for(let i=0,j=0;i<RINGS;i++){const h=i/2;if(h<foot||h>top)continue;while(j<N-1&&Y[j+1]<h)j++;r[i]=mix(R[j],R[j+1],clamp((h-Y[j])/(Y[j+1]-Y[j]||1)));}
  // The neck: drawn thin between pool and body, then parted.
  const put=(h,w)=>{const i=Math.round(h*2);if(i>=0&&i<RINGS&&w>r[i])r[i]=w;};
  if(t>=LIFT&&t<PART){const u=(t-LIFT)/(PART-LIFT),thin=mix(17,1.1,u**.62),end=foot+9;for(let h=0;h<=end;h+=.5){const k=h/end;put(h,thin+(23-7*u-thin*.6)*(1-k)**(3+4*u)+(21-thin*.7)*k**(3.4+3*u));}}
  else if(t>=PART&&t<LAND){
    const a=t-PART,tail=17*exp(-a*.34)*(.62+.38*cos(a*.9)),cone=15*exp(-a*.42)*max(0,cos(a*.5));
    for(let h=0;h<=tail+6;h+=.5)put(foot+6-h,h<6?0:1.5*(1-(h-6)/tail)**.5+9*exp(-a*.2)*(1-(h-6)/tail)**4);
    for(let h=0;h<cone;h+=.5)put(h,1.1+17*(1-h/cone)**2.6);
  }
  for(let i=0;i<RINGS;i++){const v=clamp((i/2-foot)/(top-foot));cx[i]=sway*v**1.35;}
  return {t,foot,top,r,cx,air,q,age,s:squash(t)};
};
const poolSize=(t,wide)=>{t=wrap(t);const age=wrap(t-LAND);if(t>=LIFT&&t<LAND)return 55*(1-.2*(t-LIFT)/(LAND-LIFT))*.62+wide*0;return wide+6+15*exp(-age*.16)*(1-exp(-age*1.1));};

const plan=keep(seed=>{
  const roll=dice(seed,1601),drops=[];
  // Drops of the landing: thrown out all round, they fall flat, wait, and creep back by the shortest way.
  for(let i=0;i<12;i++){
    const way=(i%2?0:PI)+(((i>>1)+.5+roll.in(-.3,.3))/6-.5)*2.1,up=roll.in(2.6,6.2),out=roll.in(1.2,3.6)*(1-.05*up),size=roll()<.3?roll.in(1.3,1.8):roll()<.68?roll.in(2,2.7):roll.in(3,3.7),r0=roll.in(40,46),G=1.42,y0=roll.in(2,9),land=(up+sqrt(up*up+2*G*y0))/G,x0=cos(way)*r0,z0=sin(way)*r0,x1=cos(way)*(r0+out*land),z1=sin(way)*(r0+out*land);
    const scale=min(1,96/abs(x1||1));drops.push({way,up,out,size,G,y0,land,x0,z0,x1:x1*scale,z1:z1*scale,wait:roll.in(3,6),go:roll.in(12,18)+hypot(x1,z1)*.05,p:roll()*TAU});
  }
  const bubbles=Array.from({length:9},(_,i)=>({a:roll()*TAU,d:roll.in(.25,.72),v:roll.in(.16,.8),r:[2.9,1.6,2.2,1.1,1.8,1.2,2.5,1.1,1.5][i],p:roll()*TAU,w:1+floor(roll()*2)}));
  const threads=Array.from({length:6},(_,i)=>({a:(i+roll.in(-.3,.3))/6*TAU+.5,d:roll.in(15,24),cut:LIFT+roll.in(2.2,6.4),w:roll.in(.8,1.7),sag:roll.in(-3,3)}));
  const spores=Array.from({length:7},()=>({at:roll()*T,life:roll.in(36,52),x:roll.in(-48,48),up:roll.in(.55,1.05),p:roll()*TAU,big:roll()<.35}));
  const blisters=Array.from({length:5},()=>({at:roll()*T,life:roll.in(14,23),a:roll()*TAU,d:roll.in(.45,.86),r:roll.in(2.2,4.2)}));
  return {drops,bubbles,threads,spores,blisters,off:Math.round((((seed-1)*.618%1)+1)%1*T),u:roll()*256,v:roll()*256};
});

const BODY=new Uint8Array(W*H),NEAR=new Float32Array(W*H);
export function render(n,seed=1){
  n=((floor(n)%T)+T)%T;
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color,S=plan(seed),t=wrap(n+S.off),ph=t/T*TAU,B=shape(t),{r,cx,foot,top}=B;
  BODY.fill(0);
  const see=(X,Y,Z)=>[OX+X,OY-Y*K+Z*TILT],half=(()=>{let m=0;for(let i=0;i<40;i++)m=max(m,r[floor(foot*2)+i]||0);return m;})(),pool=poolSize(t,max(27,half));
  // The rim of the pool: lobed, slow, drawn in while the body is away.
  const rim=a=>pool*(1+.11*(grain(cos(a)*21+S.u+3*cos(ph),sin(a)*21+S.v)-.5)*2+.05*sin(a*3+ph)+(B.air?0:.07*exp(-B.age*.17)*max(0,sin(a*5+1))));
  const tone=k=>C[clamp(floor(k),0,11)];

  // 1. The pool: a low lens of jelly. Its far edge is dark, the near one holds the light, glints slide over it.
  const shade=foot>4?clamp(1-foot/90):0;
  for(let y=floor(OY-pool*1.3*TILT-2);y<=OY+pool*1.3*TILT+3;y++)for(let x=floor(OX-pool*1.35);x<=OX+pool*1.35;x++){
    const X=x+.5-OX,Z=(y+.5-OY)/TILT,a=atan2(Z,X),d=hypot(X,Z),e=(rim(a)-d)*(.45+.55*abs(cos(a))),i=y*W+x;
    if(e<=0){
      // Its thickness, two cells of it, below the near edge.
      if(Z>0){const Q=(y-1.5-OY)/TILT,b=atan2(Q,X);if(rim(b)>hypot(X,Q))over(ink,i,C[2],.96);}
      continue;
    }
    const g=grain(X*2.2+S.u,Z*2.6-cos(ph)*9),wave=B.air?0:sin(d*.42-B.age*.9)*exp(-B.age*.1),slide=grain(X*3.1+20*cos(ph)+S.v,Z*4+20*sin(ph));
    let k=5.3+1.5*g+1.1*wave-(Z<0?.8:0);
    if(e<2.4)k=Z>0?(X<pool*.35?9.2:7.8):4.2;else if(e<4.6)k=Z>0?5:6.4+(X<0?1:0);
    else if(slide>.79&&Z>-pool*.5)k=slide>.87?11:9;
    // The body over it takes the light away and throws a green spot of it into the middle of its shade.
    if(shade){const q=hypot(X-3,Z*.9)/(24+foot*.16);if(q<1)k-=(q<.38?-1.6*shade:2*shade*(1-q*.5));}
    over(ink,i,tone(k),.93);
  }
  // 2. Blisters of the pool swell and break.
  for(const b of S.blisters){
    const age=wrap(t-b.at),k=age/b.life;if(k>=1)continue;
    const X=cos(b.a)*b.d*pool,Z=sin(b.a)*b.d*pool;if(!B.air&&hypot(X,Z)<half+4)continue;
    const [x,y]=see(X,1,Z),R=b.r*(.3+.7*(1-(1-min(1,k*1.3))**3));
    if(k<.82){for(let j=-ceil(R);j<=1;j++)for(let i=-ceil(R);i<=R;i++){const d=hypot(i,j*1.1);if(d<=R)dot(out,x+i,y+j,d>R-1?(i<0&&j<-R*.3?C[11]:C[7]):C[8],d>R-1?1:.35);}}
    else for(const [i,j] of [[1,-.2],[-1,-.2],[.6,-.9],[-.6,-.9]])dot(out,x+i*(R+6*(k-.82)/.18),y+j*(R+6*(k-.82)/.18),C[10],1-(k-.82)/.2);
  }
  // 3. Drops: a bead in the air is drawn out along its way; on the ground it is a cap that creeps, thin film behind it.
  const bead=(x,y,R,flat,way,long)=>{
    const c=cos(way),s=sin(way),m=ceil(R*long+1);
    for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){
      const p=(i*c+j*s)/(R*long),q=(j*c-i*s)/(R*flat),d=p*p+q*q;if(d>1.06)continue;
      const z=sqrt(max(0,1-d)),lx=(i*L[0]+j*L[1])/R*.7+z*L[2];dot(out,x+i,y+j,d>.72&&lx<.1?C[3]:tone(5.2+4.6*max(0,lx)+(i*.6+j>R*.35?1.6:0)));
    }
    dot(out,x-R*.35,y-R*.4*flat,C[11]);
  };
  const flown=B.age,fling=d=>{
    if(flown<d.land){const k=flown/d.land;return {x:mix(d.x0,d.x1,k),z:mix(d.z0,d.z1,k),y:max(0,d.y0+d.up*flown-d.G*flown*flown/2),vy:d.up-d.G*flown,air:true};}
    const a=flown-d.land,u=seg(a,d.wait,d.wait+d.go),far=hypot(d.x1,d.z1)||1,home=min(far,pool*.9),pulse=u+.035*sin(u*PI*6)*(1-u),q=mix(far,home,pulse<1?pulse*pulse*(1.7-.7*pulse):1);
    return {x:d.x1/far*q,z:d.z1/far*q,y:0,a,u,far,q,gone:u>=1,air:false};
  };
  const drops=front=>{for(const d of S.drops){
    if(flown>40)break;const f=fling(d);if(f.gone||(f.z>0)!==front)continue;
    const [x,y]=see(f.x,f.y+(f.air?0:d.size*.45),f.z);
    if(f.air){const vx=(d.x1-d.x0)/d.land,vy=-f.vy*K,v=hypot(vx,vy);bead(x,y,d.size,1-.05*min(5,v),atan2(vy,vx),1+.11*min(6,v));if(front||f.y>8){const [a,b]=see(f.x,0,f.z);if(f.y>3)for(let i=-2;i<=2;i++)dot(out,a+i,b,C[1],.35);}glow(out,x,y,9+d.size*2,LEAF,.2);continue;}
    // The splash of its fall, then the crawl: it bunches, reaches out and draws itself after.
    const wet=clamp(1-f.a/4),reach=f.u>0?.5+.5*sin(f.u*PI*6):0,w=d.size*(1.15+1.3*wet+.55*reach),h=d.size*(.72-.34*wet-.12*reach),[hx,hy]=see(d.x1,0,d.z1);
    if(f.u>0){const m=ceil(hypot(hx-x,hy-y));for(let i=0;i<m;i++){const k=i/m;if(k<1&&grain(i*9+d.p*20,40)>.25+k*.4+f.u*.3)dot(out,mix(x,hx,k),mix(y,hy,k)+d.size*.4,C[k<.4?5:3],.75);}}
    // Near the pool the two skins reach for each other.
    if(f.q-pool*.97<9&&f.u>.3){const [a,b]=see(d.x1/f.far*pool*.9,0,d.z1/f.far*pool*.9),m=ceil(hypot(a-x,b-y));for(let i=0;i<=m;i++){const k=i/max(1,m);dot(out,mix(x,a,k),mix(y,b,k),C[7]);dot(out,mix(x,a,k),mix(y,b,k)+1,C[5]);}}
    bead(x,y,w,h/w,0,1);dot(out,x+w*.5,y+h,C[2]);glow(out,x,y,8,LEAF,.13);
  }};
  drops(false);
  // 4. Threads round the neck: each parts at its own time, and both ends spring away.
  const threads=front=>{for(const s of S.threads){
    if(t<LIFT+.4||t>s.cut+4||(sin(s.a)>0)!==front)continue;
    const hang=foot+5,a=max(0,t-s.cut),b0=cos(s.a)*s.d,z0=sin(s.a)*s.d*.8,u=(t-LIFT)/(s.cut-LIFT),cut=a>0?a/4:0;
    for(let h=0;h<=hang;h+=.5){
      const k=h/hang;if(a>0&&k>.42*(1-cut)&&k<1-.5*(1-cut))continue;
      const X=mix(b0*1.12,b0*.62,k)+s.sag*sin(PI*k)*(a>0?.3:1),w=max(.5,s.w*(1.5-u)*(1+2.2*abs(k-.5)**1.5)),[x,y]=see(X,h,z0*(1-.4*k));
      for(let i=-w/2;i<w/2;i+=.9)dot(out,x+i,y,i<0?C[8]:C[6]);
    }
    if(a>0){const [x,y]=see(b0*.62,max(0,hang*(1-.5*(1-cut))),z0*.6);bead(x,y,1.5,1,0,1);}
  }};
  threads(false);

  // 5. The body, cell by cell along the line of sight.
  const R=h=>{const i=h*2;if(i<0||i>=RINGS-1)return 0;const j=i|0,k=i-j,a=r[j],b=r[j+1];return a===0&&b===0?0:a+(b-a)*k;},wide=48,mid=foot+(top-foot)*.45,span=(top-foot)*.5;
  const y0=max(1,floor(OY-top*K-wide*TILT)),y1=min(H-2,ceil(OY+wide*TILT));
  const bub=S.bubbles.map(b=>{const v=clamp(b.v+.05*sin(ph*b.w+b.p)-.06*squash(t-3)),h=mix(foot+3,top-3,v),q=R(h)*b.d*.86,a=b.a+.35*sin(ph+b.p);return {X:cx[floor(h*2)]+cos(a)*q,Y:h,Z:sin(a)*q,r:b.r};});
  // The one that climbs while it rests, and goes out at the crown at frame 12.
  if(t<12){const v=.16+.8*(t/12)**1.8,h=mix(foot,top,v);bub.push({X:cx[floor(h*2)]-R(h)*mix(.42,.06,t/12),Y:h,Z:R(h)*.25,r:3.3+.9*t/12});}
  for(const b of bub){const [x,y]=see(b.X,b.Y,b.Z);b.x=x;b.y=y;b.d=b.Z*K+b.Y*TILT;}
  for(let y=y0;y<=y1;y++)for(let x=floor(OX-wide-7);x<=OX+wide+7;x++){
    const X=x+.5-OX,su=OY-y-.5;let near=-99,far=-99,on=false;
    const F=d=>{const Y=su*K+d*TILT,q=R(Y);if(q<=0)return 1;const Z=d*K-su*TILT,j=min(RINGS-1,max(0,Y*2|0)),dx=X-cx[j];return dx*dx+Z*Z-q*q;};
    const mid0=su*TILT/K;
    for(let d=mid0+wide;d>=mid0-wide;d-=1.6){const f=F(d);if(!on&&f<=0){let a=d,b=d+1.6;for(let i=0;i<4;i++){const m=(a+b)/2;if(F(m)<=0)a=m;else b=m;}near=a;on=true;}else if(on&&f>0){far=d+.8;break;}}
    if(!on)continue;if(far<-98)far=mid0-wide;
    const i=y*W+x,Y=su*K+near*TILT,Z=near*K-su*TILT,j=max(0,Y*2|0),q=R(Y),slope=(R(Y+1)-R(Y-1))/2,dx=X-cx[min(RINGS-1,j)],nl=hypot(dx,q*slope,Z)||1,nx=dx/nl,ny=-q*slope/nl,nz=Z/nl,sx=nx,sy=-(ny*K-nz*TILT),sz=nz*K+ny*TILT;
    const thick=near-far,deep=1-exp(-thick/21),md=(near+far)/2,mY=su*K+md*TILT,low=clamp((mid-mY)/span,-1,1),side=clamp(dx/(half||1),-1,1),lit=max(0,sx*L[0]+sy*L[1]+sz*L[2]),gleam=-.36*sx-.62*sy+.697*sz,glare=.62*sx+.4*sy+.675*sz;
    // Skin that takes the light, depth that swallows it, and the light that has gone through and gathers below.
    let k=6.5+3.3*max(0,lit-.12)-1.5*deep+3*max(0,low*.8+side*.4-.15)*smooth(.1,.5,deep)*(1-.4*lit)-1.1*smooth(.1,.75,side)*(1-max(0,low))+.35*(grain(dx*2.1+S.u,(Y-foot)*2.4+S.v)-.5);
    if(sz<.3)k-=2.7*(1-sz/.3)*(sx+sy>0?1:.42);
    if(Y-foot<3.5&&!B.air&&sz>.2)k+=.6;
    BODY[i]=1;NEAR[i]=near;let c=clamp(k,1.2,9.4);
    if(gleam>.984&&abs(gleam-.9885)>.0012)c=11;else if(gleam>.962)c=max(c,9.3);
    // A soft spot low on the right, thrown back from the ground.
    if(glare>.984&&low>.18&&low<.72&&abs(low-.45)<.3-9*(1-glare))c=max(c,8.6);
    over(ink,i,tone(c),thick<9&&sz<.5?.86:.95);
    for(const b of bub){
      const u=x+.5-b.x,v=y+.5-b.y,d=hypot(u,v);if(d>b.r||b.d>near)continue;
      const sunk=clamp((near-b.d)/48),edge=d>b.r-1.05;
      if(edge)over(ink,i,u+v<0?C[11]:C[9],(u+v<0?.92:.5)*(1-sunk*.75));else over(ink,i,u+v>b.r*.4?C[10]:C[4],(u+v>b.r*.4?.55:.3)*(1-sunk*.7));
    }
  }
  // The edge of the body: a dark line where it turns from the light, a thinner one where it faces it.
  for(let y=y0;y<=y1;y++)for(let x=floor(OX-wide-7);x<=OX+wide+7;x++){
    const i=y*W+x;if(!BODY[i])continue;
    const lo=!BODY[i+W]||!BODY[i+1],hi=!BODY[i-W]||!BODY[i-1],h=(OY-y)*K;
    if(lo&&h>foot+1)ink[i]=C[2];else if(hi&&h>foot+3)ink[i]=C[4];
  }

  // 6. The face rides on the skin: round dark eyes set in a paler hollow, so that they stay clear against any ground.
  const ev=.49,eh=mix(foot,top,ev),er=R(eh),ex=max(7,er*.33),shut=!B.air&&B.age<4.8,blink=t>6.4&&t<8.8,wind=t>=SQUAT&&t<LIFT?seg(t,SQUAT,PUSH):0,lookY=B.air?(B.q<.42?-1.3:B.q>.66?1.5:0):0,lag=cx[floor(eh*2)];
  const [fx,fy]=see(lag,eh,sqrt(max(0,er*er-ex*ex))),high=clamp(8.6*(1+B.s*.75)-wind*3.4+(B.air&&B.q<.6?1.4:0),3,10.5);
  for(const s of [-1,1]){
    const x=fx+s*ex,y=fy;
    if(shut){for(let k=-3;k<=3;k++)for(let j=0;j<2;j++)dot(out,x-s*2.5+s*abs(k)*1.7+s*j,y+k,DARK);continue;}
    if(blink){for(let k=-3;k<=3;k++){dot(out,x+k,y+2.4-(k*k)*.16,DARK);dot(out,x+k,y+3.2-(k*k)*.16,DARK,abs(k)<3?1:.4);}continue;}
    const rx=2.75+(B.air?.25:0),ry=high/2,yy=y+lookY;
    for(let j=-7;j<=7;j++)for(let i=-5;i<=5;i++){
      const u=(i+.5)/rx,v=(j+.5)/ry,d=hypot(u,v),e=hypot((i+.5)/(rx+1.25),(j+.5)/(ry+1.25));
      if(d<=1)dot(out,x+i,yy+j,v>.45&&d<.86?C[3]:DARK);else if(e<=1)dot(out,x+i,yy+j,C[v<-.2?6:9],.55);
    }
    const gx=x-1.6+(lookY>0?.8:0),gy=yy-ry*.55+lookY*.3;dot(out,gx,gy,C[11]);dot(out,gx+1,gy,C[11]);if(high>5.5){dot(out,gx,gy+1,C[11]);dot(out,gx+1,gy+1,C[11]);dot(out,x+1,yy+ry*.45,C[9]);}
  }
  {
    const my=fy+high*.5+2.6+lookY*.5,mouth=B.air&&B.q<.76;
    if(mouth){const o=B.q<.5?2.5:1.9;for(let j=-3;j<=3;j++)for(let i=-3;i<=2;i++){const d=hypot((i+.5)/2.3,(j+.5)/o);if(d<=1)dot(out,fx+i,my+j,j>0?C[3]:DARK);}}
    else if(shut)for(let i=-4;i<=4;i++)dot(out,fx+i,my+1+(i&2?0:1),DARK);
    else for(let i=-3;i<=3;i++){const y=my-.13*i*i*(wind>.6?-.6:1);dot(out,fx+i,y,DARK);if(abs(i)<2)dot(out,fx+i,y+1,C[3]);}
    // Cheeks.
    if(!shut)for(const s of [-1,1])for(let i=-2;i<=1;i++){dot(out,fx+s*(ex+5.6)+i,fy+high*.5+1,C[10],.5);dot(out,fx+s*(ex+5.6)+i,fy+high*.5+2,C[10],i===-2||i===1?.2:.42);}
  }
  threads(true);drops(true);

  // 7. What falls back out of the parted neck, the climbing bubble as it bursts, spores.
  for(const [at,X,s] of [[PART+.2,-.5,2.3],[PART+3.4,2.5,1.7]]){
    const a=t-at;if(a<0||a>13)continue;const h0=raise(at)*(at<PART+1?.5:.96),h=h0-.71*a*a;
    if(h>1){const [x,y]=see(X,h,4);bead(x,y,s,.86,PI/2,1.15+.05*min(6,a));glow(out,x,y,8,LEAF,.18);}
    else{const b=a-sqrt(h0/.71),k=b/5;if(k<1)for(let q=0;q<14;q++){const w=q/14*TAU,e=3+13*k,[x,y]=see(X+cos(w)*e,1.2,4+sin(w)*e);if(grain(q*37,k*50)>.35*k+.2)dot(out,x,y,sin(w)>0?C[10]:C[8],1-k*.6);}if(k<.8)for(const e of [-1,1]){const [x,y]=see(X+e*(1+6*k),7*k-9*k*k+1,4);dot(out,x,y,C[10]);}}
  }
  if(t>=12&&t<17){const k=(t-12)/5,[x,y]=see(cx[floor(top*2)-2],top,0);for(let a=0;a<9;a++){const w=a/9*TAU+.3;if((a*5)%9>2+k*4)dot(out,x+cos(w)*(3+6*k),y+sin(w)*(2+4*k),C[11],1.1-k);}for(const s of [-1,1])dot(out,x+s*(2+8*k),y-3-11*k+9*k*k,C[9],1.2-k);glow(out,x,y,13,LIME,.32*(1-k));}
  for(const s of S.spores){
    const age=wrap(t-s.at),k=age/s.life;if(k>=1)continue;
    const x=OX+s.x+6*sin(age*.07+s.p),y=OY-5-s.up*age-.006*age*age,a=min(1,k*5)*min(1,(1-k)*3),tw=.6+.4*sin(age*.24+s.p);if(BODY[floor(y)*W+floor(x)])continue;
    dot(out,x,y,tw>.8?C[11]:C[9],a);dot(out,x,y+1,C[5],a*.8);if(s.big){dot(out,x+1,y,C[9],a);dot(out,x+1,y+1,C[5],a);}
    glow(out,x,y,s.big?15:10,LIME,(s.big?.3:.2)*a*tw);
  }
  // A glint on the crown at the height of the hop.
  if(B.q>.4&&B.q<.64){const k=sin(PI*seg(B.q,.4,.64)),[x,y]=see(-half*.44,mix(foot,top,.84),half*.3);for(let i=1;i<=1+5*k;i++)for(const [a,b] of [[i,0],[-i,0],[0,i],[0,-i]])dot(out,x+a,y+b,C[11],1-i/(3+5*k));dot(out,x,y,C[11]);glow(out,x,y,17,LIME,.35*k);}

  // 8. Light: green, from within; on the slime itself most of it is held back, so that its face stays as it was drawn.
  const [bx,by]=see(0,mid,0),beat=.93+.07*sin(ph*2);
  glow(out,bx,by,78,[48,160,80],.2*beat);glow(out,bx,by+4,44,LEAF,.13);glow(out,OX,OY,pool*1.7,LEAF,(.16+.08*(1-foot/HOP))*beat,.34);
  if(!B.air&&B.age<14)glow(out,OX,OY-3,82,LIME,.3*exp(-B.age*.32),.5);
  for(let i=0;i<W*H;i++)if(BODY[i]&&out.light[i]){const v=out.light[i];out.light[i]=(v&255)*.3|((v>>>8&255)*.3)<<8|((v>>>16&255)*.3)<<16;}
  // The landing halo extends farther than the puddle. Finish the light
  // falloff within the lower margin without moving the contact point.
  for(let d=0;d<8;d++){
    const k=smooth(0,8,d);
    for(let i=(H-1-d)*W,end=i+W;i<end;i++){
      const v=out.light[i];
      if(v)out.light[i]=Math.round((v&255)*k)|Math.round((v>>>8&255)*k)<<8|Math.round((v>>>16&255)*k)<<16;
    }
  }
  return out;
}
