// A second drawing of pickups/chest-open, twice as fine, from its own code: nothing is scaled up from the old frames.
// Four knocks that grow, the lid thrown open at 24 frames with its overshoot, the rays, twelve coins and four stones,
// their long rest on the ground, the collecting from the outside in at 76 and the chest going up in gold dust from
// the lid down at 99 are the original's, as are its colours and size. The chest is a thing in space now, turned a
// little to the left: planks with grain, iron straps with rivets that run on over the lid, a lock plate and the hasp
// that rides on the lid, boards that have a thickness, a hinge at the back. The loot has weight. Coins tumble, ring
// down on their rim ever faster and flatter, and some roll away on edge first; stones are cut solids that thud and
// settle on a facet. What is collected goes back over the chest in sparks. The light stays behind and between things:
// where there is wood, iron or a coin, most of it is held back.
// One shot, 138 frames.
import {Relief,clamp,dice,glow,grain,keep,smooth,turn} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=352,H=224,OX=176,OY=192,T=138,TILT=.34,TAU=Math.PI*2,{sin,cos,floor,round,ceil,min,max,abs,sqrt,hypot,exp,acos,atan2,PI}=Math;
const OPEN=24,COLLECT=76.5,POOF=99,KNOCKS=[[3,.4],[9.6,.62],[15,.8],[19.2,1]];
const GOLD=ramp('#1e1206 #4a2c08 #86520c #c48412 #f0b424 #ffe066 #fff6c4 #ffffff'),WOOD=ramp('#110a10 #24131a #3a1f1f #552d24 #73402c #925737 #b07246 #c98f5e'),GLOWN=ramp('#2a1416 #54291c #8a4a22 #bf772a #eaa83e #ffd36c');
const IRON=ramp('#0e0d16 #1d1c28 #2f2e3e #474658 #6a6a7e #9898ac #c6c8d8'),WARM=ramp('#2c2226 #5a4438 #947044 #d4a452 #ffe090'),DUST=ramp('#3a3142 #5e5068 #84748c'),STONES=['#2a0612 #6e0f2a #b81c3c #f0405a #ff8a96 #ffd2d6','#06200f #0f4a26 #1a8040 #34c060 #8af0a0 #d8ffe0','#0a1030 #142a70 #2050c0 #3a8cf0 #8ccaff #dcf0ff','#1a0a2a #3e1466 #6a28a8 #a050e0 #d09cff #f0e0ff'].map(ramp);
const SUN=[255,214,96],AMBER=[240,170,48],rgb=c=>[c&255,c>>>8&255,c>>>16&255],L=[-.5,-.64,.584],HALF=(()=>{const h=[L[0],L[1],L[2]+1],l=hypot(...h);return h.map(v=>v/l);})();
const K=sqrt(1-TILT*TILT),TURN=-.3,CT=cos(TURN),ST=sin(TURN),HW=24,BODY=19,DEEP=24,ARCH=11,seen=([X,Y,Z])=>[X,-Y*K+Z*TILT,Z*K+Y*TILT];

