// A second drawing of critters/fish-school, twice as fine, from its own code: nothing is scaled up from the old frames.
// The seven fish, the places they hold, the two rows, the twelve beats of the tail in a loop, the one that darts ahead,
// the teal and silver with the orange line and the dim blue water are the original's. The fish are bodies now: a spine
// bends sideways in a wave that runs from the head to the tail, round sections stand on it, and all of it is seen from a
// little above, so a beat of the tail turns toward us and away instead of flapping up and down like cut paper. They
// swim as small fish do, a few strong beats and then a glide with the fins spread, and one after another: a push starts
// at the fish that leads and reaches the others late, the far ones last. The bright net of the water's surface hangs
// above them; the same net runs over their backs.
// 144 frames; every clock turns a whole number of times in them.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over} from '../remake-2/quiet-ink.js';

const W=272,H=160,OX=136,OY=80,T=144,TAU=Math.PI*2,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,atan2,PI}=Math;
const BEATS=12,DART=121,LEAD=4,TILT=.4,CT=cos(TILT),ST=sin(TILT);
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),pack=([r,g,b])=>(0xff000000|round(b)<<16|round(g)<<8|round(r))>>>0;
const TEAL='#0a1a2a #123552 #1d5a7e #2f8aa8 #46a4ba #62bccc #90d2d9 #bfe8e6 #f4fff8'.split(' ').map(rgb),LINE='#5a1e14 #a03c1f #d8582a #ee7c38 #ffa04a'.split(' ').map(rgb),EYE='#0a1a2a #f4fff8 #cfd8b4'.split(' ').map(rgb);
// Water lies between us and what is further back: its colours are mixed with blue beforehand, three depths in all.
const RAMP=[0,.42,.68].map(k=>{const m=c=>pack(c.map((v,i)=>mix(v,TEAL[1][i],k)));return {body:TEAL.map(m),line:LINE.map(m),eye:EYE.map(m)};});
const wrap=n=>((n%T)+T)%T,pulse=(n,at,up,down)=>{const t=wrap(n-at);return t<up?smooth(0,up,t):1-smooth(up,up+down,t);};

// The seven of the original [x, y, size, row, phase], and five small ones far behind them.
const SCHOOL=[[-68,-33,.72,1,.1],[4,-41,.69,1,.55],[62,-20,.71,1,.3],[-42,14,1,0,.8],[24,-7,1.02,0,.2],[-79,-8,.95,0,.45],[54,30,.97,0,.65]];
const FAR=[[-96,-50,.36,2,.2],[-30,-56,.33,2,.7],[34,-52,.36,2,.4],[88,-44,.34,2,.9],[96,4,.33,2,.05]];

