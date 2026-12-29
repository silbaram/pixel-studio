// The brushes of style A for drawings of twice the size, shared by the five drafts of this folder, so that smoke is the same smoke
// and fire the same fire in all of them. The colours and the order in which things end come from docs/design-system/SUMMARY.md; the
// pieces they were read off are named beside each brush. Nothing here copies the code or the pixels of those pieces.
// What the brushes have in common: flat steps of few colours, a dark side and a narrow bright one, white only where it is
// brightest, light in a few plain rings close to its source, and an end that begins in one place and not everywhere at once.
import {clamp,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI,imul}=Math,TAU=PI*2;
export const FIRE=ramp('#691831 #9f1f20 #dd3516 #ff6015 #ff8c19 #ffc440 #ffeb80 #fffacc #ffffff');
export const SMOKE=ramp('#201e32 #302c45 #413c56 #554f6a #6e6681 #8b8198 #aaa1b3 #cec5cc');
export const SOOT=ramp('#201828 #302838 #403840 #504048 #605058 #706068 #887680 #a5939a');
const WARM=ramp('#4a2c3a #6b3836 #955032 #bd6630 #e6852f');
export const VOLT=ramp('#120a33 #2a1b78 #4630c0 #5a62f0 #58a6ff #9ed8ff #e4f6ff #ffffff');
export const ICE=ramp('#191948 #222368 #263f9a #156bd1 #33b9f3 #58eaff #b1ffff #ffffff');

// A smooth noise from -1 to 1, one bump to a unit.
const N=128,sheet=Float32Array.from({length:N*N},(_,i)=>{let v=imul(i+1777,0x2c1b3c6d)^imul(i+59,0x297a2d39);v=imul(v^v>>>15,0x165667b1);return ((v^v>>>14)>>>0)/2147483648-1;});
export function soft(x,y){
  const i=floor(x),j=floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),l=i&127,r=i+1&127,t=(j&127)*N,d=(j+1&127)*N;
  return (sheet[t+l]*(1-u)+sheet[t+r]*u)*(1-v)+(sheet[d+l]*(1-u)+sheet[d+r]*u)*v;
}
// How far a thing has gone that is slowed by the air.
export const slow=(a,k)=>(1-exp(-a*k))/k;
// Thrown up at `vy` from `h` above the floor: how far along it is after `g` frames, how high, and how often it has landed.
export function toss(vx,vy,h,G,b,g){
  let x=0;
  for(let i=0;i<4;i++){const v=sqrt(max(0,vy*vy+2*G*h)),T=(vy+v)/G;if(g<T)return [x+vx*g,h+vy*g-G*g*g/2,i];x+=vx*T;g-=T;vy=v*b;h=0;vx*=.5;if(vy<.35)break;}
  return [x,0,9];
}
// A broken line from one place to another: halved again and again, every half pushed aside.
export function zig(q,x,y,X,Y,amp,fine=6){
  let P=[[x,y],[X,Y]],l=hypot(X-x,Y-y),o=l*amp;
  while(l>fine){const n=[P[0]];for(let i=1;i<P.length;i++){const [a,b]=P[i-1],[c,d]=P[i],m=hypot(c-a,d-b)||1,e=q.in(-o,o);n.push([(a+c)/2-(d-b)/m*e,(b+d)/2+(c-a)/m*e],P[i]);}P=n;o*=.54;l/=2;}
  return P;
}
// A crack in the floor that wanders along `a`, with forks; the way along it is counted from where it starts.
export function split(q,a,long,fork=.5){
  const L=[],go=(x,y,a,d,end,w)=>{let b=a;while(d<end){const s=min(q.in(9,20),end-d+1);b+=(a-b)*.5+q.in(-.7,.7);const X=x+cos(b)*s,Y=y+sin(b)*s;L.push([x,y,X,Y,d,d+s,w]);if(w>.6&&d>10&&q()<fork)go(X,Y,b+(q()<.5?-1:1)*q.in(.5,1.1),d+s,d+s+q.in(.18,.4)*long,.5);x=X;y=Y;d+=s;}};
  go(0,0,a,0,long,1);
  return {L,long};
}
// A broken piece with flat sides, a wedge pulled out of shape: eight corners in units of its size, six faces.
export function piece(q,long=1,flat=1){
  const V=[],thin=q.in(.12,.62),lean=q.in(-.5,.5);for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])V.push([x*long*q.in(.58,1.14),(y*q.in(.5,1.08)*(x>0?thin:1)+(x>0?lean:0))*flat,z*q.in(.45,1)*(x>0?.35+.65*thin:1)]);
  return {V,ax:q.in(-1,1),ay:q.in(-1,1),az:q.in(.3,1),ph:q()*TAU};
}
const FACES=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];

