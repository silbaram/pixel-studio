// A second drawing of melee/thrust, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a bundle of streaks, fanned out at the hand and meeting in one point 66 dots further on; it is
// out in two frames, the long star flares in the fourth, then the streaks are drawn in to the point; gold and white,
// orange sparks ahead, speed lines beside it; 23 frames, nothing outside of them.
// New: every streak is a needle with a body, thin at the hand, fullest shortly before its point, and they close upon one
// another in a curve. What bursts at the point is a spindle, far longer than high. The ring comes late: it leaves the point
// when the star is already sinking, lies round the thrust with a near and a far side, runs on ahead and is torn open.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=392,H=152,OX=68,OY=124,LAST=23,HX=OX+18,TX=OX+150,TY=OY-40,{sin,cos,floor,ceil,round,min,max,abs,exp,PI}=Math,TAU=PI*2;
const GOLD=ramp('#2a1608 #452508 #6b3c10 #8f5413 #b8701a #d89022 #f0b42e #f8ca4e #ffe27a #ffeda4 #fff6cf #fffbe8 #ffffff'),gold=v=>GOLD[clamp(round(v),0,12)];
const HOT=ramp('#4a1408 #8a2a0c #c8440f #f2561d #ff8a2a #ffb43c #ffe26b #fff3a6 #fffbe0'),hot=v=>HOT[clamp(round(v),0,8)];

const plan=keep(seed=>{
  const q=dice(seed,2);
  return {u:q()*256,
    // the bundle: how far off the middle at the hand, how far it gets, how thick, when it starts and when it lets go
    streaks:[-25,-17,-10.5,-5,0,6,12,19,27].map((o,i)=>{const m=abs(o)/27;return {off:o+(o?q.in(-1.4,1.4):0),from:o?[34,9,24,2,0,15,0,29,46][i]+q.in(-5,8):0,to:o?mix(1.02,.72,m)*q.in(.95,1.03):1,fat:o?[1.1,1.9,1,1.5,0,1.7,1,1.6,.9][i]*q.in(.85,1.15):3,late:m*.35+q.in(0,.2),go:3.4+q.in(0,1.1)-m*.7,end:o?q.in(7,9.6)-m*1.6:10.4};}).sort((a,b)=>abs(b.off)-abs(a.off)),
    lines:Array.from({length:8},(_,i)=>({y:(i%2?1:-1)*(16+[0,2,1,3][i>>1]*6+q.in(0,3.5)),x:q.in(-26,64),long:q.in(34,82),v:q.in(13,22),t0:i*.62-.5+q.in(0,.5),life:q.in(4.5,7)})),
    sparks:Array.from({length:17},(_,i)=>({a:i<13?q.in(-.52,.4):q.in(-.95,.85),far:i<13?q.in(48,122):q.in(24,50),hold:q.in(.24,.4),t0:q.in(2.7,3.6),life:q.in(4,10),long:q.in(8,22),fat:q()<.5})),
    chips:Array.from({length:9},()=>{const b=q()<.3;return {a:(b?PI:0)+q.in(-.75,.75),y:q.in(-3,3),far:q.in(16,46),hold:q.in(.16,.32),t0:q.in(3,5),life:q.in(6,13),long:q.in(3,9),beat:q.in(.45,.95),at:q()*6.28};}),
    glints:Array.from({length:3},(_,i)=>({x:TX+[-20,18,-2][i]+q.in(-5,5),y:TY+[9,-15,12][i]+q.in(-4,4),t0:7+i*3+q.in(0,1.4),life:q.in(3.2,5),size:q.in(5,8)-i*.7}))};
});

