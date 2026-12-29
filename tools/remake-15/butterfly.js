// A second drawing of critters/butterfly, twice as fine, from its own code: nothing is scaled up from the old frames.
// The path, the two bursts of six and seven quick beats, the glides between them and the size are the original's. The
// wings are four thin sheets now, each on its own hinge: the hind pair follows the fore pair by half a frame, and the
// tips follow the roots, so that the sheets bend. The creature leans into its way and banks in the turns, and what a
// scale of the wing shows depends on how it stands to the eye: pale cyan when it is square to us, blue, then violet as
// it turns away; the brown underside when it has gone past. The dust is made of the same scales. It comes off the
// edge of the wing where that is on a beat, hangs for a moment, and only then sinks, turning over and flashing.
// 96 frames; every clock turns a whole number of times in them.
import {clamp,dice,glow,grain,hex,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=256,H=176,OX=128,OY=88,T=96,TAU=Math.PI*2,{sin,cos,floor,ceil,min,max,abs,hypot,PI}=Math;
const BURSTS=[[0,28.5,6],[45,76.5,7]],wrap=t=>((t%T)+T)%T;
const SKY=ramp('#1d1a58 #2b2c92 #2c4cc4 #2d78dc #42a8f0 #74d6fa #b8f2ff #f2ffff'),RIM=ramp('#0b0f24 #141b42 #223468 #3b5c9e'),UNDER=ramp('#1a1730 #2c2744 #463e58 #67596c #8d7a84');
const SPOT=ramp('#3a1a08 #8a3c10 #c8641a #ffb43c #fff0b0'),FUR=ramp('#0a0d20 #141d44 #21376e #3a62a4 #74a8dc #c4ecff'),PALE=hex('#f4fdff');
const BLUE=[79,180,240],ICE=[160,230,255],AMBER=[255,180,60];

// The right wings laid flat, in cells from the hinge: u out from the body, v toward the tail.
const curve=(pts,m=8)=>pts.flatMap((_,i)=>{const p=k=>pts[(i+k+pts.length)%pts.length],[a,b,c,d]=[p(-1),p(0),p(1),p(2)];return Array.from({length:m},(_,j)=>{const t=j/m,f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t);return [f(0),f(1)];});});
const FORE=curve([[0,-1],[5,-11],[14,-20.5],[24,-25.5],[31.5,-25],[34,-20.5],[32,-13],[28,-5.5],[20,.5],[10,3.5],[2,3]]),HIND=curve([[0,1],[9,-.5],[18,2],[24.5,8.5],[25.5,16],[22.5,22],[18.5,25],[15.5,30],[12.5,27.5],[7,24.5],[2.5,16]]);
const inside=(pts,x,y)=>{let k=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[c,d]=pts[j];if(b>y!==d>y&&x<(c-a)*(y-b)/(d-b)+a)k=!k;}return k;};
const toLine=(x,y,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,k=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1));return hypot(ax+dx*k-x,ay+dy*k-y);};
const toEdge=(pts,x,y)=>{let m=99;for(let i=0,j=pts.length-1;i<pts.length;j=i++)m=min(m,toLine(x,y,...pts[j],...pts[i]));return m;};
// Veins: a long cell from the root, and the branches that leave its end for the rim.
const VEIN=[[[[0,-2],[16,-15.5]],[[1,0],[17,-7]],[[16,-15.5],[18.6,-11],[17,-7]],[[16,-15.5],[31,-23]],[[18,-13],[33,-16]],[[18.2,-9.6],[31,-9]],[[17,-7],[26,-2]],[[9,-3.4],[17,2]]],
  [[[0,3],[12,7]],[[0,5],[10,14]],[[12,7],[13,11],[10,14]],[[12,7],[25,9]],[[13,9.6],[25,17]],[[12,12.4],[19,25]],[[10,14],[15,29]],[[4,9],[6,23]]]];
