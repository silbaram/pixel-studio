// projectiles/laser-bolt drawn anew at twice its size: a red bolt of light that loops every 15 frames.
// Kept from the original: the canvas and where the bolt is, its length and taper, the reds, three pulses in a
// loop that run back at the same pace, the strands that turn about it three times, the tail of dashes.
// New: a round head with a white ball in it, and one stream behind it: the pulses swell the body, two bands of
// light wind round it with its grains upon them, and it is these bands that come undone and make the tail.
// All haze is in the light and lies close round the body, so that nothing is left in the air without it.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=256,H=64,NOSE=222,AXIS=33,LOOP=15,LONG=88,ROUND=9,TAU=Math.PI*2;
const RED=ramp('#2a0610 #5c0d1c #9a1428 #d8243a #ff4d5e #ff8a94 #ffd0d4 #ffffff');
const wrap=v=>((v%LOOP)+LOOP)%LOOP;

const seeded=keep(seed=>{
  const q=dice(seed,31);
  return {turn:q()*TAU,beat:q()*40,flow:q()*256,gaps:[0,1].map(()=>[q()*TAU,q()*TAU]),
    motes:Array.from({length:10},(_,i)=>({at:i*LOOP/10+q.in(-.3,.3),turn:i*2.4+q.in(-.3,.3),from:q.in(3,9),pace:q.in(9.5,12),life:q.in(7,10)}))};
});

