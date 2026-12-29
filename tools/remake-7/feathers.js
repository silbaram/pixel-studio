// A pop, and a clutch of feathers flies apart. Each is built as a feather is: a bent shaft, a narrow and a broad
// vane of single barbs that part where the air has torn them, loose down at the foot, a bare quill. The throw is
// spent at once; then the air holds them. Some rock from side to side and lie still at the end of every swing, some
// come down quill first and turn, some glide off on their backs. Down hangs about long after them.
// Drawn for twice the density of cells. 90 frames of a thirtieth of a second, any of which can be asked for.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';
import {soften} from '../remake-3/vapor-ink.js';

const W=320,H=320,OX=160,OY=120,T=90,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,exp,hypot,atan2,round}=Math;
const F=ramp('#3e3957 #565073 #716b8e #8d87aa #a8a2c1 #c1bcd6 #d7d3e6 #e9e6f3 #f7f5fc #ffffff'),G=[255,240,192],WARM=ramp('#fff0c0 #ffffff');
const L0=[-.46,-.7,.55],unit=v=>{const l=hypot(...v)||1;return v.map(x=>x/l);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

const setup=keep(seed=>{
  const R=dice(seed,83),all=[],down=[],tufts=[],flecks=[],stars=[],glints=[],pm=()=>R()<.5?-1:1;
  const make=(i,m,big)=>{
    const a=big?(i/m)*TAU+R.in(-.15,.15):R()*TAU,v=big?R.in(.62,1):R.in(.3,.62),long=big?R.in(25,36):R.in(14,20),spin=R.in(-.32,.32),kind=R()<(big?.24:.35)?'spin':R()<.25?'glide':'rock',end=a+spin/.15;
    const f={a,far:v*(big?122:110),at:big?R.in(0,1):0,life:big?R.in(58,79):R.in(49,72),long,wide:long*(big?R.in(.25,.33):R.in(.28,.36)),spin,kind,rest:round(end/PI)*PI+R.in(-.32,.32),
      w:R.in(.105,.15),ph:R()*TAU,A:R.in(8,17)*(kind==='glide'?.5:1),drift:kind==='glide'?pm()*R.in(.35,.7):R.in(-.12,.12),rock:R.in(.3,.55),om:R.in(.2,.3)*pm(),el:R.in(.75,1.1),eps:R.in(-.3,.3),roll:R.in(.1,.6)*pm()+(R()<.3?PI:0),tumble:R.in(-.24,.24),
      sink:(big?R.in(.9,1.35):R.in(.62,.95))*(kind==='spin'?1.1:1),bs:R.in(-.1,.1),bn:R.in(.05,.12)*(R()<.8?1:-1),hand:pm(),z:big?R.in(0,60):R.in(-60,-10),u:R()*256,big,
      splits:[-1,1].map(()=>Array.from({length:floor(R()*(big?2.6:1.5))},()=>({u:R.in(.36,.86),k:R.in(.14,.3)})))};
    // One that was thrown down has less way to fall.
    const low=OY+sin(a)*f.far*.8+f.long*.5;f.sink=min(f.sink,(298-low)/(f.life-8));
    // Nor does the air carry any of them out of the picture: the swing, the drift and half its length have to fit.
    const room=W/2-20-f.long*.62-2*f.A*(1-smooth(.2,1,abs(sin(f.ph)))*.5),out=cos(a)*(3+f.far),most=f.life-10;
    f.drift=clamp(f.drift,(-room-out)/most,(room-out)/most);
    all.push(f);
  };
  for(let i=0;i<10;i++)make(i,10,false);
  for(let i=0;i<20;i++)make(i,20,true);
  for(let i=0;i<22;i++){const a=R()*TAU;tufts.push({a,far:R.in(16,58),at:R.in(-1,1.5),life:R.in(12,27),r:R.in(8,14),way:a+R.in(-.7,.7),turn:R.in(-.05,.05),n:11+floor(R()*7),u:R()*256});}
  for(let i=0;i<24;i++){const a=R()*TAU;down.push({a,far:R.in(20,104),life:R.in(50,86),r:R.in(3.2,6.6),way:R()*TAU,turn:R.in(-.05,.05),n:6+floor(R()*5),u:R()*256,w:R.in(.07,.12),ph:R()*TAU,A:R.in(5,12),sink:R.in(.35,.8)});}
  for(let i=0;i<26;i++){const a=R()*TAU;flecks.push({a,far:R.in(18,92),life:R.in(38,76),ph:R()*TAU,sink:R.in(.3,.75),c:R()<.6?9:7,fat:R()<.35});}
  for(let i=0;i<10;i++)stars.push({a:R()*TAU,far:R.in(36,94),life:R.in(9,18),c:R()<.5?1:0,r:R.in(1.6,4.4)});
  for(let i=0;i<8;i++)glints.push({i:floor(R()*all.length),at:R.in(10,62),life:R.in(6,11),k:R.in(-.3,.35),r:R.in(2,4),c:R()<.5?1:0});
  return {all:all.sort((a,b)=>a.z-b.z),down,tufts,flecks,stars,glints,u:R()*256};
});
const spent=t=>1-exp(-.113*t),held=t=>t<3?0:t<18?(t-3)**2/30:t-10.5;

// Where a feather is at age `t`, and how it lies: its shaft `A`, its broad side `S` and its face `N`.
function pose(f,n){
  const t=n-f.at;
  if(t<0||t>=f.life)return null;
  const go=spent(t),s=smooth(3,19,t),p=f.w*t+f.ph,swing=sin(p),slide=cos(p);
  // It drops while it slides through the middle of a swing and hangs at either end of it.
  const x=OX+cos(f.a)*(3+f.far*go)+f.A*(swing-sin(f.ph))*s+f.drift*held(t),y=OY+sin(f.a)*(3+f.far*.8*go)-9*go+f.sink*(held(t)+.8*sin(2*p)/(2*f.w)*s);
  const thrown=f.a+f.spin*(1-exp(-.15*t))/.15,k=smooth(5,22,t),way=mix(thrown,f.rest,k)-f.rock*swing*s,eps=(f.eps+.32*slide)*s;
  let A=[cos(way)*cos(eps),sin(way)*cos(eps),sin(eps)],roll=f.roll+f.tumble*t*(1-k)+(.62*slide+.2*sin(p*2.3))*s;
  if(f.kind==='spin'){const w=f.om*t+f.ph,B=[cos(w)*cos(f.el),-sin(f.el),sin(w)*cos(f.el)];A=unit(A.map((v,i)=>mix(v,B[i],k)));roll=mix(roll,f.roll+.25*sin(w),k);}
  const S0=unit(cross([0,0,1],A)),N0=cross(A,S0),c=cos(roll),q=sin(roll),S=S0.map((v,i)=>v*c+N0[i]*q),N=S0.map((v,i)=>N0[i]*c-v*q);
  return {x,y,t,s,A,S,N,flex:1+.45*slide*s,age:t/f.life};
}
// Every barb of it is drawn; what lies nearer hides what lies behind.
function feather(b,f,q,id){
  const {A,S,N}=q,L=f.long,gone=.55*smooth(.74,1,q.age),bend=f.bn*q.flex*(1-.8*exp(-q.t*.12)),size=1-.3*exp(-q.t*.7),open=1-.5*exp(-q.t*.28);
  const at=(u,along,side,up)=>{const m=u-.46,g=L*m+along,h=side*f.hand+f.bs*L*4*m*m,v=up+bend*L*4*m*m;return [q.x+(A[0]*g+S[0]*h+N[0]*v)*size,q.y+(A[1]*g+S[1]*h+N[1]*v)*size,f.z+(A[2]*g+S[2]*h+N[2]*v)*size];};
  const put=([x,y,z],tone)=>{const i=floor(x),j=floor(y);if(i<0||j<0||i>=W||j>=H)return;const k=j*W+i;if(z>b.z[k]){b.z[k]=z;b.tone[k]=tone;b.id[k]=id;}};
  const face=side=>{const v=[0,1,2].map(i=>N[i]*.9-S[i]*side*f.hand*.42),flip=v[2]<0?-1:1;return {lit:max(0,(v[0]*L0[0]+v[1]*L0[1]+v[2]*L0[2])*flip)/.995,back:flip<0};};
  const faces=[face(-1),face(1)];
  for(let p=L*.09;p<L*.985;p+=.4){
    const u=p/L,barb=floor(p/1.25),loose=u<.2,v=clamp((u-.15)/.85),full=sin(PI*v**1.12)**.52;
    for(const side of [-1,1]){
      const own=grain(barb*23+f.u,side*40+f.u),{lit,back}=faces[side<0?0:1];
      if(gone>0&&grain(barb*31+f.u,side*17+90)<gone*1.05)continue;
      let half=f.wide*open*(side<0?.72:1.22)*full*(.95+.07*own),ang=mix(.95,.42,v),cut=0;
      if(loose){if(barb%2)continue;half=f.wide*(.28+.34*own);ang=1.1+.5*(own-.5);}
      // Where the vane is torn, the barbs before the gap lean on, those behind it hang back.
      else for(const c of f.splits[side<0?0:1]){const d=(u-c.u)*L/1.8;if(d>=0&&d<2.6){ang-=c.k*exp(-d);cut=1;}else if(d<0&&d>-2.6){ang+=c.k*1.2*exp(d);cut=1;}}
      const long=half/max(.5,sin(ang));
      for(let r=.5;r<=long;r+=.5){
        const w=r/long,curl=loose?sin(r*.9+own*9)*.8:0;
        const tone=.4+.56*lit-(back?.07:0)-(barb%3===0?.075:0)+(own-.5)*.12-(r<1.6?.1:0)-(w>.8?.05:0)+(loose?.06:0)-(cut&&w>.55?.05:0);
        put(at(u,cos(ang-.25*w)*r+curl,side*sin(ang-.25*w)*r,-.1*r*w),tone);
      }
    }
  }
  const lit=max(faces[0].lit,faces[1].lit);
  for(let p=-L*.05;p<L*.95;p+=.4){const u=p/L,m=at(u,0,0,0),k=N[2]<0?-1:1;m[2]+=.9;put(m,(u<.1?.78:.86+.12*lit)-(k<0?.1:0));if(u>.12&&u<.72&&f.big){const g=at(u,0,.95,0);g[2]+=.5;put(g,.36+.25*lit);}}
}
// A tuft of down: hairs that leave one foot together, part, and curl over at their ends. Thin at the rim.
function tuft(out,x,y,r,way,n,u,a){
  for(let i=0;i<n;i++){
    const g=grain(u+i*37,u),q=i/(n-1)*2-1,b=way+q*1.25+(g-.5)*.4,long=r*(1.15-.35*q*q)*(.75+.4*g),bow=q*1.5+(g-.5)*1.4;
    let X=x-cos(way)*r*.45,Y=y-sin(way)*r*.45;
    for(let s=0;s<long;s+=.8){
      const k=s/long,w=b+bow*k*k;X+=cos(w)*.8;Y+=sin(w)*.8;
      const tone=round(6.4-2.2*sin(b)*k+.9*(g-.5)*2);
      dot(out,X,Y,F[clamp(tone,4,9)],a*(.7-.42*k));
      // Finer hairs stand off every hair, which is what makes it soft.
      if(k>.2&&r>5&&(floor(s/.8)+i)%2)for(const e of [-1,1])dot(out,X-sin(w)*e,Y+cos(w)*e,F[clamp(tone-1,4,8)],a*.3*(1-k*.6));
    }
  }
}
function star(out,x,y,r,c){for(let i=0;i<=r;i++)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])dot(out,x+a*i,y+b*i,WARM[i?c:1],1-i/(r+1));}