// The chest as places on its boards: where, which way they face, what they are of (1 wood, 2 iron, 3 gold, 4 wood
// inside, 5 where light comes through, 6 the heap) and how light or dark. Lid places are counted from the hinge.
const chest=(()=>{
  const step=.42,body=[],lid=[];
  const run=(a,b,f)=>{const n=ceil((b-a)/step);for(let i=0;i<=n;i++)f(a+(b-a)*i/n);};
  const plank=(x,y,u)=>.34*(grain(x*1.5+u,y*11+u*3)-.5)+.16*(grain(x*5+u,y*17)-.5);
  const strap=x=>min(abs(x+15.5),abs(x-15.5));
  // A band of metal: a light upper left edge, a dark lower right one, dents, and rivets with a head and a shade.
  const rivet=(a,b)=>{const d=hypot(a,b);return d<1.25?.34-.2*(a+b*.6):d<2.1&&a+b>0?-.2:0;};
  const boards=(list,at)=>{
    run(0,BODY,y=>run(-HW,HW,x=>{
      const s=strap(x),corner=HW-abs(x),row=y<6.2?0:y<11.6?1:2,low=[0,6.2,11.6][row],edge=y-low,top=[6.2,11.6,17][row]-y,sx=x>0?x-15.5:x+15.5;let m=1,t=plank(x,y,row*71)+[-.05,.04,0][row]+(top<.9?.12:0)+(edge<.75&&row?-.55:0)-.1*(y<1.6),up=0,nx=0,ny=0;
      // A nail beside each strap, a knot, a long crack.
      if(abs(abs(sx)-3.6)<.5&&abs(edge-2.6)<.5)t-=.3;
      const knot=hypot((x-6.4)/1.7,y-3.2);if(knot<1.2)t+=knot<.6?-.3:-.12;
      if(abs(y-(13.9+.3*sin(x*.7)))<.35&&x>-9&&x<-5.4)t-=.35;
      if(y>16.9){m=3;up=.7;t=(y>18.3?.2:-.06)+.1*(grain(x*7,3)-.5);ny=y>18.3?.5:-.2;}
      else if(corner<2.6){m=2;up=.8;t=.12*(grain(x*9,y*6)-.5)+(corner>2?-.2:0)+rivet(corner-1.3,abs(y-4)<abs(y-13.4)?4-y:13.4-y);nx=x<0?-.35:.3;}
      else if(s<2.3){m=2;up=.8;t=.14*(grain(x*9+30,y*6)-.5)+(sx<-1.5?.2:sx>1.5?-.18:0)+rivet(sx,abs(y-4)<abs(y-13.2)?4-y:13.2-y);nx=sx<-1.4?-.4:sx>1.4?.4:0;}
      const wide=y>10?4.4:4.4-.13*(10-y)**2;
      if(abs(x)<wide&&y>6.6){
        m=3;up=1.6;const rim=min(wide-abs(x),y-6.6);t=rim<.9?(x<0||y>17?.16:-.22):.05*(x<0?1:-1);
        const hole=hypot(x,y-13)<1.35||abs(x)<.7&&y<13&&y>9.8;if(hole){m=5;t=0;up=.9;}else if(hypot(x,y-13)<2.2&&x+13-y>0)t-=.2;else if(y>14.9&&y<15.8&&abs(x)<3.4)t-=.34;
      }
      at(list,x,y,up,nx,ny,m,t);
    }));
  };
  boards(body,(l,x,y,up,nx,ny,m,t)=>l.push(x,y,up,nx,ny,1,m,t));
  // The right side, in shade, and its handle: a plate and a hanging ring.
  run(0,BODY,y=>run(-DEEP,0,z=>{
    const row=y<6.2?0:y<11.6?1:2,edge=y-[0,6.2,11.6][row],c=min(-z,z+DEEP);let m=1,t=plank(z+50,y,row*37)-.04+(edge<.75&&row?-.5:0),up=0;
    if(y>16.9)m=3,t=0;else if(c<2.4)m=2,t=rivet(0,abs(y-4)<abs(y-13.4)?4-y:13.4-y),up=.7;
    const r=hypot((z+12)/4.2,(y-9.4)/3.4);if(r>.72&&r<1.05&&y<10.6)m=2,t=.3,up=1.7;else if(hypot(z+12,y-10.6)<1.5)m=2,t=.1,up=1;
    body.push(HW+up,y,z,1,0,0,m,t);
  }));
  // Boards have a thickness: the rim of the box, and the inner walls down to the heap.
  for(const [x0,x1,z0,z1] of [[-HW,HW,-1.8,0],[-HW,HW,-DEEP,1.8-DEEP],[-HW,1.8-HW,-DEEP,0],[HW-1.8,HW,-DEEP,0]])run(z0,z1,z=>run(x0,x1,x=>body.push(x,BODY,z,0,1,0,3,-.05)));
  run(9,BODY,y=>{run(-HW,HW,x=>body.push(x,y,1.8-DEEP,0,0,1,4,plank(x,y,9)));run(-DEEP,0,z=>{body.push(1.8-HW,y,z,1,0,0,4,0);body.push(HW-1.8,y,z,-1,0,0,4,0);});});
  // Seam: a line of light between box and lid. Hinges: a barrel in three knuckles at the back.
  run(-HW+1,HW-1,x=>{for(const y of [18.8,19.2,19.6])body.push(x,y,-.3,0,0,1,5,0);});
  for(const c of [-15.5,15.5])run(-3.6,3.6,a=>run(0,TAU,w=>body.push(c+a,BODY+.6+1.7*sin(w*1.0),-DEEP-.6+1.7*cos(w),0,sin(w),cos(w),2,(abs(abs(a)-1.3)<.35?-.4:.1))));
  run(-21.8,21.8,x=>run(1.9-DEEP,-1.9,z=>{const y=heap(x,z);body.push(x,y,z,.12*x/10,1,.3,6,(grain(x*9,z*9)-.5)*.5);}));
  // The lid: five staves bent over an arch, straps that go on from the box, a gold lip, the hasp; the same from within.
  const arc=PI*.5*(3*(12+ARCH)-sqrt((36+ARCH)*(12+3*ARCH)));
  const na=ceil(arc/step);
  for(let i=0;i<=na;i++){
    const al=i/na*PI,ca=cos(al),sa=sin(al),nz0=ca/12,ny0=sa/ARCH,nl=hypot(nz0,ny0),nz=nz0/nl,ny=ny0/nl,stave=al/PI*5,gap=min(stave%1,1-stave%1)*7.4,k=floor(stave),lip=al*11.4;
    run(-HW,HW,x=>{
      const s=strap(x),sx=x>0?x-15.5:x+15.5,corner=HW-abs(x);let m=1,t=plank(x+20,stave*5.6,k*53+11)+[0,.05,-.03,.04,0][min(4,k)]+(gap<.42&&k>0?-.5:gap<1.2?.06:0),up=0,nx=0;
      if(lip<2.4){m=3;up=.8;t=lip<1?-.12:.12;}
      else if(corner<2.4){m=2;up=.8;t=.12*(grain(x*9,al*60)-.5)+rivet(corner-1.2,((al*11.4+2)%7.4)-3.7);nx=x<0?-.3:.3;}
      else if(s<2.3){m=2;up=.8;t=.14*(grain(x*9+30,al*60)-.5)+(sx<-1.5?.2:sx>1.5?-.18:0)+rivet(sx,((al*11.4+1.4)%8.6)-4.3);nx=sx<-1.4?-.4:sx>1.4?.4:0;}
      lid.push(x,(ARCH+up)*sa,12+(12+up)*ca,nx,ny,nz,m,t);
      // Within.
      const leaf=s<2.7-1.5*smooth(2.15,1.75,al)&&al>1.8;if(abs(x)<HW-1.8)lid.push(x,(ARCH-1.7)*sa,12+10.3*ca,0,-ny,-nz,leaf?2:al<.12?3:4,leaf?-.02+(sx<-1.6?.15:sx>1.6?-.2:0)+rivet(sx,((al-1.9)*11)%6-2.2):plank(x,stave*5,k*31)*.8+(gap<.42&&k>0?-.5:0)+(s<2.3&&!leaf?.1:0));
    });
    run(0,1,r=>{for(const s of [-1,1]){const trim=r>.86;lid.push(s*HW,ARCH*sa*r,12+12*ca*r,s,0,0,trim?2:1,trim?.05:plank(ca*r*12+40,sa*r*11,5)+(abs((sa*r*11)%4.2-.3)<.35?-.4:0));lid.push(s*(HW-1.8),ARCH*sa*r,12+12*ca*r,-s,0,0,4,0);}});
  }
  for(const z of [0,1.7])run(0,1.7,w=>run(-HW,HW,x=>lid.push(x,0,z?w:DEEP-w,0,-1,0,3,0)));
  // The hasp lies over the front of the lid and hangs down upon the lock.
  run(-3.4,3.4,x=>run(-3.6,9,q=>{const al=max(0,q)/11.4,e=min(3.4-abs(x),9-q,q+3.6),slot=abs(x)<1&&q<-.6&&q>-2.4;lid.push(x,q<0?q:(ARCH+1.9)*sin(al),q<0?DEEP+2.2:12+13.9*cos(al),0,q<0?.1:sin(al),q<0?1:cos(al),slot?2:3,slot?-.3:(e<.8?(x<0||q>8.2?.16:-.24):0)+(hypot(x,q-6)<1.1?.25:hypot(x,q-6)<1.8&&x+6-q>0?-.2:0));}));
  return {body:Float32Array.from(body),lid:Float32Array.from(lid)};
})();
function heap(x,z){return 14.6+7.4*max(0,cos(x/24*PI/2))**.9*max(0,cos((z+12)/12.5*PI/2))**.7+(grain(x*4+9,z*4)-.5)*1.6;}