export function easel(W,H){
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};

  // Light. It lies in few plain rings close to what gives it (fire.flight, ice.block); the strongest one counts, they do not add up.
  const lamps=new Map();
  const halo=(ink,x,y,r,power,wide=1)=>{
    if(power<=0||r<=1)return;
    let m=lamps.get(ink);if(!m)lamps.set(ink,m=new Float32Array(W*H));
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.35,o=j*W+i;if(v>m[o])m[o]=v;}}
  };
  const develop=(steps=16)=>{
    for(const [ink,m] of lamps)for(let y=1,o=W;y<H-1;y++)for(let x=0;x<W;x++,o++){
      if(m[o]<=0)continue;const v=ceil(min(1,m[o])*steps-.35)/steps*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v<=.01)continue;
      const w=front.light[o];front.light[o]=min(255,(w&255)+round(ink[0]*v))|min(255,(w>>>8&255)+round(ink[1]*v))<<8|min(255,(w>>>16&255)+round(ink[2]*v))<<16;
    }
  };

  const trail=(f,x,y,X,Y,k,ink,fat=1)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y)))),up=abs(X-x)>abs(Y-y);for(let i=0;i<=L;i++){const u=i/L,c=ink(u),w=max(1,round(fat*(1-u*.8)));for(let d=0;d<w;d++)put(f,mix(x,X,u)+(up?0:d),mix(y,Y,u)+(up?d:0),c,k);}};
  // fills a shape row by row; `pick` gives the colour of a cell, or 0
  const poly=(f,P,pick,k=1)=>{
    let a=1e9,b=-1e9;for(const p of P){a=min(a,p[1]);b=max(b,p[1]);}
    for(let y=max(1,ceil(a-.5));y<=min(H-2,floor(b-.5));y++){
      const X=[];for(let i=0,j=P.length-1;i<P.length;j=i++){const p=P[i],q=P[j];if(p[1]>y+.5!==q[1]>y+.5)X.push(p[0]+(y+.5-p[1])*(q[0]-p[0])/(q[1]-p[1]));}
      X.sort((p,q)=>p-q);for(let i=0;i+1<X.length;i+=2)for(let x=max(1,ceil(X[i]-.5));x<=min(W-2,ceil(X[i+1]-.5)-1);x++){const c=pick(x,y);if(c)put(f,x,y,c,k);}
    }
  };

  // Smoke (smoke.burst, smoke.ground). Lumps of unlike size, each rolled up round one dark groove; lit from above on the left. It
  // comes off at the rim first and then along the groove, so that commas and crescents are left and never a pale disc.
  // Each is {x,y,r,flat,spin,turn,key,gone,a,shade}; later ones lie in front. `warm(x,y)` is how much fire shines on a place.
  let sum=null;
  const curls=(L,{f=back,tones=SMOKE,embers=WARM,warm=null,low=H,most=.985}={})=>{
    L=L.filter(p=>p.r>1.5&&p.gone<1&&p.a>.02);if(!L.length)return;
    let a=W,b=0,c=H,d=0;for(const p of L){a=min(a,p.x-p.r*1.3);b=max(b,p.x+p.r*1.3);c=min(c,p.y-p.r*1.3);d=max(d,p.y+p.r*1.3);}
    a=max(1,floor(a));b=min(W-2,ceil(b));c=max(1,floor(c));d=min(H-2,low,ceil(d));if(b<=a||d<=c)return;
    const w=b-a+1,size=w*(d-c+1);if(!sum||sum.length<size*4)sum=new Float32Array(size*4);else sum.fill(0,0,size*4);
    for(let n=L.length-1;n>=0;n--){
      const {x,y,r,flat=1,spin=1,turn=0,key=0,gone=0,a:own=1,shade=0}=L[n],ry=r*flat,fine=min(1,r/16),T=tones.length;
      for(let j=max(c,floor(y-ry*1.28));j<=min(d,ceil(y+ry*1.28));j++)for(let i=max(a,floor(x-r*1.28));i<=min(b,ceil(x+r*1.28));i++){
        const o=((j-c)*w+i-a)*4,was=sum[o+3];if(was>=most)continue;
        const u=(i+.5-x)/r,v=(j+.5-y)/ry,q=u*u+v*v;if(q>1.6)continue;
        // a sheet rolled up like a snail: `once` grows once round the lump, so the outline has one step in it, the hook of a comma.
        // `deep` counts the folds from the rim inwards, `fold` runs from the lit edge of one (0) to the groove before the next (1)
        const D=sqrt(q)||1e-4,eu=u/D,ev=v/D,once=(((atan2(v,u)*spin+turn)/TAU)%1+1)%1,wave=soft(u*2.3+key*3.1,v*2.3-key);
        const rim=.72+.36*once**1.5+.13*soft(eu*1.3+key,ev*1.3-key*.7)+.07*fine*soft(eu*3.3-key,ev*3.3+key),deep=(rim-D)/.54+.16*wave*min(1,D*2);if(deep<=0)continue;
        const fold=deep%1,inner=deep>=1,groove=smooth(.74,.97,fold)*(1-smooth(.97,1,fold)*.6)*smooth(.02,.2,D);
        const skin=min(deep*.5-gone*gone*(.5-.2*once),1.02-gone*(.5+1.05*max(0,.86-D)+groove*.7+.5*abs(once-.62)+.24*soft(u*2.1-key,v*2.1+key)));if(skin<=0)continue;
        const z=sqrt(max(0,1-q)),light=.42*(-.5*u-.86*v)+.18*z+.17*(.45-fold)+.09*wave*fine-.2*groove-(inner?.02:0);
        const heat=warm?warm(i,j)*(.72+.6*groove-.3*light):0,lv=clamp(floor((.4+light*.86+shade)*T),0,T-1);
        const tone=heat>.2?embers[heat>.84?4:heat>.64?3:heat>.44?2:heat>.3?1:0]:tones[lv],k=own*(skin<.045?.55:1)*(1-was);
        sum[o]+=(tone&255)*k;sum[o+1]+=(tone>>>8&255)*k;sum[o+2]+=(tone>>>16&255)*k;sum[o+3]+=k;
      }
    }
    for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const o=((j-c)*w+i-a)*4,k=sum[o+3];if(k>.05)put(f,i,j,(0xff000000|round(sum[o+2]/k)<<16|round(sum[o+1]/k)<<8|round(sum[o]/k))>>>0,k);}
  };

  // Fire (fire.contact, fire.cool). One mass out of many tongues: white and yellow within, a thin dark red rim, its outline torn into
  // points of unlike length. It cools from yellow to dark red, and holes open in it, the first ones in the middle.
  // Each is {x,y,r,heat,ux,uy,long,key,hole}; (ux,uy) is the way its points lie, `long` how far they reach. `cap` is the hottest it may
  // be anywhere: white is for the two frames of the touch.
  let field=null;
  const blaze=(L,{f=front,low=H,flow=0,tones=FIRE,k=1,cap=2}={})=>{
    L=L.filter(p=>p.r>1&&p.heat>0);if(!L.length)return;
    let a=W,b=0,c=H,d=0;for(const p of L){const R=p.r*(1.2+2*(p.long??.6));a=min(a,p.x-R);b=max(b,p.x+R);c=min(c,p.y-R);d=max(d,p.y+R);}
    a=max(1,floor(a));b=min(W-2,ceil(b));c=max(1,floor(c));d=min(H-2,low,ceil(d));if(b<=a||d<=c)return;
    const w=b-a+1,size=w*(d-c+1);if(!field||field.length<size)field=new Float32Array(size);else field.fill(0,0,size);
    for(const {x,y,r,heat,ux=0,uy=-1,long=.6,key=0,hole=0} of L){
      const R=r*(1.2+2*long);
      for(let j=max(c,floor(y-R));j<=min(d,ceil(y+R));j++)for(let i=max(a,floor(x-R));i<=min(b,ceil(x+R));i++){
        const X=i+.5-x,Y=j+.5-y,D=hypot(X,Y);if(D>R)continue;
        const eu=X/(D||1),ev=Y/(D||1),lean=eu*ux+ev*uy,point=max(0,soft(eu*3.4+key*2.3,ev*3.4-key)+.3),rim=r*(1+.14*soft(eu*1.6-key,ev*1.6)+long*max(0,lean+.25)*point),e=D/rim;if(e>=1)continue;
        let v=heat*(1-e*e*e);
        if(hole>0){const m=.5+.5*soft(X/r*2.4+key,Y/r*2.4+key*1.7);v-=hole*(1.25-.85*e)*(.45+1.1*m);}
        if(v<=0)continue;const o=(j-c)*w+i-a;field[o]=max(field[o],v)+.12*min(field[o],v);
      }
    }
    for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const v=field[(j-c)*w+i-a];if(v<=.02)continue;const s=min(v,cap)+.13*soft(i/8,(j+flow)/12)*(v<.8||cap<1?1:.4);if(s>.03)put(f,i,j,tones[clamp(floor(s*9),0,8)],k);}
  };
  // A ball of fire on its way (fire.flight): plain steps of heat round a white heart that lies a little ahead, a dark red skin, and a
  // stream of torn flame behind it for `L`, along (ux,uy). Without `heart` only the skin and the stream: something else flies in it.
  const comet=(f,x,y,r,L,ux,uy,flow,heart=true)=>{
    const R=ceil(L+r)+6;
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const s=i*ux+j*uy,e=j*ux-i*uy,d=hypot(s+r*.14,e)/r,D=hypot(s,e)/r;if(s<-r*1.12||s>L)continue;let v=-1;
      const rim=1+.07*soft(s/r*2.2-flow*.11,e/r*2.2);
      if(D<rim)v=heart?(d<.5?8:d<.62?7:d<.75?6:d<.86?5:D<rim-.1?4:D<rim-.03?3:1):D<rim-.22?6:D<rim-.12?5:D<rim-.05?3:1;
      if(s>-r*.2){
        const u=max(0,s/L),strand=soft(e/3.1+soft(s/17-flow*.12,3)*1.6,s/38-flow*.09),w=r*(1.04-.55*u)*(.8+.34*soft(s/15-flow*.15,e>0?7:1)),q=abs(e)/w;
        if(q<1&&strand>-.72+u*1.02){const c=7.2-u*6.6-q*q*2.6+strand*1.5;if(c>-.4)v=max(v,min(6,c));}
      }
      if(v>=0)put(f,x+i,y+j,FIRE[clamp(round(v),0,8)]);
    }
  };
  // A single flame on a foot (fire.camp, fire.floor): it swells, bends and is drawn out to a point; the rim is dark red.
  // A second, shorter tongue stands on its lee side and tears off on its own beat.
  const flame=(f,x,y,h,w,ph,heat=1,k=1)=>{
    const side=cos(ph*.31)>0?1:-1;
    for(const [ox,m,g,p] of [[side*w*.62,.5+.16*sin(ph*1.7),.62,ph+2],[0,1,1,ph]])for(let j=0,l=h*m;j<l;j++){
      const v=j/l,e=w*g*(v<.16?.62+.38*sqrt(v/.16):((1-v)/.84)**.72*(1+.2*sin(v*7-p*1.3)*v)),cx=x+ox+sin(v*3.6-p)*w*.75*v**1.5;
      for(let d=-ceil(e);d<=ceil(e);d++){const s=abs(d+.3*e*v)/max(.8,e);if(s>1)continue;const c=heat*(8-s*4.4-v*4.6)-(1-heat)*1.5-(g<1?1:0);put(f,cx+d,y-j,FIRE[clamp(round(c),0,7)],k);}
    }
  };

  // Lightning (lightning.hit, lightning.burst and the original lightning strike). A white heart and a blue stem that can be told
  // apart. When the heart has drained away the same way stays behind in blue. `core` is how much of the heart is there.
  const bolt=(f,L,w,core=1,{tip=1,k=1,from=0,to=1}={})=>{
    let len=0;const at=[0];for(let i=1;i<L.length;i++)at.push(len+=hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));
    const layers=core>.55?[[w*.5+2.6,1],[w*.5+1.5,3],[w*.5+.4,4],[w*.3,6],[w*.2,7]]:core>.12?[[w*.42+1.4,2],[w*.42+.3,3],[w*.24,5]]:[[w*.34+.9,1],[w*.34,2],[w*.12,3]];
    for(const [half,c] of layers)for(let i=1;i<L.length;i++){
      const [a,b]=L[i-1],[x,y]=L[i],l=at[i]-at[i-1];
      for(let s=0;s<l;s+=.7){const u=(at[i-1]+s)/len;if(u<from||u>to)continue;const e=half*(1-u*(1-tip))*(1+.22*soft((at[i-1]+s)/13,w+7));if(e<.32)continue;const px=mix(a,x,s/l),py=mix(b,y,s/l),r=ceil(e-.5);if(r<1)put(f,px,py,VOLT[c],k);else for(let j=-r;j<=r;j++)for(let m=-r;m<=r;m++)if(m*m+j*j<=e*e+.2)put(f,px+m,py+j,VOLT[c],k);}
    }
  };

  // Ice (ice.spikes, ice.burst). A crystal that grows from (x,y) along `r`: a broad pale face, a narrow deep one, a thin ridge between
  // them that is not in the middle, and a cut face at its point. The faces stay where they are; only `gleam` moves along the ridge.
  const crystal=(f,x,y,r,l,w,{key=0,k=1,cold=0,root=.6,gleam=-1,flash=0,low=H}={})=>{
    if(l<2)return;
    const c=cos(r),s=sin(r),lit=s*.45-c*.89>0?1:-1,B=ceil(l/2+w)+1,cx=x+c*l/2,cy=y+s*l/2,off=.16+.2*soft(key*3.7,key),cut=.6+.12*soft(key,9);
    for(let j=-B;j<=B;j++)for(let i=-B;i<=B;i++){
      const X=cx+i-x,Y=cy+j-y;if(y+Y>low)continue;const u=(X*c+Y*s)/l,v=(Y*c-X*s)*lit;if(u<0||u>1)continue;
      const e=w*(u<cut?root+(1-root)*(u/cut)**.7:(1-u)/(1-cut));if(abs(v)>e+.35)continue;
      const z=v/max(.7,e),ridge=off*(1-u*.5),d=(z-ridge)*e;let t=z>ridge?(u>cut?5:u<.2+.16*soft(key,3)?3:4):u>cut+.1?3:u<.34?1:2;
      if(abs(d)<(w>4.5?.8:.55))t=gleam>=0&&abs(u-gleam)<.13?7:6;else if(gleam>=0&&z>ridge&&abs(u-gleam)<.09)t=6;
      if(z<-.62&&e>2.4)t=min(t,1);if(flash>0&&t>1)t=min(7,t+round(flash*4));
      put(f,x+X,y+Y,ICE[clamp(t-cold,0,7)],k);
    }
  };

  // Any broken piece (ice.block, ice.hit): it keeps its thickness while it turns, every face takes the light its own way, and it lands on
  // its lowest corner. `tones` go from the darkest face to the lit one, `rim` is the colour of the edges that catch the light.
  const chunk=(f,P,x,y,size,turn,tones,{rim=0,k=1,land=1e9,hot=null}={})=>{
    const n=hypot(P.ax,P.ay,P.az),X=P.ax/n,Y=P.ay/n,Z=P.az/n,a=P.ph+turn,c=cos(a),s=sin(a),t=1-c;
    const V=P.V.map(([p,q,o])=>[size*((X*X*t+c)*p+(X*Y*t-Z*s)*q+(X*Z*t+Y*s)*o),size*((Y*X*t+Z*s)*p+(Y*Y*t+c)*q+(Y*Z*t-X*s)*o),size*((Z*X*t-Y*s)*p+(Z*Y*t+X*s)*q+(Z*Z*t+c)*o)]);
    const low=max(...V.map(v=>v[1]));y=min(y,land-low);
    if(size<2.2){const T=tones.length-1;for(let j=0;j<2;j++)for(let i=0;i<ceil(size);i++)put(f,x+i,y+j,tones[j?0:T],k);return y;}
    const seen=[];
    for(const F of FACES){
      const [A,B,C,D]=F.map(i=>V[i]),p=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],q=[D[0]-B[0],D[1]-B[1],D[2]-B[2]];
      let nx=p[1]*q[2]-p[2]*q[1],ny=p[2]*q[0]-p[0]*q[2],nz=p[0]*q[1]-p[1]*q[0];const mx=(A[0]+B[0]+C[0]+D[0])/4,my=(A[1]+B[1]+C[1]+D[1])/4,mz=(A[2]+B[2]+C[2]+D[2])/4;
      if(nx*mx+ny*my+nz*mz<0){nx=-nx;ny=-ny;nz=-nz;}const l=hypot(nx,ny,nz)||1;if(nz/l<.03)continue;
      seen.push({P:[A,B,C,D],light:(-.5*nx-.68*ny+.54*nz)/l,z:mz});
    }
    seen.sort((p,q)=>p.z-q.z);
    for(const {P:Q,light} of seen){const lv=clamp(floor((.34+light*.62)*tones.length),0,tones.length-1);poly(f,Q.map(([p,q])=>[x+p,y+q]),(i,j)=>hot?hot(i,j,lv)||tones[lv]:tones[lv],k);}
    if(rim&&size>3)for(const {P:Q,light} of seen)if(light>.3)for(let i=0;i<4;i++){const [p,q]=[Q[i],Q[(i+1)%4]];if((q[0]-p[0])*(-.68)+(q[1]-p[1])*.5===0)continue;const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;if(-.5*mx-.68*my<size*.1)continue;const L=ceil(max(abs(q[0]-p[0]),abs(q[1]-p[1])));for(let d=0;d<=L;d++)put(f,x+mix(p[0],q[0],d/L),y+mix(p[1],q[1],d/L),rim,k);}
    return y;
  };

  // The floor opens at `run` cells a frame. It glows for a while, cools from its far ends to its middle and leaves a dark seam.
  const seam=(f,c,x,y,flat,run,h,cool,hot,dark,lip,fade=1,shine=null)=>{
    for(const [a,b,X,Y,d0,d1,w] of c.L){
      const n=max(1,ceil(max(abs(X-a),abs(Y-b)*flat)));
      for(let i=0;i<=n;i++){const d=mix(d0,d1,i/n);if(d>h*run)break;const e=clamp(1.1-(h-d/run)/cool-d/c.long*.55-(1-w)*.2),px=x+mix(a,X,i/n),py=y+mix(b,Y,i/n)*flat,fat=max(1,w*3.2*(1-d/c.long*.75));
        for(let k=0;k<fat;k++)put(f,px,py+k,e>.08?hot[clamp(floor(e*hot.length-k*.7),0,hot.length-1)]:dark,fade);if(lip&&w>.6&&e<.5&&abs(X-a)>abs(Y-b)*flat*1.6)put(f,px,py-1,lip,fade*.6);if(shine&&e>.35&&(i&15)===0)shine(px,py,e*fade);}
    }
  };
  // Four thin rays, two long and two short: the only sign for a glint (ice.hit).
  const glint=(f,x,y,l,A,B,k=1)=>{if(l<1.5)return;for(const [u,v,m] of [[1,0,1],[-1,0,1],[0,1,.7],[0,-1,.7]])for(let d=0;d<=l*m;d++)put(f,x+u*d,y+v*d,d<l*m*.5?A:B,k);if(l>7)for(const [u,v] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(f,x+u,y+v,B,k);};
  return {back,front,put,halo,develop,trail,poly,curls,comet,blaze,flame,bolt,crystal,chunk,seam,glint};
}
// The front over the back, as one picture.
export function whole({back,front}){
  const o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:back.w,h:back.h,color:o,light:front.light};
}
