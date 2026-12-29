// projectiles/bullet-tracer drawn anew at twice its size: a tracer round that loops every 18 frames.
// Kept from the original: the canvas and where the round is, the length of the trace, the way it cools from
// white through gold to red, 16 sparks in a loop, the smoke off its cool end, and the pace of each.
// New: a round of metal, with an ogive, a groove and the burning base; a trace that is one long thin gold line
// on the axis of the round; needles that slow down in the air, cool and break in two instead of dropping; a
// thread of smoke that curls. Four paces: the round stands, the line runs back at 20 cells a frame, the sparks
// at up to 13, the smoke at 7. All haze is in the light and lies close to the metal and the line.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=400,H=80,NOSE=384,AXIS=38,LOOP=18,BASE=NOSE-24,LONG=236,TAU=Math.PI*2;
const FIRE=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffc23d #ffe26b #fff3a6 #ffffff');
const METAL=ramp('#4a1712 #7d2a16 #a8491c #d17a26 #eda83f #ffd56e #fff3b8 #ffffff'),TIP=ramp('#5c1512 #8a1f17 #c9281f #f2561d #ff9a5a #ffe0b0'),SMOKE=ramp('#46404f #625b6b #817a8a #a39caa');
const wrap=v=>((v%LOOP)+LOOP)%LOOP;

const seeded=keep(seed=>{
  const q=dice(seed,32),r=q.in;
  return {
    grit:q()*256,a:q()*TAU,b:q()*TAU,c:q()*TAU,e:r(.5,1.1),g:q()*TAU,h:q()*TAU,
    sparks:Array.from({length:16},(_,i)=>({at:i*LOOP/16+r(-.3,.3),from:r(4,104),out:(i%2?1:-1)*r(.7,2.6),first:r(3.5,7),life:r(5,10),split:i%3?r(.35,.6):2,share:r(.3,.72),apart:r(-.8,.8)}))
  };
});

