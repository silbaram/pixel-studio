// Ice in small pieces: what the confirmed drawings of the falling icicle, the snowflake burst, the thrown lance and the one who freezes each
// had inside themselves, and what the layered ice effects have in their brushes. As with the lights, the water and the currents the sum is
// written once here, an effect keeps its colours, its ways, its moments and its dice and gives them from outside, and recompose.mjs puts the
// pieces back and compares every cell.
//
//   turned, rims, cut, prism, area   a flat piece that tumbles and takes the light      ice shatter, ice spikes, freeze, falling icicle
//   splinter, kite                   a thin sliver with a bright point                  ice lance, frost breath, frost nova, freeze, shatter death,
//                                                                                       snowflake burst, frozen
//   half, facet, hewn                a blade with a ridge, a lit and a deep side        ice spikes, ice lance, frost nova, shatter death, thrown lance
//   sixfold, plate                   a flake with six arms                              snowflake burst, thrown lance, frost nova
//   walk, run                        cracks that wander, fork and run out               ice shatter, freeze
//   rime                             one column of frost on the floor                   the four above, shatter death, blizzard, falling icicle
//
// The piece with a thickness, as the thrown lance breaks into, is no new brush: it is `chunk`, that of the broken stone. The cold air that
// lance leaves is `curls`, that of the curled smoke. Neither is written out again here.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {BOARD} from '../assembly-kit/kit/materials.js';
import {easel,piece,slow,soft,toss} from '../remake-64/style-a.js';
import {cross,sheet} from './lights.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2,wrap=(v,m)=>((v%m)+m)%m;

// ---- the brushes. What they return or hand to `lay` is a step of an ice ramp, 0 the darkest and 7 white, if nothing else is said.
/** The corners of a flat piece, given round nothing, laid at (x,y) and turned by `a`. `thin` and `wide` squash it along its own two sides: that is how it
 *  is seen while it tumbles. */
export const turned=(P,x,y,a,{thin=1,wide=1,size=1}={})=>{const c=cos(a),s=sin(a);return P.map(([u,v])=>{const w=v*thin;return [x+u*c*wide*size-w*s*size,y+u*s*wide*size+w*c*size];});};
/** Its edges, in the order of its corners: where one lies, how long it is, and how it faces the light, from 1 up and to the left to -1 away from it. */
export const rims=P=>{
  const n=P.length;let cx=0,cy=0;for(const [x,y] of P){cx+=x;cy+=y;}cx/=n;cy/=n;
  return P.map(([x0,y0],i)=>{const [x1,y1]=P[(i+1)%n];let u=y1-y0,v=x0-x1;if(u*((x0+x1)/2-cx)+v*((y0+y1)/2-cy)<0){u=-u;v=-v;}const l=hypot(u,v)||1;return {at:[x0,y0,x1,y1],l,lit:(-u*.55-v*.84)/l};});
};
/** A piece broken along the line through (x,y) at the angle `a`: what is left of it on both sides. */
export const cut=(P,x,y,a)=>{
  const nx=-sin(a),ny=cos(a),side=q=>(q[0]-x)*nx+(q[1]-y)*ny,L=[],R=[];
  for(let i=0;i<P.length;i++){
    const p=P[i],q=P[(i+1)%P.length],s=side(p),t=side(q);(s>=0?L:R).push(p);
    if(s>=0!==t>=0){const u=s/(s-t),m=[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u];L.push(m);R.push(m);}
  }
  return [L,R].filter(s=>s.length>=3);
};
/** Every cell whose middle is in a shape without hollows, up to the edge of a picture W wide and H high. */
export const area=(lay,P,W,H)=>{
  const Y=P.map(p=>p[1]);
  for(let y=max(0,floor(min(...Y)));y<=min(H-1,max(...Y));y++){
    let a=W,b=-1;for(let j=0;j<P.length;j++){const [x1,y1]=P[j],[x2,y2]=P[(j+1)%P.length];if((y1>y+.5)===(y2>y+.5))continue;const x=x1+(x2-x1)*(y+.5-y1)/(y2-y1);a=min(a,x);b=max(b,x);}
    for(let x=max(0,ceil(a-.5));x<min(W,b-.5);x++)lay(x,y);
  }
};
/** A piece with four corners seen as a solid: its faces meet inside of it, and each takes the light its own way while it turns. `shine`, from -1 to 1, is how it stands
 *  to the light now. The steps are those of nine tones: faces [corners, step], then edges [from, to, step, density]. */
export const prism=([l,r,q,b],shine)=>{
  const m=[mix(l[0],q[0],.46),mix(l[1],q[1],.46)];
  return {faces:[[[l,r,q,b],2],[[l,r,m],shine>.3?7:5],[[r,q,m],shine>0?4:3],[[b,m,q],shine>.68?6:4],[[l,m,b],shine<-.4?4:6]],edges:[[l,r,shine>0?8:6,1],[l,b,7,.85],[q,b,2,.82],[m,q,7,.57]]};
};
/** A sliver `long` cells long with its middle at (x,y); a: its angle, or the way it points as [x,y]. lay(x,y,tip,k): k is how far along it that is, 0 at its middle. One with
 *  `line` is drawn from end to end by that and gets its point afterwards; the drawings have both. */
export const splinter=(lay,x,y,a,long,{from=-.5,to=.5,step=.5,tip=.6,line}={})=>{
  const [c,s]=typeof a==='number'?[cos(a),sin(a)]:a,end=to*long;
  if(line){line(x+c*from*long,y+s*from*long,x+c*end,y+s*end);lay(x+c*end,y+s*end,true,end);return;}
  for(let d=from*long;d<=end;d+=step)lay(x+c*d,y+s*d,d>end-tip,d);
};
/** The same with two faces: a kite, longer behind than before, one side of it lit. */
export const kite=(lay,x,y,r,thin,a)=>{
  const c=cos(a),s=sin(a),R=ceil(r)+1;
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const X=floor(x)+i+.5-x,Y=floor(y)+j+.5-y,u=(X*c+Y*s)/r,v=(Y*c-X*s)/(r*thin),d=abs(u)*(u>0?1:1.5)+abs(v);if(d>1)continue;lay(floor(x)+i,floor(y)+j,(v*c-u*s*.4<0)?(d<.45?7:6):(d<.6?4:3));}
};
/** Half the width of a blade `w` wide at its foot, at the part u of its height. */
export const half=(w,u,left=1)=>w/2*(1-u)*left+.35;
/** Across a blade from its lit edge at `a` over the ridge to the dark edge at `b`: the step at the place s. `dark` is how wide the rim in the shade is. */
export const facet=(s,a,ridge,b,dark=1.1)=>abs(s-ridge)<.55?6:s<ridge?(s-a<1?6:(s-a)/max(1,ridge-a)>.55?5:4):b-s<dark?1:(s-ridge)/max(1,b-ridge)>.5?2:3;
/** A crystal with a cut face at its point, that grows `l` cells from (x,y) along the angle `r`, `w` wide to each side: a broad pale face, a narrow deep one, a thin
 *  ridge between them that is not in the middle. Its faces stay where they are; only `gleam`, 0 to 1, runs along the ridge. Nothing of it lies under `low`. */
export const hewn=(lay,x,y,r,l,w,{key=0,cold=0,root=.6,gleam=-1,flash=0,low=1e9}={})=>{
  if(l<2)return;
  const c=cos(r),s=sin(r),lit=s*.45-c*.89>0?1:-1,B=ceil(l/2+w)+1,cx=x+c*l/2,cy=y+s*l/2,off=.16+.2*soft(key*3.7,key),end=.6+.12*soft(key,9);
  for(let j=-B;j<=B;j++)for(let i=-B;i<=B;i++){
    const X=cx+i-x,Y=cy+j-y;if(y+Y>low)continue;const u=(X*c+Y*s)/l,v=(Y*c-X*s)*lit;if(u<0||u>1)continue;
    const e=w*(u<end?root+(1-root)*(u/end)**.7:(1-u)/(1-end));if(abs(v)>e+.35)continue;
    const z=v/max(.7,e),ridge=off*(1-u*.5),d=(z-ridge)*e;let t=z>ridge?(u>end?5:u<.2+.16*soft(key,3)?3:4):u>end+.1?3:u<.34?1:2;
    if(abs(d)<(w>4.5?.8:.55))t=gleam>=0&&abs(u-gleam)<.13?7:6;else if(gleam>=0&&z>ridge&&abs(u-gleam)<.09)t=6;
    if(z<-.62&&e>2.4)t=min(t,1);if(flash>0&&t>1)t=min(7,t+round(flash*4));
    lay(x+X,y+Y,clamp(t-cold,0,7));
  }
};
/** Six arms of the length r with their side arms: ray(x,y,angle,length,arm) draws one line, from a place counted from the middle; `arm` is the way of the arm it belongs to, so an arm
 *  itself has angle===arm. side: [where on an arm, how long], in arms; `spread` is the angle between an arm and its side arms. `more(angle)` comes after each arm. */
