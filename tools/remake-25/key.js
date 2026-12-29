// A second drawing of pickups/key-glint, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the silver key and its measures (a round bow with a hole, a collar, a thin shaft, a bit with
// a notch), its steel blues, one bob and one rock in 60 frames, the glint that leaves the bow at frame 11 and the tip
// at frame 30, the star and nine sparks there, four idle twinkles at the places and moments the seed gives them.
// New: the key is worked silver, a relief whose every cell knows which way it faces: a twisted bow with beads on it and
// four cusps on the inner side of its open hole, turned rings on the collar and the shaft, two teeth with sloping edges. The glint is a lamp that runs close over the metal, so that every ring and bead throws it back in its turn.
// The sparks differ in weight: the heavy ones drop, strike the floor and hop; the light ones hang, drift and go out.
import {clamp,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=144,H=120,OX=72,OY=108,T=60,{sin,cos,floor,round,min,max,abs,sqrt,hypot,imul,atan2,exp,PI}=Math,TAU=PI*2;
const STEEL=ramp('#0e1018 #181c28 #222838 #2f3850 #3c4660 #4d5a78 #5e6d8e #7585a5 #8c9cbc #a4b3cf #bccae2 #d1dcf1 #e6eeff #f4f8ff #ffffff'),INK=ramp('#0b0814')[0];
const wrap=(t,n=T)=>((t%n)+n)%n,pick=v=>STEEL[clamp(round(v),0,14)];
// The dice of the original, so that twinkles and sparks come where and when they came there.
const chance=(...ns)=>{let h=0x9e3779b9;for(const n of ns){h=imul(h^(n|0),0x85ebca6b);h^=h>>>13;h=imul(h,0xc2b2ae35);h^=h>>>16;}return (h>>>0)/4294967296;};

// The key in its own axes: u along the shaft, the middle of the bow at 0, the tip at 35; v across it.
const MID=16,TIP=35,ball=(d,r)=>d<r?sqrt(r*r-d*d):-1,rod=(v,r)=>abs(v)<r?sqrt(r*r-v*v):-1;
// How high the metal stands at a place, or less than 0 where there is none.
function relief(u,v){
  const r=hypot(u,v),a=atan2(v,u);let h=-1;
  // the bow: a round ring, open in the middle, with a soft twist in the metal
  if(abs(r-8)<2.2)h=max(h,ball(abs(r-8),2.2)+.32*sin(a*9+(r-8)*.9));
  // four small cusps on its inner side, which leave the hole open
  if(r<7&&r>3){const b=wrap(a+PI/4,PI/2)-PI/4;h=max(h,ball(hypot(r*cos(b)-5.2,r*sin(b)),1.35)+.25);}
  for(const [x,y,z] of [[-11.2,0,1.9],[0,-11,1.6],[0,11,1.6]])h=max(h,ball(hypot(u-x,v-y),z)+.3);
  // the collar: three turned rings, the middle one the widest
  if(u>9&&u<15.4)for(const [x,w,s] of [[10.4,1.2,3.3],[12.3,1.2,4.4],[14.2,1.1,3.1]]){const d=abs(u-x)/w;if(d<1&&abs(v)<s)h=max(h,sqrt(s*s-v*v)*.8*sqrt(1-d*d*.7));}
  // the shaft, with a ring before the bit, and the tip
  if(u>8&&u<TIP)h=max(h,rod(v,2.1+(abs(u-22.4)<.9?1:0)));
  h=max(h,ball(hypot(u-TIP,v),2.1));
  // the bit: two teeth of a plate with sloping edges, the first one longer
  if(u>24.6&&u<34.8&&v>1){
    const first=u<29.7,low=first?10:8.4,gap=v>4.8&&abs(u-29.7)<1.25,e=min(u-24.6,34.8-u,low-v,v>4?abs(u-29.7)-1.25:9);
    if(v<low&&!gap)h=max(h,min(1.7,.4+e*.75));
  }
  return h;
}

const LX=-.5,LY=-.62,LZ=.605;
// The key drawn at (cx, cy), leaning by `a`; `gu` is where the glint is along it, `gk` how strong.
function key(f,cx,cy,a,gu,gk){
  const ca=cos(a),sa=sin(a),S=34,N=2*S+1,on=new Uint8Array(N*N),put=[];
  for(let j=-26;j<=26;j++)for(let i=-S;i<S;i++){
    const x=i+.5,y=j+.5,u=x*ca+y*sa+MID,v=y*ca-x*sa,h=relief(u,v);if(h<0)continue;
    // which way the metal faces, from the slope of the relief; past its edge it falls away
    const e=.6,at=(p,q)=>max(-.4,relief(p,q)),gx=(at(u-e,v)-at(u+e,v))/(2*e),gy=(at(u,v-e)-at(u,v+e))/(2*e),l=sqrt(gx*gx+gy*gy+1);
    const nu=gx/l,nv=gy/l,nz=1/l,nx=nu*ca-nv*sa,ny=nu*sa+nv*ca,lam=nx*LX+ny*LY+nz*LZ;
    // silver: a bright sky above, a dark line where the horizon stands in it, a dull floor below
    const up=-2*nz*ny;let c=3.9+6.6*max(0,lam)+3.4*max(0,lam)**9+1.5*max(0,up)-2.1*max(0,1-abs(up+.35)*3.2);
    if(gk>0){
      // the glint: a lamp close over the metal, a slanted bar of light under it and a tail that cools behind
      const du=gu-u,dv=-2.5-v,dh=6.5-h,d=hypot(du,dv,dh),lit=max(0,(nu*du+nv*dv+nz*dh)/d),bar=abs(u+v*.45-gu);
      c+=gk*(6.5*lit**3*exp(-((du/5.5)**2))+(bar<1.5?4.5:bar<3?2:0)+(du>0?1.4*exp(-du/8):0));
    }
    put.push(i,j,c);on[(j+S)*N+i+S]=1;
  }
  for(let j=-27;j<=27;j++)for(let i=-S+1;i<S;i++){const o=(j+S)*N+i+S;if(!on[o]&&(on[o-1]||on[o+1]||on[o-N]||on[o+N]))dot(f,cx+i,cy+j,STEEL[1]);}
  for(let k=0;k<put.length;k+=3)dot(f,cx+put[k],cy+put[k+1],pick(clamp(put[k+2],2,14)));
}

// A twinkle: white in the middle, steel at the ends, so that it shows on a pale ground too.
function glint(f,x,y,n,tip){
  x=floor(x);y=floor(y);
  for(let d=n;d>0;d--)for(const [i,j] of [[d,0],[-d,0],[0,d],[0,-d]])dot(f,x+i,y+j,STEEL[d>n*.6?tip:d>1?tip+2:12]);
  if(n>2)for(const [i,j] of [[1,1],[-1,1],[1,-1],[-1,-1]])dot(f,x+i,y+j,STEEL[n>4?11:tip+1]);
  if(n>0)dot(f,x,y,STEEL[14]);
}
// Cold light, mostly blue: it tints a pale ground and does not bleach it.
function gleam(f,x,y,rx,ry,[a,b,c],k,air,solid){
  for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i,q=(1-d*d)**2.2*k*mix(air,solid,(f.color[o]>>>24)/255)*min(1,min(i,W-1-i,j,H-1-j)/10),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;
  }
}

