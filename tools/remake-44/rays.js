// A second drawing of weather/god-rays, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the sun out of sight high on the left, its fan of six slanting shafts with their places, widths,
// strengths and slow sway, strands in the light, golden pools on the floor, dust that shows only in a beam; its golds; three
// hundred frames that join. The dark air and the floor of the original are left out.
// New: there is something up there that the light has to get past. Shreds of cloud cross the fan and twigs sway in it, each at
// its own pace, so a gap is closed from one side, narrows to a thread and is opened again behind it. All that is seen comes from
// that one row of gaps: the shaft in the air, softer the further it has come, the pool where it lands, with the same strands in
// it, and every mote of dust, which is bright just as long as it is in the light. Paler shafts stand further back.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=300,{sin,cos,floor,ceil,round,min,max,abs,sqrt,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;
const GOLD=ramp('#a87c36 #c89a44 #d8a94a #e2b855 #eac465 #f2d27a #f6dc8e #fae7a8 #fff2c4');

// ---- the sun and the fan: a place across the fan is its slope off the axis
const SX=-140,SY=-260,AX=cos(.94),AY=sin(.94),LEFT=-.74,STEP=1/2000,N=2400;
const slope=(x,y)=>{const dx=x-SX,dy=y-SY;return (dy*AX-dx*AY)/(dx*AX+dy*AY);},reach=(x,y)=>(x-SX)*AX+(y-SY)*AY;
// where the light of slope a crosses the height y
const land=(a,y)=>SX+(y-SY)*(AX-a*AY)/(AY+a*AX);
const CELL=new Uint16Array(W*H),FAR=new Float32Array(W*H);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){CELL[y*W+x]=clamp(round((slope(x+.5,y+.5)-LEFT)/STEP),0,N-1);FAR[y*W+x]=reach(x+.5,y+.5);}

// ---- the gaps: place, half width, strength, breaths a loop, sway; the height on the floor where the light lands, how deep the pool
const SHAFTS=[
  {c:-.27,h:.03,k:.65,b:1,sw:.006,y:339,d:5},
  {c:-.17,h:.022,k:.55,b:2,sw:.005,y:350,d:5},
  {c:-.07,h:.05,k:1,b:1,sw:.008,y:345,d:8},
  {c:.03,h:.018,k:.6,b:3,sw:.004,y:336,d:3.5},
  {c:.12,h:.042,k:.85,b:2,sw:.007,y:348,d:7},
  {c:.23,h:.026,k:.6,b:1,sw:.005,y:340,d:4.5},
  // further back
  {c:-.355,h:.026,k:.3,b:1,sw:.004,y:331,d:2.5,back:1},
  {c:-.215,h:.017,k:.3,b:2,sw:.003,y:329,d:2,back:1},
  {c:-.005,h:.014,k:.26,b:1,sw:.003,y:329,d:2,back:1},
  {c:.068,h:.016,k:.3,b:2,sw:.003,y:330,d:2,back:1},
  {c:.178,h:.018,k:.28,b:1,sw:.004,y:330,d:2.2,back:1},
];
const plan=keep(seed=>{
  const q=dice(seed*29,1),o=q();
  return {
    // shreds of cloud go right across and are outside the fan when they turn up again; twigs only sway
    shreds:Array.from({length:5},(_,i)=>({p:o+i/5+q.in(-.05,.05),go:i===3?2:1,h:q.in(.036,.074),k:q.in(.8,.97),s:q()*256,back:i>2?1:0})),
    twigs:Array.from({length:7},()=>({c:q.in(-.34,.28),h:q.in(.005,.013),far:q.in(.012,.03),go:1+floor(q()*3),p:q()*TAU,k:q.in(.45,.8)})),
    motes:Array.from({length:330},(_,i)=>{const big=i<14?2:i<90?1:0;return {big,born:floor(q()*LOOP),life:q.in(170,290),x:q.in(-10,W-20),y:q.in(-10,322),vx:q.in(-.05,.2)*(1+big*.7),vy:q.in(-.1,.12)*(1+big*.5),
      ax:q.in(4,13)*(1+big*.5),ay:q.in(3,9)*(1+big*.5),fx:q.in(.012,.03),fy:q.in(.014,.036),p:q()*TAU,o:q()*TAU,spin:q.in(.05,.16),r:q.in(2.4,4.2)};}),
  };
});
const SHARP=new Float32Array(N),SOFT=new Float32Array(N),WHOSE=new Uint8Array(N),BACK=new Float32Array(N);

