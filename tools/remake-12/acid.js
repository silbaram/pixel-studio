// A second drawing of nature/acid-splash, twice as fine, from its own code: nothing is scaled up from the old frames.
// The fall, the blow at frame 9, the width of the pit, the poison green and the pale steam are the original's; its white
// ball, its ruled ground line and its even bowl are not. A heavy gob is thrown up as a sheet: every shred of it leaves the
// ground with a speed of its own and flies as a stone would, so the crown rises, thins, tears, and falls as drops. What it
// leaves is a pit with an uneven floor, seen a little from above. The acid in it is a level: as it boils away the level
// sinks, the floor comes out in ridges, and one pool becomes a few small ones. Steam is wound up by eddies as it climbs.
// 84 frames, played once.
import {clamp,dice,glow,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=368,H=232,OX=184,OY=200,T=84,HIT=9,DRY=66,TAU=Math.PI*2,{sin,cos,floor,ceil,min,max,abs,sqrt,hypot,atan2,exp,PI}=Math;
// The ground lies at a slant: S of its depth and K of its height are seen. G is the pull of the earth in cells a frame.
const S=.27,K=.963,G=1.75,WIDE=61,FX=76,FZ=72,GW=FX*2+1,GH=FZ*2+1,GN=GW*GH;
const C=ramp('#0e140a #1c3010 #2c5214 #457e18 #6aae1c #a0dc2a #dcff6a #f8ffd0'),SOUR=ramp('#1c3010 #2c5214 #3a6a16 #457e18 #57961a #6aae1c #86c622 #a0dc2a #c4ef4a #dcff6a #f8ffd0');
const WALL=ramp('#0a0c08 #12160c #1b210f #262d14 #333a1a #44521e #5f8420 #8cc428'),BURNT=ramp('#1d1a10 #2a2416 #3a301c'),STEAM=ramp('#8fa08a #b4c2ac #d6e0cf #eef4e6'),ACID=[160,220,42],SICK=[106,174,28];

const plan=keep(seed=>{
  const roll=dice(seed,733),u=roll()*256,v=roll()*256,out=new Float32Array(GN),bed=new Float32Array(GN);
  // The pit, once and for all: how far out each place lies, 1 at the rim, and how readily the ground there gives way.
  for(let j=0,i=0;j<GH;j++)for(let k=0;k<GW;k++,i++){
    const X=k-FX,Z=j-FZ,a=atan2(Z,X),r=hypot(X,Z*1.06),edge=1+.2*(grain(u+cos(a)*30,v+sin(a)*30)-.5)+.17*(grain(v+cos(a)*88,u+sin(a)*88)-.5);
    out[i]=r/(WIDE*edge);bed[i]=.42+.72*grain(X*1.25+v,Z*1.35+u)+.28*(grain(X*3.4+u,Z*3.8+v)-.5);
  }
  const drops=[],fling=(at,X,Y,Z,vx,vy,vz,r)=>{
    // When it comes down, and where: outside the pit it eats a spot of its own.
    const t=(vy+sqrt(max(0,vy*vy+2*G*Y)))/G,x=X+vx*t,z=Z+vz*t;drops.push({at,X,Y,Z,vx,vy,vz,r,land:at+t,x,z,spot:r*roll.in(1.1,1.7)+1,u:roll()*256});
  };
  // Fingers of the crown. Each lets a bead go at its tip.
  const fingers=Array.from({length:12},(_,i)=>({a:(i+roll.in(-.3,.3))/12*TAU,h:roll.in(.4,1),w:roll.in(.035,.065),cut:roll.in(5.5,9)}));
  const lift=a=>{let h=0;for(const f of fingers){const d=((a-f.a+PI)%TAU+TAU)%TAU-PI;h=max(h,f.h*exp(-((d/f.w)**2)));}return h;};
  for(const f of fingers){const out=3.5+.9*f.h,vy=6.9+4.6*f.h;fling(HIT,cos(f.a)*9,1,sin(f.a)*9,cos(f.a)*out,vy,sin(f.a)*out,roll.in(1.7,3.1));drops.at(-1).show=f.cut;if(roll()<.7){fling(HIT,cos(f.a)*8,1,sin(f.a)*8,cos(f.a+.05)*out*.86,vy*.9,sin(f.a+.05)*out*.86,roll.in(1,1.7));drops.at(-1).show=f.cut+1.5;}}
  // Spatter that leaves at once, low and far or high and near.
  for(let i=0;i<24;i++){const a=roll()*TAU,s=roll.in(-1.25,1.25),p=roll.in(5,14.5);fling(HIT+roll.in(0,1.2),0,2,0,sin(s)*p,cos(s)*p,sin(a)*2.6,roll()<.3?roll.in(1.8,2.8):roll.in(.7,1.5));}
  // The boil: blisters that swell and burst, and what they spit.
  const boils=[];
  for(let at=15;at<DRY-4;at+=roll.in(.5,1.7)){
    const a=roll()*TAU,d=sqrt(roll())*.82,life=roll.in(6,13),r=roll()<.34?roll.in(5,8.5):roll.in(2,4.4),X=cos(a)*d*WIDE,Z=sin(a)*d*WIDE;
    boils.push({at,life,r,X,Z});
    if(roll()<.62)for(let j=0;j<1+floor(roll()*2.4);j++)fling(at+life,X,1,Z,roll.in(-2.4,2.4),roll.in(4.2,8.6),roll.in(-1.4,1.4),roll.in(.7,r>4?1.9:1.3));
  }
  const plume=(at,X,Z,big)=>({at,X,Z,life:min(roll.in(22,34)*(big?1.2:1),T-1-at),v:roll.in(1.5,2.2),long:roll.in(24,36)*(big?1.4:1),w:roll.in(1.5,2.3)*(big?1.45:1),amp:roll.in(3,6),k:roll.in(.08,.13),p:roll()*TAU,drift:roll.in(-.22,.22),u:roll()*256,v2:roll()*256,turn:(roll()<.5?-1:1)*roll.in(3,5.4),r:roll.in(8,12)*(big?1.4:1)});
  const steam=[];
  for(let at=13;at<T-14;at+=roll.in(1,2.5)){const a=roll()*TAU,d=sqrt(roll())*.8;steam.push(plume(at,cos(a)*d*WIDE,sin(a)*d*WIDE,roll()<.4));}
  for(const d of drops)if(abs(d.x)>WIDE+3&&d.r>1.2)steam.push(plume(d.land+2,d.x,d.z,false));
  return {u,v,out,bed,drops,fingers,lift,boils,steam,rag:roll()*256};
});

// A heavy bead: dark skin, clear green body, light gathered low on the side away from the lamp.
function bead(f,x,y,vx,vy,r){
  const v=hypot(vx,vy),c=v?vx/v:0,s=v?vy/v:1,long=1+min(.75,v*.05);
  if(r<1.05){dot(f,x,y,C[6]);dot(f,x-c*1.2,y-s*1.2,C[5]);if(v>5)dot(f,x-c*2.4,y-s*2.4,C[4],.9);return;}
  const L=ceil(r*long+1.5);
  for(let j=-L;j<=L;j++)for(let i=-L;i<=L;i++){
    const X=floor(x)+i+.5-x,Y=floor(y)+j+.5-y,p=(X*c+Y*s)/(r*long),q=(Y*c-X*s)/(r*(p<0?1+p*.34*min(1,v/9):1)),d=p*p+q*q;
    if(d>1)continue;
    const lit=(-X*.62-Y*.74)/r;
    dot(f,x+i,y+j,C[lit>.34&&d<.55?7:d>.62?(lit>.35?6:lit>-.2?4:3):lit<-.34?6:lit>.1?5:4]);
  }
}

const SURF=new Float32Array(GN),FLOOR=new Float32Array(GN),BLIS=new Float32Array(GN),SOUP=new Float32Array(W*H),SIDE=new Float32Array(W*H),Zs=new Float32Array(W*H),INK=new Uint8Array(W*H);
const sx=X=>OX+X,sy=(Y,Z)=>OY+Z*S-Y*K;
export function render(n,seed=6){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=T)return out;
  const P=plan(seed),e=n-HIT,since=e/30,gone=smooth(DRY,T-2,n),heat=smooth(HIT,HIT+8,n)*(1-smooth(DRY-10,DRY+7,n)),inks=out.color;

  // 1. The pit. First as heights: floor, level, blisters.
  if(e>0){
    const grow=1-(1-clamp(since/.4))**3,eat=1-(1-clamp(since/1.1))**3,size=max(.16,grow),dry=smooth(21,DRY,n),level=3.4-17.4*dry*dry,wild=(.9+.9*smooth(12,24,n))*(1-.4*dry);
    BLIS.fill(0);
    for(let i=0;i<GN;i++){
      const d=P.out[i]/size;FLOOR[i]=99;SURF[i]=-99;if(d>=1)continue;
      const bowl=(1-d**3.2)**.8,X=i%GW-FX,Z=floor(i/GW)-FZ;
      FLOOR[i]=-13.5*eat*bowl*P.bed[i]-.8*bowl;
      const lv=level>0?level*sqrt(1-d*d):level;
      SURF[i]=lv+wild*1.5*(grain(X*1.25+P.u+n*1.5,Z*1.1+P.v-n*1.9)+grain(X*1.25+P.v-n*1.8,Z*1.1+P.u+n*1.3)-1);
    }
    for(const b of P.boils){
      const k=(n-b.at)/b.life;if(k<0||k>=1)continue;
      const r=b.r*smooth(-.1,.75,k),X0=b.X*size,Z0=b.Z*size,at=(floor(Z0)+FZ)*GW+floor(X0)+FX;if(SURF[at]<FLOOR[at]+.6)continue;
      const base=SURF[at];
      for(let Z=ceil(Z0-r);Z<=Z0+r;Z++)for(let X=ceil(X0-r);X<=X0+r;X++){const q=r*r-(X-X0)**2-(Z-Z0)**2,i=(Z+FZ)*GW+X+FX;if(q>0&&FLOOR[i]<99&&base+sqrt(q)>SURF[i]){SURF[i]=base+sqrt(q)*.92;BLIS[i]=k>.86?3:2;SIDE[i]=(X-X0)/r;Zs[i]=base;SOUP[i]=r;}}
    }
    // Then column by column from the near lip away, each step hidden by what stands before it.
    for(let X=-FX+2;X<=FX-2;X++){
      let low=floor(sy(0,FZ-2))+1;const x=OX+X;
      for(let Z=FZ-2;Z>=-FZ+2;Z--){
        const i=(Z+FZ)*GW+X+FX,d=P.out[i]/size,inside=d<1,wet=inside&&SURF[i]>FLOOR[i],h=inside?max(FLOOR[i],SURF[i]):0,top=floor(sy(h,Z));
        if(top>=low)continue;
        const worn=gone>0&&grain(X*2.1+P.rag,Z*2.6+P.u)*.62+.38*(1-min(1,d))<gone*1.04;
        for(let y=low-1;y>=top;y--){
          if(worn||y<0||y>=H)continue;
          const at=y*W+x,g=grain(X*3+P.v,Z*3.6+P.rag);
          if(!inside){
            // Round it the ground is singed, in rags.
            const q=(d-1)/.2;if(q<.12&&heat>.15&&g>.42)over(inks,at,C[heat>.7?(g>.74?6:4):3]);else if(q<1&&g>.2+q*.72)over(inks,at,BURNT[g>.8?1:0],q<.4?.92:.7);
            continue;
          }
          const hh=(OY+Z*S-y-.5)/K;
          if(!wet){
            // Bare wall and floor: rough, turned to the light on the right side, wet and lit where the acid still gnaws.
            const face=(FLOOR[i+1]>90||FLOOR[i-1]>90?0:(FLOOR[i+1]-FLOOR[i-1])*.16),over_=max(0,hh-max(SURF[i],-16)),gnaw=heat*exp(-over_/2.4),v=.2+clamp(face,-.18,.24)+(g-.5)*.3+gnaw*.62+(grain(X*2.6+P.u,hh*1.2+P.v)>.8?.1:0);
            over(inks,at,d>.965&&hh>-1.3?(heat>.12&&g>.3?C[g>.78?6:g>.52?5:3]:BURNT[g>.5?2:1]):over_<1&&heat>.3&&g>.3?C[g>.66?6:5]:WALL[clamp(floor(v*8),0,7)]);
            continue;
          }
          const deep=SURF[i]-FLOOR[i];
          if(BLIS[i]){
            const r=SOUP[i],p=SIDE[i],q=(hh-Zs[i])/r,l=-p*.6+q*.75,rim=p*p+q*q>.72;
            over(inks,at,r<2.4?C[l>.5?7:l>0?6:3]:BLIS[i]===3&&q>.6?C[7]:hypot(p+.36,q-.52)<.24?C[7]:rim?C[l>.1?6:l>-.3?5:3]:C[l>.42?5:l>-.12?4:3]);
            continue;
          }
          const at_=q=>SURF[q]>-90?SURF[q]:SURF[i],l=(at_(i+2)-at_(i-2))*.42+(at_(i-GW*2)-at_(i+GW*2))*.26;
          const froth=deep<1.5||d>.955,v=.56+l*.62-min(.26,deep*.024)+(hh<SURF[i]-1.2?-.16:0);
          over(inks,at,froth&&g>.42?C[g>.6&&grain(X*8.5+P.u,Z*6+n*4)>.74?7:g>.58&&grain(X*4+P.rag,Z*4-n*3)>.4?6:5]:SOUR[l>.42&&g>.38?(l>.58&&g>.74?10:9):clamp(floor(v*11),2,8)]);
        }
        low=top;
      }
    }
  }

  // 2. Spots eaten by what fell outside.
  for(const d of P.drops){
    const a=n-d.land;if(a<0||a>46||n<HIT||abs(d.x)<WIDE*(1-(1-clamp(since/.4))**3)+2)continue;
    const r=d.spot*smooth(-2,5,a),wear=max(smooth(24,46,a),gone);
    for(let j=floor(-r*S*1.6);j<=ceil(r*S*1.6);j++)for(let i=floor(-r);i<=ceil(r);i++){
      const q=hypot(i/r,j/(r*S*1.6+.2)),g=grain(i*9+d.u,j*13+d.u);if(q+(g-.5)*.4>1||g<wear)continue;
      dot(out,OX+d.x+i,sy(0,d.z)+j,q>.55?(a<5?C[g>.5?7:6]:a<13?C[g>.5?5:4]:a<24?C[3]:BURNT[1]):a<4?C[5]:WALL[a<20&&g>.6?5:1]);
    }
    if(a<6)for(let q=0;q<5;q++){const w=(q-2+(grain(d.u+q*41,7)-.5)*1.4)*.75,h=(2.6-abs(q-2)*.45)*(.7+.6*grain(d.u,q*53)),X=OX+d.x+w*(a+1),Y=sy(0,d.z)-1-(h*(a+1)-.42*(a+1)**2);if(Y<sy(0,d.z)&&q<1.5+d.r*2){dot(out,X,Y,C[a<2?7:6]);if(a<3)dot(out,X-w*.7,Y+1,C[5]);}}
    if(a<16)glow(out,OX+d.x,sy(0,d.z)-1,9,ACID,.24*(1-a/16)*min(1,d.r/2));
  }

  // 3. Steam, wound up. For every plume the cells about it are traced back through its two eddies to a plain rising strip.
  SOUP.fill(0);SIDE.fill(0);
  for(const p of P.steam){
    const age=n-p.at,k=age/p.life;if(k<=0||k>=1)continue;
    const head=p.v*age*(1.12-.12*k)+3,tail=max(0,head-p.long*smooth(0,.3,k)),x0=OX+p.X+p.drift*age,y0=sy(age<6?-3:0,p.Z),span=max(1,head-tail),thin=smooth(.42,1,k);
    const way=h=>p.amp*sin(h*p.k-age*.09+p.p)*(.25+h/40),eddy=[[.86,1],[.42,-1]].map(([f,d])=>{const h=tail+span*f,w=d*p.turn*smooth(.05,.75,k);return [x0+way(h)+d*sin(p.p)*p.w*.7,y0-h,p.r*(.7+.6*k)*(d>0?1:.8),w];});
    const wide=p.w*2.2+p.amp*1.4+p.r;
    for(let y=max(2,floor(y0-head-p.r));y<=min(H-2,y0-tail+4);y++)for(let x=max(2,floor(x0-wide));x<=min(W-3,x0+wide);x++){
      let X=x+.5,Y=y+.5;
      for(const [ex,ey,r,w] of eddy){const dx=X-ex,dy=Y-ey,d=hypot(dx,dy);if(d>=r)continue;const f=1-d/r,a=w*f*f,c=cos(a),s=sin(a);X=ex+dx*c-dy*s;Y=ey+dx*s+dy*c;}
      const h=y0-Y,u=(h-tail)/span;if(u<-.06||u>1.05)continue;
      const w=p.w*(.45+1.15*u)*(.75+.7*k),q=(X-x0-way(h))/w,m=1-q*q*.9-(1-smooth(-.06,.4,u))*.9-smooth(.8,1.05,u)*.7+(grain(X*2.6+h*.8+p.u,h*2.1-age*2.4+p.v2)-.5)*1.25-thin*1.35;
      const i=y*W+x;if(m>SOUP[i]){SOUP[i]=m;SIDE[i]=clamp(-q*.5+.5)*.7+.3*u;}
    }
  }
  for(let i=W;i<W*H-W;i++){
    const m=SOUP[i];if(m<=.12)continue;
    const l=SIDE[i]+(SOUP[i+W+1]-SOUP[i-W-1])*.5,near=(OY-floor(i/W))/40;
    over(inks,i,STEAM[l>.72?3:l>.46?2:l>.24||near>.9?1:0],m>.82?.52:m>.45?.35:.17);
  }

  // 4. The crown. e frames after the blow a shred that left at t has flown e-t frames; the last leave at five and a half.
  if(e>=0&&e<17){
    const now=e+.55,last=5.5,NA=460;Zs.fill(-1e6);INK.fill(0);
    const put=(x,y,z,r,c,shine)=>{for(let j=floor(y-r);j<=y+r;j++)for(let i=floor(x-r);i<=x+r;i++){if(i<1||j<1||i>=W-1||j>=H-1||(i+.5-x)**2+(j+.5-y)**2>r*r+.3)continue;const at=j*W+i;if(z>Zs[at]){Zs[at]=z;INK[at]=c+1+(shine&&x+y-i-j-1>r*.5&&c<7?1:0);}}};
    for(let q=0;q<NA;q++){
      const a=q/NA*TAU,ca=cos(a),sa=sin(a),f=P.lift(a),slope=-(P.lift(a+.02)-P.lift(a-.02))*sa,vy=6.7+4.6*f+1.6*(grain(ca*50+P.u,sa*50+P.v)-.5),lean=3.5+.9*f;
      for(let t=0;t<=min(now,last);t+=.09){
        const s=now-t,k=t/last,r0=8+13*k**.7,v=vy*(1-.72*k**1.2),Y=1+v*s-.5*G*s*s;if(Y<0)continue;
        // It tears: first between the fingers and near the rim, at last everywhere.
        const g=grain(ca*70+sa*24+P.v+k*20,sa*70-ca*20+k*62+P.u),rip=smooth(3.2,12.5,now)*(1.25-.78*f)+.12*(1-k)*smooth(2,5,now);if(g<rip)continue;
        const R=r0+lean*(1-.35*k)*s,X=ca*R,Z=sa*R,edge=t<.14||f<.45&&g<rip+.03,streak=grain(a*68+P.u,k*26+P.v-now*2),front=sa>-.05;
        const lit=.4-ca*.24+(front?.06:-.3)+(streak-.5)*(f>.45?.2:.5)+clamp(slope*1.1,-.3,.3)-.3*k*(front?1:.4);
        put(sx(X),sy(Y,Z),Z*K+Y*S,t<.14?.9+1.5*f*f:.5+.2*f,edge?(front?6:5)-(lit<.2?1:0):lit>.7?6:lit>.44?5:lit>.2?4:lit>0?3:2,t<.14);
      }
    }
    for(let i=0;i<W*H;i++)if(INK[i])inks[i]=C[INK[i]-1];
    // What is left of the gob sinks into the middle of it.
    if(e<4){
      const rx=9+e*3.2,ry=8.5*(1-e/4.4);
      for(let y=-ceil(ry);y<=3;y++)for(let x=-ceil(rx);x<=rx;x++){const p=(x+.5)/rx,q=(y+.5)/(y<0?ry:3.4),d=p*p+q*q,g=grain(x*5+P.u,y*7+P.v+e*20);if(d+(g-.5)*.45>1)continue;const l=-p*.5-q*.6;dot(out,OX+x,OY+y-1,C[l>.42||e<1&&d<.12?7:l>.12?6:l>-.25?5:4]);}
    }
    // Spray, too fast to be seen as drops.
    if(e<5)for(let q=0;q<15;q++){const a=-PI/2+((q+grain(q*37+P.u,9))/16-.5)*2.7,v=9+7*grain(q*53+P.v,40),l=v*(e+.6)*(1-.05*e),m=5-e;for(let j=0;j<m;j++)dot(out,OX+cos(a)*(l-j),OY-4+sin(a)*(l-j)*.86+.5*e*e*.7,C[j?5:7],j>2?.7:1);}
  }

  // 5. Drops, and the gob on its way down.
  for(const d of P.drops){
    const a=n-d.at;if(a<0||n>=d.land||d.show&&e<d.show)continue;
    const Y=d.Y+d.vy*a-.5*G*a*a,vy=d.vy-G*a;bead(out,sx(d.X+d.vx*a),sy(Y,d.Z+d.vz*a),d.vx,-vy*K+d.vz*S,d.r);
    if(d.r>1.6)glow(out,sx(d.X+d.vx*a),sy(Y,d.Z+d.vz*a),8,ACID,.2);
  }
  if(n<HIT){
    const t=n/30,cy=OY+2*(-62+60*t+475*t*t),st=smooth(0,8,n),rx=6.7-.9*st,ry=7.4+1.8*st,tail=8+15*st;
    for(let y=floor(-ry-tail);y<=ry+1;y++)for(let x=-10;x<=10;x++){
      // A full belly, a neck that is drawn out thin, and in the neck a bead about to part.
      const Y=y+.5,u=(-Y-ry*.5)/tail,X=x+.5-sin(Y*.16+n*.8)*1.5*clamp(u),belly=abs(Y)<ry?rx*sqrt(1-(Y/ry)**2)+.4*sin(Y*.7+n*1.3):0,neck=u>0&&u<1?rx*.86*exp(-u*4.6)+.75*(1-u)+1.5*st*exp(-(((u-.62)/.11)**2)):0,half=max(belly,neck);
      const g=grain(X*4+P.u,Y*2.4+P.v+n*13);if(abs(X)>half||half<.4)continue;
      const p=X/max(1,half),lit=-p*.62-clamp(Y/ry,-1,1)*.5,rim=belly>0?hypot(X/rx,Y/ry)>.8:abs(p)>.7;
      dot(out,OX+x,cy+y,C[hypot((X+rx*.36)/1.9,(Y+ry*.3)/3)<1||Y<-ry&&p<-.1&&g>.5?7:rim?(lit>.4?6:lit>-.3?4:3):lit<-.42?6:lit>.12||g>.66?5:4]);
    }
    for(let q=0;q<4;q++){const y=cy-ry-tail-3-q*(4+st*4)+2*sin(q*5+P.u);dot(out,OX+1.6*sin(q*2.3+n*.5),y,C[q%2?5:6]);if(q<2)dot(out,OX+1.6*sin(q*2.3+n*.5),y+1,C[4]);}
    glow(out,OX,cy,21,ACID,.34);
  }

  // 6. Light: a short breath at the blow, then what the acid gives off, unsteady.
  if(e>=0){
    glow(out,OX,OY-9,40,ACID,.3*exp(-e*.34));glow(out,OX,OY-12,94,ACID,.34*exp(-e*.34),.44);if(e<2)glow(out,OX,OY-5,30,[248,255,208],.34-.17*e);
    glow(out,OX,OY-10,min(108,40+e*9),SICK,heat*(.25+.03*sin(n*.9)+.02*sin(n*2.3)),.27);glow(out,OX,OY-14,80,SICK,.23*heat,.54);
  }
  return out;
}
