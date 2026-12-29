// A second drawing of pickups/power-star, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the fat bevelled gold star and its measures, its golds, the rocking from side to side, the two
// beats of a loop of 48 frames (frames 12 and 36), ten rays, long and short by turns, that turn slowly behind it, light
// on every point after a beat, small stars and specks at the places the seed gives them, the glint on the upper arm.
// New: the star is a solid of ten slopes in front and a rim with a thickness, and it turns a little as it rocks, so that
// the light goes from slope to slope. It draws itself in before a beat, bursts out, springs back below its size and
// settles. The three lights have their own time: the rays surge with the burst, the points light up one after another
// as the star springs back, and those lights slide straight out along the arms and go out; none of them falls.
import {clamp,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=176,H=168,OX=88,OY=152,T=48,{sin,cos,floor,ceil,round,min,max,abs,hypot,imul,atan2,exp,PI}=Math,TAU=PI*2;
const GOLD=ramp('#2a1604 #422406 #5e3208 #7e460a #a05c0c #c07810 #e09414 #f0ac1c #ffc626 #ffd644 #ffe866 #fff095 #fff8c4 #fffce2 #ffffff'),[INK,SHADE]=ramp('#1a0e04 #0b0814');
const wrap=(t,n=T)=>((t%n)+n)%n,pick=v=>GOLD[clamp(round(v),0,14)],unit=(x,y,z)=>{const l=hypot(x,y,z);return [x/l,y/l,z/l];};
// The dice of the original, so that the small stars and specks come where they came there.
const chance=(...ns)=>{let h=0x9e3779b9;for(const n of ns){h=imul(h^(n|0),0x85ebca6b);h^=h>>>13;h=imul(h,0xc2b2ae35);h^=h>>>16;}return (h>>>0)/4294967296;};

// Frames since the last beat, and what the body makes of it: drawn in, burst, sprung back, settled.
const since=t=>wrap(t-12,24);
const spring=t=>{const a=since(t);if(a>19.5)return -.42*smooth(19.5,23,a);return exp(-a*.17)*cos(a*.72)*(1-smooth(13,19,a));};
const surge=t=>{const a=since(t);return a>22?.3*smooth(22,24,a):exp(-a*.16);};

const OUT=23,IN=10.8,HIGH=8.5,RIM=2.1,L=unit(-.55,.66,.52),HALF=unit(L[0],L[1],L[2]+1);
// The star at (cx, cy): `roll` in the plane of the picture, `turn` about the upright axis, `size` 1 at rest.
function star(f,cx,cy,roll,turn,size,shine){
  const ct=cos(turn),st=sin(turn),cp=cos(.16),sp=sin(.16),put=(x,y,z)=>{const X=x*ct+z*st,Z=z*ct-x*st;return [X*size,(y*cp-Z*sp)*size,(y*sp+Z*cp)*size];};
  const ring=k=>Array.from({length:10},(_,i)=>{const a=PI/2-roll-i*PI/5,r=i%2?IN:OUT;return put(cos(a)*r,sin(a)*r,k);}),front=ring(RIM),back=ring(-RIM),peak=put(0,0,HIGH),faces=[];
  for(let i=0;i<10;i++){const j=(i+1)%10;faces.push([peak,front[i],front[j],i%2?2:1],[front[i],back[i],back[j],0],[front[i],back[j],front[j],0]);}
  const N=ceil(OUT*size)+3,S=2*N+1,deep=new Float32Array(S*S).fill(-1e9),tone=new Float32Array(S*S);
  for(const [a,b,c,kind] of faces){
    let n=unit((b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
    if(kind&&n[2]<0)n=[-n[0],-n[1],-n[2]];
    if(!kind){const mx=(a[0]+b[0]+c[0])/3,my=(a[1]+b[1]+c[1])/3;if(n[0]*mx+n[1]*my<0)n=[-n[0],-n[1],-n[2]];}
    const area=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(abs(area)<.01)continue;
    const lam=n[0]*L[0]+n[1]*L[1]+n[2]*L[2],tipLen=kind===1?hypot(b[0]-a[0],b[1]-a[1]):hypot(c[0]-a[0],c[1]-a[1]);
    for(let y=floor(min(a[1],b[1],c[1]));y<=max(a[1],b[1],c[1]);y++)for(let x=floor(min(a[0],b[0],c[0]));x<=max(a[0],b[0],c[0]);x++){
      const px=x+.5,py=y+.5,v=((px-a[0])*(c[1]-a[1])-(c[0]-a[0])*(py-a[1]))/area,w=((b[0]-a[0])*(py-a[1])-(px-a[0])*(b[1]-a[1]))/area,u=1-v-w;
      if(v<-.001||w<-.001||u<-.001||abs(x)>N||abs(y)>N)continue;
      const z=a[2]*u+b[2]*v+c[2]*w,o=(N-y)*S+x+N;if(z<=deep[o])continue;deep[o]=z;let g;
      if(kind){
        // a slope: its own light, a little brighter to the point, a ridge from the middle to the point, a gleam that slides
        const tip=kind===1?v:w,notch=kind===1?w:v,off=notch*abs(area)/max(1,tipLen);
        g=5+5.9*max(-.35,lam)+1.2*tip-.6*notch;if(off<.95)g+=lam>.35?2.6:1.9;
        const m=unit(n[0]+px*.012,n[1]+py*.012,n[2]),s=max(0,m[0]*HALF[0]+m[1]*HALF[1]+m[2]*HALF[2]);g+=2.2*s**36+1.6*max(0,1-abs((px-py*.6)/OUT-shine)*3.6);
      }else g=2.4+4*max(0,lam);
      tone[o]=g;
    }
  }
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
    const o=j*S+i,has=(p,q)=>p>=0&&q>=0&&p<S&&q<S&&deep[q*S+p]>-1e8;
    if(has(i,j))dot(f,cx+i-N,cy+j-N,pick(clamp(tone[o],2,14)));else if(has(i-1,j)||has(i+1,j)||has(i,j-1)||has(i,j+1))dot(f,cx+i-N,cy+j-N,INK);
  }
  return front.filter((_,i)=>i%2===0);
}

// A small star of light: white in the middle, amber at the ends, so that it shows on a pale ground too.
function glint(f,x,y,n,tip){
  x=floor(x);y=floor(y);
  for(let d=n;d>0;d--)for(const [i,j] of [[d,0],[-d,0],[0,d],[0,-d]])dot(f,x+i,y+j,GOLD[d>n*.6?tip:d>1?tip+2:12]);
  if(n>2)for(const [i,j] of [[1,1],[-1,1],[1,-1],[-1,-1]])dot(f,x+i,y+j,GOLD[n>4?11:tip+1]);
  if(n>0)dot(f,x,y,GOLD[14]);
}
const add=(f,o,r,g)=>{const l=f.light[o];f.light[o]=min(255,(l&255)+round(r))|min(255,(l>>>8&255)+round(g))<<8|(l&0xff0000);};
const border=(i,j)=>min(1,min(i,W-1-i,j,H-1-j)/10);
// Light without blue: it tints a pale ground and does not bleach it.
function gleam(f,x,y,rx,ry,[a,b],k,air,solid){
  for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i,q=(1-d*d)**2.2*k*mix(air,solid,(f.color[o]>>>24)/255)*border(i,j);add(f,o,a*q,b*q);
  }
}

// Ten rays, long and short by turns: a blade of light each, and in the long ones a thin blade of gold that shows on any
// ground. They stop above the floor.
function rays(f,cy,spin,push){
  for(let j=2;j<OY-3;j++)for(let i=2;i<W-2;i++){
    const x=i+.5-OX,y=j+.5-cy,d=hypot(x,y);if(d<20||d>84)continue;
    const a=wrap(atan2(y,x)-spin,TAU)/(TAU/10),k=round(a),long=k%2===0,len=(long?68:45)*(1+.18*push);if(d>len)continue;
    const q=abs(sin((a-k)*TAU/10))*d,wide=1.2+d*(long?.085:.055),e=1-d/len,o=j*W+i,low=min(1,(OY-3-j)/8);
    if(q<wide+1.5){const g=(.36+.34*push)*(q<wide?1-.5*(q/wide)**2:.5*(1-(q-wide)/1.5))*e**1.1*min(1,(d-20)/8)*border(i,j)*low*(long?1:.8);add(f,o,128*g,62*g);}
    if(long&&d>30&&low>=.5){const v=(d-30)/(len*.86-30),half=mix(1.25,.45,v)*(.8+.35*push);if(v<1&&q<half)dot(f,i,j,pick(mix(9,6,v)+1.4*push*(1-v)));}
    else if(!long&&d>29&&low>=.5){const v=(d-29)/(len*.96-29);if(v<1&&q<mix(.95,.5,v))dot(f,i,j,pick(mix(7.5,5.6,v)+push*(1-v)));}
  }
}

export function render(n,seed=9){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)),ph=t/T,s=spring(t),push=surge(t),cy=OY-round(50+3*sin(ph*TAU*2)),roll=.22*sin(ph*TAU),wide=18+4*s;
  for(let j=-3;j<=3;j++)for(let i=-28;i<=28;i++){const d=hypot((i+.5)/wide,j/2.8);if(d<1)dot(f,OX+i,OY+j,SHADE,(d<.62?1:.55)*.7);}
  rays(f,cy,ph*TAU/5,push);
  gleam(f,OX,cy,52+6*push,52+6*push,[182,84],.36+.26*push,.5,.1);
  const tips=star(f,OX,cy,roll,.42*sin(ph*TAU+.5),1+.15*s,1.7-wrap(t+6)/T*3.4);
  // the points light up one after another as the star springs back; each light slides straight out and goes out
  tips.forEach(([x,y],i)=>{
    const age=since(t)-2-i*.7,life=11;if(age<0||age>life)return;
    const k=age/life,far=11*(1-(1-k)**2.2),r=hypot(x,y),px=OX+x+x/r*far,py=cy-y-y/r*far,m=round(k<.18?3+k/.18*3:6*(1-(k-.18)/.82)**.8);
    if(m>0){glint(f,px,py,m,7);gleam(f,px+.5,py+.5,13,13,[180,80],.34*(1-k),.5,.12);}
  });
  // specks that wink where the original had them, and four small stars
  for(let i=0;i<12;i++){
    const age=wrap(t-chance(i,3,seed)*T);if(age>7)continue;const a=chance(i,1,seed)*TAU,d=32+chance(i,2,seed)*34,y=cy+sin(a)*d*.85,k=sin(age/7*PI);
    if(y<OY-6)glint(f,OX+cos(a)*d,y,k>.75?1:0,7),dot(f,OX+cos(a)*d,y,GOLD[k>.5?13:8]);
  }
  for(let i=0;i<4;i++){
    const life=9,age=wrap(t-(i+.3)/4*T);if(age>life)continue;const a=chance(i,7,seed)*TAU,d=30+chance(i,8,seed)*24,k=sin(age/life*PI),x=OX+cos(a)*d,y=cy+sin(a)*d*.85;
    if(y<OY-8){glint(f,x,y,round(5*k),i%2?8:7);gleam(f,x+.5,y+.5,11,11,[180,80],.26*k,.5,.1);}
  }
  // the glint on the upper arm now and then
  const g=wrap(ph+.1,.5)/.5;if(g<.15){const m=round(6*sin(g/.15*PI));if(m>1)glint(f,OX-4+roll*24,cy-12,m,10);}
  return f;
}
