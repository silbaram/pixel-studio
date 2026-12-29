// projectiles/rocket drawn anew at twice its size: a rocket in flight that loops every 36 frames.
// Kept from the original: the canvas and where the rocket is, steel with a red nose and band, swept fins, a jet of
// 44 cells with four shock diamonds and its flicker, the paces of the smoke, 72 puffs in a loop, the slight bob.
// New: a turned hull with seams, rivets and a third fin towards us; diamonds that a surge runs through; smoke that
// leaves the flame as a thin hot column, swells late and comes apart. No puff keeps the shape of a disc: the air
// that carries them all is stirred, and what is stirred in it travels with it. Haze is in the light only.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=576,H=152,AXIS=85,LOOP=36,BELL=476,NOSE=533,JET=44,X0=14,X1=462,TAU=Math.PI*2;
const FIRE=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffc23d #ffe26b #fff3a6 #ffffff'),STEEL=ramp('#0f0d16 #25243a #3e4058 #61667f #8e97b0 #c4cce0 #f2f6ff');
const PAINT=ramp('#3a0d14 #7c1a22 #bd2f2c #ec5a45 #ff9b7e #ffe0d0'),LINE=ramp('#100d17')[0];
const SMOKE=ramp('#2b2733 #3d3846 #5a5463 #7e7887 #a7a1ad #d0cad2 #f1ecee'),LIT=ramp('#3a1c22 #6e2f2a #b04a2c #e8742f #ffa24a #ffd078 #fff0b8');
const wrap=v=>((v%LOOP)+LOOP)%LOOP,sway=n=>Math.round(1.25*Math.sin(TAU*n/LOOP));
const blend=(a,b,k)=>(0xff000000|[16,8,0].reduce((c,s)=>c|Math.round(mix(a>>>s&255,b>>>s&255,k))<<s,0))>>>0;
const TONES=Array.from({length:15},(_,i)=>i/14).map(k=>SMOKE.map((c,i)=>blend(c,LIT[i],k)));
// How far the air has carried something after `age` frames, and the way back.
const gone=age=>8*age+60*(1-Math.exp(-.1*age));
const AGE=Float32Array.from({length:W},(_,x)=>{let a=0,b=60;const d=BELL-30-x;if(d<=0)return 0;for(let i=0;i<24;i++){const m=(a+b)/2;if(gone(m)<d)a=m;else b=m;}return a;});

const seeded=keep(seed=>{
  const q=dice(seed,37),r=q.in,many=(n,make)=>Array.from({length:n},(_,i)=>make(i));
  return {
    u:q()*256,v:q()*256,w:q()*256,
    puffs:many(72,i=>({at:i/2,x:r(-4,2),y:r(-1.2,1.2),push:r(5,7),fan:r(-1.35,1.35),lift:r(.0067,.0178),turn:q()*TAU,size:q()<.25?r(27,35):r(15,24),flat:r(.74,1),life:r(33,43),tone:r(-.09,.09),cool:r(.115,.15)})),
    sparks:many(26,i=>({at:i*LOOP/26+r(-.4,.4),x:r(4,34),y:r(-3,3),vx:r(1,11),vy:r(-3.2,2.8),life:r(6,14)})),
    embers:many(12,i=>({at:i*LOOP/12+r(-.5,.5),y:r(-1,1),vx:r(3,8),vy:r(-2.6,1.8),life:r(18,31),beat:q()*TAU}))
  };
});