const plan=keep(seed=>{
  const roll=dice(seed,1701),shift=round(((seed-1)*.618%1)*T),lead=SCHOOL[LEAD];
  const fish=[...SCHOOL,...FAR].map(([x,y,size,row,ph],i)=>{
    const away=hypot(x-lead[0],(y-lead[1])*1.4),late=i===LEAD?0:2+away*.085+roll.in(0,3),near=i===LEAD?1:clamp(1.05-away/125,.12,1)*(row===2?.4:1);
    // How hard it swims at each moment, and what that does to its place: pushed ahead, then carried back.
    const push=Float32Array.from({length:T},(_,n)=>clamp(.16+.5*pulse(n,14+late,5,20)+.62*pulse(n,66+late*.8,5,24)+(.35+.65*near)*pulse(n,DART+late,3,17)));
    const mean=push.reduce((a,b)=>a+b)/T,go=new Float32Array(T);let v=0,at=0,sum=0;
    for(let n=-T*3;n<T;n++){v=v*.95+(push[wrap(n)]-mean)*.075;at+=v;if(n>=0){go[n]=at;sum+=at/T;}}
    const place=n=>{
      const a=n/T*TAU,t=wrap(n-DART-late),dart=t<7.5?1-(1-t/7.5)**3:t<48?.5+.5*cos(PI*(t-7.5)/40.5):0,m=wrap(floor(n));
      return {x:x+(6*sin(a+ph*TAU)+(row===2?0:16*near*(i===LEAD?1:.5)*dart)+(go[m]-sum))*(row===2?.5:1),y:y+(3.6*sin(2*a+ph*5)+(i===LEAD?0:near*2.4*sin(PI*clamp(t/26))*(y<lead[1]?-1:1)))*(row===2?.5:1)};
    };
    return {i,x,y,size,row,ph,late,near,push,place,deep:(row===2?9:row===1?4:0)-size,yaw:roll.in(-.1,.1),fat:roll.in(.94,1.07),fin:roll.in(.92,1.12),breath:20+floor(roll()*5),tone:roll.in(-.25,.25),u:roll()*200};
  }).sort((a,b)=>b.deep-a.deep||a.y-b.y);
  const air=dice(seed,1702),bubbles=[];
  for(let k=0;k<9;k++){
    const who=fish.find(f=>f.i===k%7),born=floor((k+air.in(.1,.8))/9*T),count=1+floor(air()*2.6);
    for(let j=0;j<count;j++)bubbles.push({who,born:born+j*3,r:(j?air.in(.7,1.5):air.in(1.7,3.1))*(who.row?.75:1),life:air.in(52,80),p:air()*TAU,q:air.in(-.5,.5),row:who.row});
  }
  const dirt=dice(seed,1703),dust=Array.from({length:26},()=>({x:dirt.in(-120,120),y:dirt.in(-62,64),z:dirt(),at:dirt()*T,life:dirt.in(60,110),p:dirt()*TAU}));
  return {shift,fish,bubbles,dust,p:Array.from({length:7},()=>roll()*TAU)};
});

// The surface of the water: a few long swells that cross. Where they bend the light together it gathers in thin bright
// lines, which is how the net on a sea bed comes about. Each swell: along x, along y, turns in a loop, height.
const SWELL=[[.078,.045,1,1],[-.062,.093,-1,1],[.127,-.03,2,.62],[.03,.156,-2,.55],[-.147,-.078,1,.4],[.1,.18,3,.3],[.213,.027,-3,.2]];
const net=(x,y,ph,P)=>{
  let a=0,b=0,c=0;
  for(let i=0;i<SWELL.length;i++){const [kx,ky,k,h]=SWELL[i],v=h*cos(kx*x+ky*y-k*ph+P[i]);a+=kx*kx*v;b+=ky*ky*v;c+=kx*ky*v;}
  return gather(a,b,c);
};
const LENS=46,gather=(a,b,c)=>1/(abs((1-LENS*a)*(1-LENS*b)-LENS*LENS*c*c)+.16);
// The same for a whole row of the picture, `dx` apart, each swell stepped on by a turn instead of a new cosine.
const ROW=new Float32Array(W),A=new Float32Array(W),B=new Float32Array(W),M=new Float32Array(W);
function netRow(x0,dx,y,ph,P){
  A.fill(0);B.fill(0);M.fill(0);
  for(let i=0;i<SWELL.length;i++){
    const [kx,ky,k,h]=SWELL[i],w=kx*x0+ky*y-k*ph+P[i],cd=cos(kx*dx),sd=sin(kx*dx);let c=h*cos(w),s=h*sin(w);
    for(let x=0;x<W;x++){A[x]+=kx*kx*c;B[x]+=ky*ky*c;M[x]+=kx*ky*c;const t=c*cd-s*sd;s=s*cd+c*sd;c=t;}
  }
  for(let x=0;x<W;x++)ROW[x]=gather(A[x],B[x],M[x]);
}

