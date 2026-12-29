// A second drawing of pickups/coin-spin, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the thick gold coin that turns once in 48 frames and bobs over its shadow, its size and gold,
// the flash that crosses the face at frames 21 and 45, the glint on its rim, five twinkles at the places and moments the
// seed gives them, the shadow that narrows as the coin turns edge-on.
// New: the coin is a solid disc and every cell of it is looked up on that solid. Its faces are struck in relief: a
// rounded rim, a sunk field, a five-pointed star of ten slopes, each with its own light; the back has rays round the
// star. The edge is milled, and its grooves run round with the coin. Seen a little from above, the disc leans as it
// turns.
// Refined after the first drawing (spin.js), on the floor only: what the faces throw back is no longer painted there in
// grains of gold but is light and nothing else, a thin streak that glides once across for the front and once for the back.
// It lengthens and fades towards the ends of its way, and with the light off only the shadow is left.
import {clamp,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=112,H=112,OX=56,OY=96,T=48,R=14,HALF=3,{sin,cos,floor,round,min,max,abs,sqrt,hypot,imul,atan2,exp,PI}=Math,TAU=PI*2;
const GOLD=ramp('#1e1206 #341f07 #4a2c08 #683f0a #86520c #a56b0f #c48412 #da9c1b #f0b424 #f8ca45 #ffe066 #ffeb95 #fff6c4 #fffbe2 #ffffff');
const wrap=(t,n=T)=>((t%n)+n)%n,pick=v=>GOLD[clamp(round(v),0,14)];
// The dice of the original, so that the twinkles come where and when they came there.
const chance=(...ns)=>{let h=0x9e3779b9;for(const n of ns){h=imul(h^(n|0),0x85ebca6b);h^=h>>>13;h=imul(h,0xc2b2ae35);h^=h>>>16;}return (h>>>0)/4294967296;};

// Light from the top left and in front, and half way from there to the eye.
const LX=-.552,LY=.452,LZ=.702,HX=LX/hypot(LX,LZ+1),HZ=(LZ+1)/hypot(LX,LZ+1);
// The star: its points at `far`, its notches at `near`. Each arm is a ridge with a slope on either side.
const FAR=9,NEAR=3.9,FIFTH=TAU/5,NX=NEAR*cos(FIFTH/2),NY=NEAR*sin(FIFTH/2),SIDE=hypot(FAR-NX,NY),SX=NY/SIDE,SY=(FAR-NX)/SIDE;
function star(u,v){
  let a=atan2(u,v);const arm=round(a/FIFTH);a-=arm*FIFTH;const r=hypot(u,v),x=r*cos(a),y=r*sin(a),inside=(FAR-x)*SX-abs(y)*SY;
  // which way its slope looks, back in the coin's own axes
  const s=y<0?-1:1,c=cos(arm*FIFTH),q=sin(arm*FIFTH),nx=SX,ny=SY*s;return [inside,ny*c+nx*q,nx*c-ny*q];
}

// The coin turned by `m`: the columns are its right, its up and its axis, as the eye sees them.
function coin(f,cx,cy,m,sweep){
  const [ux,uy,uz,vx,vy,vz,ax,ay,az]=m,S=R+HALF+3,put=[],full=new Uint8Array((2*S+1)**2);let flash=0;
  const see=(a,b,c)=>[a*ux+b*vx+c*ax,a*uy+b*vy+c*ay,a*uz+b*vz+c*az],side=az<0?-1:1;
  for(let j=-S;j<S;j++)for(let i=-S;i<S;i++){
    const x=i+.5,y=-j-.5;let c=-1;
    const z=abs(az)<1e-4?1e9:(side*HALF-ax*x-ay*y)/az,u=x*ux+y*uy+z*uz,v=x*vx+y*vy+z*vz,r=hypot(u,v);
    if(r<=R&&abs(az)>.05){
      // a face; `lam` is the light on it as a whole, `n` the slope of what is struck into it
      const lam=ax*side*LX+ay*side*LY+az*side*LZ,w=u*side;let a=0,b=0,lift=0;
      const [deep,sx,sy]=star(w,v);
      if(r>R-3.1){const k=(r-(R-1.7))/1.5;a=u/r*k*.85;b=v/r*k*.85;lift=1.1;}
      else if(deep>0){a=sx*side*.62;b=sy*.62;lift=2.5-(deep<.55?.6:0);}
      else{lift=r>R-4.2?-2.7:-1.5;if(side<0&&r>5)lift+=sin(atan2(w,v)*20)>.1?.55:-.75;if(deep>-1.05&&(sx*side*.6-sy*.8)>.1)lift-=1.3;}
      const n=see(a,b,side),l=hypot(...n),lit=(n[0]*LX+n[1]*LY+n[2]*LZ)/l;
      c=3.6+6*max(0,lam)+9.5*(lit-lam)+lift;
      // the flash: the face is a trifle domed, so it runs across
      const tx=ax*side+w*side/R*.3*abs(az),tz=az*side,sp=max(0,(tx*HX+tz*HZ)/hypot(tx,tz))**130;flash=max(flash,sp);c+=sp*(deep>0||r>R-3.1?6.2:5);
      // and a band of sky that always slides over the metal
      const q=(w*.8+v*.6)/R-sweep;c+=1.5*max(0,1-abs(q)*3.4);
    }else{
      const A=1-az*az;if(A<1e-4)continue;
      const e=ax*x+ay*y,B=-az*e,C=x*x+y*y-e*e-R*R,D=B*B-A*C;if(D<0)continue;
      const Z=(-B+sqrt(D))/A,h=e+az*Z;if(abs(h)>HALF)continue;
      const p=(x*ux+y*uy+Z*uz)/R,q=(x*vx+y*vy+Z*vz)/R,ring=atan2(q,p)*42/TAU,g=ring-floor(ring),lip=abs(h)>HALF-1.05,t=lip?0:(g<.5?-.62:.62);
      const n=see(p-q*t,q+p*t,lip?h/HALF*.75:0),l=hypot(...n),lit=(n[0]*LX+n[1]*LY+n[2]*LZ)/l,sky=max(0,n[1]/l);
      c=3.3+6.6*max(0,lit)+1.6*sky+(lip?1.5:g<.5?-.7:.2)+2.4*max(0,lit)**8;
    }
    put.push(i,j,c);full[(j+S)*(2*S+1)+i+S]=1;
  }
  const at=(i,j)=>i>=-S&&j>=-S&&i<S&&j<S&&full[(j+S)*(2*S+1)+i+S];
  for(let j=-S;j<=S;j++)for(let i=-S;i<=S;i++)if(!at(i,j)&&(at(i-1,j)||at(i+1,j)||at(i,j-1)||at(i,j+1)))dot(f,cx+i,cy+j,GOLD[1]);
  for(let k=0;k<put.length;k+=3)dot(f,cx+put[k],cy+put[k+1],pick(clamp(put[k+2],2,14)));
  return flash;
}

// A glint: white in the middle, gold at the ends, so that it shows on a pale ground too.
function glint(f,x,y,n,tip){
  x=floor(x);y=floor(y);
  for(let d=n;d>0;d--)for(const [i,j] of [[d,0],[-d,0],[0,d],[0,-d]])dot(f,x+i,y+j,GOLD[d>n*.6?tip:d>1?10:12]);
  if(n>2)for(const [i,j] of [[1,1],[-1,1],[1,-1],[-1,-1]])dot(f,x+i,y+j,GOLD[n>4?10:8]);
  if(n>0)dot(f,x,y,GOLD[14]);
}
// Light without blue: it tints a pale ground and does not bleach it.
function gleam(f,x,y,rx,ry,[a,b],k,air,solid){
  for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i,q=(1-d*d)**2.4*k*mix(air,solid,(f.color[o]>>>24)/255)*min(1,min(i,W-1-i,j,H-1-j)/10),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|(l&0xff0000);
  }
}

