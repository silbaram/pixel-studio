// A second drawing of pickups/gem-spin, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the brilliant-cut ruby and its measures, its reds, half a turn and one slow bob in 72 frames,
// the star that flares on the crown at frames 18 and 54, eight sparkles at the places and moments the seed gives them,
// three lights that circle on the floor and the shadow that narrows as the stone rises.
// New: the stone is a solid of cut planes that light goes into. For every cell the way in is bent, followed from facet
// to facet and out again, so that the far facets are seen through the near ones and the deep ones are darker. The
// crown throws light back as each facet swings round to it, and hands it on over the ridge to the next.
// The lights on the floor are light and nothing else: thin, and gone when the light is off.
import {clamp,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=128,H=128,OX=64,OY=112,T=72,{sin,cos,floor,round,min,max,abs,sqrt,hypot,imul,atan2,exp,PI}=Math,TAU=PI*2;
const RED=ramp('#16040e #2a0716 #3e0a1e #5a0c26 #760e2e #971235 #b8163c #d22446 #ec3250 #f6536a #ff7482 #ff9ca5 #ffc4c8 #ffe2e4 #ffffff'),INK=ramp('#0b0814')[0];
const wrap=(t,n=T)=>((t%n)+n)%n,pick=v=>RED[clamp(round(v),0,14)];
// The dice of the original, so that the sparkles come where and when they came there.
const chance=(...ns)=>{let h=0x9e3779b9;for(const n of ns){h=imul(h^(n|0),0x85ebca6b);h^=h>>>13;h=imul(h,0xc2b2ae35);h^=h>>>16;}return (h>>>0)/4294967296;};

// The cut: a table, eight crown facets with steeper ones between them, a girdle, and the same again down to the point.
const R=15.9,CROWN=6.9,PAV=19,GIRDLE=1.8,FLAT=.35,TABLE=0,MAIN=1,HALF=2,BELT=3,CUT=[[0,1,0,CROWN+GIRDLE/2,TABLE]];
{
  const cs=atan2(CROWN,R*FLAT),ps=atan2(PAV,R);
  for(let i=0;i<16;i++){
    const a=i*PI/8,half=i%2,c=half?cs+.16:cs,p=half?ps-.1:ps;
    CUT.push([sin(c)*cos(a),cos(c),sin(c)*sin(a),R*sin(c)*(half?1.012:1)+GIRDLE/2*cos(c),half?HALF:MAIN],[cos(a),0,sin(a),R,BELT],
      [sin(p)*cos(a),-cos(p),sin(p)*sin(a),R*sin(p)*(half?1.03:1)+GIRDLE/2*cos(p),half?5:4]);
  }
}
const unit=(x,y,z)=>{const l=hypot(x,y,z);return [x/l,y/l,z/l];};
const TILT=.25,CT=cos(TILT),ST=sin(TILT),[LX,LY,LZ]=unit(-.62,.66,.42),BEND=1.7;
// Where a crown facet has to look to throw the lamp at the eye: to the left in front. The steep ones between have their
// own direction, half way round to the next, so that the light passes from a broad facet to a steep one and on. Last, a
// softer lamp to the right: it comes when the one on the left has gone.
const CATCH=[[0,-.72,.69],[.16,-.72,.69],[0,.38,.92]].map(([more,e,g])=>{const c=atan2(CROWN,R*FLAT)+more,x=sin(c)*e,z=sin(c)*g,y=cos(c);return unit(x,y*CT-z*ST,y*ST+z*CT);});
// What is seen in a direction: a lamp up to the left, a little sky, and a faint warmth from below.
const around=(x,y,z)=>{const k=max(0,x*LX+y*LY+z*LZ);return .1+.2*max(0,y)+.85*k*k*k+.25*max(0,-y*.5+x*.5)**2;};

function inside(P,x,y,z,n){
  // in: the eye looks along -z
  const e=1/BEND,c1=n[2],k=e*c1-sqrt(1-e*e*(1-c1*c1));let dx=n[0]*k,dy=n[1]*k,dz=-e+n[2]*k,way=0,v=.05;
  for(let turn=0;turn<3;turn++){
    let t=1e9,q=null;for(const p of P){const nd=p[0]*dx+p[1]*dy+p[2]*dz;if(nd<1e-6)continue;const s=(p[3]-p[0]*x-p[1]*y-p[2]*z)/nd;if(s<t&&s>-1e-3){t=s;q=p;}}
    if(!q)break;
    x+=dx*t;y+=dy*t;z+=dz*t;way+=max(0,t);const c=q[0]*dx+q[1]*dy+q[2]*dz,s2=BEND*BEND*(1-c*c);
    if(s2<1&&turn){const o=sqrt(1-s2)-BEND*c;v=around(dx*BEND+q[0]*o,dy*BEND+q[1]*o,dz*BEND+q[2]*o);break;}
    dx-=2*c*q[0];dy-=2*c*q[1];dz-=2*c*q[2];
  }
  return v*exp(-way*.009);
}

function stone(f,cx,cy,spin){
  const cs=cos(spin),sn=sin(spin),P=CUT.map(([a,b,c,d,kind])=>{const x=a*cs-c*sn,z=a*sn+c*cs;return [x,b*CT-z*ST,b*ST+z*CT,d,kind];});
  const S=19,N=2*S+6,at=new Int8Array(N*N).fill(-1),tone=new Float32Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const x=i-N/2+.5,y=N/2-14-j-.5+6;let z=1e9,back=-1e9,h=-1,out=false;
    for(let k=0;k<P.length;k++){const p=P[k],v=p[3]-p[0]*x-p[1]*y;if(abs(p[2])<1e-6){if(v<0)out=true;continue;}const s=v/p[2];if(p[2]>0){if(s<z){z=s;h=k;}}else if(s>back)back=s;}
    if(out||z<back)continue;
    const p=P[h],kind=p[4],o=j*N+i,lam=max(0,p[0]*LX+p[1]*LY+p[2]*LZ);let c=6.5*inside(P,x,y,z,p);
    if(kind<=BELT){
      // the crown: each facet is a trifle domed, so the lamp slides over it and on to the next
      const w=kind===TABLE?.006:.014,[HX,HY,HZ]=CATCH[kind===HALF?1:0],[nx,ny,nz]=unit(p[0]+x*w,p[1]+(y-4)*w*.6,p[2]),g=max(0,nx*HX+ny*HY+nz*HZ),[JX,JY,JZ]=CATCH[2];
      c+=2.3+5.9*lam**1.5+(kind===HALF?4.6*g**80:4.6*g**80+4.4*max(0,nx*JX+ny*JY+nz*JZ)**110)+1.2*g**14;if(kind===BELT)c=8+4.2*lam;
    }else c+=1.9+6.6*max(0,(p[0]*LX-p[1]*LY*.6+p[2]*LZ)/hypot(p[0],p[1]*.6,p[2]))**2.2;
    at[o]=h;tone[o]=c;
  }
  // a corner of the table that sticks out at the top by a cell or two is taken off
  for(let j=1;j<N/2;j++){let k=0;for(let i=0;i<N;i++)k+=at[j*N+i]>=0;if(k&&k<5)at.fill(-1,j*N,j*N+N);if(k>4)break;}
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
    const o=j*N+i,X=cx+i-N/2,Y=cy+j-(N/2-8);
    if(at[o]<0){if(at[o-1]>=0||at[o+1]>=0||at[o-N]>=0||at[o+N]>=0)dot(f,X,Y,RED[1]);continue;}
    // a ridge catches light where the facet above or to the left of it ends
    const h=at[o],a=at[o-1],b=at[o-N];let c=tone[o];
    if((a>=0&&a!==h)||(b>=0&&b!==h))c+=P[h][4]===BELT?0:P[h][4]<=HALF?2:1.4;
    dot(f,X,Y,pick(clamp(c,1,14)));
  }
}

