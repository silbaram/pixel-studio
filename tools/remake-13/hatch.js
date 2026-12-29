// A second drawing of spawn/egg-hatch, twice as fine, from its own code: nothing is scaled up from the old frames.
// The speckled cream egg, its size, the three rocks at 0.3, 0.85 and 1.4 seconds, the burst at frame 60 and the gold are
// the original's; its white-out is not. The shell is a real one: some thirteen thousand places on an egg, each with an
// outside, a lining and a thickness. The cracks are the seams along which it will break. They set out from one point and
// run round the egg in three rushes, so what opens at the end has been seen coming. Then the two halves of the cap swing
// apart, show their lining, and fall as the bodies they are: they strike with whatever point is lowest, bounce, rock and
// lie still. Small bits go higher and spin faster, dust of light hangs in the air when all the rest is down.
// 93 frames, played once.
import {chain,clamp,dice,glow,grain,keep,mix,smooth,turn} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=240,H=192,OX=120,OY=168,T=93,POP=59.4,FALL=76.5,TAU=Math.PI*2,{sin,cos,floor,ceil,min,max,abs,sqrt,hypot,atan2,exp,sign,PI}=Math;
const S=.28,K=.96,PULL=1.75,NF=172,NV=90,N=NF*NV,ROCKS=[[9,.11],[25.5,.19],[42,.28]];
const C=ramp('#1e1826 #4a3e52 #857684 #c4b4ac #ece0d2 #fffaf0'),G=ramp('#ff8a2a #ffd25a #fff3c0'),SHELL=ramp('#3f3448 #5f5062 #857684 #a5958f #c4b4ac #d9cabd #ece0d2 #f7eee1 #fffaf0'),SPOT=ramp('#4b3238 #6d4940 #9a6a52 #b38469');
const LINING=ramp('#4a3844 #75595c #a78a80 #cdb2a2 #e6d0bd #f4e6d6'),FIRE=ramp('#8a3f22 #c9662a #ff8a2a #ffb040 #ffd25a #ffe690 #fff3c0'),AMBER=[255,138,42],GOLD=[255,210,90],PALE=[255,243,192];
const LX=-.62,LY=.6,LZ=.5;

const lean=t=>{let a=0;for(const [at,by] of ROCKS){const u=(t-at)/30;if(u>0&&u<.6)a+=by*sin(u*22)*exp(-u*5);}
  if(t>POP-4&&t<POP)a+=.045*sin(t*3.9)*smooth(POP-4,POP-1,t);
  if(t>POP&&t<FALL)a+=.1*sin((t-POP)*.72)*exp(-(t-POP)*.13);return a;};

