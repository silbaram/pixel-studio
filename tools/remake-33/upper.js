// A second drawing of melee/uppercut, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a heavy curve that starts on the floor, bows out past the face and ends at the top, where a
// comic star bursts in the fourth frame, pops past its size, holds and turns a little; ten spikes long and short, burst
// lines round it, a ring, twinkles, sparks; bold dark outline, orange, yellow and white; 26 frames, nothing outside.
// New: it is drawn like a printed comic, in flat tones with a brush line of uneven weight. The curve is torn into tongues
// at the floor and runs dry upward into the star. The star leaps out a third too large, is thrown back, swings in, and
// does not shrink away at the end: a hole opens in its middle and leaves the ten points, which part and go out one by one.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=264,H=256,OX=96,OY=220,LAST=26,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,sqrt,PI}=Math,TAU=PI*2;
const INK=ramp('#2a0a08')[0],FIRE=ramp('#3a1408 #5a1f0c #7a2a10 #a03d15 #c4501a #dc6c20 #f08a2a #f9aa38 #ffc94a #ffdf76 #fff2a8 #fffadc #ffffff'),fire=v=>FIRE[clamp(round(v),0,12)];
// the way of the fist: a circle from the floor in front up to the top; `u` runs from 0 to SPAN
const CX=OX+16,CY=OY-50,R=54,A0=1.08,SPAN=2.5,SX=OX+29,SY=OY-106;

const plan=keep(seed=>{
  const q=dice(seed,9);
  return {u:q()*256,v:q()*256,
    tongues:Array.from({length:4},()=>q.in(.3,1)),
    spikes:Array.from({length:10},(_,i)=>({a:i/10*TAU-PI/2+q.in(-.12,.12),L:i%2?q.in(22,29):q.in(35,45),in:q.in(15,18.5),go:q.in(8,9.8),life:q.in(3.4,5)})),
    lines:Array.from({length:9},(_,i)=>({a:(i+q.in(.15,.85))/9*TAU,r:q.in(46,53),L:q.in(15,29),fat:q.in(1.1,1.9),t0:3.5+q.in(0,1.1)})),
    arcs:Array.from({length:3},(_,i)=>({a:(i+q.in(.1,.6))/3*TAU,half:q.in(.45,.8),off:q.in(-3,5)})),
    rise:[[70,34,40,0],[80,62,24,.7],[-10,84,22,1.1],[62,14,26,.3],[-22,52,30,1.6]].map(([x,y,L,t0])=>({x:x+q.in(-3,3),y,L,t0:t0+q.in(0,.4)})),
    kick:Array.from({length:7},(_,i)=>({a:i<4?-q.in(.12,.75):-PI+q.in(.15,.8),far:q.in(12,30),L:q.in(6,13),t0:q.in(-.2,.8),life:q.in(3.5,6)})),
    sparks:Array.from({length:18},()=>({a:-PI/2+q.in(-1.7,1.7),far:q.in(38,96),hold:q.in(.22,.36),t0:q.in(2.9,3.8),life:q.in(5,12),long:q.in(8,20),fat:q()<.55})),
    stars:Array.from({length:4},(_,i)=>{const a=[-2.5,-.5,.55,2.75][i]+q.in(-.25,.25),d=q.in(52,64);return {x:SX+cos(a)*d,y:SY+sin(a)*d*.9,size:q.in(7,10)-i*.6,t0:5.4+[2.4,0,5,1.1][i]+q.in(0,1),life:q.in(5,7.5)};})};
});