export function render(n,seed=4){
  n=wrap(Math.floor(n));
  const S=seeded(seed),color=new Uint32Array(W*H),light=new Uint32Array(W*H),f={w:W,h:H,color,light};

  // ---- smoke: a thread that stays behind in the air. Each bit of it keeps the way it was sent off, so the
  // curls travel with it and only grow
  const fog=new Float32Array(W*H),X0=BASE-84;
  const thread=(e,late)=>{
    const born=TAU*(n-e)/LOOP,grow=smooth(0,20,e),a=born*2+S.a+late,b=born*3+S.b+late*1.6;
    return [X0-e*7+grow*(2.4*Math.cos(a)+1.2*Math.cos(b)),AXIS-.5-e*e*.0115+grow*(3.8*Math.sin(a)+2.1*Math.sin(b))*(1+late*.25)-late*grow*2.2,.75+.95*grow*(.5+.5*Math.sin(born+S.c+late))];
  };
  const puff=(x,y,fat,k)=>{for(let j=Math.floor(y-fat);j<=Math.floor(y+fat);j++){const i=j*W+Math.floor(x),v=k*(1-Math.abs(j+.5-y)/(fat+.7));if(v>fog[i])fog[i]=v;}};
  for(let e=0;e<31;e+=.035){
    const [x,y,fat]=thread(e,0),[X,Y,thin]=thread(e,S.e),k=smooth(0,4,e)*(1-smooth(15,30.5,e));
    puff(x,y,fat,k*smooth(8,46,x));
    puff(X,Y,thin*.7,k*.62*smooth(8,46,X));
    if(Math.abs(X-x)<9)for(let v=0;v<=1;v+=.14){const i=Math.floor(mix(y,Y,v))*W+Math.floor(mix(x,X,v)),w=k*.27*smooth(8,46,x);if(w>fog[i])fog[i]=w;} // a veil hangs between the two edges
  }
  for(let i=W;i<fog.length;i++){
    const v=fog[i];
    if(v<.1)continue;
    const top=fog[i-W]<v*.6;
    over(color,i,SMOKE[(top?2:1)+(v>.5?1:0)-(v<.28?1:0)],v>.6?.85:v>.4?.62:v>.28?.42:v>.17?.28:.16);
  }

  // ---- the trace. `run` is the uneven burning of the compound, carried back along it
  const run=d=>{const e=TAU*(d-20*n)/360;return .55*Math.sin(4*e+S.g)+.45*Math.sin(7*e+S.h);};
  const way=d=>AXIS+Math.sin(TAU*(d/118-n*2/LOOP)+S.c)*1.1*smooth(110,LONG,d);
  const hot=d=>1-Math.pow(d/LONG,.8)+run(d)*.09;
  for(let d=0;d<LONG;d++){
    const x=BASE-d-1,y=way(d),u=d/LONG,fine=grain((d-20*n)*256/360*6+S.grit,9)-.5,t=clamp(hot(d)*8.4+fine*1.3,1,8);
    if(u>.5&&run(d*1.02+30)*.5+.62+fine*.12<(u-.5)*2.3)continue; // the cold end burns in pieces
    const c=Math.round(t),w=2.7*Math.pow(clamp(1-d/62),1.5)*(1+.2*run(d));
    // one line of gold, always with a deeper edge under it; the gas of the fire lies round its first part
    for(let j=Math.floor(y-w-1);j<=Math.floor(y+w+1);j++){
      const b=Math.abs(j+.5-y-.5)/(w+.5),lick=grain((d-20*n)*256/360*3+S.grit,j*17)-.5;
      if(w<.35||b>1.25)continue;
      dot(f,x,j,FIRE[clamp(Math.round((b<.45?7.3:b<.8?5.9:4.2)-u*2+lick*1.5),3,7)]);
    }
    dot(f,x,y,FIRE[d<24?8:Math.min(7,c)]);
    if(d<165)dot(f,x,y+1,FIRE[d<16?7:clamp(c-2,1,5)]);
    if(d>=30&&d<88)dot(f,x,y-1,FIRE[clamp(c-1,1,5)]);
  }

  // ---- sparks: needles that shoot off, are held up by the air and cool; each breaks in two on the way
  for(const s of S.sparks){
    const age=wrap(n-s.at);
    if(age>s.life)continue;
    const k=age/s.life,held=(1-Math.exp(-.34*age))/.34,slow=Math.exp(-.34*age),pace=13-(13-s.first)*slow;
    const x=BASE-s.from-(13*age-(13-s.first)*held),y=AXIS+Math.sign(s.out)*1.5+s.out*held,tilt=s.out*slow/pace,long=mix(12,3.5,Math.sqrt(k));
    if(x<14)continue;
    const c=clamp(7.4-k*6.2,1,7),torn=k>s.split,gap=torn?1+9*(k-s.split):0;
    for(let i=0;i<long;i++){
      const back=i>long*s.share,X=x+i+(back?gap:0),Y=y-i*tilt+(back&&torn?s.apart*(k-s.split)*8:0);
      if(X>BASE-2)continue;
      dot(f,X,Y,FIRE[clamp(Math.round(c-Math.abs(i/long-.35)*3),1,7)]);
    }
  }

  // ---- the round: copper turned on a lathe with a painted tip, lit from above, white where it burns
  const metal=new Uint8Array(W*H);
  for(let x=BASE;x<NOSE;x++)for(let y=AXIS-6;y<AXIS+6;y++){
    const q=NOSE-x-.5,v=y+.5-AXIS,r=q<14?4.1*Math.pow(1-(1-q/14)**2,.8):q>20?4.1-(q-20)*.24:4.1;
    if(Math.abs(v)>=r)continue;
    const a=v/r,turned=((Math.asin(a)/TAU*6+q*.045+4*n/LOOP)%1+1)%1,tip=q<7-a*.8;
    let t=a<-.78?3.6:a<-.45?5.3:a<-.1?6.1:a<.2?4.5:a<.55?3.3:a<.84?1.9:2.6;
    if(q>15&&q<21&&turned<.17)t-=1.1; // the marks of the rifling: it spins
    if(q>=13.9&&q<15)t-=1.5;
    if(q>20.5)t=Math.max(t,mix(4.8,7.4,clamp((q-20.5)/3))-Math.abs(a)*1.4);
    color[y*W+x]=tip?TIP[clamp(Math.round(t*.8-.3),1,5)]:METAL[clamp(Math.round(t),0,7)];
    metal[y*W+x]=1;
  }
  for(let y=AXIS-7;y<AXIS+7;y++)for(let x=BASE;x<=NOSE;x++){ // a dark edge round it, for a pale ground
    const i=y*W+x;
    if(!metal[i]&&(metal[i-1]||metal[i-W]||metal[i+W]))color[i]=y<AXIS?METAL[1]:METAL[0];
  }

  // ---- its light, deep orange: round the burning base and along the hot part of the line
  const breath=.93+.07*run(0);
  for(let y=AXIS-20;y<AXIS+20;y++)for(let x=BASE-120;x<NOSE+13;x++){
    const d=BASE-x-.5,v=Math.abs(y+.5-AXIS),e=clamp(d,-16,112),u=clamp((e+16)/128),r=e<0?4.1:.9+3.2*Math.pow(1-e/112,2),off=Math.max(0,Math.hypot(d-e,v)-r),far=mix(12,4,u);
    if(off>=far)continue;
    const k=(1-off/far)**2*mix(1,.45,u)*breath*(e>0?1+.18*run(e):1)*(metal[y*W+x]?.35:1);
    light[y*W+x]=Math.round(74*k)|Math.round(17*k)<<8|Math.round(3*k)<<16;
  }
  return f;
}
