// A second drawing of arcane/arcane-beam, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a violet beam that stands between the hand and the target, a white heart, three strands twisting
// round it, pulses running out along it, a flare with turning rays at the hand, an end that sprays sparks up and back,
// rings, vapour and motes; the violets, the places, the sizes; thirty-six frames, round and round.
// New: the beam is a rope of light with a hollow in it. The strands go behind the heart and come round in front of it, and
// twice in a round the hand draws breath and sends a surge down it: it swells the rope as it passes, gathers speed, and
// strikes the target on frames 3 and 21, when the target is pushed. What strikes it spreads on it, turns back and falls.
// The heart is thin, so the beam is violet and not white. The caster and the target are not drawn.
// `halves` gives the far strands and the tube behind them, and the heart, near strands and sparks in front; `render` puts the
// one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=528,H=200,LOOP=36,HX=82,HY=120,L=336,EX=418,FLOOR=168,FULL=12,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const ARC=ramp('#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff'),arc=v=>ARC[clamp(round(v),0,7)];
// the light it gives, taken from its own ink; little green in it, so it does not bleach a pale ground
const LAMP=[(ARC[4]&255)*.5,(ARC[4]>>>8&255)*.22,(ARC[4]>>>16&255)*.52];
const wrap=(v,m)=>((v%m)+m)%m;
// the two surges: when they strike, and how long they are on their way
const STRIKES=[3,21],WAY=9;

const plan=keep(seed=>{
  const q=dice(seed,331);
  return {
    sparks:Array.from({length:130},(_,i)=>{const strong=i<76,at=strong?STRIKES[i&1]+q.in(-.4,2.6):q.in(0,LOOP),a=PI*1.5+q.in(-1.75,.5),v=q.in(4.6,17)*(strong?1.08:.8);return {at,vx:cos(a)*v,vy:sin(a)*v-2,life:q.in(6,16),fat:q()<.4};}),
    jets:Array.from({length:9},(_,i)=>({a:PI+(i-4)*.35+q.in(-.1,.1),long:q.in(13,24),beat:floor(q.in(2,5)),ph:q()*TAU,bend:q.in(-.5,.5)})),
    gather:Array.from({length:22},(_,i)=>({at:i<14?STRIKES[i&1]-WAY-q.in(1,6):q.in(0,LOOP),a:q()*TAU,far:q.in(22,42),dur:q.in(5,8),turn:q.in(-.9,.9)})),
    motes:Array.from({length:22},(_,i)=>({at:(i+q())/22*LOOP,d:q.in(20,L-30),side:q()<.5?-1:1,v:q.in(1.2,3.6),out:q.in(.35,1),life:q.in(9,18),ink:q()<.5?6:5})),
    mist:Array.from({length:8},(_,i)=>({at:(i+q())/8*LOOP,x:q.in(-18,6),up:q.in(26,52),r:q.in(6,11),life:q.in(22,34),u:q()*256,v:q()*256})),
    u:q()*256,
  };
});

