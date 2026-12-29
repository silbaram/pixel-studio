// orb.js once more, with clear water in it. Shape, clocks, drops, bubbles, floor and light are those of orb.js; what is
// new is the body. The first one was painted nearly shut in navy and looked like jelly, or a planet. Here the middle is
// only a thin tint and what stands behind the ball is seen through it, moved aside by the lens and by the slopes of
// the water. Shade is sparse: a few broad patches, a few fine threads of bent light, and depth of colour only where one
// looks along the skin. The swells that go round are no tubes laid on the ball any more: ball and swell are one body
// with one skin, so a swell at the side is a rise in the outline, and its crest catches the light in short pieces.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=200,H=216,OX=100,OY=200,T=90,TAU=Math.PI*2,{sin,cos,floor,ceil,min,max,abs,sqrt,hypot,atan2,exp,PI}=Math;
const R=38,DRIP=45,LET=22.5,SY=.3,STEP=256/T,WIND=256/TAU;
const SEA=ramp('#0a1630 #0f2448 #123063 #17427c #1b5596 #236ab0 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff'),C=ramp('#0a1630 #123063 #1b5596 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff'),BLUE=[69,169,227],PALE=[134,211,245];

const plan=keep(seed=>{
  const roll=dice(seed,520),a=()=>roll()*TAU;
  const drops=Array.from({length:7},(_,i)=>{const dir=i%3===2?-1:1;return {at:(i+roll.in(-.3,.3))*T/7,from:i/7*TAU*3+roll.in(-.5,.5),sweep:dir*roll.in(.5,1.5),high:roll.in(11,24),sag:roll.in(4,13),life:roll.in(36,58),r:roll.in(1.3,3),front:i%2===0};});
  const bubbles=Array.from({length:11},(_,i)=>({at:(i+roll())*T/11,life:roll.in(38,62),a:a(),d:roll.in(.16,.62),turn:roll.in(1.3,2.6),r:roll.in(.9,3.1)}));
  const bands=[{p:a(),tilt:-.36,flat:.5,out:.045,w:4.6,u:roll()*256},{p:a()+PI,tilt:.55,flat:.46,out:.065,w:3.7,u:roll()*256}];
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

const FORE=new Float32Array(W*H),AFT=new Float32Array(W*H),SWELL=new Float32Array(W*H).fill(-99),CREST=new Float32Array(W*H),SIDE=new Float32Array(W*H),MARK=new Float32Array(W*H);
// Two depths under a skin become one, with a fillet `k` wide where they meet.
const join=(a,b,k)=>{const h=max(0,k-abs(a-b))/k;return max(a,b)+h*h*k/4;};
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

  // 2. The swells, first only as a depth: how far a cell is under their skin, and for the near half where on it.
  const x0=floor(cx-R-13),x1=ceil(cx+R+13),y0=floor(cy-R-13),y1=ceil(cy+R+13);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x;SWELL[i]=-99;CREST[i]=0;}
  const behind={w:W,h:H,color:new Uint32Array(W*H),light:out.light};
  for(const b of S.bands){
    const len=2.1+.4*sin(ph*2+b.p),head=ph+b.p+.35*sin(ph*2+b.p*2),ct=cos(b.tilt),st=sin(b.tilt),steps=120;
    for(let k=0;k<=steps;k++){
      const q=k/steps,a=head-q*len,z=sin(a),g=grain(b.u+q*90,b.u-n*STEP),rad=R*(.93+b.out*sin(PI*q)**.8)+sin(q*7-ph*3+b.p)*.9,X=cos(a)*rad,Y=z*rad*b.flat,x=cx+X*ct-Y*st,y=cy+X*st+Y*ct;
      const w=b.w*sin(PI*q)**.8*(.45+.95*g),m=w+14;
      if(w<.4)continue;
      const bits=grain(b.u+q*230,b.u+90-n*STEP);
      for(let j=floor(y-m);j<=y+m;j++)for(let i=floor(x-m);i<=x+m;i++){
        const X=i+.5-x,Y=j+.5-y,e=hypot(X,Y),at=j*W+i,s=(-X*.5-Y*.86)/w;
        if(i<x0||i>x1||j<y0||j>y1)continue;
        if(w-e>SWELL[at])SWELL[at]=w-e;
        if(e>w)continue;
        if(z<=0)behind.color[at]=C[s>.35?5:s<-.4?2:4];
        else if(w-e>CREST[at]){CREST[at]=w-e;SIDE[at]=s;MARK[at]=bits;}
      }
    }
  }
  const drops=(out,near)=>{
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
  drops(behind,false);

  // 3. The body. First the grain on its near and on its far side, then what light makes of their slopes.
  const ct=cos(-.5),st=sin(-.5),ca=cos(.42),sa=sin(.42);
  const wound=(X,Y,Z,way)=>{
    const a=X*ct-Y*st,b=X*st+Y*ct,c=b*ca-Z*sa,d=b*sa+Z*ca,lon=atan2(d,a),pole=sqrt(max(0,1-c*c));
    const warp=9*sin(c*4+ph)+5*sin(lon*2-ph*2+c*3);
    return mix(.5,grain(lon*WIND+way*n*STEP+c*34+S.u,c*62+warp+S.v)*.84+grain(lon*WIND*2+way*n*STEP*2+S.v,c*118+warp*2+S.u)*.16,smooth(.1,.5,pole));
  };
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const i=y*W+x,X=(x+.5-cx)/(R+1),Y=(y+.5-cy)/(R+1),q=X*X+Y*Y,Z=sqrt(max(.02,1-q)),big=.72+.28*q;
    FORE[i]=wound(X,Y,Z,1);AFT[i]=wound(X*big,Y*big,-sqrt(max(.02,1-q*big*big)),1);
  }
  const inks=out.color,lay=(i,c,a)=>over(inks,i,SEA[c],a);
  for(let i=0;i<inks.length;i++)if(behind.color[i])inks[i]=behind.color[i];
  for(let y=y0+3;y<y1-2;y++)for(let x=x0+3;x<x1-2;x++){
    const dx=x+.5-cx,dy=y+.5-cy,d=hypot(dx,dy),r=skin(atan2(dy,dx)),i=y*W+x,deep=join(r-d,SWELL[i],16);
    if(deep<=0)continue;
    const q=clamp(1-deep/R),z=sqrt(1-q*q),fx=(FORE[i+2]-FORE[i-2])*2.3,fy=(FORE[i+W*2]-FORE[i-W*2])*2.3,lit=(-dx-dy)*.7071/max(1,d),low=max(0,(dx*.62+dy*.78)/r);
    // What stands behind, through the lens: drawn to the middle, and pushed about by the slopes.
    const lens=.68+.3*q*q,sx=floor(cx+dx*lens+fx*9),sy=floor(cy+dy*lens+fy*9),far=behind.color[sy*W+sx];
    inks[i]=0;
    if(far)over(inks,i,far,.5);
    // Clear in the middle; the longer the way through water at the skin, the more blue.
    lay(i,q>.86?4:5,.2+.1*q+.42*q**5);
    if(AFT[i]>.64)lay(i,7,.17*(1-q*.6));else if(AFT[i]<.27)lay(i,3,.2*(1-q*.6));
    const gather=low*smooth(.3,.85,q)+(AFT[i]-.5)*.3;
    if(gather>.72)lay(i,8,.56);else if(gather>.5)lay(i,7,.44);else if(gather>.34)lay(i,6,.3);
    // Threads of bent light on the far side, fine, and gone where the near side turns away.
    const fold=abs(AFT[i]-.52)*(9+20*(1-FORE[i])),steep=hypot(AFT[i+2]-AFT[i-2],AFT[i+W*2]-AFT[i-W*2]);
    if(q<.8&&fold<.36&&FORE[i]>.42&&steep>.05)lay(i,fold<.15?8:7,(fold<.15?.55:.34)*(1-q*.6));
    // The window, high on the left, one bright piece with a soft foot.
    const wx=(FORE[i+4]-FORE[i-4])*.42,wy=(FORE[i+W*4]-FORE[i-W*4])*.42,gx=dx/r-wx*z+.5,gy=dy/r-wy*z+.56,shine=gx*gx*3.4+gy*gy*5.2+gx*gy*4.4;
    if(q<.88&&shine<.075)lay(i,shine<.028?10:9,shine<.028?1:shine<.05?.8:.4);
    // The skin: a thin blue thickness, on it the light, broken by what runs over it; within it a fine dark line that
    // holds the shape on a bright ground.
    const rim=.9+(1.1*smooth(-.35,.85,lit)+1.1*smooth(.6,1,low))*(.4+1.1*FORE[i]);
    if(deep<rim)lay(i,lit>.6&&FORE[i]>.44?10:lit>.3?9:lit>-.05?8:low>.8?(FORE[i]>.5?9:8):lit>-.45?7:6,lit>.3||low>.8?1:.94);
    else if(deep<rim+1.3)lay(i,lit>-.2?4:5,.72);
    else if(deep<rim+3.2)lay(i,5,.3);
    // The near swell lies in the same skin: a crest in short pieces, a faint shade under it, the rest is clear.
    if(CREST[i]>0&&deep>=rim){
      const s=SIDE[i],g=MARK[i],w=CREST[i];
      if(s>.5&&w<1.7){if(g>.7)lay(i,10,.95);else if(g>.52)lay(i,8,.85);else if(g>.36)lay(i,7,.5);}
      else if(s>.1&&g>.45)lay(i,7,.24);
      else if(s<-.45&&w<2)lay(i,4,.42);
    }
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
      if(d<.55&&s>1.7)continue;
      dot(out,x+i,y+j,C[i+j<-s*.5?(k>.93?7:6):i+j>s*.6?5:3],Z>0?.95:.75);
    }
  }
  // 5. Low on the far side the ball brings the light together: a knot that slides and breaks with the folds.
  const kx=cx+R*.37+2*sin(ph+S.p),ky=cy+R*.45+1.3*sin(ph*2);
  for(let y=-7;y<=7;y++)for(let x=-11;x<=11;x++){
    const p=x*.8+y*.6,q=y*.8-x*.6-p*p*-.055,i=(floor(ky)+y)*W+floor(kx)+x,g=AFT[i]-.5,d=(p/9)**2+(q/3.1)**2+g*2.2;
    if(d<.62)over(out.color,i,C[d<.12?7:d<.34?6:5],d<.34?1:.8);
  }
  drops(out,true);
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