// A coin is a disc with a raised rim, a mark in the middle and a milled edge; N is the way its face looks, in the world.
const coin=(st,X,Y,Z,N,R,mark,heat=0)=>{
  let [nx,ny,nz]=seen(N);const [vx,vy,vz]=seen([X,Y,Z]);if(nz<0){nx=-nx;ny=-ny;nz=-nz;}
  if(nz<.13){nz=.13;const l=hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;}
  const cx=OX+vx,cy=OY+vy,h=R*.17,e=hypot(nx,nz)||1,ax=nz/e,az=-nx/e,bx=ny*az,by=nz*ax-nx*az,bz=-ny*ax,cm=cos(mark),sm=sin(mark),face=.36+.34*max(0,nx*L[0]+ny*L[1]+nz*L[2])+heat,shine=nx*HALF[0]+ny*HALF[1]+nz*HALF[2];
  for(let y=max(0,floor(cy-R-1));y<=min(H-1,cy+R+1);y++)for(let x=max(0,floor(cx-R-1));x<=min(W-1,cx+R+1);x++){
    const dx=x+.5-cx,dy=y+.5-cy,i=y*W+x;
    for(let j=0;j<=4;j++){
      const q=h-j*h/2,dz=(q-nx*dx-ny*dy)/nz,r2=dx*dx+dy*dy+dz*dz-q*q;if(r2>R*R)continue;
      const z=vz+dz;if(z<=st.z[i])break;
      const r=sqrt(max(0,r2)),px=dx-nx*q,py=dy-ny*q,pz=dz-nz*q,side=(px*L[0]+py*L[1]+pz*L[2])/(r||1);let v;
      if(j===0){
        const a=px*ax+pz*az,b=px*bx+py*by+pz*bz,u=a*cm+b*sm,w=b*cm-a*sm,m=abs(u)+abs(w);
        v=face+.3*max(0,shine-.03+.2*(px*HALF[0]+py*HALF[1]+pz*HALF[2])/R*2)**40*(r<R*.8)+(r>R*.8?.16+.2*side:r>R*.62?-.13-.12*side:m<R*.3?.18:m<R*.46?-.14+.2*side:.03);
      }else v=.2+.42*max(0,side)+(floor(atan2(px*bx+py*by+pz*bz,px*ax+pz*az)*R*.9)&1?.07:-.04)+heat*.6;
      st.z[i]=z;st.solid[i]=1;st.ink[i]=GOLD[clamp(floor(v*8),1,r>R*.8&&side>.6&&shine>.9?7:6)];break;
    }
  }
};
// Stones are solids between planes: [normal, how far out]. Each cut has its own.
const about=(n,tip,far,off=0)=>Array.from({length:n},(_,i)=>{const a=(i+off)/n*TAU;return [[cos(a)*sin(tip),cos(tip),sin(a)*sin(tip)],far];});
const CUTS=[
  [[[0,1,0],.5],...about(8,.82,.76),...about(8,PI/2,.95,.5),...about(8,2.22,.68,.5)],
  [[[0,1,0],.55],[[0,-1,0],.55],...[[1,0,.98],[-1,0,.98],[0,1,.66],[0,-1,.66],[.707,.707,.96],[-.707,.707,.96],[.707,-.707,.96],[-.707,-.707,.96]].flatMap(([x,z,d])=>[[[x,0,z],d],[[x*.72,.694,z*.72],d*.72+.24],[[x*.72,-.694,z*.72],d*.72+.24]])],
  [[[0,1,0],.44],...about(10,.7,.7),...about(10,PI/2,.94,.5),...about(5,2.3,.66)],
  [[[0,-1,0],.72],...about(6,PI/2,.62),...about(6,.86,.86)]];