// What a face throws on the floor, `far` on its way (0 at either end, 1 under the coin): a flat pool with a thin bright
// line in it. The place is taken to a fraction of a cell, so that it glides and does not hop. It is full in the shadow and
// faint and warmer beside it, where a pale ground has no room left for light and would only turn white.
function streak(f,x,far){
  const rx=11+7*(1-far),k=smooth(0,.65,far);
  for(let j=-3;j<=3;j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const p=(i+.5-x)/rx,q=(j-.2)/2.6,d=1-p*p-q*q;if(d<=0)continue;
    const o=(OY+j)*W+i,s=min(1,(f.color[o]>>>24)/200),a=k*(.34*d**1.5+.62*(1-p*p)**1.8*exp(-(((j-.2)/.7)**2)))*mix(.17,1,s)*min(1,min(i,W-1-i)/10),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(226*a))|min(255,(l>>>8&255)+round(mix(104,146,s)*a))<<8|(l&0xff0000);
  }
}

const PITCH=.17,CP=cos(PITCH),SP=sin(PITCH);
export function render(n,seed=3){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)),th=t/T*TAU,c=cos(th),s=sin(th),high=34+4*s,cy=OY-round(high),face=abs(c);
  // The floor: the shadow. What the coin throws back comes later, as light.
  const wide=2*(2.5+4.5*face+1.5*abs(s)),dark=.8-.03*(high-30);
  for(let j=-2;j<=3;j++)for(let i=-20;i<=20;i++){const d=hypot((i+.5)/wide,(j-.0)/2.6);if(d<1)dot(f,OX+i,OY+j,GOLD[0],(d<.62?1:.55)*dark);}
  gleam(f,OX,cy,42,42,[150,92],.34+.12*face,.62,0);
  // right, up and axis of the coin, seen from a little above
  const flash=coin(f,OX,cy,[c,s*SP,-s*CP,0,CP,SP,s,-c*SP,c*CP],1.5-wrap(t+4,T/2)/(T/2)*3);
  if(flash>.3)glint(f,OX-8,cy-9,round(2+6.4*flash),9);
  gleam(f,OX-2,cy-2,30,30,[210,132],.36*flash,.6,.16);
  gleam(f,OX,OY,24,5,[150,92],.16+.14*face,.2,.5);
  for(const k of [0,1]){const u=wrap(t+3+k*T/2)/(T/2);if(u<1)streak(f,OX+mix(-25,25,u),sin(PI*u));}
  for(let i=0;i<5;i++){
    const life=10.5,age=wrap(t-i/5*T-chance(i,seed,3)*2.4);if(age>life)continue;
    const a=chance(i,seed,1)*TAU+i*2.1,d=20+chance(i,seed,2)*10,k=sin(age/life*PI),x=OX+cos(a)*d,y=cy+sin(a)*d*.85-age*.53;
    glint(f,x,y,round(4.4*k),i%2?7:8);gleam(f,x+.5,y+.5,9,9,[200,120],.17*k,.55,.1);
  }
  return f;
}
