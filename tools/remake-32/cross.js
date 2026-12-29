// A second drawing of melee/double-slash, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a cut down from the upper left, then a cut up from the lower left that crosses it in the sixth
// frame, both at their old slant, length and place; rose that cools to wine, a burst of gold sparks from the crossing,
// glints at the ends and a few that linger; 24 frames, nothing outside of them.
// New: one can see which cut came first. The first is already cooling and fraying when the second runs over it, and the
// second severs it: from the crossing a slanted gap opens in the old cut, its rims still hot. The crossing itself is a
// flash of four needles that lie along the two cuts. Edges are thin and gone soon, streaks behind them last longer.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=328,H=216,OX=88,OY=184,LAST=24,X=OX+68,Y=OY-46,{sin,cos,floor,round,min,max,abs,hypot,exp,atan2,PI}=Math,TAU=PI*2;
const ROSE=ramp('#2a0a22 #440e2d #5e1238 #7f1943 #a01f4e #c02c5c #e0386a #f05f88 #ff86a6 #ffacc2 #ffd2dd #ffecf1 #ffffff'),rose=v=>ROSE[clamp(round(v),0,12)];
const HOT=ramp('#4a1408 #8a2a0c #c8440f #f2561d #ff8a2a #ffb43c #ffe26b #fff3a6 #fffbe0'),hot=v=>HOT[clamp(round(v),0,8)];

// a cut: a piece of a large circle that goes through (x,y) in the direction `way`; `turn` says to which side it bends
const cut=(x,y,way,turn,R,span,at)=>{
  const a=way-turn*PI/2,cx=x-cos(a)*R,cy=y-sin(a)*R,a0=a-turn*span*at;
  return {R,span,at:(r,u)=>[cx+cos(a0+turn*u)*r,cy+sin(a0+turn*u)*r],on:(i,j)=>{const dx=i-cx,dy=j-cy,m=((turn*(atan2(dy,dx)-a0)+PI)%TAU+TAU)%TAU-PI;return [hypot(dx,dy),m];}};
};
// for each cut the cut itself and what stays behind: [cut, width, born, letting go, gone, brightness, grain]
const DOWN=cut(X,Y,.72,1,124,.88,.55),UP=cut(X,Y,-.66,-1,124,.9,.55);
const FIRST=[[cut(X-13,Y+9,.8,1,112,.7,.5),11,.8,3.4,9.5,5.4,40],[cut(X-9,Y+15,.66,1,140,.38,.6),4,1.5,4.4,12,6,90]];
const SECOND=[[cut(X-12,Y-9,-.72,-1,112,.72,.52),11,5.8,9,17,5.8,140],[cut(X-9,Y-18,-.57,-1,150,.5,.5),4,6.6,11,20.5,6.4,190]];
const swell=(v,top=.6,tip=.75)=>v<=0||v>=1?0:v<top?smooth(-.1,top,v)**1.35*min(1,v/.05):((1-v)/(1-top))**tip;

const plan=keep(seed=>{
  const q=dice(seed,4),ends=[DOWN,UP].map(s=>{const [x,y]=s.at(s.R-1,s.span),[x2,y2]=s.at(s.R-1,s.span-.04);return {x,y,way:atan2(y-y2,x-x2)};});
  const chip=(s,from,late)=>{const u=s.span*q.in(from,.97),[x,y]=s.at(s.R+1,u),[x2,y2]=s.at(s.R+1,u+.03),side=s===DOWN?-1:1;return {x,y,a:atan2(y2-y,x2-x)+side*q.in(.15,.8),far:q.in(14,46),hold:q.in(.16,.32),t0:late+q.in(0,1.6),life:q.in(6,14),long:q.in(4,12),beat:q.in(.45,.95),at:q()*6.28};};
  return {u:q()*256,v:q()*256,ends,
    chips:[...Array.from({length:6},()=>chip(DOWN,.35,1.6)),...Array.from({length:8},()=>chip(UP,.5,6.2))],
    sparks:[
      ...Array.from({length:6},()=>({...ends[0],a:ends[0].way+q.in(-.5,.42),far:q.in(16,40),hold:q.in(.34,.55),t0:q.in(1.4,2.2),life:q.in(4,7),long:q.in(6,13),fat:q()<.4})),
      // from the crossing: most of them ahead and upward, none in the way of the blades
      ...Array.from({length:21},(_,i)=>{const a=i<13?q.in(-1.15,.75):i<17?q.in(-2.5,-1.3):q.in(1.2,2.6);return {x:X,y:Y,a,far:(i<13?q.in(46,118):q.in(30,66)),hold:q.in(.26,.42),t0:q.in(4.7,5.6),life:q.in(4.5,11),long:q.in(9,22),fat:q()<.55};})],
    glints:Array.from({length:4},(_,i)=>({x:X+q.in(-10,46),y:Y+q.in(-30,26),t0:7.6+i*2.7+q.in(0,1.4),life:q.in(3,5),size:q.in(5,8)-i*.9}))};
});