const stone=(st,X,Y,Z,M,R,cut,tones,heat=0)=>{
  const [vx,vy,vz]=seen([X,Y,Z]),cx=OX+vx,cy=OY+vy,F=CUTS[cut].map(([[a,b,c],d],i)=>[...seen([M[0]*a+M[1]*b+M[2]*c,M[3]*a+M[4]*b+M[5]*c,M[6]*a+M[7]*b+M[8]*c]),d*R,(i*.618+.13*cut)%1]);
  for(let y=max(0,floor(cy-R*1.4));y<=min(H-1,cy+R*1.4);y++)for(let x=max(0,floor(cx-R*1.4));x<=min(W-1,cx+R*1.4);x++){
    const dx=x+.5-cx,dy=y+.5-cy,i=y*W+x;let top=99,next=99,low=-99,f,g;
    for(const p of F){
      const s=p[3]-p[0]*dx-p[1]*dy;
      if(p[2]>.03){const z=s/p[2];if(z<top){next=top;top=z;f=p;}else if(z<next)next=z;}else if(p[2]<-.03){const z=s/p[2];if(z>low){low=z;g=p;}}else if(s<0){top=-99;break;}
    }
    if(top<low||!f||!g||vz+top<=st.z[i])continue;
    // Its face, the fire of the facets behind it, a bright arris, and light that gathers on the far side.
    const lit=max(0,f[0]*L[0]+f[1]*L[1]+f[2]*L[2]),v=.14+.36*lit+.6*max(0,f[0]*HALF[0]+f[1]*HALF[1]+f[2]*HALF[2])**22+.16*(f[4]-.4)+.24*g[4]*(dx+dy>0?1.2:.7)+(next-top<.75?.13:0)+heat;
    st.z[i]=vz+top;st.solid[i]=1;st.ink[i]=tones[clamp(floor(v*6),0,5)];
  }
};

const bump=n=>{
  let dx=0,hop=0,rock=0,lid=0;
  for(const [at,s] of KNOCKS){
    const u=(n-at)/30;if(u<0||u>.18)continue;
    const e=1-u/.18;dx+=sin(u*90)*2.6*s*e;rock+=sin(u*60+.5)*.05*s*e;if(s>.5&&u<.07)hop+=2.2*s*sin(u/.07*PI);lid=max(lid,max(0,sin(u*38))*.14*s*e);
  }
  if(n>=OPEN)hop+=n<OPEN+5?2.4*sin((n-OPEN+.6)/5.6*PI):0;
  const strain=smooth(OPEN-4.2,OPEN,n);
  if(n<OPEN){lid=max(lid,.08*strain);if(strain>.2)dx+=n%2?1:-1;}
  return {dx,hop,rock,lid};
};
const swing=(n,lid)=>{if(n<OPEN)return lid;const u=(n-OPEN+.35)/30,w=30,z=.55,d=w*sqrt(1-z*z);return 1.98*(1-exp(-z*w*u)*(cos(d*u)+z*w/d*sin(d*u)));};
const inner=n=>{
  const t=n/30;
  if(n<OPEN){let k=.1+.45*smooth(0,.8,t)+.5*smooth(.66,.8,t);for(const [at,s] of KNOCKS)if(n>at)k+=.45*s*exp(-(n-at)*.3);return k;}
  return (.62+.3*exp(-(t-.8)*5))*(1-smooth(2.25,3.3,t))+.05*sin(t*9);
};