export function render(n,seed=11){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),glow=new Float32Array(W*H),box=[W,H,0,0],tone=new Float32Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,reach,power)=>{
    const x0=max(1,floor(x-reach)),x1=min(W-2,ceil(x+reach)),y0=max(1,floor(y-reach)),y1=min(H-2,ceil(y+reach));
    box[0]=min(box[0],x0);box[1]=min(box[1],y0);box[2]=max(box[2],x1);box[3]=max(box[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<reach*reach){const k=1-sqrt(d)/reach,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  // a shape in flat tones with a brush line round it: `at` gives the tone of a cell or -1, `heavy` the width of the line,
  // which swells to the lower right as if the shape were lit from the upper left. Only its own frame is looked at
  const inked=(x0,y0,x1,y1,heavy,at)=>{
    const b=ceil(heavy)+1;x0=max(2,floor(x0)-b);y0=max(2,floor(y0)-b);x1=min(W-3,ceil(x1)+b);y1=min(H-3,ceil(y1)+b);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)tone[j*W+i]=at(i+.5,j+.5);
    const near=[];for(let j=-b;j<=b;j++)for(let i=-b;i<=b;i++){const d=hypot(i,j)-(i+j<0?.85:0);if(d>0&&d<=heavy)near.push(j*W+i);}
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const o=j*W+i;if(tone[o]>=0){f.color[o]=fire(tone[o]);continue;}
      for(const n of near){const p=o+n,x=i+((n+b*W+b)%W)-b;if(x>=x0&&x<=x1&&p>=y0*W&&p<(y1+1)*W&&tone[p]>=0){f.color[o]=INK;break;}}
    }
  };
  const wedge=(x,y,a,L,fat,v,fall,heavy)=>{const c=cos(a),d=sin(a);inked(min(x,x+c*L)-fat,min(y,y+d*L)-fat,max(x,x+c*L)+fat,max(y,y+d*L)+fat,heavy,(i,j)=>{const e=((i-x)*c+(j-y)*d)/L,q=abs((j-y)*c-(i-x)*d);return e<0||e>1||q>max(.55,fat*min(1,e*5+.3)*(1-e)**.8)?-1:v-fall*e;});};

  // lines that rise beside the curve while it goes up, and a few that are kicked off the floor
  for(const l of P.rise){
    const age=t-l.t0,k=age/5;if(age<0||k>=1)continue;
    const y=OY-l.y-62*(1-(1-k)**1.8),L=l.L*min(1,.4+age*.4)*(1-k)**.7;
    for(let i=0;i<=L;i++)put(OX+l.x,y+i,fire(mix(11.6,7,k)-6.5*i/L),i>L*.7?.6:1);
  }
  for(const s of P.kick){
    const age=t+.5-s.t0,k=age/s.life;if(age<=0||k>=1)continue;
    const d=10+s.far*(1-exp(-.5*age)),c=cos(s.a),e=sin(s.a),L=s.L*(1-k)**.7;
    for(let i=0;i<=L;i++)put(OX+38+c*(d-i),OY-3+e*(d-i),fire(mix(8,3.4,k)-3*i/L));
  }

  // the curve: tones side by side, the light one outside; at the floor it is torn into tongues
  const gone=smooth(3.6,10.4,t),head=SPAN*([.17,.7,.97][t]??1.02);
  if(gone<1){
    const wide=u=>{const v=u/head;return 29*min(1,head/1.5)**.7*(.4+.6*smooth(0,.62,v))*(1-.12*smooth(.7,1,v))*(1-.42*gone);};
    const end=q=>{const m=q*2.9+.3,i=floor(m),w=abs((m-i)*2-1);return SPAN*gone*1.12+([0,.62,.2,.85][i%4]*(.6+.6*P.tongues[i%4])+w**1.6*(.3+.9*P.tongues[i%4]))*min(1,head/1.7)*(1-.5*gone);};
    // the front is blunt and leans outward, the way a fist goes
    const front=q=>head-(t<3?.5*abs(q-.26)**1.6*min(1,head):0);
    inked(CX-6,CY-R,CX+R,OY,3.1,(x,y)=>{
      if(y>OY-1)return -1;
      const dx=x-CX,dy=y-CY,r=hypot(dx,dy);if(r>R||r<R-30)return -1;
      const u=A0-atan2(dy,dx);if(u<0||u>head)return -1;
      const w=max(2.6,wide(u)),q=(R-r)/w;if(q>1||u<end(q)||u>front(q))return -1;
      if(grain((R-r)*5+P.u+70,u*13+P.v)<.34-.3*u/head+.22*gone)return -1; // dry strokes of the brush
      const g=(grain((R-r)*3+P.u,u*20+P.v)-.5)*.16,k=q+g+.16*gone+(u<end(q)+.12?.18:0);
      return t<3&&k<.3?12:k<.15?12:k<.38?9.4-.8*gone:k<.68?6.4-gone:k<.88?4.2-gone:2.4;
    });
  }

  const boom=t-3;
  // the ring: three bows that fly out from behind the star
  if(boom>0&&boom<5){
    const k=boom/5,r=mix(30,64,1-(1-k)**2);
    for(const s of P.arcs){
      const m=ceil(r*s.half*4);
      for(let i=0;i<=m;i++){const e=2*i/m-1,a=s.a+e*s.half*(1-.4*k),w=5.5*(1-k)**1.2*(1-abs(e)**1.5),c=cos(a),d=sin(a);if(w<.3)continue;for(let o=0;o<=w;o+=.5)put(SX+c*(r+s.off-o),SY+d*(r+s.off-o),fire(mix(12.4,6.6,k)-o*.8-2*abs(e)));}
    }
  }
  // burst lines, thick where they begin
  for(const l of P.lines){
    const age=t-l.t0+.5,k=age/4.8;if(age<=0||k>=1)continue;
    const r=l.r+22*(1-(1-k)**2);wedge(SX+cos(l.a)*r,SY+sin(l.a)*r,l.a,l.L*(1-k)**.45+2,l.fat*(1-k)+.4,mix(12.4,9,k),4,k<.5?1.5:1);
  }

  // the star: ten points; it leaps out too far, is thrown back and swings in, then opens from the middle
  const pop=[1.02,1.34,.88,1.13,.96,1.03][boom]??1;
  if(boom>=0&&boom<12){
    const turn=.05*boom,flash=boom===0,pts=[];
    P.spikes.forEach((s,i)=>{const b=P.spikes[(i+1)%10],a2=i===9?b.a+TAU:b.a,gap=p=>t<=p.go?0:.3+.7*(1-(1-clamp((t-p.go)/p.life))**1.5),slim=max(0,t-9);pts.push({a:s.a+turn,L:s.L*pop+slim*1.6,hole:gap(s)*(s.L*pop+slim*1.6)},{a:(s.a+a2)/2+turn,L:s.in*(.5+.5*pop)});});
    const edge=(th,k1,k2)=>{ // how far out the outline lies in this direction, and how far the hole of this point reaches
      th=((th-pts[0].a)%TAU+TAU)%TAU+pts[0].a;
      let i=min(19,floor((th-pts[0].a)/TAU*20));while(i>0&&th<pts[i].a)i--;while(i<19&&th>=pts[i+1].a)i++;
      const p=pts[i],q=pts[(i+1)%20],b=i===19?q.a+TAU:q.a,r1=p.L*(i%2?k2:k1),r2=q.L*(i%2?k1:k2);
      return [r1*r2*sin(b-p.a)/(r1*sin(th-p.a)+r2*sin(b-th)),(i%2?q:p).hole];
    };
    const far=47*pop+6;
    inked(SX-far,SY-far,SX+far,SY+far,boom>8?2.2:3.3,(x,y)=>{
      const dx=x-SX,dy=y-SY,d=hypot(dx,dy);if(d>far)return -1;
      const th=atan2(dy,dx),[e,hole]=edge(th,1,1);if(d>e||d<hole)return -1;
      if(flash)return d<edge(th,.8,.86)[0]?12:9.4;
      if(d<edge(th,.4,.62)[0])return boom<2?12:11.4;
      if(d<edge(th,.7,.82)[0])return 8.6;
      return dx*.5+dy*.85>d*.35?4.4:6.3;
    });
  }

  // small stars, with a line of their own, one after the other
  for(const s of P.stars){
    const k=(t-s.t0)/s.life;if(k<0||k>=1)continue;
    const L=s.size*(k<.2?1.25:1-.75*smooth(.3,1,k));if(L<2)continue;
    inked(s.x-L,s.y-L*1.2,s.x+L,s.y+L*1.2,1.4,(x,y)=>{const q=(abs(x-s.x)/L)**.62+(abs(y-s.y)/L/1.2)**.62;return q>1?-1:q<.72?12:9.4;});
  }
  // sparks: needles flung up and out, spent in the air
  for(const s of P.sparks){
    const age=t+.5-s.t0;if(age<=0||age>=s.life)continue;
    const k=age/s.life,d=s.far*(1-exp(-s.hold*age)),d0=s.far*(1-exp(-s.hold*max(0,age-.9))),c=cos(s.a),e=sin(s.a),L=max(1.5,min(d,s.long*(1-k)**.8+(d-d0)*.4)),steep=abs(e)>abs(c);
    for(let i=0;i<=L;i++){const m=i/L,x=SX+c*(26+d-i),y=SY+e*(26+d-i)*.94;put(x,y,fire(11.6-5.4*k-4*m));if(s.fat&&k<.6&&m>.1&&m<.6)put(x+(steep?1:0),y+(steep?0:1),fire(8.6-5*k-3*m));}
  }

  // the light: orange, along the curve while it rises and round the star
  const rise=[.35,.8,.9,.6,.42,.3,.2,.12,.07][t]??0;
  if(rise)for(let u=max(.1,SPAN*gone);u<=head;u+=.18)shine(CX+cos(A0-u)*(R-10),CY+sin(A0-u)*(R-10),30,rise*(.35+.65*u/SPAN));
  const blaze=[1,.95,.76,.66,.56,.46,.36,.27,.19,.12,.07][boom]??0;
  if(blaze)shine(SX,SY,84,blaze);
  for(let j=box[1];j<=box[3];j++)for(let i=box[0];i<=box[2];i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(72*v)|round(16*v)<<8|round(2*v)<<16;
  }
  return f;
}
