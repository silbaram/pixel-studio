// A second drawing of ice/snowflake-burst, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: frost that runs together in frames 0-4, the flash on frame 5 at (140,116), nine flakes of
// which two are large, their cold blue and white, six arms on every one, and that all of it is gone by 3.2 seconds.
// The flakes are thin crystals now: arms with a ridge and two slopes, side arms, clear plates between ribs, each slope
// lit by where it faces while the flake spins and turns over in space. They do not fly out as one ring: every one has
// its own start, speed, size and depth, the air holds a small one more than a large one and a flat one more than one
// that comes edge first, so they swing, slip sideways and arrive one after another. A flake touches the ground with an
// edge, falls flat, melts back from the tips of its arms and leaves a wet mark that dries; small ones melt on the way.
// Seen a little from above: what is nearer lies lower on the picture. 96 frames, played once.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=280,H=240,OX=140,OY=212,T=96,POP=5,HIGH=96,TAU=Math.PI*2,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,exp,PI}=Math;
const C=ramp('#151a3d #212f6b #2c58aa #3a8bd8 #62c8f4 #a6ecff #dcfbff #ffffff'),COLD=[70,150,240];
const L=[-.5,.66,.56],HV=[-.284,.375,.886],FLAT=1.14,ARM=Array.from({length:6},(_,k)=>[cos(k*PI/3),sin(k*PI/3)]);
const step=v=>C[clamp(floor(v),0,7)];