const plan=keep(seed=>{
  const roll=dice(seed,1409),px=new Float32Array(N),py=new Float32Array(N),pz=new Float32Array(N),nx=new Float32Array(N),ny=new Float32Array(N),nz=new Float32Array(N),part=new Uint8Array(N),seam=new Uint8Array(N),opens=new Float32Array(N).fill(1e3),gap=new Float32Array(N).fill(99),from=new Int32Array(N),spot=new Float32Array(N),fray=new Float32Array(N),u=roll()*256,v=roll()*256;
  const girth=w=>16*sin(w)*(1.08-.22*(.5-.5*cos(w)))*1.02,high=w=>40*(.5-.5*cos(w));
  for(let j=0,i=0;j<NV;j++){
    const w=(j+.5)/NV*PI,r=girth(w),y=high(w),dr=girth(w+.01)-girth(w-.01),dy=high(w+.01)-high(w-.01),l=hypot(dr,dy);
    for(let k=0;k<NF;k++,i++){const f=(k/NF-.5)*TAU,s=sin(f),c=cos(f);px[i]=r*s;py[i]=y;pz[i]=r*c;nx[i]=dy/l*s;ny[i]=-dr/l;nz[i]=dy/l*c;}
  }
  const on=(f,y)=>{const w=Math.acos(1-y/20),r=girth(w);return [r*sin(f),y,r*cos(f)];};
  // Speckles: a few large, many small, more of them on top.
  const spots=Array.from({length:46},(_,i)=>{const p=on(roll.in(-PI,PI),mix(5,38.5,roll()**.8));return [...p,i<9?roll.in(1.5,2.3):roll.in(.6,1.25)];});
  // The seams. A jagged ring parts cap and cup; the cap is two halves and a few bits, the cup five sherds.
  const teeth=Array.from({length:19},(_,i)=>22+(i%2?1:-1)*roll.in(.8,2.7)),ringAt=f=>{const q=(f/TAU+.5)*19,i=floor(q),k=q-i;return mix(teeth[i%19],teeth[(i+1)%19],k);};
  const cap=[[...on(-1.62,29.5),150],[...on(1.56,29.5),150],[...on(.12,33.5),0],[...on(-.42,27.5),0],[...on(.62,26.8),0],[...on(2.9,33),20]],cup=[[...on(-2.3,11),0],[...on(-.85,13),0],[...on(.4,10),0],[...on(1.7,13),0],[...on(3,12),0],[0,0,0,35]];
  for(let i=0;i<N;i++){
    const f=atan2(px[i],pz[i]),top=py[i]>ringAt(f),list=top?cap:cup,rag=(grain(f*46+u,py[i]*7+v)-.5)*34;let best=1e9;
    list.forEach(([x,y,z,w],k)=>{const d=(px[i]-x)**2+(py[i]-y)**2+(pz[i]-z)**2-w+(k%2?rag:-rag);if(d<best){best=d;part[i]=k+(top?0:cap.length);}});
    for(const [x,y,z,r] of spots){const d=hypot(px[i]-x,(py[i]-y)*.85,pz[i]-z)-r*(.75+.5*grain(px[i]*9+u,py[i]*9+pz[i]*5));if(d<0)spot[i]=max(spot[i],r>1.4?2:1);}
    fray[i]=grain(f*88+v,py[i]*6.2+u);
  }
  const A=on(.26,30.5),edge=[];
  const capN=cap.length,side=(i,k)=>{const j=i/NF|0,q=i%NF;return k===0?j*NF+(q+1)%NF:k===1?(j+1<NV?i+NF:i):k===2?j*NF+(q+NF-1)%NF:j>0?i-NF:i;};
  for(let i=0;i<N;i++){
    let own=0;for(let k=0;k<4;k++)if(part[side(i,k)]!==part[i])own|=k<2?1:2;
    if(!own)continue;
    seam[i]=own&1?1:2;edge.push(i);
    const d=hypot(px[i]-A[0],py[i]-A[1],pz[i]-A[2]),low=ringAt(atan2(px[i],pz[i]))-py[i];
    // When the crack gets here: at once near the point, then in rushes, and down into the cup last of all.
    opens[i]=(low>1.6&&part[i]>=capN?(low<6.5?48+low*.6:61+low*.75):d<8.5?10.5+d*.35:d<16.5?27+(d-8.5)*.4:43.4+(d-16.5)*.24)+(seam[i]===2?7:0);
  }
  for(let i=0;i<N;i++){let best=1e9;for(let e=0;e<edge.length;e+=2){const q=edge[e],d=(px[i]-px[q])**2+(py[i]-py[q])**2+(pz[i]-pz[q])**2+(opens[q]>61?40:0);if(d<best){best=d;from[i]=q;}}gap[i]=sqrt(best);fray[i]=clamp(fray[i]*.6+.42*min(1,gap[i]/7));}

  // The parts as bodies.
  const parts=Array.from({length:capN+cup.length},(_,k)=>{
    const mine=[];for(let i=0;i<N;i++)if(part[i]===k)mine.push(i);
    const m=mine.length||1,c=[0,0,0];for(const i of mine){c[0]+=px[i]/m;c[1]+=py[i]/m;c[2]+=pz[i]/m;}
    let reach=0;for(const i of mine)reach=max(reach,hypot(px[i]-c[0],py[i]-c[1],pz[i]-c[2]));
    const feel=mine.filter((_,q)=>q%max(1,floor(m/70))===0).map(i=>[px[i]-c[0],py[i]-c[1],pz[i]-c[2]]),top=k<capN,big=top&&k<2,s=sign(c[0])||1,t0=top?POP-.6:FALL;
    const vel=big?[s*roll.in(2.9,3.5),roll.in(7.2,8.2),roll.in(-.2,.5)]:top?[c[0]*.3+roll.in(-1.3,1.3),roll.in(9.4,12.6),c[2]*.07+roll.in(-.3,.5)]:[c[0]*.15+roll.in(-.3,.3),roll.in(1.6,3),c[2]*.05];
    const spin=big?[roll.in(-.05,.09),roll.in(-.06,.06)*s,-s*roll.in(.2,.27)]:top?[roll.in(-.4,.4),roll.in(-.3,.3),roll.in(-.55,.55)]:[c[2]*.012,0,-c[0]*.014];
    // Fall, strike, slide, rock. The lowest point takes the blow, with friction; what lies nearly still is held.
    const pose=[],pos=[...c],rot0=[1,0,0,0,1,0,0,0,1];let rot=rot0;const hits=[],I=.42*(reach*.8)**2+.5,sub=8;let still=false;
    for(let n=0;n<T;n++){
      if(n>t0&&!still)for(let q=0,m=n-1<t0?ceil((n-t0)*sub):sub;q<m;q++){
        const h=1/sub;vel[1]-=PULL*h;for(let a=0;a<3;a++)pos[a]+=vel[a]*h;
        const w=hypot(...spin);if(w>1e-4)rot=chain(turn(spin[0],spin[1],spin[2],w*h),rot);
        let low=1e9,arm=null;for(const p of feel){const y=rot[3]*p[0]+rot[4]*p[1]+rot[5]*p[2];if(y<low){low=y;arm=p;}}
        if(pos[1]+low>=0)continue;
        const r=[rot[0]*arm[0]+rot[1]*arm[1]+rot[2]*arm[2],low,rot[6]*arm[0]+rot[7]*arm[1]+rot[8]*arm[2]],at=[vel[0]+spin[1]*r[2]-spin[2]*r[1],vel[1]+spin[2]*r[0]-spin[0]*r[2],vel[2]+spin[0]*r[1]-spin[1]*r[0]];
        pos[1]=-low;
        if(at[1]<0){
          const hard=-at[1];if(hard>2.2)hits.push({n,x:pos[0]+r[0],z:pos[2]+r[2],hard,big:reach>9});
          const j=(1+(hard>1.4?.3:0))*hard/(1+(r[0]*r[0]+r[2]*r[2])/I),slide=hypot(at[0],at[2]),f=min(.5*j,slide/(1+r[1]*r[1]/I)),tx=slide?-at[0]/slide*f:0,tz=slide?-at[2]/slide*f:0;
          vel[0]+=tx;vel[1]+=j;vel[2]+=tz;
          spin[0]+=(r[1]*tz-r[2]*j)/I;spin[1]+=(r[2]*tx-r[0]*tz)/I;spin[2]+=(r[0]*j-r[1]*tx)/I;
        }
        for(let a=0;a<3;a++){spin[a]*=.982;vel[a]*=a===1?1:.985;}
      }
      pose.push([...pos,...rot]);
    }
    return {c,mine,pose,hits,reach,top,big,size:m,end:big?roll.in(80,82):top?roll.in(77,80):roll.in(78.5,81)};
  });

  // What is light: chips, sparks, stars and slow motes, each with a moment of its own.
  const chips=[],lights=[];
  ROCKS.forEach(([at],i)=>{for(let j=0;j<=i+1;j++)chips.push({at:at+1.5+j*.7,x:A[0]+roll.in(-7,5),y:roll.in(24,33),vx:roll.in(-2.6,2.6),vy:roll.in(2.4,5),r:roll.in(.8,1.7),p:roll()*TAU,w:roll.in(-.7,.7),life:roll.in(16,25)});
    for(let j=0;j<2+i*2;j++)lights.push({at:at+1.5+roll.in(0,3),x:A[0]+roll.in(-9,7),y:roll.in(22,34),vx:roll.in(-1,1),vy:roll.in(.8,2),drag:.08,fall:.012,life:roll.in(9,17),big:roll()<.3,p:roll()*TAU,c:roll()<.5?2:1});});
  for(let i=0;i<15;i++){const a=PI/2+roll.in(-1.15,1.15),s=roll.in(5,11.5);chips.push({at:POP,x:roll.in(-9,9),y:22+roll.in(0,8),vx:cos(a)*s,vy:sin(a)*s,r:roll.in(1,2.5),p:roll()*TAU,w:roll.in(-.8,.8),life:roll.in(17,25),hot:roll()<.35});}
  for(let i=0;i<11;i++){const a=PI/2+roll.in(-1,1),s=roll.in(8,14);lights.push({at:POP+roll.in(0,1.5),x:roll.in(-6,6),y:24,vx:cos(a)*s,vy:sin(a)*s,drag:.13,fall:.28,life:roll.in(7,14),spark:true,p:0,c:1});}
  for(let i=0;i<14;i++){const a=PI/2+roll.in(-1.1,1.1),s=roll.in(4,8.5);lights.push({at:POP+roll.in(0,4),x:roll.in(-6,6),y:25,vx:cos(a)*s,vy:sin(a)*s,drag:.11,fall:.03,life:roll.in(14,27),big:i%3===0,p:roll()*TAU,c:i%2?2:1});}
  for(let i=0;i<17;i++)lights.push({at:POP+3+i*1.05+roll.in(-.6,.6),x:roll.in(-9,9),y:roll.in(18,24),vx:roll.in(-.7,.7),vy:roll.in(2.2,4.4),drag:.05,fall:0,life:roll.in(12,20),big:i%6===2,p:roll()*TAU,c:i%3?1:2});
  for(const l of lights)l.life=min(l.life,T-1.5-l.at);
  const rays=Array.from({length:7},(_,i)=>({a:PI/2+(i-3)*.21+roll.in(-.07,.07),w:roll.in(.05,.1),l:(i%2?50:74)*roll.in(.85,1.08)*(1-.07*abs(i-3)),p:roll()*TAU}));
  return {px,py,pz,nx,ny,nz,part,seam,opens,gap,from,spot,fray,parts,chips,lights,rays,capN,u,v};
});