export const sixfold=(ray,r,rot,side,{spread=PI/3,more}={})=>{
  for(let i=0;i<6;i++){const a=rot+i*TAU/6;ray(0,0,a,r,a);for(const [at,long] of side)for(const e of [-1,1])ray(cos(a)*r*at,sin(a)*r*at,a+e*spread,r*long,a);more?.(a);}
};
// A flake as a thin crystal that turns over in space. How one of the three sizes is grown: plates in the middle and on the tips, side arms [where, how long, how wide], petals; all in radii.
export const design=(roll,size)=>{
  const kind=roll(),v=()=>roll.in(-.03,.03);
  if(size===2)return kind<.5?{hub:.17,arm:.062,side:[[.33+v(),.24,.036],[.53+v(),.36+v(),.04],[.74+v(),.22,.034]]}:{hub:.24,arm:.058,side:[[.42+v(),.3+v(),.038]],tip:[.76,.2]};
  if(size===1)return kind<.38?{hub:.27,arm:.075,side:[[.44+v(),.34+v(),.05],[.7+v(),.24,.046]]}:kind<.7?{hub:0,arm:.07,side:[],petal:[.12,.25+v()]}:{hub:.22,arm:.07,side:[[.4+v(),.22,.05]],tip:[.72,.25]};
  return kind<.62?{hub:0,arm:.09,side:[[.56+v(),.34,.07]]}:{hub:.86,arm:.085,side:[],spike:1};
};
const SIX=Array.from({length:6},(_,k)=>[cos(k*PI/3),sin(k*PI/3)]),SUN=[-.5,.66,.56],HALFWAY=[-.284,.375,.886];
// What the flake is made of at a place of its plane, in radii: 0 nothing, 1 rib, 2 clear plate, 3 bead of water. `end` is how far the arms still reach, `px` one cell. The slope of the ice there is left in tu, tv.
let tu=0,tv=0;
const stuff=(d,u,v,end,px,open)=>{
  let k=0,a=-1;
  for(let i=0;i<3;i++){const p=u*SIX[i][0]+v*SIX[i][1];if(abs(p)>a){a=abs(p);k=p<0?i+3:i;}}
  if(a>1.03)return 0;
  const [c,s]=SIX[k],b=v*c-u*s,turn=b<0?-1:1,B=abs(b),lean=(p,q)=>{q*=turn;tu=p*c-q*s;tv=p*s+q*c;},arm=max(d.arm,.72*px),rim=max(.05,1.05*px);
  if(end<.97){const q=hypot(a-end,b),fat=max(.075,1.25*px);if(q<fat){lean((a-end)/fat,B/fat);return 3;}}
  const hub=min(d.hub,end),corner=a+B*.577;
  if(corner<hub){
    if(corner>hub-rim){lean(.866,.5);return 1;}
    if(B<arm*.8||d.spike&&abs(corner-hub*.55)<rim*.5){lean(0,.9);return 1;}
    lean(.3,.2);return 2;
  }
  if(a>end)return 0;
  if(B<min(arm*(1-.35*a),(end-a)*.8+.35*px)){lean(0,1);return 1;}
  for(const [p,long,wide] of d.side){
    const l=min(long*open,(end-p)*1.3),x=(a-p)*.5+B*.866;
    if(x<0||x>l)continue;
    const y=B*.5-(a-p)*.866;
    if(abs(y)<min(max(wide,.6*px),(l-x)*.8+.35*px)){const m=y<0?-1:1;lean(-.866*m,.5*m);return 1;}
  }
  if(d.petal){const h=min((a-d.petal[0])*.52,d.petal[1],(end-a)*1.5);if(B<h){if(h-B<rim){lean(.45,.85);return 1;}lean(.1,.35);return 2;}}
  if(d.tip&&end>d.tip[0]){
    const da=a-d.tip[0],q=max(B/.866,abs(da)+B*.577),h=d.tip[1]*min(1,(end-d.tip[0])/d.tip[1]);
    if(q<h){if(h-q<rim){lean(da<0?-.6:.6,.8);return 1;}lean(.1,.3);return 2;}
  }
  return 0;
};
const kindOf=new Uint8Array(64*64),stepOf=new Float32Array(64*64);
/** Such a flake of the radius r at (x,y). `lean` and `sway` are where its flat side looks, `spin` its turn in its own plane, `d` its design, `end` how much of its arms is there. `wet` is the
 *  water its melted arms left, drying from the rim inwards. Ribs hide what lies behind them, plates let it through, and below and to the right the ice shows its dark edge. lay(x,y,step,k) */
export const plate=(lay,{x,y,r,spin,lean,sway,d,end=1,wet=0,tone=0,gleam=0,u=0})=>{
  if(r<1.2)return;
  let nx=sin(sway),ny=cos(sway)*sin(lean),nz=cos(sway)*cos(lean);
  if(abs(nz)<.25){nz=nz<0?-.25:.25;const k=sqrt(.9375)/hypot(nx,ny);nx*=k;ny*=k;}
  // two lengths in its plane, first upright, then turned by the spin
  const l=sqrt(1-nx*nx),ax=l,ay=-nx*ny/l,az=-nx*nz/l,bx=ny*az-nz*ay,by=nz*ax-nx*az,bz=nx*ay-ny*ax,c=cos(spin),s=sin(spin);
  const ux=ax*c+bx*s,uy=ay*c+by*s,uz=az*c+bz*s,vx=bx*c-ax*s,vy=by*c-ay*s,vz=bz*c-az*s,front=nz<0?-1:1,fx=nx*front,fy=ny*front,fz=nz*front;
  const R=min(30,ceil(r+3)),D=R*2+1,ix=floor(x),iy=floor(y),px=1/r/sqrt(sqrt(abs(nz))),open=mix(.4,1,smooth(.2,.52,abs(nz)));
  const flat=SUN[0]*fx+SUN[1]*fy+SUN[2]*fz,steep=3.5*min(1,.35+abs(nz))*min(1,.5+r/22);
  for(let j=-R,o=0;j<=R;j++)for(let i=-R;i<=R;i++,o++){
    let n=0,m=0,best=0,sum=0,own=-1,wetted=0;kindOf[o]=0;
    if(i*i+j*j>(r+2)*(r+2))continue;
    for(let q=0;q<9;q++){
      const p=(q+4)%9,X=ix+i+(p%3+.5)/3-x,Y=y-(iy+j+(floor(p/3)+.5)/3),a=(X*vy-Y*vx)/nz/r,b=(Y*ux-X*uy)/nz/r,k=stuff(d,a,b,end,px,open);
      if(!k){if(wet>0&&stuff(d,a,b,1,px*1.5,1))wetted++;continue;}
      const gx=tu*ux+tv*vx,gy=tu*uy+tv*vy,gz=tu*uz+tv*vz,hx=fx*.84+gx*.54,hy=fy*.84+gy*.54,hz=fz*.84+gz*.54;
      const slope=.54*(SUN[0]*gx+SUN[1]*gy+SUN[2]*gz),shine=HALFWAY[0]*hx+HALFWAY[1]*hy+HALFWAY[2]*hz;
      let v=k===2?2.9+1.3*flat+1.5*slope:k===3?(gx-gy<-.2?7:3.6):3.7+1.6*max(-.1,flat)+steep*slope;
      if(shine>.988)v+=k===2?1.2:1.6;
      if(k===2)m++;else n++;
      if(q===0)own=v;
      if(k!==2||!best){if(k!==2&&best===2)sum=0;best=k===2?2:1;sum=k===2?max(sum,v):sum+v;}
    }
    if(n+m>=4){const clear=m>n;kindOf[o]=clear?2:1;stepOf[o]=(own>=0?own:clear?sum:sum/max(1,n))+tone+gleam*(1-hypot(i,j)/r);}
    else if(wetted>=4&&grain((ix+i)*3.1+u,(iy+j)*5.3+u)*.5+.5-hypot(i,j/max(.3,abs(nz)))/r*.75>.62-wet*.75)kindOf[o]=3;
  }
  const step=v=>clamp(floor(v),0,7);
  for(let j=-R,o=0;j<=R;j++)for(let i=-R;i<=R;i++,o++){
    const X=ix+i,Y=iy+j,k=kindOf[o],up=j>-R?kindOf[o-D]:0,left=i>-R?kindOf[o-1]:0,both=j>-R&&i>-R?kindOf[o-D-1]:0;
    if(k===1)lay(X,Y,step(clamp(stepOf[o],2,7.4)),1);
    else if(k===2)lay(X,Y,step(clamp(stepOf[o],2,6.4)),.62);
    else if(k===3)lay(X,Y,up!==3&&up!==1?grain(X*7.3,Y*3.1)>.62?6:4:left===3&&(up===3||up===1)?2:3,.8);
    else if(up===1||left===1&&r>10||both===1&&r>16)lay(X,Y,up===1?1:2,up===1?.9:.6);
  }
};
/** Cracks out of (x,y) through whatever is `inside(x,y)`: n lines that wander, fork now and then and end at its edge. q: dice with in(a,b), sign() and chance(k). Every place of a line knows how
 *  far along the way it is: [x,y,d]. */