export function render(n,seed=3){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed),turn=TAU*t/LOOP;
  const glow=(o,k)=>{const l=f.light[o];f.light[o]=min(58,(l&255)+round(54*k))|min(32,(l>>8&255)+round(29*k))<<8|min(4,(l>>16)+round(3*k))<<16;};
  // ---- how much of the light gets through at each slope
  const shut=(a,back)=>{
    let v=1;
    for(const s of P.shreds){if(s.back!==back&&s.back)continue;const c=-.52+.94*wrap(s.p+s.go*t/LOOP,1),q=abs(a-c);if(q<s.h*1.76)v*=1-s.k*smooth(s.h*1.35,s.h*.8,q+(grain((a-c)*620+s.s,s.s*3+6*sin(turn))-.5)*s.h*.8);}
    if(!back)for(const w of P.twigs){const q=abs(a-w.c-w.far*sin(w.go*turn+w.p));if(q<w.h)v*=1-w.k*smooth(w.h,w.h*.35,q);}
    return v;
  };
  SHARP.fill(0);BACK.fill(0);WHOSE.fill(255);
  const now=SHAFTS.map((s,j)=>{
    const c=s.c+s.sw*sin(turn+j*1.3),h=s.h*(1+.15*sin(s.b*turn+j)),T=s.back?BACK:SHARP;let all=0;
    for(let i=max(0,ceil((c-h*1.3-LEFT)/STEP)),i1=min(N-1,floor((c+h*1.3-LEFT)/STEP));i<=i1;i++){
      const a=LEFT+i*STEP,q=abs(a-c)/h;if(!s.back)WHOSE[i]=j;if(q>=1)continue;
      const strand=.42+1.0*smooth(.25,.78,grain(a*760+j*61+9*sin(turn+j),j*37+11*cos(turn+j*2)))*(.75+.5*grain(a*2300+j*17,j*29+8*sin(turn)));
      const v=s.k*(1-q*q)**.9*strand*shut(a,s.back||0);T[i]+=v;all+=v;
    }
    return {...s,c,h,all:all*STEP/(h*s.k)};
  });
  // the further it has come, the softer: an evened-out row to go over to
  const even=(from,to,k)=>{let sum=0;for(let i=-k;i<N;i++){if(i+k<N)sum+=from[i+k];if(i-k-1>=0)sum-=from[i-k-1];if(i>=0)to[i]=max(0,sum)/(2*k+1);}};
  even(SHARP,SOFT,13);
  // ---- the shafts in the air, with thin dust hanging in them
  const rx=13*sin(turn),ry=13*cos(turn),open=now.reduce((s,v)=>s+(v.back?0:v.all*v.k),0)/3;
  for(let y=0;y<354;y++)for(let x=0;x<W;x++){
    const o=y*W+x,i=CELL[o],s0=SHARP[i],s1=SOFT[i],b=BACK[i];if(s0+s1+b<=.02)continue;
    const r=FAR[o],soft=smooth(330,760,r),fall=clamp(1.3-(r-300)/900,.45,1.12),own=WHOSE[i],foot=own<255?now[own].y:340;
    const air=.8+.4*grain(x*.42+rx,y*.42+ry)*(.5+grain(x*.9-ry,y*.9+rx+90));
    const e=mix(s0,s1,soft)*smooth(foot+3,foot-9,y)*fall*air+b*smooth(333,322,y)*fall*air*.8;const lv=floor(e*20+.5)/20;if(lv<=0)continue;
    over(f.color,o,GOLD[clamp(floor(2.4+lv*3.2),2,6)],min(.54,.02+lv*.44));glow(o,min(1,lv*.6));
  }
  // ---- the pools: the same light where it lands, seen flat along the floor, and what the floor gives back around them
  for(const s of now){
    const x0=land(s.c,s.y),half=abs(land(s.c+s.h,s.y)-land(s.c-s.h,s.y))/2,T=s.back?BACK:SHARP,lit=clamp(s.all*1.5)*s.k;
    for(let y=ceil(s.y-s.d*2.4);y<=min(H-1,s.y+s.d*2.4);y++){
      const v=(y-s.y)/s.d;
      for(let x=max(0,ceil(x0-half*2)),x1=min(W-1,floor(x0+half*2));x<=x1;x++){
        const o=y*W+x,rough=grain(x*1.1,y*4.4),fray=grain(x*2.6+40,y*7)-.5,u=(x-x0+v*s.d*.9)/half,far=u*u/3.6+v*v/5.4;
        if(far<1){const g=lit*(1-far)**2*(.7+.6*rough)*.5;const lv=floor(g*20+.5)/20;if(lv>0){over(f.color,o,GOLD[3],lv*.5);glow(o,lv*.5);}}
        // it has no rim: it thins out, broken by the unevenness of the ground
        const w=1.12-v*v+fray*.7;if(w<=0)continue;const q=u/sqrt(min(1,w))*(1+fray*.24);if(abs(q)>=1)continue;
        // slopes run the other way than x does
        const i=clamp(round((s.c-q*s.h-LEFT)/STEP),2,N-3),e=(T[i-2]+T[i]+T[i+2])/3*smooth(0,.9,w)*(.6+.7*rough)*1.3,lv=floor(min(1.25,e)*16+.5)/16;if(lv<=0)continue;
        over(f.color,o,GOLD[clamp(floor(2.4+lv*5.4),2,8)],min(.72,lv*.68));glow(o,min(1,lv*.8));
      }
    }
  }
  // ---- the glare where the light comes in, as strong as the gaps are open
  for(let y=0;y<130;y++)for(let x=0;x<150;x++){const d=1-sqrt(((x+20)/165)**2+((y+20)/145)**2);if(d<=0)continue;const k=floor(d*d*(.45+.5*open)*16+.5*grain(x*.8,y*.8)+.3)/16;if(k>0){over(f.color,y*W+x,GOLD[3],k*.3);glow(y*W+x,k*.5);}}
  // ---- dust: it wanders on its own, and is seen only while it is in a shaft
  for(const m of P.motes){
    const age=wrap(t-m.born,LOOP);if(age>=m.life)continue;
    const x=m.x+m.vx*age+m.ax*sin(age*m.fx+m.p),y=m.y+m.vy*age+m.ay*sin(age*m.fy+m.o),X=round(x),Y=round(y);if(X<1||Y<1||X>=W-1||Y>=H-26)continue;
    const o=Y*W+X,i=CELL[o],r=FAR[o],e=(mix(SHARP[i],SOFT[i],.5)+BACK[i]*.7)*clamp(1.3-(r-300)/900,.45,1.12)*smooth(0,26,age)*smooth(m.life,m.life-26,age);if(e<.09)continue;
    const k=clamp(e*1.35)*(.74+.26*sin(age*m.spin+m.p));
    if(m.big===2){
      // a few close by, out of focus
      const R=m.r;for(let b=-ceil(R);b<=ceil(R);b++)for(let a=-ceil(R);a<=ceil(R);a++){const d=sqrt(a*a+b*b)/R,p=X+a,q=Y+b;if(d>1||p<0||q<0||p>=W||q>=H)continue;const v=d>.75?.16:d>.4?.3:.42;over(f.color,q*W+p,GOLD[d>.6?5:7],k*v);glow(q*W+p,k*v*.8);}
      continue;
    }
    // a bright grain with its own deep gold side under it, so that it stands on a pale ground too
    over(f.color,o+W,GOLD[1],min(.8,k));over(f.color,o,GOLD[k>.4?8:k>.2?7:5],min(1,.4+k));glow(o,k*.7);for(const d of [-1,1,-W])glow(o+d,k*.35);
    if(m.big){const a=min(.8,k*.95);over(f.color,o+1,GOLD[7],a);over(f.color,o+W,GOLD[6],a);over(f.color,o+W+1,GOLD[1],a);if(k>.55)for(const d of [-1,-W,2,W*2]){over(f.color,o+d,GOLD[4],(k-.35)*.9);glow(o+d,k*.4);}}
  }
  return f;
}