export function halves(n,seed=10){
  const t=wrap(floor(n),LOOP),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=L;i++)put(f,mix(x,X,i/L),mix(y,Y,i/L),ink(i/L),k*(1-i/L*.6));};
  const P=plan(seed),ph=t/LOOP;
  const surges=STRIKES.map(s=>{const g=wrap(t-s+WAY,LOOP);return g<=WAY?{d:L*(g/WAY)**1.35,k:1-.25*g/WAY}:null;}).filter(Boolean),blow=STRIKES.reduce((m,s)=>max(m,exp(-wrap(t-s,LOOP)/3)),0),breath=STRIKES.reduce((m,s)=>{const g=wrap(t-s+WAY+18,LOOP)-18;return max(m,g<0?exp(-((g/2.6)**2)):exp(-g/1.4));},0);

  // the rope, column by column: how thick it is there, how it sways, and what lies at each height
  for(let d=0;d<=L;d++){
    const x=HX+d;let swell=0;for(const s of surges){const e=d-s.d;swell=max(swell,s.k*(e>0?exp(-((e/9)**2)):exp(e/34)));}
    const w=FULL*min(1,(d+8)/20)*(1+.1*sin(d*.175-ph*TAU*8))+swell*5.5,mid=HY+.5+1.1*sin(d*.031-ph*TAU*2)*min(1,d/40)*(1-d/L*.6),run=wrap(d/80-ph*4,1),pulse=run<.2?1-run/.2:0,heart=1.9+1.1*pulse+swell*2.4+.5*sin(d*.4-ph*TAU*12);
    for(let j=-ceil(w*1.3);j<=w*1.3;j++){
      const v=(j+.5)/w,a=abs(v),y=floor(mid+j);if(a>1.24)continue;
      // the tube of light it runs in: thin at the edge, where it frays
      const fray=grain(d*1.1-t*(256/LOOP)*2,j*9+P.u);
      if(a>1){if(fray>.35+(a-1)*2.2)put(back,x,y,ARC[a>1.1?2:3],.7);}
      else put(back,x,y,arc(4.1-a*1.4+pulse*.8+swell),.62+.2*a);
    }
    for(let s=0;s<3;s++){
      const a=d*.0849-ph*TAU*6+s*TAU/3,near=cos(a),y=mid+sin(a)*w*.78,h=w*(.2+.075*near);
      for(let j=-ceil(h);j<=h;j++){const e=abs(j)/max(1,h);if(e>1)continue;if(near<=0)put(back,x,y+j,arc(2.6+near*.8-e+swell));else put(front,x,y+j,arc(e>.72?3.2:4.6+near*1.2-e+(near>.8&&j<0&&e<.5?1:0)+swell*1.4+pulse*.6),near<.18?.6:1);}
    }
    const lit=[];for(let j=-ceil(heart+2);j<=heart+2;j++){const e=abs(j+.5);if(e<=heart+1.8)lit.push([j,e]);}
    // the strands that have come round cover part of the heart
    for(const [j,e] of lit){const y=floor(mid+j);let hid=false;for(let s=0;s<3;s++){const a=d*.0849-ph*TAU*6+s*TAU/3;if(cos(a)>.45&&abs(sin(a)*w*.78-j)<w*(.2+.075*cos(a))-.6)hid=true;}if(!hid||swell>.6)put(front,x,y,e<heart?ARC[7]:e<heart+1?ARC[6]:ARC[5]);}
    if(!(d&3))shine(x,mid,w*2.2+9,.32+.06*pulse+.26*swell);
  }

  // the hand: light drawn in, a bud that fills and is emptied, turning rays
  for(const p of P.gather){const g=wrap(t-p.at,LOOP);if(g>=p.dur)continue;const go=u=>{const r=p.far*(1-u*u)+5,a=p.a+p.turn*u;return [HX+cos(a)*r,HY+sin(a)*r];},u=g/p.dur,[x,y]=go(u),[X,Y]=go(max(0,u-.2));trail(front,x,y,X,Y,smooth(0,.3,u),v=>arc(7-v*3));}
  const bud=8.4+3.6*breath+.8*sin(ph*TAU*6);
  for(let i=0;i<4;i++){const a=ph*TAU*2.5+i*TAU/4,l=bud+5+5*abs(sin(ph*TAU*3+i))+6*breath;for(let r=bud-2;r<l;r+=.6){const u=(r-bud)/(l-bud),h=u<.35?1:0;for(let d=-h;d<=h;d++)put(front,HX+cos(a+u*.25)*r-sin(a)*d,HY+sin(a+u*.25)*r+cos(a)*d,arc(6.6-u*2.4));}}
  for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++){const r=hypot(i,j),a=atan2(j,i),e=r/bud;if(e>1.18)continue;const curl=wrap(a/TAU*3+r*.07-ph*5,1);put(front,HX+i,HY+j,e>1?ARC[2]:e>.84?ARC[4]:e<.34+.16*breath?ARC[7]:curl<.32?ARC[6]:curl<.62?ARC[5]:ARC[4],e>1?.7:1);}
  shine(HX,HY,46+18*breath,.5+.3*breath);

  // the end: rings that open on the target seen from the side, light that spreads and turns back, a hot heart
  for(let k=0;k<5;k++){
    const strong=k>2,u=strong?wrap(t-STRIKES[k-3],LOOP)/9:wrap(ph*3+k/3,1);if(u>=1)continue;
    const r=6+(strong?44:30)*(1-(1-u)**3),w=max(1,(strong?5:3)*(1-u));
    for(let j=-ceil(r+3);j<=r+3;j++)for(let i=-ceil(r*.5+3);i<=r*.5+3;i++){const e=abs(hypot(i/.46,j)-r);if(e>w/2+.8)continue;if(u>.4&&grain(atan2(j,i/.46)*30+k*40,u*20)<(u-.4)*1.5)continue;put(i<0?front:back,EX-2+i,HY+j,arc((u<.3?6.6:5.4)-u*2.4-(e>w/2?1.6:0)),1.15-u);}
  }
  for(const p of P.jets){
    const l=(p.long*(.55+.45*abs(sin(ph*TAU*p.beat+p.ph)))+16*blow),c=cos(p.a),s=sin(p.a);
    for(let r=4;r<l;r+=.6){const u=r/l,a=p.a+p.bend*u*u,h=(1-u)*2.6;for(let d=-h;d<=h;d++)put(front,EX+cos(a)*r-s*d,HY+sin(a)*r+c*d,arc(6.9-u*2.6-abs(d)*.6),u>.75?.75:1);}
  }
  const hot=8.6+4*blow;for(let j=-16;j<=16;j++)for(let i=-14;i<=14;i++){const e=hypot(i*1.25,j)/(hot*(1+.1*sin(atan2(j,i)*3+t*.7)+.08*sin(atan2(j,i)*8-t*1.9)));if(e<1.2)put(front,EX+i,HY+j,e>1?ARC[3]:e>.78?ARC[4]:e>.55?ARC[5]:e>.36?ARC[6]:ARC[7],e>1?.7:1);}
  shine(EX,HY,62+20*blow,.55+.3*blow);

  // sparks off the end: up and back, slowed by the air, down in an arc, one hop on the floor
  for(const p of P.sparks){
    const g=wrap(t-p.at,LOOP);if(g>=p.life)continue;
    const at=v=>{const s=(1-exp(-v*.073))/.073,y=HY+p.vy*s+.5*v*v;return [EX-4+p.vx*s,y>FLOOR-2?FLOOR-2-min(9,(y-FLOOR+2)*.35)*max(0,1-v/p.life):y];},[x,y]=at(g),[X,Y]=at(max(0,g-.7)),u=g/p.life;
    trail(front,x,y,X,Y,min(1,(1-u)*2.4),v=>arc(7-u*2.6-v*2.4));if(p.fat&&u<.55)put(front,x+1,y,arc(5.6-u*2));
  }
  for(const p of P.mist){
    const g=wrap(t-p.at,LOOP);if(g>=p.life)continue;
    const u=g/p.life,x=EX+p.x-u*13,y=HY-8-p.up*(1-(1-u)**1.7),r=p.r*(.7+.9*u);
    for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r);i<=r;i++){const d=(i*i+j*j)/(r*r),f=grain(p.u+i*2.3,p.v+j*2.3+g*1.5);if(d<1&&f>.22+d*.4+u*.38)put(back,x+i,y+j,ARC[j<0&&f>.62?4:3],.5*sin(u*PI)*(1-d*.5));}
  }
  for(const p of P.motes){
    const g=wrap(t-p.at,LOOP);if(g>=p.life)continue;
    const u=g/p.life,x=HX+p.d+g*p.v,y=HY+p.side*(FULL+2+p.out*g*(1-u*.4));if(x>EX-6)continue;
    trail(front,x,y,x-2-p.v*(1-u),y-p.side*.4,min(1,(1-u)*2)*smooth(0,.12,u),v=>arc(p.ink-u*1.5-v*2));
  }
  shine(EX,FLOOR-2,60,.24+.14*blow,1.5);shine(HX+L/2,FLOOR-2,70,.1,2.2);
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=10){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