export function render(n,seed=6){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),white=new Uint8Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const each=(s,inn,draw)=>{for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){const [r,u]=s.on(i+.5,j+.5);if(r<s.R+1&&r>s.R-inn&&u>0&&u<s.span)draw(i,j,r,u);}};
  // where the second cut has severed the first: how far a cell is from the gap, less than 0 inside of it
  const gap=t<5?0:[2,4,5.5,7,8.5,10,11.5,13][min(7,t-5)],severed=(i,j)=>{if(!gap)return 99;const [r]=UP.on(i+.5,j+.5);return abs(UP.R-r-3)-gap;};

  const trail=(list,first)=>{for(const [s,wide,born,go,end,bright,lag] of list){
    const age=t-born;if(age<0||t>=end)continue;
    const thin=wide<6,head=s.span*(1-exp(-1.3*(age+.3))),gone=smooth(go,end,t),cool=clamp(age/(end-born)),drift=(thin?1.3:.7)*max(0,t-born-2)**.8;
    each({...s,on:(i,j)=>{const [r,u]=s.on(i,j);return [r+drift,u];}},wide+1,(i,j,r,u)=>{
      const thread=grain((s.R-r)/max(2,wide*swell(u/head,.58,.9))*wide*(thin?3:5.5)+P.u+lag,u*22+P.v+lag),tail=s.span*(gone*1.24-.4*(thread-.3)*smooth(0,.3,gone));if(u<=tail||tail>=head||u>head)return;
      const v=(u-tail)/(head-tail),w=max(1,wide*min(1,(head-tail)/s.span*1.2)*swell(v,.58,.9)*(1-.6*gone)*(thin?.5+thread:1)),d=(s.R-r)/w;if(d<0||d>1||thread<.05+.38*d+.42*gone)return;
      if(first&&severed(i,j)<0)return;
      put(i,j,rose(bright-2.6*cool-2.2*d+(thread-.5)*3.6-(1-v)*1.4),thin?.85:d>.7?.65:.88);
    });
  }};
  // one cut: `age` counts from its first frame
  const stroke=(s,age,first)=>{
    if(age<0||age>=12)return;
    const head=s.span*([.4,.955][age]??1),edge=s.span*(first?smooth(3.4,9,age):smooth(2.8,8,age)),gone=first?smooth(4,11.5,age):smooth(3,11,age),thin=[3,3.7,3.4,2.8,2.3,1.9,1.5][age]??1;
    each(s,23,(i,j,r,u)=>{
      if(u>head)return;
      const depth=s.R-r,o=j*W+i,cutoff=first?severed(i,j):99;if(cutoff<0)return;
      const rim=cutoff<1.6&&t<9?mix(4.5,1,(t-5)/4):0;
      if(age<8&&u>edge){
        const v=(u-edge)/(head-edge),b=thin*swell(v,.72,.8);
        if(depth>=-.4&&depth<max(.75,b)){put(i,j,rose(12.7-(first?1.5*max(0,age-2)+(t>4?1:0):max(0,age-3))-(depth>b*.66?2:0)-(v<.35?(1-v/.35)*3.4:0)+rim));white[o]=1;return;}
      }
      const thread=grain(depth/max(2.5,16*swell(u/head))*80+P.u+(first?0:77),u*24+P.v),tail=s.span*(gone*1.3-.46*(thread-.25)*smooth(0,.3,gone));if(u<=tail||tail>=head)return;
      const v=(u-tail)/(head-tail),w=max(1,(first?16:18)*min(1,(head-tail)/s.span*1.15)**.8*swell(v)*(1-.45*gone)),d=depth/w;if(d<0||d>1)return;
      if(thread<(age<1?.4*d:mix(.26,.86,smooth(1,7,age))*d**.55*(1.25-.45*v)+.34*gone))return;
      put(i,j,rose(10-6.4*d**.8+(thread-.5)*(age<4?6:4.4)-(first?.95:.6)*max(0,age-2)+(v-.6)*2-(depth<thin*swell(v,.72,.8)+1.3&&age<5?2:0)+rim),d>.78&&age>1?.8:1);
      if(!first)white[o]|=2;
    });
  };
  trail(FIRST,true);stroke(DOWN,t,true);
  // the second cut lies over the first, with a line of shade between them
  const below=f.color.slice();trail(SECOND,false);stroke(UP,t-4,false);
  if(t>3&&t<12)for(let j=3;j<H-3;j++)for(let i=3;i<W-3;i++){const o=j*W+i;if(f.color[o]===below[o]&&below[o]>>>24&&(white[o-1]&2||white[o+1]&2||white[o-W]&2||white[o+W]&2||white[o-2]&2||white[o+2]&2))over(f.color,o,ROSE[0],.85);}

  // needles of light: at the end of each cut, and four of them, long and thin, where the second runs through the first
  const needle=(x,y,a,L,fat,v,fall)=>{
    const c=cos(a),d=sin(a);
    for(let j=floor(-L-2);j<=L+2;j++)for(let i=floor(-L-2);i<=L+2;i++){
      const e=i*c+j*d,q=abs(j*c-i*d);if(e<-.5||e>L)continue;const k=max(0,e)/L,h=max(.55,fat*(1-k)**1.7);
      if(q>h)continue;put(x+i,y+j,rose(v-fall*k-(q>h*.6?1.2:0)));if(k<.7){const X=floor(x+i),Y=floor(y+j);if(X>1&&Y>1&&X<W-2&&Y<H-2)white[Y*W+X]|=1;}
    }
  };
  for(const [s,e,age] of [[DOWN,P.ends[0],t],[UP,P.ends[1],t-4]]){
    const k=[0,.6,1,.62,.34,.16][age]??0;if(!k)continue;
    const [x,y]=age<2?s.at(s.R-1,s.span*.955):[e.x,e.y];
    for(const [a,L,fat] of [[e.way,s===DOWN?15:26,2],[e.way+PI,16,2],[e.way+PI/2,12,1.4],[e.way-PI/2,13,1.4]])needle(x,y,a,L*k,fat*(k+.25),13-(age>3?1.5:0),4.6);
  }
  const flash=[[.72,3.6],[1,2.6],[.8,1.6],[.5,1.1],[.24,.9]][t-5];
  if(flash){
    const [k,fat]=flash;
    for(const [a,L] of [[-.66,66],[-.66+PI,44],[.72,52],[.72+PI,38]])needle(X,Y,a,L*k,fat,13.5-(t>7?1.5:0),5.4);
    for(const [a,L] of [[.03,30],[PI+.03,20],[-PI/2+.03,24],[PI/2+.03,20]])needle(X,Y,a,L*k*(t>6?.7:1),fat*.7,12.6-(t>7?2:0),6);
    if(t<7){const r=t<6?7:5;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if((abs(i)**.8+abs(j)**.8)<r**.8*1.18)put(X+i,Y+j,ROSE[12]);}
  }

  // sparks: needles of gold, all force at first and spent in the air
  for(const s of P.sparks){
    const age=t+.6-s.t0;if(age<=0||age>=s.life)continue;
    const k=age/s.life,d=s.far*(1-exp(-s.hold*age)),d0=s.far*(1-exp(-s.hold*max(0,age-.9))),c=cos(s.a),e=sin(s.a),L=max(1.5,min(d,s.long*(1-k)**.8+(d-d0)*.4)),steep=abs(e)>abs(c),low=OY-4-s.y;
    for(let i=0;i<=L;i++){const m=i/L,g=e*(d-i),x=s.x+c*(d-i),y=s.y+(g>0?low*(1-exp(-g/low)):g)-k*3;put(x,y,hot(8.4-5.4*k-3.6*m));if(s.fat&&k<.5&&m>.1&&m<.6)put(x+(steep?1:0),y+(steep?0:1),hot(6.4-5*k-3*m));}
  }
  // slivers off the edges, each on a straight way of its own, that shorten and turn out of sight
  for(const s of P.chips){
    const age=t-s.t0;if(age<0||age>=s.life)continue;
    const k=age/s.life,d=s.far*(1-exp(-s.hold*age)),c=cos(s.a),e=sin(s.a),face=abs(cos(s.at+age*s.beat)),L=s.long*(1-k)**.7*(.4+.6*face);
    if(face<.24)continue;
    for(let i=0;i<=L;i++)put(s.x+c*(d-i),s.y+e*(d-i)-.12*age,rose(mix(11.4,5.6,k)*(.6+.4*face)-i/L*3.4));
  }
  // a few glints left in the air, one after the other
  for(const g of P.glints){
    const k=(t-g.t0)/g.life;if(k<0||k>=1)continue;const L=g.size*sin(PI*min(1,k*1.15+.12));if(L<1)continue;
    for(const [a,b,m] of [[.35,-.94,1],[-.35,.94,.8],[.94,.35,.55],[-.94,-.35,.5]])for(let i=0;i<=L*m;i++)put(g.x+a*i,g.y+b*i,rose(12.4-6.4*i/L/m-2.5*k));
  }

  // on empty cells beside a white edge a dark line, so that it stands on a pale ground as well
  const solid=f.color.map(v=>v>>>24);
  for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){const o=j*W+i;if(!solid[o]&&(white[o-1]|white[o+1]|white[o-W]|white[o+W])&1)f.color[o]=((t<9?190:140)<<24|ROSE[3]&0xffffff)>>>0;}

  // the light: a narrow red that hugs the cuts and flares at the crossing, too red to turn a pale ground white
  const lamp=[[DOWN,[.6,.85,.8,.66,.5,.36,.27,.2,.14,.09,.05][t]??0,[.4,.955][t]??1,smooth(3.4,9,t)],[UP,[.6,1,.95,.8,.62,.48,.36,.27,.19,.12,.07,.03][t-4]??0,[.4,.955][t-4]??1,smooth(2.8,8,t-4)]],burst=[1,.9,.62,.4,.24,.13,.06][t-5]??0;
  if(lamp[0][1]||lamp[1][1])for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    let v=0;
    for(const [s,p,h,l] of lamp)if(p){const [r,u]=s.on(i+.5,j+.5),head=s.span*h,m=clamp(u,s.span*l*.85,head),[ax,ay]=s.at(s.R-5,m),near=max(0,1-hypot(i+.5-ax,j+.5-ay)/30),[hx,hy]=s.at(s.R-4,head),k=max(0,1-hypot(i+.5-hx,j+.5-hy)/40);v+=p*(near*near*.5+k*k*.45);}
    if(burst){const k=max(0,1-hypot(i+.5-X,(j+.5-Y)*1.1)/72);v+=burst*k*k*.75;}
    v=min(1,v)*smooth(0,12,min(i,W-1-i,j,H-1-j));
    if(v>.012)f.light[j*W+i]=round(112*v)|round(9*v)<<8|round(38*v)<<16;
  }
  return f;
}