const plan=keep(seed=>{
  const roll=dice(seed,1502),a=()=>roll()*TAU,loot=[],puffs=[],taps=[];
  const puff=(at,x,z,vx,r,life)=>puffs.push({at,x,z,vx,r,life,u:roll()*256,v:roll()*256});
  for(const [at,s] of KNOCKS)if(s>.5)for(let i=0;i<4;i++)puff(at+1,(i%2?1:-1)*roll.in(21,27),roll.in(-6,5),(i%2?1:-1)*roll.in(.7,1.7),roll.in(3,5)*s,roll.in(10,16));
  for(let i=0;i<8;i++)puff(OPEN+roll()*2,(i%2?1:-1)*roll.in(20,28),roll.in(-8,7),(i%2?1:-1)*roll.in(1.2,2.8),roll.in(4,7),roll.in(13,22));
  // The flight of one piece: thrown out of the mouth, pulled down, bounced, until it lies. One entry for a frame.
  const G=2.11,fly=(it,vz)=>{
    const way=[],R=it.r;let {x,vx,vy,spin}=it,y=23,z=-11.5,Vz=vz,th=it.th,hits=0,rest=-1,still=0,tip=0,pre=it.pre,beta=0,rolling=0,span=0;const marks=[];
    for(let n=0;n<T;n++){
      const st={x,y,z,on:n>=it.t0};
      if(n>=it.t0)for(let q=0;q<8;q++){
        const d=1/8;
        if(rest<0){
          vy-=G*d;x+=vx*d;y+=vy*d;z+=Vz*d;th+=spin*d;if(abs(x)>150){x=150*Math.sign(x);vx*=-.3;}
          const foot=it.gem?R*.66:it.edge&&hits>=1?R:R*abs(sin(th))*.98+.8;
          if(y<foot&&vy<0){
            y=foot;hits++;marks.push({n:n+q/8,x,z,v:-vy});
            if(-vy>(it.gem?6:4.4)&&hits<4){vy*=it.gem?-.32:-.42;vx*=it.gem?.42:.5;Vz*=.45;spin*=it.gem?.5:.58;}
            else{rest=n+q/8;vy=0;rolling=it.edge?it.go:0;beta=it.edge?PI/2-.08:clamp(acos(min(1,abs(cos(th)))),.3,1.15);tip=beta;span=it.gem?0:it.ring*(.7+.25*beta);}
          }
        }else{
          if(rolling>0){rolling-=d;x+=vx*d;vx*=.988;pre+=0;}
          else{still+=d;x+=vx*d;z+=Vz*d;vx*=.93;Vz*=.93;if(span)
            {const k=clamp(1-still/span);beta=tip*k**.5;pre+=k>0?d*min(1.7,.62/sqrt(max(.1,k**.5))):0;}}
          y=it.gem?R*.66:R*sin(beta)+.9*cos(beta);
        }
      }
      let N;
      if(!it.gem){
        N=[sin(th)*cos(it.h),cos(th),sin(th)*sin(it.h)];
        if(it.edge&&hits>=1){const k=rest>=0?1:clamp(.35+.2*(n-marks[0].n)),E=[.25*sin(it.h),.08,1];N=N.map((v,i)=>v*(1-k)*Math.sign(N[2]||1)+E[i]*k);const l=hypot(...N);N=N.map(v=>v/l);}
        if(rest>=0&&!(rolling>0)){const s=sin(beta);N=it.edge?[s*sin(pre-it.pre+.25*sin(it.h)),cos(beta),s*cos(pre-it.pre)]:[s*cos(pre),cos(beta),s*sin(pre)];}
      }
      way.push({...st,x,y,z,N,mark:it.pre+(it.edge?x/R:0),left:it.gem?rest:0,th});
    }
    return {way,marks,rest,x,z,end:th};
  };
  for(let i=0;i<16;i++){
    const gem=i>=12,s=i%2?1:-1,ang=s*roll.in(.1,.5),v=roll.in(12.8,17.8),edge=!gem&&i%4===1,it={gem,cut:i-12,edge,x:roll.in(-13,13),vx:sin(ang)*v,vy:cos(ang)*v,t0:OPEN+1+roll()*6,r:gem?[6.1,6.2,6,6.4][i-12]:roll.in(5.4,6.1),spin:(roll()<.5?-1:1)*roll.in(.46,.78),th:a(),h:roll.in(-.7,.7),pre:a(),ring:roll.in(9,16),go:roll.in(6,13),axis:[roll()-.5,roll()*.4,roll()-.5]};
    // Of some throws the one that comes to lie clear of the box and of the others.
    let best=null,good=-1e9;
    for(let j=0;j<12;j++){
      const vz=roll.in(-.35,1.55),f=fly(it,vz);let score=-max(0,f.z-20)*3-max(0,-15-f.z)*3;if(abs(f.x)<37)score-=max(0,9-f.z)*4;
      for(const o of loot)score=min(score,score+min(0,hypot((f.x-o.x)*.9,(f.z-o.z)*.62)-15)*2);
      if(score>good){good=score;best=f;}
    }
    loot.push({...it,...best});
    for(const m of best.marks)if(m.v>7){puff(m.n,m.x,m.z,roll.in(-.7,.7),roll.in(2,3.4),roll.in(8,13));taps.push({at:m.n,x:m.x,z:m.z,s:Array.from({length:m.v>13?4:2},()=>[roll.in(-2.6,2.6),roll.in(1.8,4.2),roll.in(4,8)])});}
  }
  [...loot].sort((p,q)=>abs(q.x)-abs(p.x)).forEach((it,k)=>it.pop=COLLECT+k*1.2+roll()*.6);
  for(const it of loot)it.sparks=Array.from({length:it.gem?9:6},()=>({at:roll.in(0,3.5),out:a(),far:roll.in(16,34),gx:roll.in(-9,9),gy:roll.in(-9,9),life:roll.in(13,20),big:roll()<.4}));
  const hoard=[];
  for(let i=0;i<54;i++){const q=(i*.618+roll.in(-.05,.05)+1)%1,x=(q-.5)*41,z=-12+(((i*.382+roll()*.12)%1)-.5)*17,t=roll.in(.05,.75),h=a();hoard.push({x,z,y:heap(x,z)+roll.in(.4,1.3),N:[sin(t)*cos(h),cos(t),abs(sin(t)*sin(h))],r:roll.in(4.2,5.3),mark:a()});}
  const buried=[[-13,-8,0],[-3.5,-5.6,2],[8,-7.4,3],[15,-10,1],[3,-15,0]].map(([x,z,c])=>({x:x+roll.in(-1.5,1.5),z,y:heap(x,z)+2.2,cut:c,M:turn(roll()-.5,.3,roll()-.5,roll.in(.3,1.1))}));
  const rays=Array.from({length:9},(_,i)=>{const u=i/8*2-1;return {a:u*1.05+roll.in(-.07,.07),len:roll.in(92,128)*(1.2-.4*abs(u)),w:roll.in(.03,.075),d:roll.in(0,1.8),f:roll.in(5,10),p:a(),u:roll()*256};});
  const motes=Array.from({length:26},()=>({at:roll.in(OPEN+1,COLLECT-4),x:roll.in(-18,18),vx:roll.in(-.7,.7),vy:roll.in(1.5,3.6),life:roll.in(22,42),p:a(),star:roll()<.3})),leaks=Array.from({length:12},()=>({at:roll.in(2,OPEN-2),x:roll.in(-21,21),vy:roll.in(.6,1.8),life:roll.in(9,17)}));
  const shafts=Array.from({length:11},(_,i)=>({x:-21+i*4.2+roll.in(-1.2,1.2),l:roll.in(.55,1.25),w:roll.in(.7,1.8),p:a(),u:roll()*256}));
  return {loot,puffs,taps,hoard,buried,rays,motes,leaks,shafts,u:roll()*256,v:roll()*256,ash:null};
});