// One fish is laid out in points on a sheet three times finer than the picture; then each cell takes what most of its
// nine parts show. Materials: 1 skin, 2 orange line, 3 ray of a fin, 4 the clear skin
// between the rays.
const SUB=3,SW=72,SH=56,FW=SW*SUB,FH=SH*SUB,Z=new Float32Array(FW*FH),MAT=new Uint8Array(FW*FH),VAL=new Float32Array(FW*FH),SHOW=new Uint8Array(SW*SH),TONE=new Float32Array(SW*SH);
const girth=u=>u<.3?.5+.5*sin(PI*(u/.3-.5)):1;
const upper=u=>(.1+.9*min(1,(u/.36))**.62)*(u<.36?1:mix(1,.2,smooth(.3,1.02,u)**.9)),lower=u=>(.12+.88*min(1,(u/.42))**.7)*(u<.42?1:mix(1,.18,smooth(.36,.98,u)));
function draw(f,S,s,n,ph){
  const {size:k,row}=s,m=wrap(floor(n)),push=s.push[m],at=s.place(n),ahead=s.place(n+1),L=35*k,HU=5.7*k*s.fat,HL=6.9*k*s.fat,R=RAMP[row];
  const turn=wrap(n-DART-s.late),quick=s.i===LEAD||s.near>.55?2*smooth(0,18,turn):0,w=TAU*(BEATS*n/T+quick+s.ph),amp=L*(.045+.14*push),glide=1-push;
  // The wave of the spine at `u` (0 the nose, 1 the root of the tail, more in the fin), a little late in what is soft.
  const side=u=>amp*(.1-.32*u+1.22*u*u)*sin(w-3.5*u-1.7*max(0,u-1));
  const yaw=s.yaw+.2*sin(ph+s.ph*TAU+1-s.late*.03)+.24*s.near*sin(PI*clamp(turn/34))*(s.y<SCHOOL[LEAD][1]?1:-1)*(s.i===LEAD?.4:1),pitch=atan2(-(ahead.y-at.y),2.5+(ahead.x-at.x)*.6),roll=-.16*sin(ph*2+s.ph*9);
  const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll),X0=OX+at.x,Y0=OY+at.y,bx=floor(X0)-SW+14,by=floor(Y0)-(SH>>1);
  Z.fill(-1e6);MAT.fill(0);
  // From the fish (x ahead, y up, z to the right-hand side of the picture's viewer) to the picture.
  const face=(x,y,z)=>{const y1=y*cr-z*sr,z1=z*cr+y*sr,x2=x*cp-y1*sp,y2=y1*cp+x*sp,x3=x2*cy+z1*sy,z3=z1*cy-x2*sy;return [x3,y2*CT-z3*ST,z3*CT+y2*ST];};
  const put=(p,mat,v,lift=0)=>{
    const i=floor((X0+p[0]-bx)*SUB),j=floor((Y0-p[1]-by)*SUB);
    if(i<0||j<0||i>=FW||j>=FH)return;
    const o=j*FW+i;if(p[2]+lift<=Z[o])return;
    Z[o]=p[2]+lift;MAT[o]=mat;VAL[o]=v;
  };
  // The spine once: where it is, which way it runs.
  const NU=ceil(L*SUB*1.15),spine=[];let x=0;
  for(let q=0;q<=NU*1.5;q++){const u=q/NU,z=side(u),dz=(side(u+.01)-side(u-.01))/(.02*L),c=1/sqrt(1+dz*dz);spine.push([x,z,c,dz*c]);x-=L/NU*c;}
  const bone=u=>spine[clamp(round(u*NU),0,spine.length-1)];
  // Fins first: thin sheets of rays. `root` and `way` say where a ray starts and how far back and out it goes.
  const sheet=(rays,along,out,at_,tone,lift=0)=>{
    const na=ceil(along*SUB*1.5),nb=ceil(out*SUB*1.5);
    for(let i=0;i<=na;i++)for(let j=0;j<=nb;j++){
      const a=i/na,b=j/nb,p=at_(a,b);if(!p)continue;
      const r=a*rays,line=abs(r-floor(r)-.5)<.24;
      put(face(...p),line||b>.88?3:4,tone+(line?1:-.35)-b*.4+(b>.88?.8:0),lift);
    }
  };
  const spread=.78+.3*glide;
  if(row<2){
    // Back fin, belly fins: each point trails the body by a moment.
    const fin=(u0,u1,up,tall,sweep,rays,tone)=>sheet(rays,(u1-u0)*L,tall,(a,b)=>{
      const top=tall*(up>0?(1-.62*a)*min(1,.35+a*3.2):1-.55*a);
      const u=u0+(u1-u0)*a+sweep*b,[bx_,bz]=bone(u),edge=up>0?upper(u0+(u1-u0)*a)*HU*.86:-lower(u0+(u1-u0)*a)*HL*.86;
      return [bx_,edge+up*b*top*spread,bz+.5*b*sin(w-3.5*u-.9)*push*k];
    },tone);
    fin(.36,.63,1,5.4*k*s.fin,.13,3,2.9);fin(.62,.85,-1,3.9*k*s.fin,.1,3,3.7);fin(.42,.5,-1,4.2*k,.13,2,3.9);
  }
  // The tail: two lobes of rays that bend late, the lower one a moment after the upper.
  const tail=11.5*k*s.fin;
  sheet(row<2?8:4,14*k,tail,(a,b)=>{
    const q=a*2-1,long=tail*(.42+.58*abs(q)**1.25),r=b*long,u=1-.02+r/L*.93,[tx]=bone(1),[ax,,]=bone(min(1.45,u)),z=amp*(.1-.32*u+1.22*u*u)*sin(w-3.5*u-2.4*max(0,u-1)*(1+.25*q)-(q<0?.18:0));
    return [tx+(ax-tx)*cos(q*.62),q*1.15*k+sin(q*.62)*r*1.02*spread,z];
  },3.4);
  // The body, section by section. Back dark, side silver, belly pale; a beam on its shoulders, a gleam that travels.
  const da=1/(SUB*1.15),NB=ceil(PI*(HU+HL)*.8/da/2);
  for(let q=0;q<=NU;q++){
    const u=(q+.5)/NU,[X,zc,c,t]=bone(u),hu=HU*upper(u),hl=HL*lower(u),b=(HU+HL)*.5*.56*(.12+.88*girth(u))*(u<.4?1:mix(1,.16,smooth(.35,1,u)));
    const slope=(HU*(upper(u+.01)-upper(u-.01))+HL*(lower(u+.01)-lower(u-.01)))/(.04*L);
    let seen=0;
    for(let j=0;j<=NB;j++){
      const g=(j/NB-.5)*PI*1.5+.25,sg=sin(g),cg=cos(g),h=sg>0?hu:hl,oy=h*sg,oz=b*cg;
      // Its outward side: round the section, and forward or back with the taper.
      let ny=sg/h,nz=cg/b;const l=hypot(ny,nz)||1;ny/=l;nz/=l;const nx=slope;
      const N=face(nx*c+nz*t,ny,nz*c-nx*t);if(N[2]<=0)continue;
      const p=face(X+oz*t,oy,zc+oz*c),v=sg,cell=u*L,nl=hypot(...N);
      const nX=N[0]/nl,nY=N[1]/nl,nZ=N[2]/nl,lit=max(0,.12*nX+.86*nY+.5*nZ),gleam=max(0,.1*nX+.5*nY+.86*nZ);
      const back=smooth(.2,.62,v+.05*sin(cell*1.7)),belly=smooth(-.35,-.8,v),scale=row<2&&u>.27&&u<.93?.42*(((floor(cell/1.9+(floor(oy/1.5+40)%2)*.5)+floor(oy/1.5+40))%2)?1:-.4)*(1-abs(v)*.5):0;
      let mat=1,val=mix(5.9,1.9,back)+1.9*belly+2.9*(lit-.5)+scale+s.tone;
      if(gleam>.97&&back<.6)val+=1.8;
      // Lips, the edge of the gill cover that opens and shuts, a pale cheek before it.
      if(row<2){const gill=.265-.035*v*v+.006*sin(ph*s.breath+s.ph*9),dg=(u-gill)*L;if(abs(v+.08)<.72){if(dg>-.1&&dg<.95)val-=2.5;else if(dg<=-.1&&dg>-1.4)val+=.7;}if(u<.05&&abs(v+.12)<.16+.08*sin(ph*s.breath+s.ph*9))val=1;}
      const wide=.17*smooth(.27,.36,u)*(1-smooth(.8,.97,u))+.03;
      if(u>.29&&u<.95&&abs(v-.1)<wide&&cg>0){mat=2;val=2.5+1.8*(lit-.45)+(gleam>.965?1.4:0)+(v>.1?.5:-.3);}
      if(row<2&&nY>.12&&(j&3)===0)seen=net(p[0]*.9+at.x*.9+s.u,(p[1]*.6+zc)*2.4+at.y,ph,S.p);
      if(nY>.12&&seen>2.1)val+=mat===2?.7:1.15;
      put(p,mat,val);
    }
  }
  // The near breast fin: it lies back while the tail works and rows out to steady the glide.
  if(row<2){
    const row_=.35+.55*glide*(.6+.4*sin(ph*18+s.ph*TAU)),[fx,fz,fc,ft]=bone(.3),b0=(HU+HL)*.28;
    sheet(3,5*k,6.4*k,(a,b)=>{const q=-.62+a*.86-.25*row_,r=b*6.6*k*s.fin*(.72+.28*sin(a*PI)),oz=b0*.86+r*sin(row_*.75)*.75;return [fx-r*cos(q)*cos(row_*.55)+oz*ft,-lower(.3)*HL*.3+r*sin(q),fz+oz*fc];},2.5,.6);
  }
  // Most of nine.
  SHOW.fill(0);
  for(let j=0;j<SH;j++)for(let i=0;i<SW;i++){
    const got=[0,0,0,0,0],sum=[0,0,0,0,0];let any=0;
    for(let b=0;b<SUB;b++)for(let a=0;a<SUB;a++){const o=(j*SUB+b)*FW+i*SUB+a,t=MAT[o];if(t){any++;got[t]++;sum[t]+=VAL[o];}}
    if(any<4)continue;
    const o=j*SW+i,fin=got[3]+got[4],t=got[2]&&got[2]>=max(got[1],fin)?2:got[1]>=fin?1:got[3]>=got[4]?3:4;
    SHOW[o]=t;TONE[o]=t<3?sum[t]/got[t]:(sum[3]+sum[4])/fin;
  }
  const rim=row===2?0:1;
  for(let j=0;j<SH;j++)for(let i=0;i<SW;i++){
    const X=bx+i,Y=by+j,o=j*SW+i,t=SHOW[o];
    if(X<1||Y<1||X>=W-1||Y>=H-1)continue;
    const c=Y*W+X;
    if(t===1)f.color[c]=R.body[clamp(floor(TONE[o]),0,8)];
    else if(t===2)f.color[c]=R.line[clamp(floor(TONE[o]),0,4)];
    else if(t)over(f.color,c,R.body[clamp(floor(TONE[o]),1,7)],t===3?.9:.62);
    else if(rim){
      // A dark edge, heavier under the belly, thin round the fins.
      const up=j?SHOW[o-SW]:0,down=j<SH-1?SHOW[o+SW]:0,left=i?SHOW[o-1]:0,right=i<SW-1?SHOW[o+1]:0,solid=v=>v===1||v===2;
      if(solid(up)||solid(down)||solid(left)||solid(right))over(f.color,c,R.body[0],solid(up)?.95:.7);
      else if(up||down||left||right)over(f.color,c,R.body[0],.42);
    }
  }
  if(row<2){
    // The eye is set by hand: a dark round with a spark, and on the near fish a pale ring under it.
    const u=.125,[X,zc,c,t]=bone(u),b=(HU+HL)*.28*(.12+.88*girth(u)),p=face(X+b*t,HU*upper(u)*.2,zc+b*c),x=floor(X0+p[0]-.5),y=floor(Y0-p[1]-.5),E=R.eye;
    if(!row){for(let i=0;i<2;i++){dot(f,x+i,y-1,R.body[2]);dot(f,x+i,y+2,E[2]);dot(f,x-1,y+i,E[2]);dot(f,x+2,y+i,i?E[2]:R.body[6]);}}
    for(let i=0;i<4;i++)dot(f,x+(i&1),y+(i>>1),E[i===1?1:0]);
  }
}