export const walk=(q,inside,x,y,n,{step=[1.6,2.6],len=18,fork=.16,bend=.55,deep=2,a0=q.in(0,TAU),spread=TAU}={})=>{
  const out=[],go=(x,y,d,a,len,level)=>{
    const P=[[x,y,d]];
    for(let s=0;s<len;s++){
      a+=q.in(-bend,bend);const l=q.in(...step),X=x+cos(a)*l,Y=y+sin(a)*l;if(!inside(X,Y))break;
      x=X;y=Y;d+=l;P.push([x,y,d]);
      if(level<deep&&P.length>2&&q.chance(fork))go(x,y,d,a+q.sign()*q.in(.6,1.2),ceil(len*.5),level+1);
    }
    if(P.length>1)out.push(P);
  };
  for(let i=0;i<n;i++)go(x,y,0,a0+i/n*spread+q.in(-.3,.3)*min(1,spread/TAU),len,0);
  return out;
};
/** What of such a line is there once it has run `reach` cells: pieces [x,y,X,Y,hot,i], `hot` where it is still tearing. */
export const run=(P,reach,ox=0,oy=0)=>{
  const out=[];for(let i=1;i<P.length;i++){const [x0,y0,d0]=P[i-1],[x1,y1,d1]=P[i];if(d0>=reach)break;const u=min(1,(reach-d0)/max(.01,d1-d0));out.push([x0+ox,y0+oy,x0+ox+(x1-x0)*u,y0+oy+(y1-y0)*u,reach-d1<3,i]);}
  return out;
};
/** One column of frost on the floor: the crust, a stalk of rime `up` cells high with a white tip, barbs beside it [right, down, step], and the bloom under the surface, `down`
 *  cells deep. under(j): its step in the j-th cell. All of it is as dense as `fade`, the bloom as deep(j). lay(i,j,step,k): i to the right, j down. */
export const rime=(lay,up,down,{cap=6,stalk=5,tip=7,barbs=[],under,fade=1,deep=()=>fade}={})=>{
  lay(0,0,cap,fade);for(let j=1;j<=up;j++)lay(0,-j,j===up?tip:stalk,fade);
  for(const [i,j,c] of barbs)lay(i,j,c,fade);
  for(let j=1;j<=down;j++)lay(0,j,under(j),deep(j));
};

// ---- colours: eight tones from the deep side to white, as the drawings have them
const frozen=(name,tones,lamp)=>Object.freeze({name,T:ramp(tones),lamp});
export const ICES={
  ice:frozen('맑은 얼음','#151a3d #212f6b #2c58aa #3a8bd8 #62c8f4 #a6ecff #dcfbff #ffffff',[16,74,132]),
  deep:frozen('짙은 청빙','#191948 #222368 #263f9a #156bd1 #33b9f3 #58eaff #b1ffff #ffffff',[12,72,150]),
  jade:frozen('푸른 옥빛 얼음','#0c2230 #11444f #18717a #2aa79f #66dcc6 #b0f6e0 #e2fff5 #ffffff',[8,92,76]),
  dusk:frozen('보랏빛 얼음','#1b1238 #35246c #5546a8 #7c74dc #a9aef8 #d0dcff #eef4ff #ffffff',[52,44,132]),
  glass:frozen('회색 얼음','#1a1f2e #323c51 #51627e #7b91ac #abc2d4 #d5e5ee #f2fafc #ffffff',[52,66,84])
};

// ---- a picture in the making: the pieces as they are laid on a sheet of their own
const TINY=[[0,0,6],[1,0,4],[0,1,3],[1,1,2]],NINE=[0,1,2,2,3,4,5,6,7];
let kit=null;
const making=x=>{
  const {W,H,T,put,k:{size}}=x,tone=(f,k=1)=>(X,Y,c,d=1)=>put(f,X,Y,T[c],k*d);
  const line=(f,x0,y0,x1,y1,c,k=1)=>{const n=max(1,ceil(max(abs(x1-x0),abs(y1-y0))));for(let i=0;i<=n;i++)put(f,mix(x0,x1,i/n),mix(y0,y1,i/n),T[c],k);};
  /** A piece of the size s with its middle at (px,py), turned by a and tumbled by tilt. Nothing of it lies under `land`. white: the moment it breaks off. */
  const scrap=(f,p,px,py,s,a,tilt,{land=1e9,k=1,white=false}={})=>{
    if(s<.9)return;
    if(s<2.2){for(const [i,j,c] of s<1.5?TINY.slice(0,1):TINY)put(f,px+i,min(py,land-1)+j,T[white?7:c],k);return;}
    if(x.form==='chunk'){
      if(kit?.W!==W||kit.H!==H)kit={W,H,chunk:easel(W,H).chunk};
      kit.chunk(f,p.solid,px,py,s*.86,a+tilt*.4,white?[T[5],T[6],T[6],T[7],T[7]]:[T[1],T[2],T[3],T[4],T[5]],{rim:T[white?7:6],k,land});return;
    }
    const thin=cos(tilt),face=abs(thin),solid=x.form==='prism',P=turned(solid?p.quad:p.flat,px,py,a,{thin:solid?.45+.55*face:abs(thin)<.12?.12:thin,size:s}),low=max(...P.map(q=>q[1]))+1-land;
    if(low>0)for(const q of P)q[1]-=low;
    if(solid){
      const {faces,edges}=prism(P,white?1:cos(tilt+a));
      for(const [Q,c] of faces)area((X,Y)=>put(f,X,Y,T[white?max(5,NINE[c]):NINE[c]],k),Q,W,H);
      for(const [q,e,c,d] of edges)line(f,...q,...e,NINE[c],k*d);return;
    }
    // clear ice: one sheet of light falls across it, and it is brighter the more of it is turned to us
    const flash=white||face>.965,mid=[0,1].map(i=>P.reduce((v,q)=>v+q[i],0)/P.length),step=flash?6:face>.6?4:3;
    if(face>.2){
      area((X,Y)=>put(f,X,Y,T[step],k*(flash?.92:.66)),P,W,H);
      const [,part]=cut(P,mid[0]+p.across*s*.4,mid[1],a+.9);if(part&&!flash)area((X,Y)=>put(f,X,Y,T[step-1],k*.6),part,W,H);
    }
    for(const {at,l,lit} of rims(P).sort((q,e)=>q.lit-e.lit)){if(lit>-.2&&lit<=.3&&l<4&&face>.2)continue;line(f,...at,lit>.3||face<=.2&&lit>0?7:lit>-.2?5:flash?4:1,k);}
  };
  /** A sliver `long` cells long. */
  const sliver=(f,px,py,a,long,{k=1,white=false,flash=0}={})=>{
    if(long<1)return;
    if(x.form==='kite'){if(long<3){for(const [i,j,c] of TINY.slice(0,long<2?1:4))put(f,px+i,py+j,T[white?7:c],k);return;}kite((X,Y,c)=>put(f,X,Y,T[white?max(6,c):flash>.5?min(7,c+1):c],k),px,py,long*.64,.44,a);return;}
    const [c,s]=[cos(a),sin(a)],up=abs(c)>abs(s);
    // a long one has a body: a second row of cells on its lit side, that ends before the point
    if(long>8)splinter((X,Y,tip,d)=>{if(d>-long*.34&&d<long*.16)put(f,X-(up?0:1),Y-(up?1:0),T[white?7:6],k);},px,py,[c,s],long);
    if(long>3)splinter((X,Y,tip,d)=>{if(!tip&&d<long*.3)put(f,X+(up?0:1),Y+(up?1:0),T[2],k*.85);},px,py,[c,s],long);
    splinter((X,Y,tip,d)=>put(f,X,Y,T[tip||white?7:clamp(round(4.2+d/long*3+flash*2),3,7)],k),px,py,[c,s],long);
  };
  /** A blade or a crystal that grows `l` cells from (px,py) along r, w wide at its foot. gleam: where a reflection stands on it. jag: the notch that makes a blade of it. */
  const spire=(f,px,py,r,l,w,{key=0,cold=0,gleam=-1,flash=0,k=1,low=1e9}={})=>{
    if(l<3)return;
    if(x.form!=='blade'){hewn((X,Y,c)=>put(f,X,Y,T[c],k),px,py,r,l,w*.5,{key,cold,root:.62,gleam,flash,low});return;}
    const c=cos(r),s=sin(r),lit=s*.45-c*.89>0?-1:1,jag=.34+.24*(soft(key*3.1,key)*.5+.5),B=ceil(l/2+w/2)+2,cx=px+c*l/2,cy=py+s*l/2;
    for(let j=-B;j<=B;j++)for(let i=-B;i<=B;i++){
      const X=cx+i-px,Y=cy+j-py;if(py+Y>low)continue;const u=(X*c+Y*s)/l,v=(Y*c-X*s)*lit;if(u<0)continue;
      const q=min(u,1),a=-half(w,q),b=half(w,q,q>jag?.6:1),ridge=-w*.12*(1-q);
      if(u>1||v<a||v>b){const out=max(u>1?(u-1)*l:0,v<a?a-v:v-b);if(out<1&&u<1+1/l)put(f,px+X,py+Y,T[0],k*.9);continue;}
      let t=u>.9?7:facet(v,a,ridge,b,1.3);if(v>ridge&&abs(u-jag)*l<.8)t=6;
      if(gleam>=0&&v<=ridge+.6){const g=abs(u-gleam)*l;if(g<1.6)t=7;else if(g<3.4)t=max(t,6);}
      if(flash>0)t=min(7,t+round(flash*4));put(f,px+X,py+Y,T[clamp(t-cold,0,7)],k);
    }
  };
  /** A flake of the radius r. end: how much of its arms is there. */
  const flake=(f,p,px,py,r,spin,lean,sway,{end=1,hot=0,k=1,wet=0,most=30}={})=>{
    if(r<1.2)return;
    if(r<3){for(const [i,j] of floor(spin*3)&1?[[1,1],[-1,-1],[1,-1],[-1,1]]:[[1,0],[-1,0],[0,1],[0,-1]])put(f,px+i,py+j,T[4],k);put(f,px,py+2,T[2],k*.7);put(f,px,py,T[7],k);return;}
    if(x.form==='plate'){plate((X,Y,c,d)=>put(f,X,Y,T[c],k*d),{x:px,y:py,r,spin,lean,sway,d:p.d,end,wet,tone:hot*2,gleam:hot,u:p.key,most});return;}
    const L=max(.28,cos(lean)*cos(sway)),dir=spin*.3+sway,c=cos(dir),z=sin(dir),R=r*end;
    for(const under of r>8?[1,0]:[0]){
      const ray=(bx,by,a,len,arm)=>{const main=a===arm,from=hypot(bx,by);for(let s=0;s<=len;s+=.7){const X=bx+cos(a)*s,Y=by+sin(a)*s;if(main?s>R:from+s*.8>R)break;const u=X*c+Y*z,v=(Y*c-X*z)*L;put(f,px+u*c-v*z+under,py+u*z+v*c+under,T[under?1:clamp(round((main?6.4:5.2)-s/len*1.6+hot*2-(sin(arm)>.5?1:0)),3,7)],under?k*.7:k);}};
      sixfold(ray,r,spin,p.arms,{spread:1.05,more:arm=>{if(r>9)for(let s=0;s<=1;s+=1/ceil(r*.4)){const b=arm+s*TAU/6;ray(cos(b)*r*p.hub,sin(b)*r*p.hub,b,.5,arm);}}});
    }
    put(f,px,py,T[7],k);
  };
  return {tone,line,scrap,sliver,spire,flake,size};
};