// What a scale is: 0 rim, 1 vein, 2 the shining field, 3 white, 4 orange, 5 black of the eye, 6 costa.
const sheet=(hind)=>{
  const pts=hind?HIND:FORE,list=[],apex=[[29.4,-20.8,1.5],[31.4,-16.6,1.15],[26.2,-22.6,1.2],[30.6,-12.4,.9],[25,-18.6,1.35]];
  for(let v=-28;v<32;v+=.5)for(let u=0;u<36;u+=.5){
    if(!inside(pts,u,v))continue;
    const e=toEdge(pts,u,v),r=hypot(u,v),front=hind?0:clamp((-v-u*.72-1)/5),vein=min(...VEIN[+hind].flatMap(l=>l.slice(1).map((p,i)=>toLine(u,v,...l[i],...p)))),outer=smooth(hind?13:17,hind?20:27,r)*(hind?1:1-front*.4);
    let kind=2;
    if(!hind){
      const tip=u*.78-v*.42;
      if(front>.35&&e<1.7)kind=6;
      else if(e<1.1+2.3*outer||tip>33.6+1.2*sin(v*1.1)||tip>30.6&&vein<1.2)kind=0;
      for(const [x,y,s] of apex)if(hypot(u-x,(v-y)*.85)<s)kind=3;
    }else{
      const d=hypot(u-17.2,v-18.2),d2=hypot((u-11.4)*.9,v-23);
      if(e<1.1+1.7*outer)kind=0;
      else if(outer>.6&&e<4.3&&e>2.9&&vein>1.3)kind=3;
      if(d<4.2)kind=hypot(u-16.8,v-17.7)<1.05?3:d<2.75?5:4;
      else if(d<5)kind=0;
      if(d2<1.5)kind=4;
    }
    if(kind===2&&vein<.62&&r>4)kind=1;
    // Dark and hairy at the root, brightest half way out, a little paler between two veins.
    const lift=-.42*(1-smooth(1,11,r))+.13*smooth(5,15,r)+.05*min(3,vein)-.1*outer-(hind?.2*(1-smooth(2,7,v-u*.12)):0);
    list.push({u,v,kind,lift,g:grain(u*5+(hind?90:0),v*9+40)-.5});
  }
  return list;
};
const SHEETS=[sheet(false),sheet(true)];

// How far a wing is raised, in radians, at a moment: from a little under flat to nearly upright, and held in a shallow V.
const raise=t=>{
  t=wrap(t);
  for(const [a,b,k] of BURSTS)if(t>=a&&t<b)return .6-.78*cos((t-a)/(b-a)*k*TAU);
  const [a,b]=t<BURSTS[1][0]?[BURSTS[0][1],BURSTS[1][0]]:[BURSTS[1][1],T],k=(t-a)/(b-a);
  return -.18+.32*sin(PI*k)**.7+.05*sin(k*TAU*2)*sin(PI*k);
};
const lift=t=>{let y=0;for(const [a,b] of BURSTS)y-=6*sin(PI*clamp((wrap(t)-a)/(b-a)));return y;};
const pose=t=>{
  const a=wrap(t)/T*TAU,up=raise(t),x=60*sin(a)+12*sin(3*a),y=24*sin(2*a+.4)+lift(t)+1.9*(up-.2);
  const yaw=.36*cos(a)+.07*sin(3*a+1),roll=-.34*sin(a)+.1*sin(2*a+1),pitch=.4+.1*sin(2*a+.4),cr=cos(roll),sr=sin(roll),cp=cos(pitch),sp=sin(pitch),cy=cos(yaw),sy=sin(yaw);
  // Right, forward and up of the body, as the screen has them: x to the right, y down, z to the eye.
  const spin=([x,y,z])=>[x*cy-y*sy,x*sy+y*cy,z];
  return {x:OX+x,y:OY+y,right:spin([cr,-sr*sp,sr*cp]),fwd:spin([0,-cp,-sp]),up:spin([-sr,-cr*sp,cr*cp])};
};
const SPAN=36,wing=(t,hind)=>{
  const A=new Float32Array(SPAN+2),B=new Float32Array(SPAN+2),F=new Float32Array(SPAN+2);let a=0,b=0;
  for(let i=0;i<SPAN+2;i++){const f=raise(t-(hind?.55:0)-.62*(i/SPAN)**1.3)*(hind?.93:1);A[i]=a;B[i]=b;F[i]=f;a+=cos(f);b+=sin(f);}
  return {A,B,F,mid:hind?11:-7};
};
const place=(P,w,s,u,v)=>{
  const i=floor(u),k=u-i,a=s*(1.7+w.A[i]+(w.A[i+1]-w.A[i])*k),b=w.B[i]+(w.B[i+1]-w.B[i])*k-.0052*(v-w.mid)**2;
  return [P.x+P.right[0]*a+P.up[0]*b-P.fwd[0]*v,P.y+P.right[1]*a+P.up[1]*b-P.fwd[1]*v];
};