// The nine: size class, way out in degrees from straight up, how far, depth from -1 (far) to 1 (near), and the side
// to which each would rather glide.
const NINE=[[2,34,.42,.75,-.8],[2,-100,1.05,-.1,.15],[1,-38,1.45,-.75,.7],[1,96,1.25,.45,-.5],[1,-168,.22,.1,.9],[0,62,1.6,-.9,-.4],[0,-70,.5,.6,1],[0,146,1.5,-.35,.4],[0,4,.95,.9,-.7]];
const SIZE=[[7.5,9.5],[12.5,15],[19,22.5]],PULL=.2,FACE=[.13,.085,.056],SLIP=[.05,.028,.02];
// How a flake is grown: plates in the middle and on the tips, side arms [where, how long], petals; all in radii.
function grow(roll,size){
  const kind=roll(),v=()=>roll.in(-.03,.03);
  if(size===2)return kind<.5?{hub:.17,arm:.062,side:[[.33+v(),.24,.036],[.53+v(),.36+v(),.04],[.74+v(),.22,.034]]}:{hub:.24,arm:.058,side:[[.42+v(),.3+v(),.038]],tip:[.76,.2]};
  if(size===1)return kind<.38?{hub:.27,arm:.075,side:[[.44+v(),.34+v(),.05],[.7+v(),.24,.046]]}:kind<.7?{hub:0,arm:.07,side:[],petal:[.12,.25+v()]}:{hub:.22,arm:.07,side:[[.4+v(),.22,.05]],tip:[.72,.25]};
  return kind<.62?{hub:0,arm:.09,side:[[.56+v(),.34,.07]]}:{hub:.86,arm:.085,side:[],spike:1};
}
// What the flake is made of at a place of its plane, in radii: 0 nothing, 1 rib, 2 clear plate, 3 bead of water.
// `end` is how far the arms still reach, `px` one cell. The slope of the ice there is left in tu, tv.
let tu=0,tv=0;
function ice(d,u,v,end,px,open=1){
  let k=0,a=-1;
  for(let i=0;i<3;i++){const p=u*ARM[i][0]+v*ARM[i][1];if(abs(p)>a){a=abs(p);k=p<0?i+3:i;}}
  if(a>1.03)return 0;
  const [c,s]=ARM[k],b=v*c-u*s,turn=b<0?-1:1,B=abs(b),lean=(p,q)=>{q*=turn;tu=p*c-q*s;tv=p*s+q*c;},arm=max(d.arm,.72*px),rim=max(.05,1.05*px);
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
}
// Draws one flake of radius `r` at (x,y) of the picture. `lean` and `sway` are where its flat side looks, `spin` its
// turn in its own plane. `wet` is the water its melted arms left, drying from the rim inwards.
const kindOf=new Uint8Array(64*64),stepOf=new Float32Array(64*64);
function flake(f,{x,y,r,spin,lean,sway,d,end=1,wet=0,tone=0,gleam=0,u=0}){
  if(r<1.2)return;
  let nx=sin(sway),ny=cos(sway)*sin(lean),nz=cos(sway)*cos(lean);
  if(abs(nz)<.25){nz=nz<0?-.25:.25;const k=sqrt(.9375)/hypot(nx,ny);nx*=k;ny*=k;}
  // Two lengths in its plane, first upright, then turned by the spin.
  const l=sqrt(1-nx*nx),ax=l,ay=-nx*ny/l,az=-nx*nz/l,bx=ny*az-nz*ay,by=nz*ax-nx*az,bz=nx*ay-ny*ax,c=cos(spin),s=sin(spin);
  const ux=ax*c+bx*s,uy=ay*c+by*s,uz=az*c+bz*s,vx=bx*c-ax*s,vy=by*c-ay*s,vz=bz*c-az*s,front=nz<0?-1:1,fx=nx*front,fy=ny*front,fz=nz*front;
  const R=min(30,ceil(r+3)),D=R*2+1,ix=floor(x),iy=floor(y),px=1/r/sqrt(sqrt(abs(nz))),open=mix(.4,1,smooth(.2,.52,abs(nz)));
  const plate=L[0]*fx+L[1]*fy+L[2]*fz,steep=3.5*min(1,.35+abs(nz))*min(1,.5+r/22);
  for(let j=-R,o=0;j<=R;j++)for(let i=-R;i<=R;i++,o++){
    let n=0,m=0,best=0,sum=0,own=-1,wetted=0;kindOf[o]=0;
    if(i*i+j*j>(r+2)*(r+2))continue;
    for(let q=0;q<9;q++){
      const p=(q+4)%9,X=ix+i+(p%3+.5)/3-x,Y=y-(iy+j+(floor(p/3)+.5)/3),a=(X*vy-Y*vx)/nz/r,b=(Y*ux-X*uy)/nz/r,k=ice(d,a,b,end,px,open);
      if(!k){if(wet>0&&ice(d,a,b,1,px*1.5,1))wetted++;continue;}
      const gx=tu*ux+tv*vx,gy=tu*uy+tv*vy,gz=tu*uz+tv*vz,hx=fx*.84+gx*.54,hy=fy*.84+gy*.54,hz=fz*.84+gz*.54;
      const slope=.54*(L[0]*gx+L[1]*gy+L[2]*gz),shine=HV[0]*hx+HV[1]*hy+HV[2]*hz;
      let v=k===2?2.9+1.3*plate+1.5*slope:k===3?(gx-gy<-.2?7:3.6):3.7+1.6*max(-.1,plate)+steep*slope;
      if(shine>.988)v+=k===2?1.2:1.6;
      if(k===2)m++;else n++;
      if(q===0)own=v;
      if(k!==2||!best){if(k!==2&&best===2)sum=0;best=k===2?2:1;sum=k===2?max(sum,v):sum+v;}
    }
    if(n+m>=4){const clear=m>n;kindOf[o]=clear?2:1;stepOf[o]=(own>=0?own:clear?sum:sum/max(1,n))+tone+gleam*(1-hypot(i,j)/r);}
    else if(wetted>=4&&grain((ix+i)*3.1+u,(iy+j)*5.3+u)*.5+.5-hypot(i,j/max(.3,abs(nz)))/r*.75>.62-wet*.75)kindOf[o]=3;
  }
  // Ribs hide what lies behind them, plates let it through, and below and to the right the ice shows its dark edge.
  for(let j=-R,o=0;j<=R;j++)for(let i=-R;i<=R;i++,o++){
    const X=ix+i,Y=iy+j;
    if(X<0||Y<0||X>=W||Y>=H)continue;
    const at=Y*W+X,k=kindOf[o],up=j>-R?kindOf[o-D]:0,left=i>-R?kindOf[o-1]:0,both=j>-R&&i>-R?kindOf[o-D-1]:0;
    if(k===1)over(f.color,at,step(clamp(stepOf[o],2,7.4)));
    else if(k===2)over(f.color,at,step(clamp(stepOf[o],2,6.4)),.62);
    else if(k===3)over(f.color,at,C[up!==3&&up!==1?grain(X*7.3,Y*3.1)>.62?6:4:left===3&&(up===3||up===1)?2:3],.8);
    else if(up===1||left===1&&r>10||both===1&&r>16)over(f.color,at,C[up===1?1:2],up===1?.9:.6);
  }
}

