// A second drawing of pickups/key-glint, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the silver key and its measures (a round bow with a hole, a collar, a thin shaft, a bit with
// a notch), its steel blues, one bob and one rock in 60 frames, the glint that leaves the bow at frame 11 and reaches
// the tip at frame 27, four idle twinkles at the places and moments the seed gives them.
// New: the key is worked silver, a relief whose every cell knows which way it faces: a twisted bow with beads on it and
// four cusps on the inner side of its open hole, turned rings on the collar and the shaft, two teeth with sloping edges.
// The glint is a lamp that runs close over the metal, so that every ring and bead throws it back in its turn.
// Refined after the first drawing (key.js): nothing leaves the metal any more. The sparks that fell from the tip like
// water, their trails and the marks they left on the floor are gone. The glint ends on the key itself: it slips over the
// tip on to the edge of the second tooth, another comes to meet it round the first, and both go out in the notch.
import {clamp,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=144,H=120,OX=72,OY=108,T=60,{sin,cos,floor,round,min,max,abs,sqrt,hypot,imul,atan2,exp,PI}=Math,TAU=PI*2;
const STEEL=ramp('#0e1018 #181c28 #222838 #2f3850 #3c4660 #4d5a78 #5e6d8e #7585a5 #8c9cbc #a4b3cf #bccae2 #d1dcf1 #e6eeff #f4f8ff #ffffff'),INK=ramp('#0b0814')[0];
const wrap=(t,n=T)=>((t%n)+n)%n,pick=v=>STEEL[clamp(round(v),0,14)];
// The dice of the original, so that the twinkles come where and when they came there.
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

// The way of the last light along the edges of the teeth, in the key's own axes: over the tip and down the second tooth,
// and from the other side under the first and up its dark edge. Both end in the notch.
const EDGES=[[27,9,1,[[36.4,-1],[36.5,1.1],[34.3,2.6],[34.3,7.8],[31.3,7.8],[31.3,5.4]]],[32,10,1,[[25.2,8.2],[25.4,9.4],[28.1,9.4],[28.2,5],[29.7,3.6]]]].map(([from,life,power,way])=>{
  let long=0;const at=way.map((p,i)=>long+=i?hypot(p[0]-way[i-1][0],p[1]-way[i-1][1]):0);
  return {from,life,power,long,spot:d=>{d=clamp(d,0,long);let i=1;while(i<way.length-1&&at[i]<d)i++;const k=(d-at[i-1])/(at[i]-at[i-1]);return [mix(way[i-1][0],way[i][0],k),mix(way[i-1][1],way[i][1],k)];}};
});
// Where that light stands at frame `t`: for each edge its head and what cools behind it, as places with a strength.
function embers(t){
  const all=[];
  for(const e of EDGES){
    const age=t-e.from;if(age<0||age>e.life)continue;
    const head=e.long*age/(e.life-1.5),k=e.power*min(1,(age+1)/2)*(1-smooth(e.life-4,e.life,age));
    for(let b=0;b<6;b++)if(head-b*1.1>=0||!b)all.push([...e.spot(head-b*1.1),k*(1-b*.16)]);
  }
  return all;
}

const LX=-.5,LY=-.62,LZ=.605;
// The key drawn at (cx, cy), leaning by `a`; `gu` is where the glint is along it, `gk` how strong, `last` the light on
// the teeth.
function key(f,cx,cy,a,gu,gk,last){
  const ca=cos(a),sa=sin(a),S=34,N=2*S+1,on=new Uint8Array(N*N),put=[];
  for(let j=-26;j<=26;j++)for(let i=-S;i<S;i++){
    const x=i+.5,y=j+.5,u=x*ca+y*sa+MID,v=y*ca-x*sa,h=relief(u,v);if(h<0)continue;
    // which way the metal faces, from the slope of the relief; past its edge it falls away
    const e=.6,at=(p,q)=>max(-.4,relief(p,q)),gx=(at(u-e,v)-at(u+e,v))/(2*e),gy=(at(u,v-e)-at(u,v+e))/(2*e),l=sqrt(gx*gx+gy*gy+1);
    const nu=gx/l,nv=gy/l,nz=1/l,nx=nu*ca-nv*sa,ny=nu*sa+nv*ca,lam=nx*LX+ny*LY+nz*LZ;
    // silver: a bright sky above, a dark line where the horizon stands in it, a dull floor below
    const up=-2*nz*ny;let c=3.9+6.6*max(0,lam)+3.4*max(0,lam)**9+1.5*max(0,up)-2.1*max(0,1-abs(up+.35)*3.2);
    if(gk>0){
      // the glint: a lamp close over the metal, a slanted bar of light under it, softer on the flat of the
      // teeth so that they keep their shape, and a tail that cools behind
      const du=gu-u,dv=-2.5-v,dh=6.5-h,d=hypot(du,dv,dh),lit=max(0,(nu*du+nv*dv+nz*dh)/d),bar=abs(u+v*.45-gu);
      c+=gk*(6.5*lit**3*exp(-((du/5.5)**2))+(bar<1.5?4.5:bar<3?2:0)*(1-.5*smooth(22,27,u))+(du>0?1.4*exp(-du/8):0));
    }
    // the last light clings to the slope of an edge and hardly touches the flat of the metal
    if(last.length&&u>22){let k=0;for(const [p,q,w] of last)k=max(k,w*exp(-(((u-p)**2+(v-q)**2)/4)));c+=k*mix(2,9,smooth(.1,.5,hypot(gx,gy)));}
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

const pose=ph=>[38+3.2*sin(ph*TAU),.42+.11*sin(ph*TAU+.9)];
const place=(u,v,cy,a)=>[OX+(u-MID)*cos(a)-v*sin(a),cy+(u-MID)*sin(a)+v*cos(a)];

export function render(n,seed=7){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)),ph=t/T,[high,a]=pose(ph),cy=OY-round(high),q=(ph-.18)/.32;
  const run=q>0&&q<1,gu=run?-10+49*(.5-.5*cos(PI*q)):-99,gk=run?smooth(0,.12,q):0,dark=.8-(high/2-17.4)*.06;
  for(let j=-3;j<=3;j++)for(let i=-24;i<=24;i++){const d=hypot((i+.5)/20,j/2.8);if(d<1)dot(f,OX+i,OY+j,INK,(d<.62?1:.55)*dark);}
  gleam(f,OX,cy,42,34,[46,66,122],.34,.62,0);
  key(f,OX,cy,a,gu,gk,embers(t));
  for(let i=0;i<4;i++){
    const age=wrap(t-(i+.6)/4*T);if(age>12)continue;
    const an=chance(i,seed,8)*TAU,d=18+chance(i,seed,9)*12,k=sin(age/12*PI),y=cy+sin(an)*d*.8-age*.4;
    // one that would stand in the air before the teeth, as if it had been thrown from them, winks on the other side
    const far=cos(an)*d,x=OX+(hypot(far-19,sin(an)*d*.8-10)<15?-far:far);
    glint(f,x,y,round(3.8*k),i%2?6:7);gleam(f,x+.5,y+.5,10,10,[40,80,170],.3*k,.6,.1);
  }
  // light goes with the glint
  if(run){const [x,y]=place(clamp(gu,0,TIP),0,cy,a);gleam(f,x,y,19,19,[48,80,164],.38*sin(q*PI),.6,.12);}
  // where it turns a corner of the metal it winks: once on the tip, once under the first tooth
  for(const [when,u,v,n] of [[28,36,0,3],[35,25.6,9,3]]){
    const k=1-abs(t-when-1)/2.5;if(k<=0)continue;const [x,y]=place(u,v,cy,a);glint(f,x,y,round(n*k),6);gleam(f,x,y,9,9,[44,76,150],.26*k,.45,.12);
  }
  return f;
}