const plan=keep(seed=>{
  const roll=dice(seed,1501),off=(((seed-1)*.618%1)+1)%1*T,dust=[];
  for(let i=0;i<66;i++){
    let at=roll()*T;const beating=t=>BURSTS.some(([a,b])=>wrap(t)>=a&&wrap(t)<b);
    if(!beating(at)&&roll()<.72)at=BURSTS[i%2][0]+roll()*28;
    const hind=roll()<.55,s=roll()<.5?-1:1,pts=hind?HIND:FORE;let p;do p=pts[floor(roll()*pts.length)];while(p[0]<12);
    const [x,y]=place(pose(at),wing(at,hind),s,p[0]*.94,p[1]*.94),q=pose(at-1.5),e=pose(at+1.5);
    dust.push({at,x,y,vx:(e.x-q.x)/3*roll.in(.25,.7)+s*roll.in(0,.5),vy:(e.y-q.y)/3*.3-roll.in(0,.5),life:roll.in(32,57),wait:roll.in(3,9),sink:roll.in(.16,.34),sway:roll.in(1.5,5),p:roll()*TAU,w:roll.in(.16,.3),turn:roll.in(.32,.75)*(roll()<.5?-1:1),gold:roll()<.24,big:roll()<.3});
  }
  return {off,dust};
});