// How the nine fly, frame by frame, worked out once for a seed.
const plan=keep(seed=>{
  const roll=dice(seed,41),flip=roll()<.5?-1:1,flakes=NINE.map(([size,way,far,z,glide],id)=>{
    const a=(way+roll.in(-13,13))*flip*PI/180,r=roll.in(...SIZE[size])*(1+.15*z),near=1+.2*z,d=grow(roll,size),born=POP+roll.in(0,1.4)+(size===2?.3:0);
    const v0=[13,11,9.6][size]*far*roll.in(.85,1.15),pace=TAU/([18,28,38][size]*roll.in(.85,1.15)),phase=roll()*TAU,wide=[.6,.68,.62][size]*roll.in(.85,1.15);
    const s0=roll.in(.24,.38)*(roll()<.5?-1:1),s1=roll.in(.012,.04)*Math.sign(s0),spin0=roll()*TAU,tumble=roll.in(2.2,5)*(roll()<.5?-1:1),base=roll.in(.25,.5),over=size===2||roll()<.4?0:roll.in(.05,.09)*(roll()<.5?-1:1);
    let X=sin(a)*9,Y=HIGH+cos(a)*9,vx=sin(a)*v0,vy=cos(a)*v0,down=-1,kept=null;
    const track=[];
    for(let n=0;n<T;n++){
      const t=n-born;
      if(t<0){track.push(null);continue;}
      const sway=(wide*sin(phase+t*pace)+glide*flip*.42)*smooth(0,12,t),turning=base+.32*sin(phase*1.7+t*pace*.63)+tumble*exp(-t/6.5)+over*t,spin=spin0+s1*t+(s0-s1)*9*(1-exp(-t/9)),grown=r*mix(.34,1,smooth(0,9,t));
      if(down<0){
        for(let i=0;i<2;i++){
          // Air: hard against the flat side, light along it, and harder the faster it goes.
          const px=sin(sway),py=cos(sway),hit=vx*px+vy*py,fast=.013*hypot(vx,vy),kn=FACE[size]+fast,ks=SLIP[size]+fast;
          vx+=(-kn*hit*px-ks*(vx-hit*px)-.012*max(0,abs(X)-92)*Math.sign(X))/2;
          vy+=(-PULL-kn*hit*py-ks*(vy-hit*py))/2;
          X+=vx*near/2;Y+=vy*near/2;
        }
        const ny=cos(sway)*sin(turning),reach=grown*sqrt(max(.1,1-ny*ny));
        if(Y<=reach&&t>9){down=n;kept={X,vx:clamp(vx,-2,2),lift:max(0,Y),sway,turning,spin,flat:FLAT+PI*round((turning-FLAT)/PI)};}
        track.push({X,Y,sway,lean:turning,spin,r:grown});
      }
      if(down>=0){
        const age=n-down,k=min(1,(age/6)**1.7),rock=k<1?0:.17*exp(-(age-6)*.3)*sin((age-6)*1.05);
        track[n]={X:kept.X+kept.vx*4*(1-exp(-age/4)),Y:kept.lift*(1-k)+(k<1?0:abs(rock)*r*.35),sway:kept.sway*(1-k)+rock*.4,lean:mix(kept.turning,kept.flat,k)+rock,spin:kept.spin+s1*2*min(age,6),r:grown,lying:k};
      }
    }
    // Melting: on the ground a while after it came to rest, in the air when it is still up late.
    const lands=down>=0&&down<70,from=lands?min(down+roll.in(9,14),74):roll.in(58,66)-(size===0?5:0),gone=min(from+roll.in(17,21),lands?84:90),dry=lands?gone+9:gone;
    return {id,size,z,d,track,down:lands?down:-1,from,gone,dry,tone:z<0?z*.8:z*.25,u:roll()*200};
  }).sort((a,b)=>a.z-b.z);
  const splinter=dice(seed,42),needles=Array.from({length:28},(_,i)=>{const a=(i+splinter.in(-.45,.45))/28*TAU,z=splinter.in(-1,1);return {a,v:splinter.in(4,12.5),hold:splinter.in(.1,.2),long:splinter.in(4,10),life:splinter.in(7,17),z,pull:splinter.in(.03,.07),beat:splinter.in(0,6)};});
  const dust=dice(seed,43),motes=Array.from({length:20},(_,i)=>({a:(i*.618%1)*TAU+dust.in(-.2,.2),far:dust.in(26,98),slow:dust.in(5,10),fall:dust.in(.35,.95),sway:dust.in(2,6),pace:dust.in(.12,.24),phase:dust()*TAU,life:dust.in(34,76),star:i%3===0,z:dust.in(-1,1)}));
  const frost=dice(seed,44),threads=Array.from({length:15},(_,i)=>({a:(i+frost.in(-.4,.4))/15*TAU,far:frost.in(34,66),late:frost.in(-.8,1.6),bow:frost.in(.5,1)}));
  const gleams=dice(seed,45),glints=Array.from({length:9},(_,i)=>({who:i%9,at:gleams.in(13,24)+i*5.2,arm:floor(gleams()*6),long:gleams.in(3,5)}));
  return {flakes,needles,motes,threads,glints,turn:roll()*PI/3};
});