export function render(n,seed=2){
  n=wrap(Math.floor(n));
  const S=seeded(seed),color=new Uint32Array(W*H),light=new Uint32Array(W*H),f={w:W,h:H,color,light};
  // how near a pulse is, `d` cells behind the nose: 40 apart, 8 cells a frame
  const pulse=d=>{const v=((d-8*n+S.beat)%40+40)%40,k=Math.min(v,40-v);return Math.exp(-k*k/34);};
  // Two bands of light wind round the body: the angle of the first one, a quarter turn is the upper edge.
  const phase=d=>d*.2-Math.max(0,d-LONG+16)**1.12*.066-TAU*3*n/LOOP+S.turn;
  const body=(d,side=0)=>{
    if(d<0||d>LONG)return 0;
    const u=d/LONG,head=d<ROUND?Math.sqrt(1-((ROUND-d)/ROUND)**2):1,bulge=side?Math.abs(Math.sin(phase(d)))**8*smooth(5,14,d)*(1-u):0;
    return head*(6.7*Math.pow(1-u,.8)+.9+1.4*pulse(d)*smooth(4,20,d)*(1-u*.6)+bulge);
  };
  const core=d=>{ // a white ball in the head and a thread that runs back from it
    const e=d-3.4,l=LONG*.84;
    if(e<0||e>l)return 0;
    const ball=e<8?3.9*Math.sqrt(Math.max(0,1-((e-4)/4)**2)):0;
    return Math.max(ball,e>3?2.1*Math.pow(1-e/l,.9)+.3+1.1*pulse(d)*smooth(10,24,d)*(1-e/l):0);
  };

  // ---- the body: a white core in red light, which the bands and the pulses run through
  for(let x=NOSE-LONG;x<NOSE;x++)for(let y=AXIS-12;y<AXIS+12;y++){
    const d=NOSE-x-.5,v=y+.5-AXIS,flow=grain((d-8*n)*256/120+S.flow,v*9+S.flow)-.5,b=Math.abs(v),u=d/LONG,w=body(d,v)+flow*1.3*smooth(6,30,d),c=core(d)+flow*.8*smooth(10,30,d);
    if(b>=w)continue;
    const turn=Math.asin(clamp(v/w,-1,1))-phase(d),off=Math.abs(turn-Math.PI*Math.round(turn/Math.PI)),band=clamp(1.25-off/.42)*smooth(4,13,d);
    const p=pulse(d)*smooth(3,16,d),k=(b-c)/Math.max(.5,w-c);
    let t=b<c?(c-b>.9||u<.45?7:6):k<.2?5.4:k<.45?4.3:k<.8?3.4:2.6;
    if(b>=c)t+=band*1.9+(p-.35)*1.1*smooth(.05,.3,k);
    if(w-b<1)t=Math.min(t,2.3+band*2+p*.8);
    color[y*W+x]=RED[clamp(Math.round(t),2,7)];
  }

  // ---- the tail: behind the body the two bands come undone, swing wide and tear; what is left runs back
  const strand=(j,d)=>{
    const a=phase(d)+j*(Math.PI-1.1*smooth(LONG,170,d)),r=mix(Math.max(1,body(d)),1.6+3.4*smooth(LONG-10,180,d),smooth(LONG-30,LONG,d));
    return [AXIS+Math.sin(a)*r,Math.cos(a)];
  };
  const whole=(j,d)=>{
    const e=TAU*(d-14*n)/210;
    return .56+.27*Math.sin(3*e+S.gaps[j][0])+.2*Math.sin(5*e+S.gaps[j][1])-smooth(LONG-8,200,d)-j*.12*smooth(LONG-10,LONG+20,d);
  };
  for(const j of [1,0])for(let d=LONG-24;d<200;d+=.5){
    const [y,z]=strand(j,d),m=whole(j,d),x=NOSE-d;
    if(m<=0||d<LONG-6&&z<.1)continue;
    const c=clamp(Math.round(6.2-smooth(LONG-20,185,d)*3.6+(z>0?.4:-.8)-(m<.08?1:0)),2,6);
    dot(f,x,y,RED[c]);
    if(m>.13)dot(f,x,y+1,RED[Math.max(2,c-(m>.3?1:2))]);
  }

  // ---- grains of light that turn with the bands, a little off the body: before it bright, behind it hidden
  for(const m of S.motes){
    const age=wrap(n-m.at);
    if(age>m.life)continue;
    const k=age/m.life,d=m.from+age*m.pace,at=e=>{const a=phase(e)+m.turn;return [NOSE-e,AXIS+Math.sin(a)*(body(e)+1.1),Math.cos(a)>0,e];};
    const lay=([x,y,near,e],c,soft)=>{const b=Math.abs(Math.floor(y)+.5-AXIS);if((near||b>=body(e))&&!(soft&&b<core(e)+.5))dot(f,x,y,RED[c]);};
    for(let i=8;i>1;i--)lay(at(d+i),clamp(Math.round(5.6-i*.35-k*1.5),3,5),true); // the way it came
    // white with a red edge where it stands before the body, a short pink stroke where it shows beyond it
    const [x,y,near]=at(d),on=j=>Math.abs(Math.floor(y+j)+.5-AXIS)<body(d)-.5;
    for(const [i,j] of [[-1,0],[2,0],[0,-1],[1,-1],[0,1],[1,1]])if(on(j))lay([x+i,y+j,near,d],4,true);
    for(let i=on(0)?0:-1;i<2;i++)lay([x+i,y,near,d],on(0)?(k<.7?7:6):i<0?4:k<.5?6:5);
  }

  // ---- its light: follows the outline of the body, brighter where a pulse passes, red only
  const breath=.9+.1*Math.sin(TAU*2*n/LOOP);
  for(let y=AXIS-26;y<AXIS+26;y++)for(let x=NOSE-LONG-18;x<NOSE+17;x++){
    const d=NOSE-x-.5,v=Math.abs(y+.5-AXIS),e=clamp(d,ROUND,LONG),off=Math.max(0,Math.hypot(d-e,v)-Math.max(1,body(e))),far=mix(17,7,clamp(e/LONG));
    if(off>=far)continue;
    const k=(1-off/far)**2*breath*mix(1,.4,clamp(e/LONG))*(.8+.35*pulse(e));
    light[y*W+x]=Math.min(255,Math.round(108*k))|Math.round(6*k)<<8|Math.round(10*k)<<16;
  }
  return f;
}