const B=112,VOTES=7,votes=new Uint8Array(B*B*VOTES),shade=new Float32Array(B*B),many=new Uint8Array(B*B);
export function render(n,seed=1){
  n=((floor(n)%T)+T)%T;
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color,S=plan(seed),t=wrap(n+S.off),P=pose(t),open=cos(raise(t));

  // 1. The dust, behind the wings.
  for(const d of S.dust){
    const age=wrap(t-d.at),k=age/d.life;if(k>=1||age<1)continue;
    const go=(1-Math.exp(-.12*age))/.12,fall=max(0,age-d.wait),x=d.x+d.vx*go+d.sway*(sin(fall*d.w+d.p)-sin(d.p)),y=d.y+d.vy*go+d.sink*fall+.0045*fall*fall;
    // A scale turns over: broad side, edge, broad side. Its flash is short.
    const face=abs(cos(age*d.turn+d.p)),shown=smooth(0,d.wait*.8,age)*(1-smooth(.62,1,k)),flash=face>.86&&k<.8;
    if(shown<.12)continue;
    const c=d.gold?SPOT[flash?4:face>.4?3:2]:flash?PALE:SKY[clamp(floor(2+face*4.4),2,6)],low=d.gold?SPOT[1]:SKY[face>.5?3:2],a=min(1,shown*1.25);
    dot(out,x,y,c,a);
    if(d.big&&k<.66){dot(out,x+1,y,flash?(d.gold?SPOT[3]:SKY[6]):low,a);dot(out,x,y+1,low,a);if(flash){dot(out,x-1,y,low,a*.8);dot(out,x,y-1,low,a*.8);}}
    else if(k<.8)dot(out,x,y+1,low,a*.6);
    glow(out,x+.5,y+.5,d.big?10:7,d.gold?AMBER:BLUE,(flash?.34:.15)*shown);
  }

  // 2. The wings, each cast scale by scale; a cell shows what most of its scales are.
  const X0=floor(P.x)-B/2,Y0=floor(P.y)-B/2,L=[-.46,-.6,.65],HV=[-.253,-.33,.909];
  const cast=(s,hind)=>{
    votes.fill(0);shade.fill(0);many.fill(0);
    const w=wing(t,hind),list=SHEETS[+hind];let x0=B,x1=0,y0=B,y1=0;
    for(const m of list){
      const [x,y]=place(P,w,s,m.u,m.v),i=floor(x)-X0,j=floor(y)-Y0;if(i<1||j<1||i>=B-1||j>=B-1)continue;
      const f=w.F[floor(m.u)],bow=.0125*(m.v-w.mid),cf=cos(f),sf=-s*sin(f),nx=P.up[0]*cf+P.right[0]*sf+P.fwd[0]*-bow,ny=P.up[1]*cf+P.right[1]*sf+P.fwd[1]*-bow,nz=P.up[2]*cf+P.right[2]*sf+P.fwd[2]*-bow;
      const c=j*B+i,far=abs(nz),h=max(0,(nx*HV[0]+ny*HV[1]+nz*HV[2])*(nz<0?-1:1));
      votes[c*VOTES+m.kind]++;many[c]++;x0=min(x0,i);x1=max(x1,i);y0=min(y0,j);y1=max(y1,j);
      // Blue is a matter of angle. The gleam is where the sheet throws the sky's light straight at the eye.
      shade[c]+=nz>=0?.01+.47*far**1.5+.18*h**44+m.lift+m.g*.17:-1-(.3+.4*far+m.lift*.5+m.g*.25);
    }
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const c=j*B+i,k=many[c];if(!k)continue;
      const X=X0+i,Y=Y0+j;if(X<0||Y<0||X>=W||Y>=H)continue;
      const V=q=>votes[c*VOTES+q],v=shade[c]/k,under=v<-.6,b=under?clamp(-v-1):clamp(v),rim=!many[c-1]||!many[c+1]||!many[c-B]||!many[c+B];
      let best=2,most=V(2)+.1;for(const [q,g] of [[0,1],[1,.95],[6,1.1],[5,1.25],[4,1.35],[3,1.7]])if(V(q)*g>most){most=V(q)*g;best=q;}
      let ink_;
      if(best===0)ink_=RIM[rim?0:b>.55?2:1];
      else if(best===6)ink_=RIM[b>.5?3:2];
      else if(best===1)ink_=under?UNDER[1]:SKY[clamp(floor(b*8-1.7),0,3)];
      else if(best===3)ink_=b>.3||under?PALE:SKY[6];
      else if(best===4)ink_=SPOT[b>.62?3:b>.3?(V(4)>1&&b>.45?3:2):1];
      else if(best===5)ink_=RIM[0];
      else ink_=under?UNDER[clamp(floor(b*5),0,4)]:rim&&k<3?RIM[1]:SKY[clamp(floor(b*8),0,7)];
      ink[Y*W+X]=ink_;
    }
  };
  // The wing that has come over the back is nearer than the body; the other one is behind it.
  const lean=P.right[2],over=raise(t)>.75,order=lean>0?[-1,1]:[1,-1],last=over&&abs(lean)>.12?order[1]:0;
  for(const s of order)if(s!==last){cast(s,true);cast(s,false);}

  // 3. The body: a round furry thorax, a tapering ringed abdomen that swings after the beat, the head with its two eyes.
  const at=(u,f,b=0)=>[P.x+P.right[0]*u+P.fwd[0]*f+P.up[0]*b,P.y+P.right[1]*u+P.fwd[1]*f+P.up[1]*b];
  const ball=(u,f,b,rx,ry,tone,ring=0)=>{
    const [cx,cy]=at(u,f,b),ax=P.fwd[0],ay=P.fwd[1],l=hypot(ax,ay)||1,c=ax/l,s=ay/l,R=ceil(max(rx,ry))+1;
    for(let y=floor(cy)-R;y<=cy+R;y++)for(let x=floor(cx)-R;x<=cx+R;x++){
      const dx=x+.5-cx,dy=y+.5-cy,p=(dx*c+dy*s)/ry,q=(dx*-s+dy*c)/rx,d=p*p+q*q;if(d>1||x<0||y<0||x>=W||y>=H)continue;
      const z=Math.sqrt(1-d),nx=p*c-q*s,ny=p*s+q*c,v=.2+.62*max(0,nx*L[0]+ny*L[1]+z*L[2])+tone+(grain(x*13+f*7,y*13)-.5)*.2-(d>.62&&nx+ny>0?.2:0)+(ring&&p<-.3?-.17:0);
      ink[y*W+x]=FUR[clamp(floor(v*6),0,5)];
    }
  };
  const body=()=>{
    const swing=1.5*(raise(t-1.1)-.35);
    for(let i=7;i>=0;i--){const k=i/7;ball(.6*sin(t/T*TAU*3)*k*k,-5-15*k,-.8*k-swing*k*k,2.9-1.5*k,2.5-.6*k,+.13-.03*k,1);}
    ball(0,-.6,.8,3.3,5.2,.05);ball(-.9,.6,1.6,1.5,2.6,.2);
    ball(0,6.2,.6,2.4,2.1,0);
    for(const s of [-1,1]){const [x,y]=at(s*1.9,6.8,.8);dot(out,x,y,RIM[0]);if(s<0)dot(out,x,y-1,FUR[4]);}
    // Feelers: they bow outward, trail the beat a little, and end in a club.
    for(const s of [-1,1])for(let i=0;i<=17;i++){
      const k=i/17,[x,y]=at(s*(.8+7.6*k**1.35),7.6+12.4*k-1.6*k*k,1+1.6*k*sin(raise(t-.8)*1.4));
      dot(out,x,y,k>.86?SPOT[3]:FUR[k<.4?2:3]);if(k>.9)dot(out,x,y+1,SPOT[2]);
    }
  };
  body();
  if(last){cast(last,true);cast(last,false);}

  // 4. Light: soft and blue, on both sides of the body, more of it when the wings are open to us.
  for(const s of [-1,1]){const w=wing(t,false),[x,y]=place(P,w,s,15,-3);glow(out,x,y,46,BLUE,.1+.08*open,.92);glow(out,x,y,20,ICE,.03+.05*open);}
  return out;
}