// A sparkle: white in the middle, red at the ends, so that it shows on a pale ground too.
function glint(f,x,y,n,tip){
  x=floor(x);y=floor(y);
  for(let d=n;d>0;d--)for(const [i,j] of [[d,0],[-d,0],[0,d],[0,-d]])dot(f,x+i,y+j,RED[d>n*.6?tip:d>1?tip+2:12]);
  if(n>2)for(const [i,j] of [[1,1],[-1,1],[1,-1],[-1,-1]])dot(f,x+i,y+j,RED[n>4?11:tip+1]);
  if(n>0)dot(f,x,y,RED[14]);
}
// Red light, with next to no green or blue: it tints a pale ground and does not bleach it.
function gleam(f,x,y,rx,ry,[a,b,c],k,air,solid){
  for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i,q=(1-d*d)**2.2*k*mix(air,solid,(f.color[o]>>>24)/255)*min(1,min(i,W-1-i,j,H-1-j)/10),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;
  }
}
// Light that has come through the stone, on the floor: a flat pool with a thin line in it, to a fraction of a cell.
function streak(f,x,y,rx,k){
  for(let j=floor(y-3);j<=y+3;j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const p=(i+.5-x)/rx,q=j+.5-y,d=1-p*p-(q/2.6)**2;if(d<=0)continue;
    const o=j*W+i,s=min(1,(f.color[o]>>>24)/200),a=k*(.34*d**1.5+.62*(1-p*p)**1.8*exp(-((q/.7)**2))),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(mix(120,240,s)*a))|min(255,(l>>>8&255)+round(mix(6,74,s)*a))<<8|min(255,(l>>>16&255)+round(mix(16,92,s)*a))<<16;
  }
}

export function render(n,seed=6){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)),ph=t/T,high=38+3.6*sin(ph*TAU),cy=OY-round(high),lift=(high/2-17)/4;
  const wide=16-lift*3,dark=.8-lift*.2;
  for(let j=-3;j<=3;j++)for(let i=-20;i<=20;i++){const d=hypot((i+.5)/wide,j/2.8);if(d<1)dot(f,OX+i,OY+j,INK,(d<.62?1:.55)*dark);}
  gleam(f,OX,cy+1,36,36,[190,6,36],.42,.62,0);
  stone(f,OX,cy,ph*PI);
  // the three lights go round on the floor: bright as they pass in front, faint behind
  for(let k=0;k<3;k++){const a=ph*TAU*2+k*TAU/3,near=.5+.5*cos(a);streak(f,OX+sin(a)*19,OY+.2+cos(a)*2.4,8+4*near,smooth(.05,.9,near));}
  // the star on the crown, twice a loop
  const fk=max(0,1-abs(wrap(ph*2,1)-.5)/.1);
  if(fk>0){glint(f,OX-6,cy-5,round(7*(1-(1-fk)**2)),9);gleam(f,OX-6,cy-5,24,24,[220,14,50],.5*fk,.5,.25);}
  for(let i=0;i<8;i++){
    const life=12,age=wrap(t-i/8*T-chance(i,seed,3)*3);if(age>life)continue;
    const a=chance(i,seed,1)*TAU+i*2.4,d=20+chance(i,seed,2)*14,k=sin(age/life*PI),x=OX+cos(a)*d,y=cy+sin(a)*d*.8-age*.4;
    glint(f,x,y,round(4.8*k*(.6+.4*chance(i,9))),i%3?8:7);gleam(f,x+.5,y+.5,10,10,[210,20,50],.24*k,.6,.1);
  }
  return f;
}