const mouth=(b,n)=>{const p=b.who.place(n);return [p.x+1.5,p.y+1];};
function bubble(f,b,n){
  const age=wrap(n-b.born);if(age>b.life)return;
  const R=RAMP[b.row],[mx,my]=mouth(b,b.born),r=b.r*min(1,.45+age*.12),x=OX+mx+b.q*age*.25-age*.12+sin(age*.34+b.p)*(1+r*.55)*min(1,age*.1),y=OY+my-(1.15+.24*b.r)*max(0,age-1.5)-.004*age*age;
  if(y<13)return;
  if(y<19||age>b.life-4){for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]])dot(f,x+i*(r*.7+1),y+j*(r*.7+1),R.body[5],.75);return;}
  // A shell of air: dark below, light above, clear inside, squashed a little as it wobbles.
  const e=1+.14*sin(age*.68+b.p),rx=r*e,ry=r/e,m=ceil(r+1);
  if(r<1.15){dot(f,x,y,R.body[8]);dot(f,x+1,y,R.body[5],.9);dot(f,x,y+1,R.body[3],.9);if(r>.95)dot(f,x+1,y+1,R.body[2],.9);return;}
  for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){
    const X=floor(x)+i,Y=floor(y)+j,px=(X+.5-x)/rx,py=(Y+.5-y)/ry,d=hypot(px,py);
    if(d>1.12)continue;
    if(d>1-.55/r-.12)dot(f,X,Y,R.body[px+py<-.75?7:px+py>.75?5:py>0?3:4],.95);
    else dot(f,X,Y,R.body[3],.16);
  }
  dot(f,x-rx*.42,y-ry*.42,R.body[8]);if(r>2.2)dot(f,x-rx*.42+1,y-ry*.42,R.body[8]);
}