// A twinkle: a bright cell with four thin rays, on a darker cell or two so that it shows on light ground as well.
function twinkle(f,x,y,long){
  for(let i=1;i<=long;i++){const c=C[i<long*.45?6:i<long*.8?5:3];dot(f,x+i,y,c);dot(f,x-i,y,c);dot(f,x,y+i,c);dot(f,x,y-i,c);}
  if(long>1.5)for(const [i,j] of [[1,1],[-1,1],[1,-1],[-1,-1]])dot(f,x+i,y+j,C[4],.8);
  dot(f,x,y,C[7]);
}
// A needle of ice from (x,y) back along its way: bright at the point, blue at the tail.
function needle(f,x,y,dx,dy,long,bright){
  for(let i=0;i<long;i++){const k=i/long;dot(f,x-dx*i,y-dy*i,step(bright-k*3.4),k>.7?.75:1);if(long>6&&k>.1&&k<.45)dot(f,x-dx*i+(abs(dx)>abs(dy)?0:1),y-dy*i+(abs(dx)>abs(dy)?1:0),C[2],.85);}
}

export function render(n,seed=8){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  n=floor(n);
  if(n<0||n>=T)return f;
  const {flakes,needles,motes,threads,glints,turn}=plan(seed),CX=OX,CY=OY-HIGH;

  // Frost runs together in bent threads and a seed crystal grows out of it.
  if(n<POP){
    for(const {a,far,late,bow} of threads)for(let i=0;i<9;i++){
      const q=(n+1-late-i*.17)/(POP-.6);
      if(q<=0||q>=1)continue;
      const d=far*(1-q**1.5),w=a+bow*q*1.5;
      if(d>5)dot(f,CX+cos(w)*d,CY+sin(w)*d,step(5.6-i*.42),i>6?.7:1);
    }
    flake(f,{x:CX+.5,y:CY+.5,r:2.2+n*1.35,spin:turn+n*n*.1,lean:.15,sway:0,d:{hub:0,arm:.1,side:[[.5,.42,.08]]},tone:.5});
    glow(f,CX,CY,18+n*7,COLD,.12+n*.05);
  }
  // The flash: six long needles and six short ones around a small white core, not a disc. It breaks up outwards.
  if(n>=POP&&n<POP+5){
    const t=n-POP;
    // It is a snowflake itself, seen for a moment: two pairs of side arms stand on every long needle.
    const edge=new Set(),ray=(x,y,w,long,from,thick,hot,salt)=>{
      const c=cos(w),s=sin(w);
      for(let i=from;i<long;i+=.7){
        const q=i/long,wide=(1-q)*thick;
        if(t>0&&grain(i*3+salt,salt*.57)<.2*t+.05)continue;
        // A blue edge below and to the right keeps it readable on light ground.
        if(t<3)for(const [i1,j1] of [[1,1],[0,1]]){const X=floor(x+c*i-s*wide*(c>0?1:-1))+i1,Y=floor(y+s*i+c*wide*(c>0?1:-1))+j1;edge.add(Y*W+X);}
        for(let j=-ceil(wide);j<=ceil(wide);j+=.5)if(abs(j)<=wide+.3)dot(f,x+c*i-s*j,y+s*i+c*j,step(hot-q*2.4-abs(j)/(wide+1)*1.5));
      }
    };
    for(let k=0;k<12;k++){
      const w=turn+k*PI/6,main=k%2===0,to=(main?60:25)*[1,1.12,1.22,1.3,1.36][t],from=[0,main?15:17,main?30:99,main?44:99,main?58:99][t];
      if(main)for(const [at,long] of [[.44,17],[.7,10]])for(const turn of [-1,1])ray(CX+cos(w)*to*at,CY+sin(w)*to*at,w+turn*PI/3,long*[.7,1,.9,.7,.45][t],[0,0,2,3,2][t],[1.3,.9,.4,0,0][t],6.6-t*.9,k*31+at*50+turn*9);
      ray(CX,CY,w,to,from,(main?3.6:2.3)*[1,.55,.25,.1,0][t],7.6-t*.9,k*31);
    }
    for(const at of edge)if(!f.color[at])f.color[at]=C[t<2?3:2];
    if(t===0)for(let j=-12;j<=12;j++)for(let i=-12;i<=12;i++){
      // Its core: six flat faces that meet in the middle.
      const w=((Math.atan2(j,i)-turn)/TAU*6%6+6)%6,p=(w%1-.5)*PI/3,d=hypot(i,j)*cos(p);
      if(d<9.5)dot(f,CX+i,CY+j,d>8.2?C[5]:d<4?C[7]:C[floor(w)%2?7:6]);
    }
    glow(f,CX,CY,[96,88,74,62,52][t],[80,160,255],[.4,.32,.24,.16,.1][t]);
  }
  // The cold stays in the air for a while.
  if(n>=POP)glow(f,CX,CY,84,COLD,.2*exp(-(n-POP)/11)*smooth(50,30,n));

  // Small snow, behind and between the flakes; every third one is a tiny star.
  for(const m of motes){
    const t=n-POP;
    if(t<3||t>m.life)continue;
    const d=m.far*(1-exp(-t/m.slow)),x=CX+cos(m.a)*d+sin(m.phase+t*m.pace)*m.sway*smooth(4,16,t),y=CY+sin(m.a)*d*.8+m.fall*max(0,t-4),old=t/m.life,low=OY+m.z*7;
    if(y>low||old>.86&&(n+floor(m.phase*9))%3===0)continue;
    const v=5.4+m.z*.7-smooth(.55,1,old)*2.2;
    if(m.star&&old<.72){const lie=(floor(m.phase*3+t*.12)&1);for(const [i,j] of lie?[[1,1],[-1,-1],[1,-1],[-1,1]]:[[1,0],[-1,0],[0,1],[0,-1]])dot(f,x+i,y+j,step(v-1.2));dot(f,x,y+2,C[2],.6);dot(f,x,y,step(v+1));}
    else{dot(f,x,y,step(v));if(m.z>0)dot(f,x+1,y,step(v-.8));dot(f,x,y+1,C[2],.8);}
  }
  // Splinters thrown out by the blow, at very different speeds; they turn in the air and flash.
  for(const s of needles){
    const t=n-POP;
    if(t<1||t>s.life)continue;
    const d=9+s.v/s.hold*(1-exp(-t*s.hold)),dx=cos(s.a),dy=sin(s.a),drop=s.pull*t*t,vy=dy*s.v*exp(-t*s.hold)+2*s.pull*t,vx=dx*s.v*exp(-t*s.hold),l=hypot(vx,vy)||1,old=t/s.life;
    needle(f,CX+dx*d,CY+dy*d+drop,vx/l,vy/l,max(1,s.long*(1-old*.75)*(t<2?.6:1)),4.9+s.z*.8+(sin(t*1.5+s.beat)>.72?2.2:0)-old*1.6);
  }
  // The flakes, far ones first; what lies on the ground lies under what is still falling.
  const row=k=>OY+k.z*7,seen=flakes.map(k=>({k,s:k.track[n]})).filter(({k,s})=>s&&n<k.dry);
  for(const {k,s} of seen.sort((a,b)=>(a.s.lying?0:1)-(b.s.lying?0:1)||a.k.z-b.k.z)){
    const x=OX+s.X,y=row(k)-s.Y,melted=smooth(k.from,k.gone,n),end=1-.86*melted,wet=k.down>=0&&n>k.from?1-smooth(k.gone-3,k.dry,n):0,born=n-POP<7?(7-(n-POP))*.12:0;
    flake(f,{x,y,r:k.down<0?s.r*(1-.35*melted):s.r,spin:s.spin,lean:s.lean,sway:s.sway,d:k.d,end:n>=k.gone?-1:end,wet,tone:k.tone+born,u:k.u});
    if(n<k.gone)glow(f,x,y,s.r*1.7+4,COLD,(.13+.05*k.z)*(1-melted));
    // A little snow jumps where it comes down.
    const age=n-k.down;
    if(k.down>=0&&age>=0&&age<9)for(let i=0;i<3+k.size*2;i++){const w=(i+.5)/(3+k.size*2)*2-1,px=x+w*(s.r*.5+age*(1.2+(i*.37%1))),py=row(k)+(i%3)-1-max(0,(age+.6)*(1.1+(i*.61%1)*1.3)-age*age*.26);dot(f,px,py,step(5.8-age*.35));if(age<5)dot(f,px,py+1,C[2],.7);}
  }
  // One arm after another catches the light at its tip.
  for(const {who,at,arm,long} of glints){
    const k=flakes[who],t=n-floor(at),s=k.track[n];
    if(t<0||t>3||!s||n>=k.from)continue;
    const w=s.spin+arm*PI/3,nz=cos(s.sway)*cos(s.lean);
    twinkle(f,OX+s.X+cos(w)*s.r*.7*sqrt(1-sin(s.sway)**2),row(k)-s.Y-sin(w)*s.r*.7*max(.2,abs(nz)),[.45,1,.7,.3][t]*long);
  }
  // No light reaches the border of the picture.
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
    const near=min(x,y,W-1-x,H-1-y),v=f.light[i];
    if(v&&near<16){const k=near/16;f.light[i]=(v&255)*k|(v>>>8&255)*k<<8|(v>>>16&255)*k<<16;}
  }
  return f;
}