// ---- what breaks. A piece is thrown once, falls, rings on the floor and lies there on its lowest corner before it grows small.
const pieceOf=(q,i)=>{
  const n=3+i%3,o=q()*TAU,flat=Array.from({length:n},(_,j)=>{const a=o+(j+q.in(-.24,.24))/n*TAU,r=q.in(.74,1.14);return [cos(a)*r*1.3,sin(a)*r*.86];});
  const w=()=>q.in(.62,1.12),quad=[[-w()*1.15,-w()*.7],[w()*1.15,-w()*.62],[w()*.8,w()*.7],[-w()*.7,w()*.78]];
  return {i,flat,quad,solid:piece(q,q.in(1.05,1.5),q.in(.6,.9)),across:q.in(-1,1),a:q()*TAU,turn:q.in(.1,.34)*(q()<.5?-1:1),tilt:q()*TAU,roll:q.in(.16,.42)*(q()<.5?-1:1),lane:floor(q()*4)*3};
};
const SIZES=[[2.4,3.4],[4.6,6.8],[8,11.5]],classOf=i=>i<8?2:i<20?1:0;
const TALL=38;
const breaking=keep(seed=>{
  const q=dice(seed,3401),n=34;
  return Array.from({length:n},(_,i)=>{
    const p=pieceOf(q,i),big=classOf(i),a=i*2.39996+q.in(-.3,.3),r=sqrt((i+.5)/n),x=cos(a)*r*17,y=sin(a)*r*31,b=atan2(y*.7,x)+q.in(-.5,.5),v=[q.in(7,12.5),q.in(5.4,10),q.in(4,8)][big];
    return {...p,big,s:q.in(...SIZES[big]),x,y,vx:cos(b)*v,vy:-sin(b)*v*.8+q.in(2.2,6),life:q.in(44,66)};
  });
});
/** How far a thing that has nothing under it has come down: it falls faster and faster, until the air holds it. */
const drop=(t,g)=>7*(t-slow(t,g/3.5));
/** After how many pictures one that is thrown like that has landed twice and lies: the sum of `toss`. */
const settled=(vy,h,G,b)=>{const v=sqrt(max(0,vy*vy+2*G*h)),again=v*b;return (vy+v)/G+(again<.35?0:2*again/G);};
/** One that was thrown `h` pictures ago from px, so and so high over the floor. */
const thrown=(x,p,h,px,high,G=.8)=>{
  const {F,scrap,sliver,front,back,k:{size,spread,life,land=1}}=x;if(h<0)return;const end=p.life*life,u=h/end;if(u>=1)return;
  // more spread sends it farther, not higher: it weighs what it weighs and is down again as soon. A narrow one stays low as well.
  const up=p.vy*(x.rise??1),b=.3*land**.5;let X,y,z=0;if(land>0)[X,y,z]=toss(p.vx*spread,up,max(0,high),G,b,h);else{X=p.vx*spread*slow(h,.03);y=high+up*h-G*h*h/2;}
  const lies=z>1,gone=land>0?lies?1-smooth(.62,1,u):1-smooth(.86,1,u):1-smooth(.3,.8,u),stop=land>0?min(h,settled(up,max(0,high),G,b)):h,s=p.s*size*gone,white=h<1.2,f=lies&&p.lane>5?back:front,at=land>0?F-p.lane+1:1e9;
  const Y=F-(land>0?p.lane*min(1,h/8):0)-y;
  if(x.material==='ice.splinter'){const v=lies?0:atan2(-(p.vy-G*h),p.vx),a=lies?p.a*.12:mix(v,p.a+p.turn*2.4*h,.35);sliver(f,px+X,min(Y,at-1),a,p.long*size**.8*gone,{white,flash:max(0,sin(p.a*3+h*.7))**6});return;}
  scrap(f,p,px+X,land>0?Y-s*.3:Y,s,p.a+p.turn*stop,lies?.9+p.across*.3:p.tilt+p.roll*h,{land:at,white});
};
const slivers=keep(seed=>{const q=dice(seed,3407),n=38;return Array.from({length:n},(_,i)=>{const a=i*2.39996+q.in(-.4,.4),r=sqrt((i+.5)/n),x=cos(a)*r*15,y=sin(a)*r*28,b=atan2(y*.8,x)+q.in(-.5,.5),v=q.in(5,15)*(i%4?1:.7);return {i,x,y,vx:cos(b)*v,vy:-sin(b)*v*.8+q.in(1.5,6),long:[6,10,16,5,12,8][i%6]*q.in(.85,1.15),a:q()*TAU,turn:q.in(-.3,.3),lane:floor(q()*4)*3,life:q.in(32,63)};});});
const inBits=x=>x.material==='ice.splinter';
/** It is struck and flies apart to all sides. */
export const shatter=x=>{
  const {t,X,F,k:{size,spread:s,life}}=x,bits=inBits(x),y={...x,rise:min(1,s)**.5,k:{...x.k,spread:s*(bits?.56:.7)}};
  for(const p of bits?slivers(x.seed):breaking(x.seed))if(x.keep(p.i))thrown(y,p,t,X+p.x*s**.5,TALL*size**.3-p.y*s**.5);
  x.shine(X,F-TALL,92*s**.5,t<1?.62:.5*exp(-t/(5*life)));
};
/** It has stood there and comes down: from its foot up one row after the other gives way. */
const falling=keep(seed=>{
  const q=dice(seed,3413),out=[];let i=0;
  for(let row=0;row<8;row++)for(let c=0;c<4;c++){const p=pieceOf(q,i),y=-76+row*10.4+q.in(-2,2),wide=[9,13,17,17,15,13,14,15][row],x=(c-1.5)/1.5*wide*.8+q.in(-2,2);out.push({...p,s:[q.in(7.4,9.4),q.in(5,7)][(row+c)%2],x,y,late:(7-row)*1.15+q.in(0,1.4),vx:x*.09+q.in(-.9,.9),vy:q.in(-.4,.8),life:q.in(40,58)});i++;}
  return out;
});
export const crumble=x=>{
  const {t,X,F,scrap,k:{size,spread:s,life,land=1}}=x;
  for(const p of [...falling(x.seed)].reverse()){
    if(!x.keep(p.i))continue;const late=p.late*life**.5,px=X+p.x*size;
    if(t<late){const shake=late-t<2.4?(t&1?1:-1):0;scrap(x.front,p,px+shake,F+p.y*size,p.s*size*1.12,p.a,.35+p.across*.3,{white:t<1&&p.i%3===0||late-t<1.2,land:F+1});}
    else thrown(x,{...p,lane:p.lane},t-late,px,-p.y*size,.8);
  }
  x.shine(X,F-TALL*size,76*size,.3*(1-smooth(0,26*life,t))+(t<1?.2:0));if(land>0&&t>9)x.shine(X,F-4,54*size,.22*(1-smooth(12,40*life,t)));
};
/** What a blow breaks off on one side. */
const chips=keep(seed=>{const q=dice(seed,3417),n=26;return Array.from({length:n},(_,i)=>{const p=pieceOf(q,i),o=(i*.6180339887%1-.5)*1.5,v=q.in(5,15.5)*(1-abs(o)*.35),big=i<4?2:i<11?1:0;return {...p,o,v,s:q.in(...SIZES[big])*.86,long:[7,12,17,6,10][i%5]*q.in(.85,1.15),life:q.in(17,30)};});});
export const spray=x=>{
  const {t,X,F,turn=0,front:f,scrap,sliver,k:{size,spread:s,life}}=x;
  for(const p of chips(x.seed)){
    const u=t/(p.life*life);if(u>=1||!x.keep(p.i))continue;const a=turn+p.o*(.6+.4*s),d=2+p.v*s*slow(t,.09),px=X+cos(a)*d,py=F+sin(a)*d+drop(t,.17),gone=1-smooth(.45,1,u);
    if(inBits(x))sliver(f,px,py,atan2(sin(a)*p.v*exp(-.09*t)+.34*t,cos(a)*p.v*exp(-.09*t)),p.long*size**.8*gone,{white:t<1,flash:max(0,sin(p.a+t))**5});
    else scrap(f,p,px,py,p.s*size*gone,p.a+p.turn*t,p.tilt+p.roll*t,{white:t<1.2});
  }
  x.shine(X+cos(turn)*10,F+sin(turn)*10,54*s**.5,t<1?.6:.46*exp(-t/4));
};