const R=new Relief(W,H,OX,OY,TILT),SOLID=new Uint8Array(W*H);
// Puts the chest, with its lid at an angle, into the relief, paints it by the sky's light and by its own gold.
const build=(ink,S,n,b,th,g)=>{
  const cr=cos(b.rock),sr=sin(b.rock),px=b.rock>0?-22:22,lc=cos(th),ls=sin(th);
  const set=(x,y,z,nx,ny,nz,m,t)=>{
    const X=x*CT+(z+12)*ST-px,Z=-x*ST+(z+12)*CT-11.5,x1=px+X*cr-y*sr+b.dx,y1=X*sr+y*cr+b.hop,mx=nx*CT+nz*ST,mz=-nx*ST+nz*CT,m1=mx*cr-ny*sr,m2=mx*sr+ny*cr,sz=mz*K+m2*TILT;if(sz<=.02)return;
    const sx=OX+x1,sy=OY-y1*K+Z*TILT,i=floor(sy)*W+floor(sx),d=Z*K+y1*TILT;if(d<=R.z[i])return;R.put(i,d,m1,-m2*K+mz*TILT,sz,m,t);
  };
  const {body,lid}=chest;
  for(let i=0;i<body.length;i+=8)set(body[i],body[i+1],body[i+2],body[i+3],body[i+4],body[i+5],body[i+6],body[i+7]);
  for(let i=0;i<lid.length;i+=8){const y=lid[i+1],z=lid[i+2],p=lid[i+4],q=lid[i+5];set(lid[i],BODY+z*ls+y*lc,z*lc-y*ls-DEEP,lid[i+3],q*ls+p*lc,q*lc-p*ls,lid[i+6],lid[i+7]);}
  const lx=OX+b.dx,ly=OY-(24+b.hop)*K-11.5*TILT,lz=-11.5*K+24*TILT;
  for(let y=100;y<204;y++)for(let x=120;x<232;x++){
    const i=y*W+x,m=R.made[i];if(!m)continue;
    SOLID[i]=1;const nx=R.nx[i],ny=R.ny[i],nz=R.nz[i],t=R.tone[i],sun=max(0,nx*L[0]+ny*L[1]+nz*L[2]),dx=lx-x,dy=ly-y,dz=lz-R.z[i],d=hypot(dx,dy,dz)||1,take=g*max(0,(nx*dx+ny*dy+nz*dz)/d*.85+.18)*max(0,1-d/62)**.8*(th>.5?1.25:.25);
    // Its own outline: the lower right is dark, the upper left catches a little.
    const br=!R.made[i+1]||!R.made[i+W]?-.22:0,tl=!R.made[i-W]&&R.made[i+W]?.08:0;let c;
    if(m===5){const v=g*(th>.5?.5:1);c=v<.17?WOOD[0]:GOLD[clamp(floor(1.5+v*5.2),2,7)];}
    else if(m===6)c=GOLD[clamp(floor((.24+.2*sun+t*.5+g*.2)*8),1,5)];
    else if(m===3){const v=.3+.42*sun+.35*max(0,nx*HALF[0]+ny*HALF[1]+nz*HALF[2])**18+t+br+tl+take*.14;c=GOLD[clamp(floor(v*8),1,6)];}
    else if(m===2)c=take>.2?WARM[clamp(floor((take*.75+t*.6+.1)*5),0,4)]:IRON[clamp(floor((.2+.42*sun+t+br+tl+.25*max(0,nx*HALF[0]+ny*HALF[1]+nz*HALF[2])**14)*7),0,6)];
    else c=take>.14?GLOWN[clamp(floor((take*.92+t*.45)*6),0,5)]:WOOD[clamp(floor((m===4?.14+.1*sun+t*.4:.24+.42*sun+t*.85+br+tl)*8),0,m===4?2:7)];
    ink[i]=c;
  }
  if(th>.03){
    const st={ink,z:R.z,solid:SOLID},put=o=>{const X=o.x*CT+(o.z+12)*ST,Z=-o.x*ST+(o.z+12)*CT-11.5;return [X+b.dx,o.y+b.hop,Z];};
    for(const o of S.hoard)coin(st,...put(o),o.N,o.r,o.mark,-.1+g*.14);
    for(const o of S.buried)stone(st,...put(o),o.M,4.6,o.cut,STONES[o.cut],g*.1);
  }
};