export function render(n,seed=1){
  const S=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  n=wrap(floor(n)+S.shift);
  const ph=n/T*TAU;
  // Specks that the current carries past: the only thing that tells how fast the school swims.
  for(const d of S.dust){
    const age=wrap(n-d.at);if(age>d.life)continue;
    const x=OX+d.x+(d.life/2-age)*(.35+.75*d.z),y=OY+d.y+2.5*sin(age*.06+d.p),k=sin(PI*age/d.life);
    if(x<14||x>W-15||k<.2)continue;
    dot(f,x,y,RAMP[0].body[k>.55?(d.z>.6?4:3):2],k>.55?.8:.6);
  }
  for(const b of S.bubbles)if(b.row===1)bubble(f,b,n);
  for(const s of S.fish)draw(f,S,s,n,ph);
  for(const b of S.bubbles)if(b.row!==1)bubble(f,b,n);

  // The light of the water: shafts that lean and sway, the net of the surface above, a dim blue round the school. It is
  // laid in flat steps and is spent before the border.
  const shafts=[[-60,17,0,1],[28,12,2.1,2],[88,20,4,1]];
  for(let y=0,i=0;y<H;y++){
    const Y=y-OY,down=1-smooth(-70,72,Y),far=.8/(.55+(Y+80)*.011);
    if(down>.02)netRow((.5-OX)*far+30,far,(Y+80)*1.9,ph,S.p);
    for(let x=0;x<W;x++,i++){
      const X=x+.5-OX,e=1-hypot(X/132,Y/78);if(e<=0)continue;
      const fall=smooth(0,.42,e);let v=9*smooth(0,.8,1-hypot((X+4)/126,(Y+16)/74));
      for(const [x0,w,p,k] of shafts){const c=x0+7*sin(ph+p)+(Y+80)*.25-24,d=abs(X-c)/(w*(1+(Y+80)*.0035));if(d<1){const fine=.5+.5*sin((X-c)*.55+k*3+2*sin(ph*2+p));v+=(1-d*d)*(9+6*fine)*(.35+.65*down);}}
      if(down>.02)v+=(ROW[x]>3.5?30:ROW[x]>2.2?15:0)*down*down;
      v=floor(v*fall/2.5)*2.5;if(v<=0)continue;
      f.light[i]=min(255,v*.42)|min(255,v*1.02)<<8|min(255,v*1.2)<<16;
    }
  }
  return f;
}
