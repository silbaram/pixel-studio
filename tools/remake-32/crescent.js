// A second drawing of melee/sword-slash, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the tilted circle the blade runs on, from behind the shoulder over the top and down in front,
// its size and slant, the edge that is out within two frames, white cooling to deep blue, the glint and the sparks where
// the cut stops; 23 frames, nothing outside of them.
// New: the cut comes apart into things that move differently. The edge is thin as a razor and runs away to the tip first.
// The smear behind it is made of streaks, each with an end of its own, and frays from the inside. Two afterimages, one
// broad and one a hair, lie on circles that are not quite the same; they arrive late, drift on and are the last to let go.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=272,H=208,OX=88,OY=184,LAST=23,{sin,cos,floor,round,min,max,abs,hypot,exp,atan2,PI}=Math,TAU=PI*2;
const BLUE=ramp('#0e1740 #18245c #212f78 #274594 #2c5cb0 #3376c6 #3a8fdb #4eace9 #66c9f5 #93dbf9 #bfe8fb #e2f5ff #ffffff'),blue=v=>BLUE[clamp(round(v),0,12)];
const HOT=ramp('#4a1408 #8a2a0c #c8440f #f2561d #ff8a2a #ffb43c #ffe26b #fff3a6 #fffbe0'),hot=v=>HOT[clamp(round(v),0,8)];

// a swing: a circle seen at a slant. `at` gives a point on it, `on` the radius and the angle run through at a cell
const swing=(x,y,R,sy,rot,a0,a1)=>{
  const c=cos(rot),n=sin(rot);
  return {x,y,R,sy,a0,span:a1-a0,
    at:(r,u)=>{const p=cos(a0+u)*r,q=sin(a0+u)*r*sy;return [x+p*c-q*n,y+p*n+q*c];},
    on:(i,j)=>{const dx=i-x,dy=j-y,p=dx*c+dy*n,q=(dy*c-dx*n)/sy,r=hypot(p,q),a=atan2(q,p);return [r,((a-a0+PI*.35)%TAU+TAU)%TAU-PI*.35,hypot(p,q/sy)/(r||1)];}};
};
const CUT=swing(OX+12,OY-52,84,.6,-.38,-2.55,1.0);
const WIDE=swing(OX+9,OY-50,69,.63,-.43,-2.2,.78),HAIR=swing(OX+15,OY-49,55,.57,-.3,-2.32,.62);
// how thick a smear is along its way: slowly swelling, thickest shortly before the point, then sharp
const swell=(v,top=.74,tip=.62)=>v<=0||v>=1?0:v<top?smooth(-.12,top,v)**1.5*min(1,v/.05):((1-v)/(1-top))**tip;

const plan=keep(seed=>{
  const q=dice(seed,3),[x,y]=CUT.at(CUT.R-3,CUT.span),[x2,y2]=CUT.at(CUT.R-3,CUT.span-.05),way=atan2(y-y2,x-x2);
  return {x,y,way,u:q()*256,v:q()*256,
    sparks:Array.from({length:13},(_,i)=>({a:way+q.in(-.62,.5)+(i%4?0:.35),far:q.in(20,66),hold:q.in(.34,.55),t0:q.in(1.2,2.4),life:q.in(4.5,9.5),long:q.in(6,15),fat:q()<.5})),
    // shavings of light: they leave the edge at a tangent, straight on, and turn once or twice before they are gone
    chips:Array.from({length:11},(_,i)=>{const u=CUT.span*(i<4?q.in(.34,.6):q.in(.62,.98)),[x,y]=CUT.at(CUT.R+1,u),[x2,y2]=CUT.at(CUT.R+1,u+.03);return {x,y,a:atan2(y2-y,x2-x)-q.in(.12,.75),far:q.in(14,52),hold:q.in(.16,.34),t0:q.in(1.2,3.4),life:q.in(6,17),long:q.in(4,13),beat:q.in(.45,.95),at:q()*6.28};})};
});