// ---- what stands up. A blade shoots up past its height, settles, a reflection runs along it, and it either breaks or melts back.
const surge=(h,over=.12)=>{const e=clamp(h/3.8);return e*(2-e)*(1+over*sin(PI*e))*(h>3.8?1+over*.5*exp(-(h-3.8)/2)*cos(h*1.3):1);};
const tuft=(q,i,x,l,w,lean,{back=false,at=0,kids=2}={})=>{
  const out=[{i,x,l,w,lean,at,back,key:q()*40,bits:Array.from({length:3},()=>pieceOf(q,i))}];
  for(let j=0;j<kids;j++){const s=j&1?-1:1;out.push({i,x:x+s*w*q.in(.55,.85),l:l*q.in(.36,.58),w:w*q.in(.55,.7),lean:lean+s*q.in(.22,.44),at:at+q.in(.5,1.6),back:back||j===0&&q()<.6,key:q()*40,bits:[pieceOf(q,i)]});}
  return out;
};
const standing=(x,p,h,{break_,melt,land:frosty})=>{
  const {F,X,dir=1,spire,front,back,k:{size,land=1}}=x,f=p.back?back:front,y=F+(p.back?-4:1),px=X+p.x;if(h<=0)return;
  const up=surge(h),r=-PI/2+p.lean*dir,l=p.l*size*up,w=p.w*size**.7,sweep=(h-9-p.key*.12)/12,o={key:p.key,cold:p.back?1:0,gleam:sweep>0&&sweep<1?sweep:-1,low:F+(p.back?-3:1)};
  if(break_>=0){
    if(break_<2){spire(f,px,y,r,l,w,{...o,flash:1});return;}
    const h2=break_-2;for(const [j,b] of p.bits.entries()){const u=(j+.5)/p.bits.length,v=b.across;thrown({...x,material:'ice.shard',form:'prism',k:{...x.k,spread:1,land:1}},{...b,s:max(2.4,p.w*.44*(1.15-u*.5)),vx:(cos(r)*2+v*2.4),vy:1.5+u*3.4,lane:p.back?6:b.lane%6,life:28+12*abs(v)},h2,px+cos(r)*l*u,-sin(r)*l*u);}
    return;
  }
  if(melt>=1)return;
  if(land>0&&up>.2){const wide=w*(.5+.4*land)*min(1,up)*(1-melt);for(let i=-ceil(wide);i<=wide;i++){const e=1-abs(i)/(wide+1),n=grain(i*23+p.key*9,p.key*5);if(e<n*.55)continue;rime((a,b,c,k)=>{if(y+b<=o.low+1)x.put(f,px+i,y+b,x.T[c],k);},round(e*n*4.4*land),n>.5?1:0,{cap:n>.8?6:4,stalk:4,tip:n>.6?6:5,under:()=>3,fade:.9});}}
  spire(f,px,y,r,l*(1-.92*melt),w*(1-.55*melt),{...o,flash:h<1.2?.8:0});
};
/** One after the other along the floor to one side, each a little later than the one before it; they break in the order they came. */
const REACH=216,row=keep(seed=>{const q=dice(seed,3421),n=8,L=[];for(let i=0;i<n;i++)L.push(...tuft(q,i,16+i*(REACH-30)/(n-1)+q.in(-4,4),[34,50,40,60,44,68,56,76][i]*q.in(.93,1.07),[11,14,12,15,13,16,14,18][i],q.in(.08,.3),{back:i%3===1,at:.2+i*1.5,kids:i%2?2:1}));return L.sort((a,b)=>(a.back?0:1)-(b.back?0:1)||a.l-b.l);});
export const march=x=>{
  const {t,X,F,turn=0,k:{spread:s,life}}=x,dir=cos(turn)<0?-1:1,stay=30*life;
  for(const p of row(x.seed)){if(!x.keep(p.i))continue;const h=t+.6-p.at,b=t-stay-p.i*1.1;standing({...x,dir},{...p,x:p.x*s*dir,l:p.l},h,{break_:b,melt:0});}
  const head=min(1,(t+1)/12.5);if(t<16)x.shine(X+dir*REACH*s*head,F-14,46,.5*(1-smooth(11,16,t)));if(t>4&&t<stay+9)for(const u of [.2,.5,.8])if(u<head)x.shine(X+dir*REACH*s*u,F-12,54,.16);
};
/** Round someone who stands there: the inner ones high, the outer ones low, those behind behind them. They melt from the outside in. */
const crownOf=keep(seed=>{
  const q=dice(seed,3427),L=[],own=q()*TAU;
  for(const [ring,n] of [[0,8],[1,11]])for(let j=0;j<n;j++){
    const a=own+(j+q.in(-.22,.22)+ring*.4)/n*TAU,d=ring?q.in(68,84):q.in(36,45),x=cos(a)*d,y=sin(a)*d*.27,l=(ring?q.in(16,27):q.in(34,52))*(sin(a)>.35&&!ring?.72:1);
    for(const p of tuft(q,ring*8+j,x,l,ring?q.in(7,10):q.in(10,14),x/84*q.in(.34,.6),{at:ring?3.4+q.in(0,1.4):q.in(0,1),kids:ring?0:1}))L.push({...p,y,back:sin(a)<0,d});
  }
  return L.sort((a,b)=>a.y-b.y);
});
export const ringed=x=>{
  const {t,X,F,k:{spread:s,life}}=x,stay=34*life;
  for(const p of crownOf(x.seed)){if(!x.keep(p.i))continue;const melt=smooth(0,15*life,t-stay-(84-p.d)*.14);standing({...x,F:F+p.y*s},{...p,x:p.x*s},t+.7-p.at,{break_:-1,melt});}
  x.shine(X,F-14,96*s**.5,(t<2?.5:.24+.26*exp(-t/5))*(1-smooth(stay,stay+15*life,t)));
};
/** Out of the place that was hit, in a fan to one side; they hold, turn white and break. */
const fan=keep(seed=>{const q=dice(seed,3433),n=12,off=floor(q()*3);return Array.from({length:n},(_,i)=>{const big=[0,2,0,1,2,0,1,0,2,1,0,1][(i+off*4)%n],o=(i-5.5)/5.5*1.05+q.in(-.2,.2);return {i,o,big,l:[q.in(16,25),q.in(32,45),q.in(52,74)][big]*(1-abs(o)*.2),w:[q.in(6,9),q.in(10,14),q.in(14,19)][big],at:(2-big)*.6+q.in(0,.6),key:q()*40,y:(i-5.5)/5.5*8+q.in(-2,2),bits:Array.from({length:big+1},()=>pieceOf(q,i))};}).sort((a,b)=>(a.i%4===1?3:a.big)-(b.i%4===1?3:b.big));});
export const sprout=x=>{
  const {t,X,F,turn=0,front:f,spire,scrap,k:{size,spread:s,life}}=x,stay=26*life;
  for(const p of fan(x.seed)){
    if(!x.keep(p.i))continue;const h=t+1.1-p.at,a=turn+p.o*(.5+.5*s),side=p.y*size**.7,px=X-sin(turn)*side-cos(turn)*3,py=F+cos(turn)*side-sin(turn)*3,l=p.l*size*surge(h,.16),b=t-stay-p.i%4*.5,sweep=(h-7-abs(p.o)*4)/11;if(h<=0)continue;
    if(b<2){spire(f,px,py,a,l,p.w*size**.7,{key:p.key,cold:p.big===1?1:0,gleam:sweep>0&&sweep<1?sweep:-1,flash:h<1.2?.8:b>=0?1:0});continue;}
    for(const [j,c] of p.bits.entries()){const u=(j+.55)/p.bits.length,v=b-2,e=1-smooth(8,22*life,v);scrap(f,c,px+cos(a)*(l*u+v*1.7)+c.across*v*.8,py+sin(a)*(l*u+v*1.7)-v*.7+drop(v,.22),p.w*.5*size**.7*(1.15-u*.4)*e,c.a+c.turn*v,c.tilt+c.roll*v,{white:v<1});}
  }
  x.shine(X+cos(turn)*20,F+sin(turn)*20,72*s**.5,t<2?.56:(.2+.3*exp(-t/6))*(1-smooth(stay+4,stay+18,t)));
};