export function render(n,seed=5){
  n=wrap(Math.floor(n));
  const S=seeded(seed),color=new Uint32Array(W*H),light=new Uint32Array(W*H),f={w:W,h:H,color,light};
  const up=sway(n),mid=AXIS+up,roll=dice(seed*131+n,38),long=JET*(.86+.28*roll()),fat=.93+.14*roll();

  // ---- the smoke. The stir is a field of its own: it is carried along at the pace of the smoke and grows with it
  const wide=X1-X0,dx=new Float32Array(wide*H),dy=new Float32Array(wide*H),thick=new Float32Array(wide*H),bright=new Float32Array(wide*H),warm=new Float32Array(wide*H),weight=new Float32Array(wide*H);
  for(let y=0;y<H;y++)for(let x=0;x<wide;x++){
    const age=AGE[x+X0],born=(n-age)*256/LOOP,big=smooth(1,20,age),i=y*wide+x,v=(y-AXIS)/(.6+big*.5);
    const a=grain(born+S.u,v*1.15+S.v),b=grain(born*2+S.w,v*1.3+S.u),c=grain(born*4+S.v,v*2.6+S.w);
    dx[i]=((a-.5)*17+(c-.5)*7)*(.22+big*.95);dy[i]=((b-.5)*17+(c-.5)*8)*(.22+big*.95);
  }
  for(const p of S.puffs)for(let age=wrap(n-p.at);age<p.life;age+=LOOP){
    const k=age/p.life,slow=(1-Math.exp(-.1*age))*10,x=BELL-31+p.x-8*age-p.push*slow-X0,y=AXIS+sway(n-age)+p.y+p.fan*slow-p.lift*age*age+Math.sin(age*.077+p.turn)*age*.13;
    const r=5.6+(p.size-5.6)*(1-Math.exp(-((age/14)**1.7))),rx=r*(1+.9*Math.exp(-age/5)),a=Math.min(1,(age+.4)*.45)*Math.pow(1-k,1.15)*.8,ry=r*p.flat,tone=.96-k*.7+p.tone,hot=Math.exp(-age*p.cool);
    if(a<.02)continue;
    const reach=rx+13;
    for(let j=Math.max(0,Math.floor(y-ry-13));j<Math.min(H,y+ry+13);j++)for(let i=Math.max(0,Math.floor(x-reach));i<Math.min(wide,x+reach);i++){
      const at=j*wide+i,X=(i+.5-x+dx[at])/rx,Y=(j+.5-y+dy[at])/ry,q=X*X+Y*Y;
      if(q>=1)continue;
      const z=Math.sqrt(1-q),m=z*a,w=m*m;
      thick[at]+=m;weight[at]+=w;
      bright[at]+=w*tone*(.46+.62*(-Y*.88-X*.2+z*.28));
      warm[at]+=m*hot*(.66+.4*X);
    }
  }
  for(let j=2;j<H-2;j++)for(let i=2;i<wide-1;i++){
    const at=j*wide+i;
    if(thick[at]<.05)continue;
    const age=AGE[i+X0],born=(n-age)*256/LOOP,rag=grain(born*3+S.w,(j-AXIS)*2.1+S.v),worn=smooth(13,40,age);
    const d=thick[at]*clamp(1.25-worn*.92+(rag-.5)*(1.1+worn*2.2),0,1.5)*smooth(3,64,i+X0-6);
    const a=Math.min(.86,Math.round((1-Math.exp(-d*1.6))*8)/8);
    if(a<.12)continue;
    const w=weight[at]||1,t=bright[at]/w*6.6+(rag-.5)*1.1,h=clamp(warm[at]/thick[at]*1.04-.05+(rag-.5)*.1);
    over(color,j*W+i+X0,TONES[Math.round(h*14)][clamp(Math.round(t),0,6)],a);
  }

  // ---- what flies in it: embers that go out, and needles of fire that the air slows down
  for(const s of S.embers){
    const age=wrap(n-s.at);
    if(age>s.life)continue;
    const k=age/s.life,slow=(1-Math.exp(-.085*age))/.085,x=BELL-26-8*age-s.vx*slow,y=AXIS+sway(n-age)+s.y+s.vy*slow-.004*age*age;
    if(x<24||k>.55&&Math.sin(age*2.1+s.beat)<0)continue;
    dot(f,x,y,FIRE[k<.3?6:k<.6?4:2]);if(k<.5)dot(f,x+1,y,FIRE[k<.3?4:3]);
  }
  for(const s of S.sparks){
    const age=wrap(n-s.at);
    if(age>s.life)continue;
    const k=age/s.life,e=Math.exp(-.13*age),slow=(1-e)/.13,x=BELL-s.x-8*age-s.vx*slow,y=AXIS+sway(n-age)+s.y+s.vy*slow,tilt=-s.vy*e/(8+s.vx*e),l=mix(11,3,k);
    for(let i=0;i<l;i++)dot(f,x+i,y+i*tilt,FIRE[clamp(Math.round(7.2-k*4.6-i/l*2),1,7)]);
  }

  // ---- the jet: a red rim, orange, gold; its end is torn off and carried away. A surge runs down the diamonds
  for(let x=BELL-Math.ceil(long*1.5);x<BELL;x++)for(let y=mid-15;y<mid+15;y++){
    const u=BELL-x-.5,q=u/long,b=Math.abs(y+.5-mid),v=y+.5-mid;
    const lick=grain((u-22*n)*256/264+S.u,v*4.2+S.v)-.5,fine=grain((u-22*n)*2*256/264+S.w,v*8+S.u)-.5;
    const w=(5+4.6*Math.pow(Math.min(1,q),.7))*Math.pow(clamp(1-(q/1.42)**2),.8)*fat,m=1-b/(w+.01)+(lick*1.5+fine*.8)*smooth(.12,1.05,q)-smooth(.75,1.5,q)*.85;
    if(m<=0||w<=.2)continue;
    let t=m<.14?(q<.5?3:2):m<.3?3.6:m<.52?4.4:5.1;
    t+=fine*1.1-smooth(.7,1.4,q)*1.3;
    if(b<5.6-u*.62)t=u<6?8:7; // the white heart in the mouth of the bell
    for(let i=0;i<4;i++){ // the diamonds stand; each is brighter while the surge passes it
      const c=10+i*9.2+(i?(dice(n*7+i,39)()-.5)*1.1:0),surge=.5+.5*Math.sin(TAU*(n/4-i*.27)),k=Math.abs(u-c)/(4.7-i*.3+surge*.6)+b/(4.9-i*.6+surge*.8);
      if(c>long*.86)break;
      if(k<1)t=Math.max(t,k<.52+surge*.2?8:k<.84?7:6);
      else if(b<1.2&&i<3&&u>c&&u<c+9.2)t=Math.max(t,6); // a bright neck from one to the next
    }
    color[y*W+x]=FIRE[clamp(Math.round(t),1,8)];
  }

  // ---- the rocket
  const ship=new Uint8Array(W*H),put=(x,y,c)=>{color[y*W+x]=c;ship[y*W+x]=1;};
  const steel=a=>a<-.84?3.3:a<-.6?5:a<-.32?6:a<-.08?5:a<.18?4:a<.46?3:a<.76?2:a<.9?1:1.7;
  for(const side of [-1,1])for(let h=0;h<10;h++){ // the two fins above and below, swept back
    const y=side<0?mid-8-h:mid+7+h,back=BELL-1-Math.round(h*.45),front=BELL+15-Math.round(h*1.05);
    for(let x=back;x<=front;x++){const e=front-x;put(x,y,STEEL[side<0?(e<1?6:e<3?5:h>8?5:x-back<2?3:4):(e<1?4:e<2?3:x-back<2?1:2)]);}
  }
  for(let x=BELL-2;x<NOSE;x++)for(let y=mid-8;y<mid+8;y++){
    const q=NOSE-x-.5,v=y+.5-mid,r=q<17?7*Math.pow(1-(1-q/17.4)**2,.72):x<BELL+6?mix(6.6,4.4,clamp((x-BELL+2)/7)):7;
    if(Math.abs(v)>=r)continue;
    const a=v/r;
    if(x<BELL+6){ // the bell, with its lip aglow
      const c=x<BELL?(Math.abs(a)<.6?FIRE[8]:FIRE[6]):x<BELL+1?FIRE[4]:STEEL[clamp(Math.round(steel(a)-2+(x%2)*.6),0,4)];
      put(x,y,c);continue;
    }
    let t=steel(a);
    if(q<17){put(x,y,PAINT[clamp(Math.round(t*.72-.1-(q>15.8?1:0)),0,q<11&&q>5?5:4)]);continue;}
    const band=x>=486&&x<490;
    if(x===498||x===485||x===490||x===510)t-=1.6;               // seams, each with a lit edge behind it
    if(x===499||x===511)t+=.7;
    if((x===496||x===508)&&(y-mid+20)%3===0)t+=a<0?-1.4:1.2;      // rivets
    if(x>499&&x<509&&v>1.5&&v<2.6)t-=1;                          // a hatch
    put(x,y,(band?PAINT:STEEL)[clamp(Math.round(band?t*.72-.1:t),0,band?4:6)]);
  }
  for(let x=BELL+1;x<BELL+19;x++){const l=(BELL+19-x)/18;for(let j=0;j<=Math.round(l*2.2);j++)put(x,mid+j,STEEL[j===0?5:j===1?3:1]);} // the third fin, seen on its edge
  for(let y=mid-20;y<mid+20;y++)for(let x=BELL-8;x<=NOSE;x++){const i=y*W+x;if(!ship[i]&&(ship[i-1]===1||ship[i+1]===1&&x>BELL-3||ship[i-W]===1||ship[i+W]===1)&&!(x<BELL&&Math.abs(y+.5-mid)<7))ship[i]=2;}
  for(let i=0;i<ship.length;i++)if(ship[i]===2)color[i]=LINE;

  // ---- light: round the jet, and warmer where it falls on the tail and on the young smoke
  const breath=long/JET;
  for(let y=mid-46;y<mid+46;y++)for(let x=BELL-104;x<BELL+34;x++){
    const i=y*W+x,e=clamp(x+.5,BELL-long*.95,BELL-2),l=Math.hypot(x+.5-e,y+.5-mid),far=36,k=clamp(1-Math.max(0,l-5)/far)**2*breath,on=color[i]>>>24>150?1:0;
    if(k<=0)continue;
    const inside=l<6&&x<BELL?.25:1;
    light[i]=Math.round((72+on*22)*k*inside)|Math.round((13+on*22)*k*inside)<<8|Math.round((2+on*4)*k*inside)<<16;
  }
  return f;
}