export function render(n,seed=2){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),white=new Uint8Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const each=(s,out,inn,draw)=>{for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){const [r,u,g]=s.on(i+.5,j+.5);if(r<s.R+out&&r>s.R-inn&&u<s.span+.1)draw(i,j,r,u,g);}};

  // the afterimages, on circles of their own: late to come, slow to go, sliding on a little after the blade has stopped
  for(const [s,wide,born,go,end,lag] of [[HAIR,4.6,1.4,6.5,17,31],[WIDE,17,.6,4.6,14,7]]){
    const age=t-born;if(age<0||t>=end)continue;
    const hair=s===HAIR,head=s.span*(1-exp(-1.4*(age+.3))),gone=smooth(go,end,t),cool=clamp(age/(end-born)),R=s.R+(hair?1.5:.8)*max(0,t-3)**.8;
    each({...s,R},1,wide+5,(i,j,r,u,g)=>{
      if(u<0||u>head)return;
      const thread=grain((R-r)*(hair?3:6.5)+P.u+lag*9,u*(hair?13:7)+P.v+lag),tail=s.span*(gone*1.24-.4*(thread-.3)*smooth(0,.3,gone));if(u<=tail||tail>=head)return;
      const v=(u-tail)/(head-tail),w=max(.95*g,wide*swell(v,hair?.55:.62,.9)*(1-.5*gone)*(hair?.45+thread:1)),d=(R-r)/w;if(d<0||d>1)return;
      if(thread<(hair?.2+.4*gone+.35*smooth(.35,0,abs(((v*2.6+P.u)%1+1)%1-.5)-.16)*(v<.8?1:0):.04+.36*d+.42*gone))return;
      put(i,j,blue((hair?6.6:5.8)-2.4*cool-2.2*d+(thread-.5)*3.4-(1-v)*1.6),hair?.8:d>.6?.55:.8);
    });
  }

  // the cut: a thin white edge, and behind it the smear, streak beside streak
  const head=CUT.span*([.42,.965][t]??1),edge=CUT.span*smooth(2.6,8.4,t)*.99,gone=smooth(3,11,t);
  if(t<11)each(CUT,1,27,(i,j,r,u,g)=>{
    if(u<0||u>head)return;
    const depth=(CUT.R-r)/g,o=j*W+i; // `depth` in cells of the screen
    // the razor
    if(t<9&&u>edge){
      const v=(u-edge)/(head-edge),thin=([3.4,3.9,3.6,3,2.5,2,1.6,1.3][t]??1)*swell(v,.8,.7);
      if(depth>=-.4&&depth<max(.75,thin)){put(i,j,blue(12.7-.95*max(0,t-3)-(depth>thin*.66?2:0)-(v<.35?(1-v/.35)*3.4:0)));white[o]=1;return;}
    }
    // the smear
    const thread=grain((CUT.R-r)*5.6+P.u,u*8+P.v),tail=CUT.span*(gone*1.3-.46*(thread-.25)*smooth(0,.3,gone));if(u<=tail||tail>=head)return;
    const V=(u-tail)/(head-tail),w=max(1,24*swell(V)*(1-.45*gone)),d=(CUT.R-r)/w;if(d<0||d>1)return;
    // it opens between the streaks, first inside and where the blade passed longest ago
    if(thread<(t<1?.4*d:mix(.26,.86,smooth(1,7,t))*d**.55*(1.25-.45*V)+.34*gone))return;
    put(i,j,blue(10.4-6.6*d**.8+(thread-.5)*4.2-.6*max(0,t-2)+(V-.7)*2-(depth<([3.4,3.9,3.6,3,2.5,2][t]??1)*swell(V,.8,.7)+1.3&&t<5?2.2:0)),d>.78&&t>1?.8:1);
  });

  // the point: a needle of light along the way of the blade, a short one across, for four frames
  const flare=[0,.55,1,.72,.4,.18][t]??0;
  const [px,py]=t<2?CUT.at(CUT.R-3,head):[P.x,P.y];
  if(flare)for(const [a,long,fat] of [[P.way,34,2.3],[P.way+PI,20,2.3],[P.way+PI/2,15,1.5],[P.way-PI/2,17,1.5]]){
    const L=long*flare,c=cos(a),d=sin(a);
    for(let j=floor(-L-2);j<=L+2;j++)for(let i=floor(-L-2);i<=L+2;i++){
      const e=i*c+j*d,q=abs(j*c-i*d);if(e<-.5||e>L)continue;const k=max(0,e)/L,h=max(.55,fat*(flare+.25)*(1-k)**1.6);
      if(q>h)continue;put(px+i,py+j,blue(13-4.6*k-(q>h*.6?1.2:0)-(t>3?1.5:0)));if(k<.6)white[(floor(py+j))*W+floor(px+i)]=1;
    }
  }

  // sparks: needles that shoot off the point and are spent before they can fall; the low ones flatten out over the ground
  for(const s of P.sparks){
    const age=t+.6-s.t0;if(age<=0||age>=s.life)continue;
    const k=age/s.life,d=s.far*(1-exp(-s.hold*age)),d0=s.far*(1-exp(-s.hold*max(0,age-.9))),c=cos(s.a),e=sin(s.a),L=max(1.5,min(d,s.long*(1-k)**.8+(d-d0)*.4)),steep=abs(e)>abs(c);
    for(let i=0;i<=L;i++){const m=i/L,g=e*(d-i),x=P.x+c*(d-i),y=P.y+(g>0?27*(1-exp(-g/27)):g)-k*3;put(x,y,hot(8.4-5.4*k-3.6*m));if(s.fat&&k<.5&&m>.1&&m<.6)put(x+(steep?1:0),y+(steep?0:1),hot(6.4-5*k-3*m));}
  }

  // shavings of light: slim slivers, each on a straight way of its own, that shorten and turn out of sight
  for(const s of P.chips){
    const age=t-s.t0;if(age<0||age>=s.life)continue;
    const k=age/s.life,d=s.far*(1-exp(-s.hold*age)),c=cos(s.a),e=sin(s.a),face=abs(cos(s.at+age*s.beat)),L=s.long*(1-k)**.7*(.4+.6*face);
    if(face<.24)continue;
    for(let i=0;i<=L;i++)put(s.x+c*(d-i),s.y+e*(d-i)-.12*age,blue(mix(11.6,5.4,k)*(.6+.4*face)-i/L*3.4));
  }

  // on empty cells beside the white edge a dark line, so that it stands on a pale ground as well
  const solid=f.color.map(v=>v>>>24);
  for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){const o=j*W+i;if(!solid[o]&&(white[o-1]||white[o+1]||white[o-W]||white[o+W]))f.color[o]=((t<5?190:140)<<24|BLUE[3]&0xffffff)>>>0;}

  // the light: a narrow blue that hugs the cut and rides its head; never enough of the other colours to turn white
  const power=[.75,1,.95,.8,.62,.48,.36,.26,.18,.12,.07,.03][t]??0;
  if(power){
    const [hx,hy]=CUT.at(CUT.R-5,head);
    for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
      const [,u]=CUT.on(i+.5,j+.5),m=clamp(u,edge*.8,head),[ax,ay]=CUT.at(CUT.R-6,m),near=hypot(i+.5-ax,j+.5-ay),k=max(0,1-near/30)**2*(.25+.75*(m/CUT.span)**1.5),h=max(0,1-hypot(i+.5-hx,j+.5-hy)/46)**2*(t<6?1:.6);
      const v=min(1,(k*.62+h*.7)*power)*smooth(0,12,min(i,W-1-i,j,H-1-j));
      if(v>.012)f.light[j*W+i]=round(7*v)|round(26*v)<<8|round(96*v)<<16;
    }
  }
  return f;
}