// ---- flakes. Each is a crystal of its own that turns over while the air holds it up.
const flakeOf=(q,i,size)=>({i,size,d:design(q,size),key:q()*200,arms:[[q.in(.42,.52),q.in(.3,.42)],[q.in(.7,.8),q.in(.2,.28)]].slice(0,size?2:1),hub:q.in(.16,.26),spin:q()*TAU,ph:q()*TAU});
const nine=keep(seed=>{const q=dice(seed,3449),own=q()*TAU;return [2,0,1,0,2,1,0,2,1,0].map((size,i)=>{const r=[q.in(6,8),q.in(11,14),q.in(17,21)][size],a=own+i/10*TAU+q.in(-.2,.2);return {...flakeOf(q,i,size),r,vx:cos(a)*q.in(8,13)*(1.4-r/34),vy:sin(a)*q.in(7,11)*(1.4-r/34)-1.6,fall:q.in(.5,.95),sway:q.in(5,10),rate:q.in(.09,.15),w0:q.in(.2,.36)*(q()<.5?-1:1),w1:q.in(.012,.03)*(q()<.5?-1:1),lean:q.in(.5,1),at:q.in(0,1.2),life:[62,40,54,46,68,49,43,58,65,37][i]};});});
export const scatter=x=>{
  const {t,X,F,front:f,flake,k:{size,spread:s,life}}=x;
  for(const p of nine(x.seed)){
    const h=t+1-p.at,end=p.life*life;if(h<=0||h>=end||!x.keep(p.i))continue;const u=h/end,hold=min(1,h/16),px=X+p.vx*s*slow(h,.15)+p.sway*sin(h*p.rate+p.ph)*hold,py=F+p.vy*s*slow(h,.15)+p.fall*max(0,h-5),e=min(1,(h+1)/6),off=smooth(.72,1,u);
    flake(f,p,px,py,p.r*size*e*(2-e),p.spin+p.w1*h+p.w0*slow(h,.12),h<4?.2:p.lean*sin(h*p.rate*1.2+p.ph),.4*sin(h*p.rate*.7+p.ph*2),{end:1-.8*off,hot:max(0,1-h/5)+max(0,sin(h*.21+p.ph*3))**12,k:1-smooth(.93,1,u)});
  }
  if(t<3)for(let i=0;i<6;i++){const a=x.seed+i*TAU/6;x.line(f,X+cos(a)*(4+t*7),F+sin(a)*(4+t*7),X+cos(a)*(15+t*11)*s**.5,F+sin(a)*(15+t*11)*s**.5,t<1?7:5);}
  x.shine(X,F,84*s**.5,t<1?.56:.46*exp(-t/8)+.08*(1-smooth(20,50*life,t)));
};
const SNOW=120,TOP=206,drifting=keep(seed=>{const q=dice(seed,3457),n=17;return Array.from({length:n},(_,i)=>{const size=[0,1,0,2,0,1][i%6],r=[q.in(5,7),q.in(8.5,11),q.in(13,16)][size];return {...flakeOf(q,i,size),r,x:((i*7%n+q.in(.2,.8))/n-.5)*300,t0:(i+q.in(-.3,.3))*SNOW/n,sway:q.in(8,17),turns:1+i%2,w:q.in(.6,1.5)*(q()<.5?-1:1),lean:q.in(.5,1.1),z:q.in(-1,1),back:size===0};});});
/** They come down slowly out of nowhere, swing from side to side, and melt where they touch. */
export const snowing=x=>{
  const {t,X,F,front,back,flake,k:{size,spread:s,land=1}}=x;
  for(const p of drifting(x.seed)){
    if(!x.keep(p.i))continue;const h=wrap(t-p.t0,SNOW),down=98,u=min(1,h/down),low=F+3+p.z*5,a=u*TAU*p.turns*.9+p.ph,px=X+p.x*s+p.sway*sin(a),y=low-TOP*(1-u),lies=smooth(0,5,h-down),melt=smooth(down+3,down+18,h);if(melt>=1||land<=0&&h>down)continue;
    const r=p.r*size,sunk=lies*r*.26,lean=mix(p.lean*sin(a*1.4+p.ph),1.2,lies);if(land<=0&&u>.88&&(h&1))continue;
    flake(p.back?back:front,p,px,y-r*(1-lies)*.6-sunk*.4,r*smooth(0,.09,u),p.spin+p.w*u*2.4,lean,.35*cos(a)*(1-lies),{end:1-.86*melt,wet:land>0&&melt>0?(1-melt)*min(1.5,land):0,hot:max(0,sin(u*17+p.ph))**14,k:melt>.9?.6:1});
  }
};
/** One large one that grows out of its middle to the tips of its arms, catches the light and goes back from them. */
const only=keep(seed=>flakeOf(dice(seed,3461),0,2));
export const crest=x=>{
  const {t,X,F,front:f,flake,k:{size,life}}=x,p=only(x.seed),stay=22*life,off=smooth(stay,stay+14*life,t),e=min(1,(t+3.2)/12),grown=e*(2-e),r=34*size,hot=max(0,1-t/4)*.8+max(0,1-abs(t-13)/4);if(off>=1)return;
  flake(f,p,X,F,r,p.spin+t*.012,.12+.16*sin(t*.09),.14*sin(t*.07+1),{end:off>0?1-.9*off:grown,hot,k:1-smooth(.86,1,off),most:96});
  if(t>=11&&t<17)for(const i of [0,2,4]){const a=p.spin+t*.012+i*TAU/6,l=[2,4,6,5,3,1][floor(t-11)];for(let d=1;d<=l;d++)for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])x.put(f,X+cos(a)*r*.92+u*d,F+(x.form==='plate'?-1:1)*sin(a)*r*.92+v*d,x.T[d<l*.5?7:5]);}
  x.shine(X,F,r*2.1,(t<1?.4:.24+.3*max(0,1-abs(t-13)/5))*(1-off));
};

// ---- cracks: they wander, fork, run out within a few pictures with a white end, and are engraved: a pale line over a dark one
const webbed=keep(seed=>{const q=Object.assign(dice(seed,3463),{});q.sign=()=>q()<.5?-1:1;q.chance=k=>q()<k;return walk(q,(x,y)=>hypot(x,y)<88*(.72+.4*grain(atan2(y,x)*9+40,seed*3)),0,0,7,{step:[8,17],len:9,fork:.42,bend:.4,deep:1});});
const cracked=(x,reach,flat=1,k=1,from=0)=>{
  const {X,F,front:f,T,put,line,form,k:{size,spread:s}}=x;
  for(const [i,P] of webbed(x.seed).entries()){
    if(!x.keep(i))continue;const L=run(P.map(([a,b,d])=>[X+a*s,F+b*s*flat,d]),reach),deep=form==='deep';
    for(const [a,b,c,d,hot,n] of L){const far=P[n][2]/88,w=deep?max(0,round((1-far)*2.6*size)):far<.4&&size>1.2?1:0;if(P[n][2]<from)continue;
      const flatwise=abs(c-a)>abs(d-b);
      for(let j=0;j<=w+1;j++)line(f,a+(flatwise?0:j),b+(flatwise?j:0),c+(flatwise?0:j),d+(flatwise?j:0),j===0?(hot?7:6):j===w+1?(deep?3:1):hot?5:0,k);
      if(hot)x.shine(c,d,16,.5);}
  }
};
export const fracture=(x,flat=1)=>{
  const {t,X,F,k:{spread:s,life}}=x,stay=20*life,reach=t<stay?20+t*17:104*(1-(t-stay)/(12*life))**.8;if(!(reach>0))return;
  cracked(x,reach,flat);if(t<3)for(let i=0;i<4;i++){const a=x.seed+i*PI/2,l=[9,14,7][floor(t)];x.line(x.front,X,F,X+cos(a)*l,F+sin(a)*l*flat,7);}
  x.shine(X,F,(flat<1?60:74)*s**.5,t<1?.6:.42*exp(-t/6)+.1*(1-smooth(stay,stay+10,t)));
};