const Z=new Float32Array(W*H),KIND=new Uint8Array(W*H),CELL=new Int32Array(W*H),TONE=new Float32Array(W*H),HEAT=new Float32Array(W*H);
export function render(n,seed=31){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},inks=out.color;
  if(n<0||n>=T)return out;
  const P=plan(seed),t=n,q=t-POP,open=q>0,a=lean(t),stage=t<10.5?0:t<27?1:t<43.4?2:3;
  const inner=open?1.6*exp(-q/30*2.6):(stage/3)*(.82+.18*sin(t*.55+P.u))*(stage===3?1+.35*smooth(52,POP,t):1);

  // 1. Shade on the floor, under the egg and under all that comes down.
  const shade=(x,z,rx,k)=>{const y=OY+z*S,ry=rx*S*.72;for(let j=floor(-ry);j<=ry;j++)for(let i=floor(-rx);i<=rx;i++){const d=((i+.5)/rx)**2+((j+.5)/max(1,ry))**2;if(d<1)dot(out,OX+x+i,y+j,C[0],k*(d<.45?1:.55));}};
  if(t<FALL+3)shade(a*16+1.5,1,15,.5*(1-smooth(FALL-2,FALL+3,t)));
  for(const p of P.parts){if(!p.top||!open||t>p.end+7)continue;const [x,y,z]=p.pose[n];shade(x+1,z,p.reach*.85,.44*clamp(1-y/34)*(1-smooth(p.end,p.end+7,t)));}

  // 2. The shell. Every place of it goes where its part has gone; the nearest that falls on a cell is seen.
  Z.fill(-1e6);KIND.fill(0);HEAT.fill(0);
  const ca=cos(a),sa=sin(a),lx=a*13,swell=.75*smooth(43.5,49,t)*(1+1.1*smooth(55,POP,t));
  const stamp=(X,Y,D,kind,cell,tone,heat)=>{const x=floor(OX+X),y=floor(OY-Y*K+D*S);if(x<1||y<1||x>=W-1||y>=H-1)return;const at=y*W+x,z=D*K+Y*S;if(z>Z[at]){Z[at]=z;KIND[at]=kind;CELL[at]=cell;TONE[at]=tone;HEAT[at]=heat;}};
  P.parts.forEach((p,k)=>{
    const loose=p.top?open:t>FALL,[X0,Y0,Z0,...R]=p.pose[n],wear=smooth(p.end,min(T-1.5,p.end+11),t)*1.12-.06;
    if(wear>=1)return;
    // Before it goes, a part of the cap is only lifted a hair; the rock of the whole egg carries it.
    const l=hypot(p.c[0],p.c[2])||1,bx=p.top?p.c[0]/l*swell*.6:0,bz=p.top?p.c[2]/l*swell*.6:0,by=p.top?swell*.7:0,free=loose?(p.top?q:t-FALL):0;
    for(const i of p.mine){
      if(wear>0&&P.fray[i]<wear)continue;
      let x,y,z,u,v,w;
      if(loose){
        const e=P.px[i]-p.c[0],f=P.py[i]-p.c[1],g=P.pz[i]-p.c[2];
        x=X0+R[0]*e+R[1]*f+R[2]*g;y=Y0+R[3]*e+R[4]*f+R[5]*g;z=Z0+R[6]*e+R[7]*f+R[8]*g;
        u=R[0]*P.nx[i]+R[1]*P.ny[i]+R[2]*P.nz[i];v=R[3]*P.nx[i]+R[4]*P.ny[i]+R[5]*P.nz[i];w=R[6]*P.nx[i]+R[7]*P.ny[i]+R[8]*P.nz[i];
      }else{
        const e=P.px[i]+bx,f=P.py[i]+by-13;x=lx+e*ca+f*sa;y=13+f*ca-e*sa;z=P.pz[i]+bz;
        u=P.nx[i]*ca+P.ny[i]*sa;v=P.ny[i]*ca-P.nx[i]*sa;w=P.nz[i];
      }
      const burn=wear>0&&P.fray[i]<wear+.075?2:0,lost=P.seam[i]&&(loose||open&&!p.top&&P.opens[i]<61);
      if(w*K+v*S>0){
        const lit=u*LX+v*LY+w*LZ,bounce=u>.35&&v<.55?.1*(u-.35):0;
        stamp(x,y,z,1,i,.4+.6*lit+bounce+(P.fray[i]-.5)*.08,burn);
      }else{
        // The lining takes its light from inside the cup, and from the sky once it lies open.
        const dx=lx-x,dy=20-y,dz=-z,d=hypot(dx,dy,dz)||1,face=max(0,-(u*dx+v*dy+w*dz)/d),lamp=open?min(1.5,inner)*face*max(0,1-d/62):0;
        stamp(x-u*1.1,y-v*1.1,z-w*1.1,2,i,.36+.42*max(0,-(u*LX+v*LY+w*LZ))+(P.fray[i]-.5)*.12,lamp*1.15+(p.top||!open?0:inner*.42)+(open?0:1));
      }
      // Where it has broken one sees how thick it is.
      if(lost)for(let j=.4;j<1.5;j+=.5)stamp(x-u*j,y-v*j,z-w*j+.15,3,i,.7+.3*(u*LX+v*LY+w*LZ),max(0,1-free/9)*(p.top?1:.9)+(p.top?0:inner*.45)+burn);
    }
  });
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const i=y*W+x;if(KIND[i])continue;for(const [d,e] of [[1,-1],[W,-W]])if(KIND[i+d]&&KIND[i+e]&&KIND[i+d]<4){KIND[i]=4;CELL[i]=CELL[i+d];TONE[i]=TONE[i+d];HEAT[i]=HEAT[i+d];Z[i]=KIND[i+d];break;}}
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=y*W+x,kind=KIND[i]===4?Z[i]:KIND[i];
    if(!kind){
      if(KIND[i-W]||KIND[i+1]||KIND[i-1]||KIND[i+W])over(inks,i,C[0],KIND[i-W]?.9:.62);
      continue;
    }
    const c=CELL[i],h=HEAT[i],g=grain(c%NF*2.1+P.v,(c/NF|0)*2.6+P.u),pick=(set,v)=>set[clamp(floor(v*set.length),0,set.length-1)];
    if(h>=2){inks[i]=G[g>.5?1:g>.25?2:0];continue;}
    if(kind===3){inks[i]=h>.22?pick(FIRE,.3+h*.62):pick(SHELL,TONE[i]+.12);continue;}
    if(kind===2){inks[i]=h>.16?pick(FIRE,h*.74+(g-.5)*.2):pick(LINING,TONE[i]+h);if(h>.05&&h<=.16)over(inks,i,G[0],.2);continue;}
    let v=TONE[i];const part=P.part[c],shut=!open||part>=P.capN&&t<FALL;
    if(shut&&P.seam[c]&&t>=P.opens[c]){
      // An open crack: white as it runs, then deep gold that moves slowly along it.
      const age=t-P.opens[c],f=grain(c%NF*3+t*2.4,(c/NF|0)*4-t*1.7),e=open?inner:.45+.2*stage;
      inks[i]=age<2.2?G[2]:e<.25?SHELL[1]:f>.7-.16*e?FIRE[f>.9?6:4]:FIRE[f>.42-.2*e?2:f>.2?1:0];continue;
    }
    const s=P.from[c],near=shut&&t>=P.opens[s]?max(0,1-P.gap[c]/3.8):0;
    // The lip above a crack catches light, the one below it lies in its shade.
    const above=c+NF<N&&P.seam[c+NF]===1&&t>=P.opens[c+NF],below=c>=NF&&P.seam[c-NF]===1&&t>=P.opens[c-NF];
    if(shut&&above)v-=.3;else if(shut&&below)v+=.12;
    v+=(g>.86?-.05:0);
    inks[i]=P.spot[c]?SPOT[clamp(floor(v*3.4+(P.spot[c]>1?-.2:.35)),0,3)]:pick(SHELL,v);
    // Light comes through the shell about the cracks, and a little everywhere.
    const warm=above?0:near*min(1.2,inner+.15)*(stage>1?1:.7);
    if(warm>.66)over(inks,i,G[1],.42);else if(warm>.42)over(inks,i,G[1],.24);else if(warm>.18)over(inks,i,G[0],.12);
    if(!open&&stage)over(inks,i,G[0],.035*stage*min(1,inner*1.4));
    if(open&&q<5&&part<P.capN)over(inks,i,G[1],.16*(1-q/5));
  }

  // 3. The burst: a well of light in the cup, and shafts that stand in the dust above it.
  const oy=OY-21*K;
  if(open&&t<FALL+4){
    const k=clamp(q/21),fan=1-k,rise=1-exp(-q*.55);
    if(q<13)for(let y=max(4,floor(oy-78));y<oy;y++)for(let x=OX-74;x<=OX+74;x++){
      const dx=x+.5-OX-lx,dy=oy+7-y,r=hypot(dx,dy),b=atan2(dy,dx);let v=0;
      for(const s of P.rays){const l=s.l*rise*(1-.35*k);if(r>l)continue;const d=(b-s.a-.03*sin(t*.4+s.p))/(s.w*(1+1.2*k));if(abs(d)<2.2)v+=exp(-d*d)*(1-r/l)**1.7*1.25;}
      v*=(1-q/13)*min(1,r/12)*(.3+1*grain(b*60+P.u,r*2.2-t*7));if(v<.05)continue;
      const e=ceil(v*10)/10*.9,at=y*W+x,o=out.light[at];
      out.light[at]=min(255,(o&255)+255*e)|min(255,(o>>>8&255)+205*e)<<8|min(255,(o>>>16&255)+96*e)<<16;
    }
    const g=min(1.15,inner);
    glow(out,OX+lx,oy-5,27,GOLD,.5*g,.72);glow(out,OX+lx,oy-16,58,AMBER,.34*g*(.4+.6*fan));if(q<3.5)glow(out,OX,oy-14,40,PALE,.26*(1-q/3.5));
  }else if(!open&&stage){
    glow(out,OX+3,OY-28,19+4*stage,GOLD,.1*inner);
    for(const [at] of ROCKS){const e=t-at-1.5;if(e>=0&&e<6)glow(out,OX+3,OY-30,20,GOLD,.34*(1-e/6));}
  }
  if(inner>.05)glow(out,OX,OY-3,46,AMBER,.17*min(1.2,inner),.44);

  // 4. A breath of dust where something heavy sets down.
  const puff=(x,z,e,k,u)=>{if(e<0||e>=7)return;for(const s of [-1,1])for(let j=0;j<9;j++){const r=2+e*1.5*k*(.5+grain(u+j*31,s*40+90)),y=grain(u+j*17,s*50+20)*(1.5+e*.55)*k;if(grain(u+j*23,e*9+s*30)<e/7)continue;dot(out,OX+x+s*r,OY+z*S-y,SHELL[j%3?5:7],.6-.06*e);}};
  ROCKS.forEach(([at],i)=>{puff(a>0?9:-9,2,t-at-2,.7+.2*i,i*40);});
  puff(0,3,t-60,1.5,130);
  P.parts.forEach((p,k)=>p.hits.slice(0,2).forEach((h,j)=>{if(p.size>240)puff(h.x,h.z,t-h.n,(h.big?1.05:.6)*(j?.6:1),k*37+j*11);}));

  // 5. Chips: they tumble, so that they flash and go thin.
  for(const c of P.chips){
    const e=t-c.at;if(e<0||e>c.life)continue;
    const fly=(c.vy+sqrt(c.vy*c.vy+2*PULL*c.y))/PULL,down=e>=fly,f=e-fly,x=c.x+c.vx*min(e,fly)+(down?c.vx*.35*min(f,4)*(1-min(f,4)/9):0),y=down?max(0,f<4?1.7*f-.44*f*f:0):c.y+c.vy*e-.5*PULL*e*e,w=down&&f>4?c.p:c.p+c.w*e,face=abs(cos(w*1.3)),r=c.r*(e>c.life-4?.6:1);
    const lit=C[face>.72?5:face>.35?4:3];
    dot(out,OX+x,OY-1-y,c.hot&&e<9?G[2]:lit);
    if(r>1)dot(out,OX+x+cos(w)*1.3,OY-1-y+(down&&f>4?0:sin(w)*1.3),c.hot&&e<9?G[1]:C[face>.5?4:3]);
    if(r>1.7){dot(out,OX+x-sin(w)*1.2*face,OY-1-y-(down&&f>4?1:cos(w)*1.2*face),lit);dot(out,OX+x+cos(w)*2.1,OY-1-y+(down&&f>4?0:sin(w)*2.1),C[3]);}
  }
  // 6. Sparks go first, stars slow down and hang, motes well up out of the cup long after.
  for(const s of P.lights){
    const e=t-s.at,k=e/s.life;if(e<0||k>=1)continue;
    const far=(1-exp(-s.drag*e))/s.drag,x=OX+s.x+s.vx*far+(s.spark?0:1.6*sin(e*.3+s.p)),y=OY-s.y-s.vy*far+.5*s.fall*e*e;if(y>OY+3)continue;
    if(s.spark){const m=2.6*(1-k),v=exp(-s.drag*e),l=hypot(s.vx,s.vy);for(let j=0;j<m+1;j++)dot(out,x-s.vx/l*j*v*1.6,y+(s.vy*v-s.fall*e)/l*j*1.6,G[j?1:2],1-j*.2);glow(out,x,y,6,GOLD,.3*(1-k));continue;}
    const tw=.5+.5*sin(e*.62+s.p),bright=(1-k)*(.55+.45*tw);if(k>.72&&tw<.4)continue;
    dot(out,x,y,k>.75?G[0]:G[bright>.5?2:1]);
    if(s.big&&bright>.34){const r=bright>.62?2:1;for(let j=1;j<=r;j++)for(const [i,l] of [[1,0],[-1,0],[0,1],[0,-1]])dot(out,x+i*j,y+l*j,G[j>1?0:1],j>1?.75:1);}
    glow(out,x+.5,y+.5,s.big?10:6,GOLD,.36*bright);
  }
  return out;
}