const pose=ph=>[38+3.2*sin(ph*TAU),.42+.11*sin(ph*TAU+.9)],BURST=28.8;
const place=(u,v,cy,a)=>[OX+(u-MID)*cos(a)-v*sin(a),cy+(u-MID)*sin(a)+v*cos(a)];
// The sparks of one seed: launched as in the original, then each flies by its own weight. For every quarter of a frame
// the place, and the moments at which a heavy one strikes the floor.
const sparks=keep(seed=>{
  const [high,a]=pose(BURST/T),[tx,ty]=place(TIP,0,-high,a),all=[];
  for(let i=0;i<9;i++){
    const heavy=i%3===0,light=i%3===2,sp=50+chance(i,seed,1)*90,an=a+(chance(i,seed,2)-.5)*2.2,late=chance(i,seed,5)*1.5;
    const [drag,g,life]=heavy?[1.1,760,24+chance(i,seed,4)*6]:light?[4.6,95,20+chance(i,seed,4)*9]:[2.5,560,12+chance(i,seed,4)*9];
    let x=tx-OX,y=ty,vx=cos(an)*sp*(light?1.25:1),vy=sin(an)*sp-50-(light?22:0);const way=[],hits=[],dt=1/120;let lies=false;
    for(let k=0;k<=life*4;k++){
      way.push(x,y);vx-=vx*(drag+14*smooth(40,60,x))*dt;if(!lies)vy+=(g-vy*drag)*dt;x+=vx*dt;y+=vy*dt;
      if(y>-1){if(!heavy)break;y=-1;if(!lies)hits.push([k/4,x,min(1,vy/170)]);vy*=-.46;vx*=.62;if(vy>-26){vy=0;lies=true;}}
    }
    all.push({heavy,light,late,life:min(life,way.length/8),way,hits,beat:chance(i,seed,6)*TAU});
  }
  return all;
});

