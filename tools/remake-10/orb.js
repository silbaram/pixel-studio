// A second drawing of water/water-orb, twice as fine, from its own code: nothing is scaled up from the old frames.
// Its size, its blues, the slow bob, the three clocks of its wobble and the drip that lets go every second and a half
// are the original's. In place of turning rings the water itself moves: grain wound once about a tilted ball runs over
// its near side one way and, seen through it, over its far side the other way. The slopes of that grain bend the light
// of the window, the bubbles and the bright knot below. Two loose bands of water come out of the skin, go part of the
// way round and sink in again; drops that are flung off slow down and are drawn back, and the skin swells to meet them.
// 90 frames; every clock turns a whole number of times in them.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=200,H=216,OX=100,OY=200,T=90,TAU=Math.PI*2,{sin,cos,floor,ceil,min,max,abs,sqrt,hypot,atan2,exp,PI}=Math;
const R=38,DRIP=45,LET=22.5,SY=.3,STEP=256/T,WIND=256/TAU;
const SEA=ramp('#0a1630 #0f2448 #123063 #17427c #1b5596 #236ab0 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff'),C=ramp('#0a1630 #123063 #1b5596 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff'),BLUE=[69,169,227],PALE=[134,211,245];

const plan=keep(seed=>{
  const roll=dice(seed,520),a=()=>roll()*TAU;
  const drops=Array.from({length:7},(_,i)=>{const dir=i%3===2?-1:1;return {at:(i+roll.in(-.3,.3))*T/7,from:i/7*TAU*3+roll.in(-.5,.5),sweep:dir*roll.in(.5,1.5),high:roll.in(11,24),sag:roll.in(4,13),life:roll.in(36,58),r:roll.in(1.3,3),front:i%2===0};});
  const bubbles=Array.from({length:11},(_,i)=>({at:(i+roll())*T/11,life:roll.in(38,62),a:a(),d:roll.in(.16,.62),turn:roll.in(1.3,2.6),r:roll.in(.9,3.1)}));
  const bands=[{p:a(),tilt:-.36,flat:.5,out:.16,w:5.6,u:roll()*256},{p:a()+PI,tilt:.55,flat:.46,out:.2,w:4.4,u:roll()*256}];
  return {drops,bubbles,bands,u:roll()*256,v:roll()*256,p:a()};
});

// A bead of water, drawn out along its way.
function bead(out,x,y,vx,vy,r,dim=0){
  const v=hypot(vx,vy),c=v?vx/v:1,s=v?vy/v:0,long=1+min(.9,v*.13);
  if(r<.9){dot(out,x,y,C[6-dim]);if(v>1.4)dot(out,x-c*1.4,y-s*1.4,C[4-dim],.85);return;}
  const L=ceil(r*long+1);
  for(let j=-L;j<=L;j++)for(let i=-L;i<=L;i++){
    const X=floor(x)+i+.5-x,Y=floor(y)+j+.5-y,p=(X*c+Y*s)/(r*long),q=(Y*c-X*s)/(r*(p<0?1+p*.35:1)),d=p*p+q*q;
    if(d>1)continue;
    const lit=(-X*.6-Y*.75)/r;
    dot(out,x+i,y+j,C[max(1,(lit>.42?7:d>.5?(lit>0?5:lit<-.5?5:2):3)-dim)],d>.5||lit>.42?.98:.75);
  }
}