export function render(n,seed=3){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};if(n<0||n>=T)return out;
  const ink=out.color,S=plan(seed),b=bump(n),th=swing(n,b.lid),g=inner(n),st={ink,z:R.z,solid:SOLID},gone=smooth(POOF,POOF+8,n);
  R.z.fill(-1e6);R.made.fill(0);SOLID.fill(0);
  const at=(X,Y,Z)=>{const [x,y]=seen([X,Y,Z]);return [OX+x,OY+y];};
  const shadow=(X,Z,rx,a)=>{const [cx,cy]=at(X,0,Z),ry=rx*.36;for(let y=floor(cy-ry);y<=cy+ry;y++)for(let x=floor(cx-rx);x<=cx+rx;x++){const d=hypot((x+.5-cx)/rx,(y+.5-cy)/ry)+(grain(x*9,y*17)-.5)*.3;if(d<1&&x>=0&&x<W&&y<H)over(ink,y*W+x,0xff0c080b,d<.7?a:a*.5);}};
  const smoke=front=>{for(const p of S.puffs){
    const age=n-p.at,k=age/p.life;if(k<0||k>=1||(p.z>2)!==front)continue;
    const go=(1-exp(-.16*age))/.16,[cx,cy]=at(p.x+p.vx*go,1.5+k*p.r*.8,p.z),r=p.r*(.7+.8*k**.6);
    for(let y=floor(cy-r);y<=cy+r;y++)for(let x=floor(cx-r*1.3);x<=cx+r*1.3;x++){const q=hypot((x+.5-cx)/1.3,y+.5-cy)/r,m=grain(x*8-p.vx*age*4+p.u,y*10+p.v);if(q+m*.7+k*.75>1.25||x<0||x>=W||y>=H)continue;dot(out,x,y,DUST[y+.5-cy<-r*.25?2:q>.55?0:1],.62*(1-k*.5));}
  }};
  // 1. Shade on the ground, dust, the chest.
  if(gone<1)shadow(1,-10,31,.42*(1-gone));
  for(const it of S.loot){const p=it.way[n];if(p.on&&n<it.pop+3&&p.y<44&&(abs(p.x)>30||p.z>4))shadow(p.x,p.z,it.r*(1.15-p.y/70),.4*(1-p.y/50));}
  smoke(false);
  if(n<POOF+16){
    build(ink,S,n,b,th,min(1.15,g));
    if(n>=POOF)for(let y=100;y<204;y++)for(let x=120;x<232;x++){
      const i=y*W+x;if(!SOLID[i])continue;
      const d=POOF+.6+(y-130)/66*9.6+(grain(x*6+S.u,y*6+S.v)-.35)*6.5-n;if(d<=0){ink[i]=0;SOLID[i]=0;R.z[i]=-1e6;}else if(d<1)ink[i]=GOLD[grain(x*20,y*20)>.6?6:5];else if(d<2.1)ink[i]=GOLD[grain(x*20,y*20)>.5?4:3];
    }
  }
  // 2. The loot.
  for(const it of S.loot){
    const p=it.way[n],u=n-it.pop;if(!p.on||u>=4)continue;
    const up=u>0?12*(1-(1-clamp(u/3.2))**3):0,heat=u>0?.065*u:0;
    if(it.gem){const left=p.th-it.end;stone(st,p.x,p.y+up,p.z,turn(...it.axis,left+(u>0?u*.5:0)+(it.cut===3?1.15:.3)),it.r,it.cut,STONES[it.cut],heat);}
    else coin(st,p.x,p.y+up,p.z,u>0?[sin(u*1.1),.35,cos(u*1.1)]:p.N,it.r,p.mark,heat);
  }
  smoke(true);
  // 3. Small things. A glint on what lies, one after the other; sparks where it struck.
  const twinkle=(x,y,r,c,a=1)=>{x=floor(x);y=floor(y);dot(out,x,y,GOLD[7],a);for(let i=1;i<=r;i++)for(const [p,q] of [[i,0],[-i,0],[0,i],[0,-i]])dot(out,x+p,y+q,i<r*.6?GOLD[6]:c,a*(1-i/(r+1)*.7));};
  S.loot.forEach((it,i)=>{
    const p=it.way[n],[x,y]=at(p.x,p.y,p.z);if(it.rest>=0&&n>it.rest+8&&n<it.pop){const u=((n*.03+i*.618)%1)/.16;if(u<1){const r=round(4*sin(u*PI));if(r>0)twinkle(x-2,y-2,r,it.gem?STONES[it.cut][4]:GOLD[5]);glow(out,x-2,y-2,12,it.gem?rgb(STONES[it.cut][4]):SUN,.4*sin(u*PI));}}
  });
  for(const m of S.taps){const age=n-m.at;if(age<0||age>8)continue;const [x0,y0]=at(m.x,1,m.z);for(const [vx,vy,life] of m.s){if(age>life)continue;const x=x0+vx*age,y=y0-vy*age+.42*age*age;if(y<y0+1){dot(out,x,y,GOLD[age<life*.5?6:4]);dot(out,x-vx*.4,y+(vy-.8*age)*.4,GOLD[age<life*.5?4:3]);}}if(age<4)glow(out,x0,y0,17,SUN,.42*(1-age/4),.6);}
  const mouth=at(b.dx,24+b.hop,-11.5);
  // Before it opens: motes out of the seam, and at every knock blades of light through the crack.
  for(const p of S.leaks){const age=n-p.at;if(age<0||age>p.life)continue;const [x,y]=at(p.x,20,-6);dot(out,x+p.x*.03*age,y-p.vy*age,GOLD[age<p.life*.5?6:4]);}
  if(n<OPEN&&b.lid>.022)for(const f of S.shafts){
    const l=(14+22*grain(f.u+n*31,f.p*40))*f.l*min(1,b.lid/.09),an=f.x/21*1.2,[x0,y0]=at(f.x*CT+b.dx,BODY+1+b.hop,1);
    for(let j=0;j<l;j+=.7){const k=j/l,w=f.w*(1-k)*.9,x=x0+sin(an)*j,y=y0-cos(an)*j;if(k>.45&&grain(j*14+f.u,n*50)<k*.62)continue;for(let q=-w/2;q<=w/2;q+=.8)dot(out,x+q*cos(an),y+q*sin(an),GOLD[k<.22?7:k<.55?6:5],1-k*.75);}
    glow(out,x0+sin(an)*l*.35,y0-cos(an)*l*.35,l*.55+4,SUN,.13);
  }
  // While it is open: dust of gold rising out of the heap, some of it flashing.
  for(const p of S.motes){
    const age=n-p.at,k=age/p.life;if(k<0||k>=1)continue;
    const go=(1-exp(-.05*age))/.05,x=mouth[0]+p.x+p.vx*go+3*sin(age*.15+p.p),y=mouth[1]-4-p.vy*go*.8,f=sin(age*.7+p.p);
    if(p.star&&f>.55)twinkle(x,y,k<.7?2:1,GOLD[5]);else{dot(out,x,y,GOLD[k<.4?6:k<.75?5:3]);if(k<.5)dot(out,x,y+1,GOLD[3]);}
    glow(out,x,y,7,SUN,.2*(1-k));
  }
  // What is collected bursts, spreads, turns about and streams together over the chest, where it goes out.
  for(const it of S.loot){
    const u=n-it.pop-4;if(u<-1||u>26)continue;
    const p=it.way[n],[x0,y0]=at(p.x,p.y+12,p.z),tones=it.gem?STONES[it.cut]:GOLD,hi=it.gem?5:6;
    if(u>=-1&&u<3)twinkle(x0,y0,round(6-1.6*max(0,u)),tones[hi-1]);
    if(u>=0&&u<8)glow(out,x0,y0,32,it.gem?rgb(tones[3]):AMBER,.34*(1-u/8));
    for(const s of it.sparks){
      const age=u-s.at*.5,k=age/s.life;if(k<0||k>=1)continue;
      const way=q=>{const e=q*q*(1.6-.6*q),o=1-(1-min(1,q*2.4))**2,gx=OX+s.gx,gy=OY-66+s.gy;return [(x0+cos(s.out)*s.far*o)*(1-e)+gx*e,(y0+sin(s.out)*s.far*.8*o-10*sin(q*PI))*(1-e)+gy*e];};
      const [x,y]=way(k);for(let j=3;j>=0;j--){const [a,c]=way(max(0,k-j*.028));dot(out,a,c,tones[max(2,(k<.75?hi:hi-1)-j)],1-j*.18);}
      if(s.big&&k<.6){dot(out,x+1,y,tones[hi-1]);dot(out,x,y+1,tones[hi-2]);}
      if(s.big)glow(out,x,y,8,it.gem?rgb(tones[3]):AMBER,.2*(1-k*.6));
    }
  }
  // The chest goes up: flecks from where it stood, first quick, then slower, from gold to brown.
  if(n>=POOF){
    if(!S.ash){
      const keepInk=new Uint32Array(W*H),z=R.z.slice(),made=R.made.slice(),solid=SOLID.slice(),r=dice(seed,1503);S.ash=[];
      R.z.fill(-1e6);R.made.fill(0);SOLID.fill(0);build(keepInk,S,POOF,bump(POOF),swing(POOF,0),.3);
      for(let y=100;y<204;y++)for(let x=120;x<232;x++)if(SOLID[y*W+x]&&r()<.075)S.ash.push({x,y,at:POOF+.6+(y-130)/66*9.6+(grain(x*6+S.u,y*6+S.v)-.35)*6.5,vx:r.in(-1.7,1.7),vy:r.in(.9,3.2),life:r.in(9,24),p:r()*TAU,big:r()<.3});
      R.z.set(z);R.made.set(made);SOLID.set(solid);
    }
    for(const p of S.ash){
      const age=n-p.at,life=min(p.life,T-3-p.at),k=age/life;if(k<0||k>=1)continue;
      const go=(1-exp(-.09*age))/.09,x=p.x+p.vx*go+1.6*sin(age*.4+p.p),y=p.y-p.vy*go,c=k<.25?6:k<.55?5:k<.8?4:3;dot(out,x,y,GOLD[c]);if(p.big&&k<.6){dot(out,x+1,y,GOLD[c-1]);dot(out,x,y+1,GOLD[c-2]);}
      if(p.big)glow(out,x,y,6,AMBER,.16*(1-k));
    }
  }
  // 4. Light. A pool on the ground, the blaze behind the lid, and rays that thin out and shimmer with what floats in them.
  glow(out,OX,OY,70+18*g,AMBER,(.12+.2*(n>=OPEN))*g*(1-gone),.2);glow(out,mouth[0],mouth[1]-6,54+16*g,AMBER,(.12+.2*(n>=OPEN))*g*(1-gone));
  if(n>=OPEN&&n<OPEN+22){const k=1-(n-OPEN)/22;glow(out,mouth[0],mouth[1]-8,124,SUN,.34*k*k);if(n<OPEN+6)glow(out,mouth[0],mouth[1]-4,50,[255,238,190],.36*(1-(n-OPEN)/6));}
  if(n>=POOF&&n<POOF+16)glow(out,OX,OY-26,76,AMBER,.28*(1-(n-POOF)/16));
  const live=S.rays.map(r=>{const u=(n-OPEN-r.d)/30;return u<0?0:(1-(1-clamp(u*10))**3)*(1-smooth(1,2.1,u))*(.72+.28*sin(n/30*r.f+r.p));});
  if(n>=OPEN&&live.some(k=>k>.01)){
    const mx=mouth[0],my=mouth[1]+3;
    for(let y=max(0,floor(my-150));y<my;y++)for(let x=max(0,floor(mx-130));x<min(W,mx+130);x++){
      const dx=x+.5-mx,dy=my-y-.5;let sum=0;
      S.rays.forEach((r,j)=>{
        if(live[j]<=.01)return;
        const ox=dx-sin(r.a)*13,ca=cos(r.a),sa=sin(r.a),d=ox*sa+dy*ca,len=r.len*(.9+.1*sin(n/30*r.f*.7+r.p));if(d<5||d>len)return;
        const q=abs(ox*ca-dy*sa),w=1.4+d*r.w;if(q>w)return;
        const edge=1-(q/w)**2;sum+=live[j]*edge*(1-d/len)**1.3*smooth(5,26,d)*(.62+.7*grain(d*2.6-n*2.2+r.u,(ox*ca-dy*sa)*9+r.u));
      });
      if(sum>.004){const i=y*W+x,v=out.light[i],k=min(.62,sum*.5);out.light[i]=min(255,(v&255)+255*k)|min(255,(v>>>8&255)+222*k)<<8|min(255,(v>>>16&255)+112*k)<<16;}
    }
  }
  // Things keep their shape in it, and it has died away before the lower edge of the picture.
  for(let i=0;i<W*H;i++){
    const v=out.light[i];if(!v)continue;
    const k=(SOLID[i]?.36:1)*smooth(H-1,H-28,i/W|0);if(k<1)out.light[i]=(v&255)*k|((v>>>8&255)*k)<<8|((v>>>16&255)*k)<<16;
  }
  return out;
}