export function render(n,seed=7){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)),ph=t/T,[high,a]=pose(ph),cy=OY-round(high),q=(ph-.18)/.32;
  const run=q>0&&q<1,gu=run?-10+49*(.5-.5*cos(PI*q)):-99,gk=run?smooth(0,.12,q):0,dark=.8-(high/2-17.4)*.06;
  for(let j=-3;j<=3;j++)for(let i=-24;i<=24;i++){const d=hypot((i+.5)/20,j/2.8);if(d<1)dot(f,OX+i,OY+j,INK,(d<.62?1:.55)*dark);}
  gleam(f,OX,cy,42,34,[46,66,122],.34,.62,0);
  key(f,OX,cy,a,gu,gk);
  for(let i=0;i<4;i++){
    const age=wrap(t-(i+.6)/4*T);if(age>12)continue;
    const an=chance(i,seed,8)*TAU,d=18+chance(i,seed,9)*12,k=sin(age/12*PI),x=OX+cos(an)*d,y=cy+sin(an)*d*.8-age*.4;
    glint(f,x,y,round(3.8*k),i%2?6:7);gleam(f,x+.5,y+.5,10,10,[40,80,170],.3*k,.6,.1);
  }
  // light goes with the glint
  if(run){const [x,y]=place(clamp(gu,0,TIP),0,cy,a);gleam(f,x,y,19,19,[48,80,164],.38*sin(q*PI),.6,.12);}
  // it leaves the tip: a star, and sparks
  const at=wrap(t-BURST),[tx,ty]=place(TIP,0,cy,a);
  if(at<9){const k=1-at/9;glint(f,tx,ty,round(9*k),6);gleam(f,tx,ty,22,22,[46,84,180],.42*k,.6,.15);}
  for(const s of sparks(seed)){
    const age=at-s.late;if(age<0||age>=s.life)continue;
    const k=1-age/s.life,spot=b=>{const o=clamp(round(b*4),0,s.way.length/2-1)*2;return [OX+s.way[o],OY+s.way[o+1]];},[x,y]=spot(age);
    if(s.light){
      // a flake: it turns as it drifts, now a point, now a small star
      const wink=.5+.5*sin(age*1.1+s.beat);glint(f,x,y,k>.2&&wink>.3?(wink>.75?2:1):0,6);dot(f,x,y,STEEL[k>.3?14:9]);
    }else{
      const long=s.heavy?3.4:2.4;for(let b=long;b>0;b-=.25){const [p,r]=spot(max(0,age-b)),c=STEEL[round(mix(9,5,b/long))],d=b>long*.6?.65:1;dot(f,p,r,c,d);if(s.heavy&&b<2)dot(f,p-1,r,c,d);}
      if(s.heavy){for(const [i,j] of [[0,-1],[-1,0],[0,1],[1,0]])dot(f,x+i,y+j,STEEL[k>.4?7:5]);dot(f,x,y,STEEL[k>.2?14:11]);dot(f,x-1,y-1,STEEL[k>.4?13:9]);dot(f,x-1,y,STEEL[k>.4?14:9]);dot(f,x,y-1,STEEL[k>.4?14:9]);}
      else dot(f,x,y,STEEL[k>.3?14:10]);
    }
    gleam(f,x,y,s.heavy?8:6,s.heavy?8:6,[44,76,150],.28*k,.6,.2);
    for(const [when,p,g] of s.hits){const w=age-when;if(w<0||w>5)continue;const r=1.5+w*1.3*g;for(const e of [-1,1])for(let c=0;c<2;c++)dot(f,OX+p+e*(r+c),OY-w*.35+(c?0:.6),STEEL[c?6:10],(1-w/6)*g);gleam(f,OX+p,OY,12,3,[56,84,150],.45*g*(1-w/6),.5,.8);}
  }
  return f;
}