const FORE=new Float32Array(W*H),AFT=new Float32Array(W*H),NEAR=new Float32Array(W*H).fill(9),SIDE=new Float32Array(W*H),FAT=new Float32Array(W*H),MARK=new Float32Array(W*H),BACK=new Uint8Array(W*H);
export function render(n,seed=2){
  n=((floor(n)%T)+T)%T;
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},S=plan(seed),ph=n/T*TAU;
  const cx=OX,cy=OY-104+4*sin(ph),drip=n%DRIP,swell=drip<LET?smooth(3,LET,drip):exp(-(drip-LET)*.42)*cos((drip-LET)*.75);
  // Where a drop leaves or meets the skin it draws the skin out a little.
  const pulls=[];
  for(const d of S.drops){
    const age=((n-d.at)%T+T)%T,k=age/d.life;
    if(k<.2)pulls.push([d.from,d.r*1.15*sin(k/.2*PI)]);else if(k>.8&&age<d.life+9){const e=(age-d.life*.8)/(d.life*.2+9);pulls.push([d.from+d.sweep,d.r*1.3*sin(clamp(e)*PI)*(e>.6?-.5:1)]);}
  }
  const skin=a=>{
    let r=R+1.25*sin(a*3+ph*2)+.8*sin(a*5-ph*3)+.9*sin(a*2-ph+S.p)+3.6*swell*max(0,sin(a))**7;
    for(const [b,h] of pulls){const d=((a-b+PI)%TAU+TAU)%TAU-PI;r+=h*exp(-d*d*28);}
    return r;
  };
  const belly=cy+R+3.6*swell;

  // 1. Light that has come through it lies on the floor as a slow net, brightest in the middle.
  for(let y=-8;y<=8;y++)for(let x=-28;x<=28;x++){
    const d=hypot(x/27,y/7.4);
    if(d>=1)continue;
    const u=x*.33+1.5*sin(y*.7+ph)+S.p,w=y*.95+1.7*sin(x*.19-ph*2),net=1-abs(sin(u)+sin(w))*1.15,v=net*(1-d*.75)+.55*(1-d)**1.5;
    if(v>.3)dot(out,cx+x,OY+y,C[v>.98?7:v>.72?6:v>.48?5:4],clamp(1.25-d*1.1)*(v>.48?.95:.6));
  }
  const since=drip-LET-9;
  if(since>=0&&since<16)for(let k=0;k<90;k++){
    const a=k/90*TAU,r=2+since*1.5,f=1-since/16;
    if(grain(a*WIND,since*2+40)>.25+f*.85)continue;
    dot(out,cx+cos(a)*r,OY+sin(a)*r*SY,C[f>.6?7:f>.3?6:4],.4+.6*f);
  }

  // 2. Bands: swells of water on a tilted way round. What lies behind the ball is seen dimly through it; beside the
  // ball the swell is one piece, so its two halves meet without a seam.
  const inside=at=>{const x=at%W+.5-cx,y=floor(at/W)+.5-cy;return hypot(x,y)<=skin(atan2(y,x));};
  const band=(b,near)=>{
    const len=1.75+.45*sin(ph*2+b.p),head=ph+b.p+.35*sin(ph*2+b.p*2),ct=cos(b.tilt),st=sin(b.tilt),steps=130,seen=[];
    for(let k=0;k<=steps;k++){
      const q=k/steps,a=head-q*len,z=sin(a);
      if(!near&&z>0)continue;
      const g=grain(b.u+q*90,b.u-n*STEP),rad=R*(.95+b.out*sin(PI*q)**.8)+sin(q*7-ph*3+b.p)*2.2,X=cos(a)*rad,Y=z*rad*b.flat,x=cx+X*ct-Y*st,y=cy+X*st+Y*ct;
      // A swell with a full back: it rises out of the skin, is pinched here and there, and runs out into drops.
      const w=b.w*sin(PI*q**.75)**.75*(.3+1.25*g)-(q>.8?max(0,sin(q*80))*2.4:0);
      if(!(w>.5))continue;
      for(let j=floor(y-w);j<=y+w;j++)for(let i=floor(x-w);i<=x+w;i++){
        const X=i+.5-x,Y=j+.5-y,e=hypot(X,Y)/w,at=j*W+i;
        if(e>1||e>=NEAR[at])continue;
        if(NEAR[at]>8)seen.push(at);
        NEAR[at]=e;SIDE[at]=(-X*.5-Y*.86)/w;FAT[at]=w;MARK[at]=g;BACK[at]=z>0?0:1;
      }
    }
    // Only its crest catches the light, and not all along; the ball is seen through the rest of it.
    for(const at of seen){
      const s=SIDE[at],g=MARK[at],w=FAT[at];NEAR[at]=9;
      const on=inside(at),under=(!near||BACK[at])&&on;
      if(near===under)continue;
      if(!near){over(out.color,at,C[s>.45?4:s<-.4?2:3],.75);continue;}
      if(w<1.2)over(out.color,at,C[5],.85);
      else if(s>.52)over(out.color,at,C[g>.62?7:g>.38?6:5],g>.38?.95:.7);
      else if(s<-.5)over(out.color,at,C[on?2:3],on?.68:.95);
      else over(out.color,at,C[s>.1?4:on?3:2],on?.46:.8);
    }
  };
  const drops=near=>{
    for(const d of S.drops){
      const age=((n-d.at)%T+T)%T,k=age/d.life;
      if(k>=1||d.front!==near)continue;
      const at=k=>{const e=k+.11*sin(k*TAU),a=d.from+d.sweep*e,h=skin(a)-1+d.high*sin(PI*e)**.9;return [cx+cos(a)*h,cy+sin(a)*h*.96+d.sag*sin(PI*e)**2];};
      const [x,y]=at(k),[X,Y]=at(min(1,k+1/d.life));
      // As it goes and as it comes back a thread ties it to the skin.
      const tie=k<.13?1-k/.13:k>.9?(k-.9)/.1:0;
      if(tie>0){const a=k<.5?d.from:d.from+d.sweep,r=skin(a),x0=cx+cos(a)*r,y0=cy+sin(a)*r*.96,m=ceil(hypot(x-x0,y-y0));for(let j=0;j<m;j++){const u=j/m,w=tie*(1.5-2.2*u*(1-u));dot(out,mix(x0,x,u),mix(y0,y,u),C[near?5:3],.9);if(w>.9)dot(out,mix(x0,x,u)+1,mix(y0,y,u),C[near?3:2],.9);}}
      bead(out,x,y,X-x,Y-y,d.r,near?0:1);
      if(near)glow(out,x,y,8,PALE,.13);
    }
  };
  for(const b of S.bands)band(b,false);
  drops(false);

  // 3. The ball. First the grain on its near and on its far side, then what light makes of their slopes.
  const x0=floor(cx-R-11),x1=ceil(cx+R+11),y0=floor(cy-R-11),y1=ceil(cy+R+11),ct=cos(-.5),st=sin(-.5),ca=cos(.42),sa=sin(.42);
  const wound=(X,Y,Z,way)=>{
    const a=X*ct-Y*st,b=X*st+Y*ct,c=b*ca-Z*sa,d=b*sa+Z*ca,lon=atan2(d,a),pole=sqrt(max(0,1-c*c));
    const warp=9*sin(c*4+ph)+5*sin(lon*2-ph*2+c*3);
    return mix(.5,grain(lon*WIND+way*n*STEP+c*34+S.u,c*62+warp+S.v)*.84+grain(lon*WIND*2+way*n*STEP*2+S.v,c*118+warp*2+S.u)*.16,smooth(.1,.5,pole));
  };
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const i=y*W+x,X=(x+.5-cx)/(R+1),Y=(y+.5-cy)/(R+1),q=X*X+Y*Y,Z=sqrt(max(.02,1-q)),big=.72+.28*q;
    FORE[i]=wound(X,Y,Z,1);AFT[i]=wound(X*big,Y*big,-sqrt(max(.02,1-q*big*big)),1);
  }
  for(let y=y0+3;y<y1-2;y++)for(let x=x0+3;x<x1-2;x++){
    const dx=x+.5-cx,dy=y+.5-cy,d=hypot(dx,dy),a=atan2(dy,dx),r=skin(a);
    if(d>r)continue;
    const i=y*W+x,q=d/r,z=sqrt(max(0,1-q*q)),fx=(FORE[i+2]-FORE[i-2])*2.3,fy=(FORE[i+W*2]-FORE[i-W*2])*2.3,bx=(AFT[i+2]-AFT[i-2])*2.3,by=(AFT[i+W*2]-AFT[i-W*2])*2.3;
    const wx=(FORE[i+3]-FORE[i-3])*.8,wy=(FORE[i+W*3]-FORE[i-W*3])*.8,N=[dx/r-wx*z,dy/r-wy*z],lit=(-dx-dy)*.7071/max(1,d),low=max(0,(dx*.62+dy*.78)/r);
    // Deep in the middle, denser to the rim; light gathers on the side away from the lamp.
    let v=.27+.12*q**3+.05*(dy<0?1:0)*(1-q);
    v+=.5*smooth(.3,.92,low+(bx*.5+by*.5)*.16)*smooth(.25,.8,q);
    // Folds of the far side, drawn by the bent light: dark on one flank, clear on the other.
    v+=clamp(-(bx*.6+by*.9)*.36,-.1,.24)*(1-.55*q);
    const fold=1-abs(AFT[i]-.52)*17,loop=1-abs(FORE[i]-.6)*22;if(fold>0)v+=fold*.2*(1-q*q);if(loop>0)v+=loop*.16*(1-q*q);
    v+=clamp(-(fx*.6+fy*.8)*.4,-.13,.2)*smooth(1.02,.5,q);
    // The window, high on the left, broken and pushed about by the near side.
    const gx=N[0]+.5,gy=N[1]+.56,shine=gx*gx*3.4+gy*gy*5.2+gx*gy*4.4;
    let c=clamp(floor(v*11),1,8),A=clamp(.6+.5*v+.2*q*q,.66,.97);
    if(q<.9&&shine<.1){c=shine<.03?10:shine<.06?8:7;A=shine<.06?1:.85;}
    // The skin: thick where it is turned to the light, thinned and thickened by what runs over it.
    const rim=(.9+1.5*smooth(-.35,.85,lit)+1.5*smooth(.6,1,low))*(.45+1.1*FORE[i]),in1=r-d;
    if(in1<rim){c=lit>.62?(FORE[i]>.46?10:9):lit>.3?9:lit>-.05?8:low>.8?(FORE[i]>.5?9:8):lit>-.45?7:6;A=1;}
    else if(in1<rim+1.6&&lit>-.2){c=max(2,c-1);A=max(A,.85);}
    over(out.color,i,SEA[c],A);
  }
  // 4. Bubbles wind up through it, bent outward by the ball, flat and slow near its skin.
  for(const b of S.bubbles){
    const age=((n-b.at)%T+T)%T,k=age/b.life;
    if(k>=1)continue;
    const h=.68-1.42*k,a=b.a+b.turn*k*2.4,wide=b.d*sqrt(max(0,1-h*h)),X=cos(a)*wide,Z=sin(a)*wide,q=X*X+h*h,bend=1.12-.24*q,x=cx+X*R*bend,y=cy+h*R*bend,s=b.r*(.6+.55*k)*(1+.2*Z)*(k>.93?1.25:1);
    if(q>.76)continue;
    if(s<1.15){dot(out,x,y,C[Z>0?6:5]);if(s>.8)dot(out,x+1,y+1,C[2],.8);continue;}
    const sq=1-.35*smooth(.45,.76,q),L=ceil(s);
    for(let j=-L;j<=L;j++)for(let i=-L;i<=L;i++){
      const d=hypot(i,j/sq)/s;if(d>1)continue;
      if(d<.55&&s>1.7){dot(out,x+i,y+j,C[2],.35);continue;}
      dot(out,x+i,y+j,C[i+j<-s*.5?(k>.93?7:6):i+j>s*.6?5:3],Z>0?.95:.75);
    }
  }
  // 5. Low on the far side the ball brings the light together: a knot that slides and breaks with the folds.
  const kx=cx+R*.37+2*sin(ph+S.p),ky=cy+R*.45+1.3*sin(ph*2);
  for(let y=-7;y<=7;y++)for(let x=-11;x<=11;x++){
    const p=x*.8+y*.6,q=y*.8-x*.6-p*p*-.055,i=(floor(ky)+y)*W+floor(kx)+x,g=AFT[i]-.5,d=(p/9)**2+(q/3.1)**2+g*2.2;
    if(d<.62)over(out.color,i,C[d<.12?7:d<.34?6:5],d<.34?1:.8);
  }
  drops(true);
  for(const b of S.bands)band(b,true);
  // 6. The drip: it swells on the belly, falls, rings; a little of it is drawn up again.
  if(drip>8&&drip<LET)bead(out,cx+.5,belly-1+swell*1.6,0,swell*3,1.2+swell*2);
  else if(drip>=LET){
    const f=(drip-LET)/30,y=cy+R+6+.5*1400*f*f;
    if(y<OY)bead(out,cx+.5,y,0,1400*f/30*.35,2.5);
    else if(since<3)for(const [k,h] of [[-3,3],[0,5],[3,2]])for(let j=0;j<h-since;j++)dot(out,cx+k*(1+since*.4),OY-1-j-since,C[j>h-since-2?7:5]);
  }
  const back=(drip-LET-11+DRIP)%DRIP;
  if(back<19){const k=back/19,y=mix(OY-3,cy+R+2,k*k*(.35+.65*k)+.0);bead(out,cx+.5+1.6*sin(k*7)*(1-k),y,0,-1-k*5,1.5);}
  // 7. Light, little of it, so that the water stays clear.
  glow(out,cx,cy,90,BLUE,.17+.03*sin(ph*2));glow(out,kx,ky,24,PALE,.24+.05*sin(ph*4));
  glow(out,cx,OY-3,42,PALE,.17,.36);
  return out;
}