// ---- frost: it creeps over the floor from a place, stands up in small thorns and goes back where it came from
/** Where the thorns stand, for 1000 cells to each side: every one is a bundle of slivers of unlike length that lean away from each other. */
const thorns=keep(seed=>{
  const q=dice(seed,3479),L=[];
  for(let x=-330;x<330;x+=q.in(4,11)){const n=2+floor(q()*3),big=q()**1.6;L.push({x,j:q.in(-1,1),key:q(),arms:Array.from({length:n},(_,i)=>({a:-PI/2+(i-(n-1)/2)*q.in(.3,.5)+q.in(-.16,.16),l:(4+9*big)*(i===floor(n/2)?1:q.in(.4,.72))}))});}
  return L.sort((a,b)=>a.j-b.j);
});
/** The frost as far as `there` says: how much of it is at so many cells to the right, 0 to 1. The part behind the middle of the floor lies behind what stands there. */
const hoar=(x,there,cold=1)=>{
  const {X,F,T,put,front,back,seed,form,k:{size,spread:s}}=x,own=seed*17%97,deep=8.5*size**.5,wide=i=>{const q=clamp(there(i/s)*1.9);return deep*sqrt(1-(1-q)**2)*(.86+.3*soft(i/11+own,own));};
  for(let i=-ceil(x.reach*s*1.06);i<=x.reach*s*1.06;i++){
    const w=wide(i);if(w<.8)continue;
    for(let j=-ceil(w);j<=w;j++){
      const e=1-abs(j)/(w+.6)+.3*soft(i/4+own,j/1.7);if(e<=.04)continue;const v=soft(i/6+own,j/2.1+9)+.5*soft(i/2.3+own,j+40);if(e>.2&&v<-.3)continue;
      put(j>0?front:back,X+i,F+j,T[e<.2?2:grain(i*31+own,j*47)>.955?7:v>.5?6:v>.2?5:v>-.06?4:3],(e<.2?.8:.94)*cold);
    }
    // its front edge has a thickness: a pale rim and the cold blue that seeps out under it
    const n=grain(i*31+own,13);rime((a,b,c,k)=>put(front,X+i,F+ceil(w)+b,T[c],k*cold),0,round((.6+2.6*n)*min(1,w/5)),{cap:n>.62?5:4,under:j=>j<2?3:2,fade:min(1,w/3),deep:j=>.9-j*.2});
  }
  if(form==='sheet')return;
  for(const p of thorns(seed)){
    const w=wide(p.x*s);if(w<1.6)continue;const f=p.j>0?front:back,y=F+p.j*w*.8,g=min(1,w/6)*size**.8*cold;
    for(const {a,l} of p.arms){const long=l*g,px=X+p.x*s+cos(a)*long/2,py=y+sin(a)*long/2;if(long<2)continue;splinter((X_,Y_)=>put(f,X_+1,Y_,T[p.j>0?2:1],.8),px,py,a,long);splinter((X_,Y_,tip,d)=>put(f,X_,Y_,T[clamp((tip?7:d>0?6:4)-(p.j>0?0:1),0,7)],1),px,py,a,long);}
  }
};
export const creep=x=>{
  const {t,X,F,k:{spread:s,life}}=x,R=104,stay=36*life,go=1-(1-clamp((t+2)/15))**2.4,off=smooth(stay,stay+22*life,t),out=go*(1-off*.96);if(off>=1)return;
  hoar({...x,reach:R},i=>{const d=abs(i)/R;return (out-d)*1.6+(d<out?.02:0);},1-smooth(.8,1,off));
  if(t<15)for(const e of [-1,1])x.shine(X+e*R*s*out,F-3,26,.5*(1-t/15));x.shine(X,F,86*s**.5,.24*(1-off)+.24*exp(-t/5));
};
export const path=x=>{
  const {t,X,F,turn=0,k:{spread:s,life}}=x,R=208,dir=cos(turn)<0?-1:1,stay=30*life,go=min(1,(t+2)/17),off=smooth(0,26*life,t-stay);if(off>=1)return;
  hoar({...x,reach:R},i=>{const d=i*dir/R;return d<-.02?0:min((go-d)*2.4,(d-off*1.05)*2.4,.2+d*6);});
  if(go<1){x.shine(X+dir*R*s*go,F-3,34,.56);}for(const u of [.2,.5,.8])if(u<go)x.shine(X+dir*R*s*u,F-2,46,.18*(1-smooth(u-.1,u+.1,off)));
};