export function render(n,seed){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=T)return out;
  const S=setup(seed);
  // 1. Air that is pushed out: a thin ring, broken from the first.
  if(n<8){const u=(n+.6)/8,R=12+50*(1-(1-u)**3),m=ceil(R*7);for(let i=0;i<m;i++){const a=i/m*TAU,g=grain(i/m*1024+S.u,30);if(g>.3+.55*u){dot(out,OX+R*cos(a),OY+R*sin(a),F[n<3?9:7],1-u);if(n<3)dot(out,OX+(R-1)*cos(a),OY+(R-1)*sin(a),WARM[0],.6);}}}
  // 2. Down torn loose by the pop. It opens, thins and is gone; between its hairs one looks through.
  for(const q of S.tufts){const t=n-q.at,s=t/q.life;if(s<0||s>=1)continue;const go=spent(t*1.5);tuft(out,OX+cos(q.a)*q.far*go,OY+sin(q.a)*q.far*.85*go+.25*t,q.r*(.55+.6*smooth(0,.4,s)),q.way+q.turn*t,q.n,q.u,1-smooth(.35,1,s));}
  // 3. The feathers, back ones first in depth, not in order.
  const b={z:new Float32Array(W*H).fill(-1e6),tone:new Float32Array(W*H),id:new Uint8Array(W*H)},poses=S.all.map(f=>pose(f,n)),clear=S.all.map((f,i)=>poses[i]?1-.96*smooth(.78,1,poses[i].age):0);
  S.all.forEach((f,i)=>{if(poses[i])feather(b,f,poses[i],i+1);});
  for(let i=0;i<b.id.length;i++){
    const id=b.id[i];
    if(!id)continue;
    const x=i%W;let v=b.tone[i];
    // The side turned from the light ends in shade; a feather lying over another throws some on it.
    const r=x<W-1?b.id[i+1]:0,d=i+W<b.id.length?b.id[i+W]:0,l=x?b.id[i-1]:0,u=i>=W?b.id[i-W]:0,e=i>=2*W+2?i-2*W-2:i;
    if(d!==id&&(!d||b.z[i+W]<b.z[i]))v-=.23;else if(r!==id&&(!r||b.z[i+1]<b.z[i]))v-=.15;else if(!u||!l)v-=.1;
    if(b.id[e]&&b.id[e]!==id&&b.z[e]>b.z[i])v-=.24;else if((l&&l!==id&&b.z[i-1]>b.z[i])||(u&&u!==id&&b.z[i-W]>b.z[i]))v-=.2;
    if(!S.all[id-1].big)v-=.07;
    over(out.color,i,F[clamp(floor(v*10),0,9)],clear[id-1]);
  }
  // 4. Small down and flecks, before everything, slow.
  for(const q of S.down){const t=n-1,s=t/q.life;if(s<0||s>=1)continue;const go=spent(t),k=smooth(3,19,t),p=q.w*t+q.ph;tuft(out,OX+cos(q.a)*q.far*go+q.A*(sin(p)-sin(q.ph))*k,OY+sin(q.a)*q.far*.85*go+q.sink*(held(t)+.7*sin(2*p)/(2*q.w)*k),q.r,q.way+q.turn*t+.5*sin(p)*k,q.n,q.u,smooth(0,.05,s)*(1-smooth(.7,1,s)));}
  for(const q of S.flecks){const t=n,s=t/q.life;if(s>=1)continue;const go=spent(t),x=OX+cos(q.a)*q.far*go+4*sin(t*.12+q.ph)*smooth(3,19,t),y=OY+sin(q.a)*q.far*.85*go+q.sink*held(t),a=1-smooth(.6,1,s);dot(out,x,y,F[q.c],a);if(q.fat){dot(out,x+1,y+(sin(t*.2+q.ph)>0?1:0),F[6],a);}}
  // 5. The pop itself, a few sparks, and now and then a feather that catches the light.
  if(n<3){const R=[11,8,4][n];for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++)if(hypot(x,y)<R*(.75+.4*grain(atan2(y,x)*40+S.u,9)))dot(out,OX+x,OY+y,F[9],[1,.75,.5][n]);star(out,OX,OY,20-6*n,0);}
  for(const q of S.stars){const s=n/q.life;if(s>=1)continue;const go=spent(n),x=OX+cos(q.a)*q.far*go,y=OY+sin(q.a)*q.far*go;star(out,x,y,q.r*(1-s),q.c);glow(out,x,y,9,G,.2*(1-s));}
  for(const q of S.glints){const s=(n-q.at)/q.life,p=poses[q.i];if(s<=0||s>=1||!p)continue;const l=S.all[q.i].long*q.k;star(out,p.x+p.A[0]*l,p.y+p.A[1]*l,q.r*sin(PI*s),q.c);}
  // Light: the flash is short, its warmth lingers a little. The feathers themselves do not shine.
  glow(out,OX,OY,100,G,.5*(1-clamp(n/13.5))**2);glow(out,OX,OY,40,[255,255,255],.6*(1-clamp(n/2)));glow(out,OX,OY+8,92,G,.2*(1-smooth(0,39,n)));
  soften(out,24);
  return out;
}