export function render(n,seed=4){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),glow=new Float32Array(W*H),box=[W,H,0,0],edge=[];
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const white=(x,y,c)=>{put(x,y,c);edge.push(floor(y)*W+floor(x));};
  // light is laid out in spots; only the part of the picture they reach is looked at again in the end
  const shine=(x,y,reach,power)=>{
    const x0=max(1,floor(x-reach)),x1=min(W-2,ceil(x+reach)),y0=max(1,floor(y-reach)),y1=min(H-2,ceil(y+reach));
    box[0]=min(box[0],x0);box[1]=min(box[1],y0);box[2]=max(box[2],x1);box[3]=max(box[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<reach*reach){const k=1-Math.sqrt(d)/reach,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  // a ring round the thrust, seen from the side: `near` -1 draws the half behind it, 1 the half in front
  const ring=(born,life,x0,x1,rx,ry,fat,near)=>{
    const k=(t-born)/life;if(k<=0||k>=1)return;
    const g=1-(1-k)**2.4,X=mix(x0,x1,g),A=rx*mix(.3,1,g),B=ry*mix(.3,1,g),m=round((A+B)*5);
    const spot=a=>[X-sin(a)*A-cos(a)*B*.13,TY+cos(a)*B];
    for(let i=0;i<13;i++){
      const a=(i+grain(i*31+P.u,born*9))/13*TAU,s=sin(a);if(s*near<0)continue;
      const [x,y]=spot(a),L=(near>0?17:10)*(1-k)**1.3*(.4+1.1*grain(i*47+P.u,born*21));
      for(let d=2;d<=L;d++)put(x-d,TY+(y-TY)*(1-.006*d),gold((near>0?9.6:7.4)-5*k-4.5*d/L),d/L>.7?.6:1);
    }
    for(let i=0;i<m;i++){
      const a=i/m*TAU,s=sin(a);if(s*near<0)continue;
      const tear=grain(a*22+P.u+born*30,k*20);if(tear<k*1.2-.3)continue;
      const w=near>0?fat*(1-k)**.8*max(0,s)**1.4*(.6+.6*tear):0,c=cos(a),[x,y]=spot(a);
      for(let d=0;d<=w+.01;d+=.5)put(x+s*d*.8,y-c*d*.5,gold((near>0?12.8:8.6)-6.4*k-d*.9-2.4*(1-tear)*k));
    }
  };

  // speed lines, beside the bundle and in front of the hand: they race on and are drawn out thin
  for(const l of P.lines){
    const age=t-l.t0,k=age/l.life;if(age<0||k>=1)continue;
    const x=HX+l.x+l.v*l.life*.62*(1-(1-k)**1.6),L=l.long*min(1,.35+age*.5)*(1-k)**.6;
    for(let i=0;i<=L;i++){const v=i/L;put(x-i,TY+l.y*(1-.0016*(x-i-HX)),gold(mix(11.6,6.4,k)-7*v),v>.75?.6:1);}
  }
  ring(4.3,7.3,TX+4,TX+34,13,36,6.5,-1);ring(6,7,TX+34,TX+66,6.5,18,4,-1);

  // the bundle: column by column, from where a streak has let go to where its point is
  const cool=max(0,t-3.4)*.55,reach=[.1,.8][t]??1;
  for(const s of P.streaks){
    if(t>=s.end)continue;
    const out=clamp(reach-(t<2?s.late*.45:0)),x0=HX+s.from,x1=x0+(TX+(s.off?0:3)-x0)*s.to*out,xa=x0+(x1-x0)*smooth(s.go,s.end,t)**.9,L=x1-xa;if(L<2)continue;
    for(let x=ceil(xa);x<=x1;x++){
      const v=(x-xa)/L,p=clamp((x-HX)/(TX-HX)),y=TY+s.off*(1-p)**1.3,h=s.fat*(v<.72?(v/.72)**.75:((1-v)/.28)**.6)*(t>4?1-.09*(t-4):1);
      if(h<.5){put(x,y,gold((s.off?10.4:12)-6.5*(1-v)-cool),v<.08?.6:1);continue;}
      for(let d=round(-h);d<=h;d++){const q=abs(d+.2)/h;(s.off?put:white)(x,y+d,gold((s.off?11.2:13.4)-7*(1-v)**1.2-(d>0?3.4:1.4)*q*q-cool));}
    }
  }

  // at the hand the light gathers before it goes
  const spindle=(x,y,ahead,behind,high,v,fall,p=.56)=>{
    for(let j=floor(-high);j<=high;j++)for(let i=floor(-behind);i<=ahead;i++){
      const k=(abs(i)/(i<0?behind:ahead))**p+(abs(j)/high)**p;if(k<1||j===0&&abs(i)<(i<0?behind:ahead))white(x+i,y+j,gold(v-fall*min(1,k)**2.2));
    }
  };
  if(t<2)spindle(HX+4,TY,[22,9][t],[15,6][t],[10,4][t],13.4,5);

  // sparks: needles flung ahead, all force at first, spent in the air
  for(const s of P.sparks){
    const age=t+.5-s.t0;if(age<=0||age>=s.life)continue;
    const k=age/s.life,d=s.far*(1-exp(-s.hold*age)),d0=s.far*(1-exp(-s.hold*max(0,age-.9))),c=cos(s.a),e=sin(s.a),L=max(1.5,min(d,s.long*(1-k)**.8+(d-d0)*.4));
    for(let i=0;i<=L;i++){const m=i/L,x=TX+10+c*(d-i),y=TY+e*(d-i+6)-k*3;put(x,y,hot(8.4-5.2*k-3.6*m));if(s.fat&&k<.5&&m>.1&&m<.6)put(x,y+1,hot(6.4-5*k-3*m));}
  }
  // the point: a spindle of light, longest the way it went, that breathes out once and shrinks to a hair
  const burst=[[88,54,23,.41],[92,44,17,.4],[66,30,12,.42],[47,22,9,.42],[33,16,7,.42],[23,12,5,.42],[15,9,3.6,.4],[9,6,2.6,.4]][t-3];
  if(burst){
    const [a,b,h,p]=burst;spindle(TX,TY,a,b,h,13.8-max(0,t-5)*.5,5.6,p);
    // four short rays between its arms, for two frames only
    if(t<5)for(const [c,s,L] of [[.86,-.5,30],[.86,.5,26],[-.88,-.48,19],[-.88,.48,21]])for(let i=5;i<=L*(t<4?1:.8);i++)white(TX+c*i,TY+s*i,gold(13-6*i/L));
  }
  ring(4.3,7.3,TX+4,TX+34,13,36,6.5,1);ring(6,7,TX+34,TX+66,6.5,18,4,1);

  // slivers of light off the point, each on a straight way of its own, that shorten and turn out of sight
  for(const s of P.chips){
    const age=t-s.t0;if(age<0||age>=s.life)continue;
    const k=age/s.life,d=6+s.far*(1-exp(-s.hold*age)),c=cos(s.a),e=sin(s.a),face=abs(cos(s.at+age*s.beat)),L=s.long*(1-k)**.7*(.4+.6*face);
    if(face>.24)for(let i=0;i<=L;i++)put(TX+c*(d-i),TY+s.y+e*(d-i)-.1*age,gold(mix(11.4,5.4,k)*(.6+.4*face)-i/L*3.2));
  }
  for(const g of P.glints){
    const k=(t-g.t0)/g.life;if(k<0||k>=1)continue;const L=g.size*sin(PI*min(1,k*1.15+.12));
    for(const [a,b,m] of [[1,0,1],[-1,0,.8],[0,-1,.6],[0,1,.55]])for(let i=0;i<=L*m;i++)put(g.x+a*i,g.y+b*i,gold(12.4-6.4*i/L/m-2.5*k));
  }

  // on empty cells beside the white a dark line, so that it stands on a pale ground as well
  const line=((t<7?185:130)<<24|GOLD[2]&0xffffff)>>>0;
  for(const o of edge)for(const p of [o-1,o+1,o-W,o+W])if(!(f.color[p]>>>24)&&p%W>1&&p%W<W-2&&p>2*W&&p<(H-2)*W)f.color[p]=line;

  // the light: amber along the thrust, a flare at the point
  const fade=[.5,.7,.85,.9,.7,.52,.38,.27,.18,.1][t]??0;
  if(fade){
    const a=HX+(TX-HX)*smooth(3.6,9.6,t)**.9,b=HX+8+(TX-HX-8)*reach;
    for(let x=b;x>=a;x-=9)shine(x,TY,25,fade*.6*mix(.45,1,(x-HX)/(TX-HX)));
    if(t<2)shine(HX+4,TY,30,.7-.3*t);
  }
  const flare=[1,.86,.66,.48,.34,.23,.15,.09,.05][t-3]??0;
  if(flare){shine(TX,TY,60,flare);shine(TX+28,TY,44,flare*.7);shine(TX-24,TY,38,flare*.6);}
  for(let j=box[1];j<=box[3];j++)for(let i=box[0];i<=box[2];i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(56*v)|round(18*v)<<8|round(v)<<16;
  }
  return f;
}