// ---- the seamless samples
const ROUND=BOARD.frames;
const handfuls=(x,n,list,by)=>{for(let j=0;j<n;j++){const h=wrap(x.t+j*ROUND/n,ROUND);for(const p of list.filter((_,i)=>i%n===j))by(p,h,j);}};
const tumbling=x=>{const L=inBits(x)?slivers(x.seed):breaking(x.seed);handfuls(x,3,L,(p,h,j)=>thrown({...x,k:{...x.k,spread:.55,life:1,land:1}},{...p,vy:abs(p.vy)*.37+4.9,life:min(p.life,inBits(x)?46:56)},h,x.X+(j-1)*46+p.x*.3,2));};
const threefold=keep(seed=>{const q=dice(seed,3467);return [0,1,2].flatMap(j=>tuft(q,j,(j-1)*62+q.in(-5,5),[66,82,58][j],[17,20,15][j],q.in(-.12,.12),{kids:2}));});
const rising=x=>{for(const p of threefold(x.seed)){const h=wrap(x.t-p.i*ROUND/3,ROUND);standing({...x,k:{...x.k,land:1}},p,h+.3-(p.bits.length>1?0:1),{break_:-1,melt:smooth(36,55,h)});}};
const hovering=keep(seed=>{const q=dice(seed,3469);return Array.from({length:7},(_,i)=>{const size=[2,0,1,0,2,0,1][i];return {...flakeOf(q,i,size),r:[6.5,12,18][size]*q.in(.94,1.06),x:((i*3%7)+.5)/7*186-93,sway:q.in(5,9),w:q.in(.8,1.5)*(q()<.5?-1:1),lean:q.in(.5,1)};});});
const sinking=x=>{for(const p of hovering(x.seed)){const u=wrap(x.t+p.i*ROUND/7,ROUND)/ROUND,a=u*TAU+p.ph;x.flake(x.front,p,x.X+p.x+p.sway*sin(a),x.F-122+u*118,p.r*x.k.size*smooth(0,.12,u),p.spin+p.w*u*2,p.lean*sin(a*1.3),.35*cos(a),{end:1-.86*smooth(.84,1,u),hot:max(0,sin(u*15+p.ph))**12,k:1-smooth(.95,1,u)});}};
const webbing=x=>{const reach=x.t<34?10+x.t*9:104*(1-(x.t-34)/22);if(reach>0)cracked({...x,k:{...x.k,spread:.86}},reach);x.shine(x.X,x.F,60,x.t<34?.3:.3*max(0,1-(x.t-34)/22));};
const breathing=x=>{const out=x.t<34?smooth(-4,20,x.t):1-smooth(34,59,x.t);if(out>.02)hoar({...x,reach:92},i=>(out-abs(i)/92)*1.6);x.shine(x.X,x.F,70,.26*out);};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const ICE_MATERIALS=[
  {id:'ice.shard',name:'얼음 조각',from:['ice/ice-shatter','ice/freeze','ice/ice-spikes','ice/icicle-fall','moves/ice-lance-throw'],
    note:'깨져 나온 얼음 파편입니다. 돌면서 면마다 빛을 따로 받고, 바닥에 튀었다가 낮은 쪽으로 눕습니다.',begins:'ice.shatter',draw:tumbling},
  {id:'ice.splinter',name:'얼음 부스러기',from:['ice/frost-nova','ice/freeze','spawn/shatter-death','ice/snowflake-burst','ice/ice-lance','ice/frost-breath','status/frozen'],
    note:'끝이 하얀 잔 얼음입니다. 큰 조각보다 빠르고 가볍게 튀며 돌 때마다 반짝입니다.',begins:'ice.spray',draw:tumbling},
  {id:'ice.spike',name:'솟는 얼음',from:['ice/ice-spikes','ice/frost-nova','moves/ice-lance-throw','spawn/shatter-death','ice/ice-lance'],
    note:'단번에 솟아 제 높이를 넘겼다가 자리를 잡는 얼음입니다. 밝은 면과 깊은 면 사이에 흰 능선이 섭니다.',begins:'ice.march',draw:rising},
  {id:'ice.flake',name:'눈결정',from:['ice/snowflake-burst','moves/ice-lance-throw','ice/frost-nova','weather/snow'],
    note:'여섯 갈래 결정입니다. 공기를 타고 흔들리며 뒤집히고, 갈래 끝부터 녹습니다.',begins:'ice.scatter',draw:sinking},
  {id:'ice.crack',name:'얼음 금',from:['ice/ice-shatter','ice/freeze'],
    note:'흰 끝이 달려 나가며 갈라지는 얼음의 균열입니다. 밝은 줄 아래 어두운 줄이 파여 보입니다.',begins:'ice.fracture',hangs:true,draw:webbing},
  {id:'ice.frost',name:'바닥 서리',from:['ice/frost-nova','ice/freeze','ice/ice-spikes','ice/ice-shatter','ice/icicle-fall','ice/blizzard-vortex','spawn/shatter-death'],
    note:'냉기가 닿은 바닥을 타고 번지는 서리입니다. 흰 서릿발이 서고 그 밑으로 찬 빛이 스밉니다.',begins:'ice.creep',draw:breathing}
].map(m=>({group:'ice',tint:'ice',users:[],ice:true,...m}));
export const ICE_FORMS={
  'ice.shard':{name:'조각 모양',values:{prism:'면이 꺾이는 조각',pane:'비치는 얇은 판',chunk:'두께가 있는 덩이'}},
  'ice.splinter':{name:'부스러기 모양',values:{needle:'끝이 흰 바늘',kite:'두 면의 마름모'}},
  'ice.spike':{name:'얼음 날 모양',values:{crystal:'깎인 결정',blade:'턱이 진 칼날'}},
  'ice.flake':{name:'결정 모양',values:{plate:'도톰한 결정판',thin:'가는 가지'}},
  'ice.crack':{name:'금 모양',values:{fine:'가는 금',deep:'벌어진 금'}},
  'ice.frost':{name:'서리 모양',values:{rime:'서릿발',sheet:'얇게 깔린 서리'}}
};
export const ICE_KNOBS={
  land:{name:'바닥에 닿음',min:0,max:2,step:.1,value:1,hint:'조각이 바닥에서 튀는 세기, 솟는 얼음 밑동의 서리, 눈결정이 녹은 자국. 0이면 바닥 없이 그립니다'},
  turn:{name:'방향',min:-180,max:180,step:5,value:0,unit:'°',hint:'튀거나 돋아나는 쪽. 0이면 오른쪽입니다. 바닥을 따라가는 것은 왼쪽과 오른쪽만 가립니다'},
  edge:{name:'어두운 테',min:0,max:1,step:.1,value:0,always:true,hint:'밝은 배경이나 겹친 빛 위에서 모양이 보이게 두르는 어두운 선'}
};
const PIECES=['size','spread','amount','life'];
export const ICE_MOTIONS=[
  {id:'ice.shatter',name:'깨져 사방으로 튐',note:'서 있던 자리에서 첫 장에 하얗게 갈라져 사방으로 튀고, 바닥에 부딪혀 누웠다가 작아집니다.',materials:['ice.shard','ice.splinter'],knobs:[...PIECES,'land'],at:'floor',W:1000,H:300,X:500,Y:262,shows:4,frames:life=>ceil(64*life)+1,draw:x=>shatter(x)},
  {id:'ice.crumble',name:'서 있다 무너짐',note:'사람 크기의 얼음이 밑에서부터 힘을 잃고 제자리에 무너져 쌓입니다.',materials:['ice.shard'],knobs:[...PIECES,'land'],at:'floor',W:320,H:250,X:160,Y:214,shows:7,frames:life=>ceil(52*life+10*life**.5)+1,draw:x=>crumble(x)},
  {id:'ice.spray',name:'한쪽으로 튐',note:'맞은 자리에서 한쪽 부채꼴로 튀어 나가 떨어지며 작아집니다. 방향으로 맞은 쪽을 고릅니다.',materials:['ice.splinter','ice.shard'],knobs:[...PIECES,'turn'],at:'middle',W:600,H:620,X:300,Y:290,shows:3,frames:life=>ceil(27*life)+1,draw:x=>spray(x)},
  {id:'ice.march',name:'줄지어 솟음',note:'바닥을 따라 하나씩 뒤이어 솟습니다. 뒤로 갈수록 높아지고, 나온 차례대로 하얗게 질려 부서집니다.',materials:['ice.spike'],knobs:[...PIECES,'land','turn'],at:'floor',W:1020,H:210,X:510,Y:180,shows:16,frames:life=>ceil(67*life)+10,draw:x=>march(x)},
  {id:'ice.ringed',name:'둘레에 솟음',note:'서 있는 대상을 빙 둘러 솟습니다. 뒤쪽은 대상 뒤에, 앞쪽은 앞에 그리고 바깥부터 녹습니다.',materials:['ice.spike'],knobs:[...PIECES,'land'],at:'floor',W:400,H:200,X:200,Y:136,shows:12,frames:life=>ceil(34*life+7+15*life)+1,draw:x=>ringed(x)},
  {id:'ice.sprout',name:'맞은 자리에서 돋음',note:'한 점에서 부채꼴로 돋아 버티다가 하얗게 질려 조각납니다. 방향으로 돋는 쪽을 고릅니다.',materials:['ice.spike'],knobs:[...PIECES,'turn'],at:'middle',W:300,H:340,X:150,Y:140,shows:6,frames:life=>ceil(45*life)+5,draw:x=>sprout(x)},
  {id:'ice.scatter',name:'터져 나와 흩날림',note:'한 점에서 크고 작은 결정이 튀어 나와 느려지고, 흔들리며 내려오다 하나씩 녹습니다.',materials:['ice.flake'],knobs:PIECES,at:'middle',W:460,H:440,X:230,Y:215,shows:8,frames:life=>ceil(69*life),draw:x=>scatter(x)},
  {id:'ice.snowing',name:'하늘하늘 내림',note:'큰 결정이 흔들리며 내려와 바닥에서 녹습니다. 4초마다 이음새 없이 되풀이됩니다.',materials:['ice.flake'],knobs:['size','spread','amount','land'],round:true,at:'floor',W:680,H:270,X:340,Y:242,frames:()=>SNOW,draw:x=>snowing(x)},
  {id:'ice.crest',name:'한 송이 맺힘',note:'커다란 결정 하나가 가운데서 갈래 끝까지 자라 반짝이고, 끝에서부터 녹아 사라집니다.',materials:['ice.flake'],knobs:['size','life'],at:'middle',W:180,H:180,X:90,Y:90,shows:13,frames:life=>ceil(36*life),draw:x=>crest(x)},
  {id:'ice.fracture',name:'금이 번짐',note:'한 점에서 금이 단번에 달려 나가 갈라지고, 바깥에서부터 아뭅니다.',materials:['ice.crack'],knobs:PIECES,at:'middle',W:400,H:400,X:200,Y:200,shows:6,frames:life=>ceil(32*life),draw:x=>fracture(x)},
  {id:'ice.split',name:'바닥이 갈라짐',note:'같은 금이 바닥에 눕혀 번집니다. 내려찍은 자리나 얼어붙은 바닥에 씁니다.',materials:['ice.crack'],knobs:PIECES,at:'floor',W:500,H:170,X:250,Y:85,shows:6,frames:life=>ceil(32*life),draw:x=>fracture({...x,k:{...x.k,spread:x.k.spread*1.25}},.32)},
  {id:'ice.creep',name:'바닥에 번짐',note:'한 자리에서 서리가 양쪽으로 번져 서릿발이 서고, 바깥에서부터 걷힙니다.',materials:['ice.frost'],knobs:['size','spread','life'],at:'floor',W:450,H:90,X:225,Y:52,shows:14,frames:life=>ceil(56*life)+1,draw:x=>creep(x)},
  {id:'ice.path',name:'한쪽으로 달려 번짐',note:'서리가 바닥을 따라 한쪽으로 달려 나가고, 나온 자리에서부터 걷힙니다.',materials:['ice.frost'],knobs:['size','spread','life','turn'],at:'floor',W:880,H:90,X:440,Y:52,shows:16,frames:life=>ceil(53*life)+1,draw:x=>path(x)}
].map(m=>({ice:true,...m}));

/** One picture of a movement or of a sample. `material` is one of ICE_MATERIALS; an unknown `tint` is clear ice. */
export function icePicture({W,H,X,Y,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,form,land=1,turn=0,edge=0}={}){
  const {T,lamp}=ICES[tint]??ICES.ice,on=sheet(W,H,lamp);
  if(frame!==null){
    const x={...on,W,H,t:frame,seed,material,T,form:form??Object.keys(ICE_FORMS[material].values)[0],turn:turn*PI/180,X,F:Y,k:{size,spread,amount,life,land},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount};
    draw(Object.assign(x,making(x)));
  }
  if(edge>0)on.outline(T[0],edge);
  on.develop();
  return {back:on.back,front:on.front};
}
