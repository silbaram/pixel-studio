// moves/earth-stomp in style A, a draft beside the drawing that was confirmed first (../remake-61/earth-stomp.js, unchanged).
// Kept from it: the boot that comes down on frame 2, the seam that runs to the target under a wave of lifted slabs, the stone that rams up
// under the target on frame 15 with two smaller ones beside it, the light that climbs in its cracks, its fall along those very cracks,
// the browns and the orange; a hundred and four frames, once.
// Changed is where the weight goes. The boot first presses the floor down: for two frames there is a dent with a raised lip and nothing
// flies. Then the lip lets go and runs, slab after slab, each one larger than the last, and drops again with its own dust. In the confirmed
// drawing the spike stood at its full height a frame before the blow. Here the floor only swells until frame 14; on frame 15 the head of
// the stone breaks out and is under the sack, on the next two it drives on past its height and settles. It leans the way the
// target is thrown and stands beside its middle, so that the sack and the place where it is pushed can both be seen. Heavy blocks turn slowly and come down with a thud of dust,
// chips fly high and light, dust is soft and stays low.
// From the design system: flat faces with one lit edge, fire that cools from its rim, dust that starts at unlike times, everything ends
// one after the other. There is no reference of style A for rock; the dust is the soft one that was chosen for the ground pound.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {FIRE,easel,piece,slow,soft,split,toss,whole} from '../remake-64/style-a.js';
import {block,strokes} from '../remake-65/strike.js';

const W=580,H=284,LAST=104,OX=100,OY=256,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const ROCK=ramp('#170f12 #2b1e1d #45312a #644839 #876650 #c29a70');
const DUST=ramp('#54443f #7b655b #a18a7a #c4b19e');
const LAMP=[255,112,14];
// frames: the boot, the lip lets go, the stone breaks out, light climbs in it, it breaks, the rubble sinks
const STOMP=2,GO=3.4,RAM=15,CRACK=37,BREAK=47,SINK=68,PX=OX+22,TX=OX+224,SPAN=TX-PX;
// how far the wave has come: it starts late and is under the target when the stone is due
const run=g=>g<GO?0:SPAN*(.5*((g-GO)/(RAM-GO))+.5*((g-GO)/(RAM-GO))**1.9),when=d=>{let a=GO,b=RAM+3;for(let i=0;i<18;i++){const m=(a+b)/2;if(run(m)<d)a=m;else b=m;}return a;};
// how far the stone is out of the floor: its head on the blow, then up and past its height, then it settles
const rise=h=>h<0?0:h<3?[.5,.86,1.08][floor(h)]+([.36,.22,-.02][floor(h)])*(h%1):1+.06*exp(-(h-3)/2.2)*cos((h-3)*1.5);

// The three stones: [middle of the foot, height, width of the foot, lean of the tip, frames later, stands behind the target]
const STONES=[[33,138,22,-41,0,0],[-27,48,13,-12,1.2,0],[52,58,15,9,.7,1]];
const plan=keep(seed=>{
  const q=dice(seed,6131),cloud=o=>({...o,u:q()*256,v2:q()*256});
  const stones=STONES.map(([x,h,w,lean,at,back],i)=>{
    // the outline of a broken prism: a step on each side, a cut top; the ridge between its lit and its dark face wanders
    const n=i?3:5,side=s=>Array.from({length:n+1},(_,k)=>{const u=k/n;return [u,s*w*(1-.8*u**1.2)*(k?q.in(.86,1.12):1.06)+(k===n?s*q.in(-1,2):0)];}),L=side(-1),R=side(1),ridge=Array.from({length:n+1},(_,k)=>[k/n,w*(q.in(-.26,-.04)*(1-k/n*.7))]),second=Array.from({length:n+1},(_,k)=>[k/n,w*(q.in(.34,.56)*(1-k/n*.75))]);
    // the cracks along which it will break, slanted, each at its own height
    const cuts=i?[0,.44+q.in(-.05,.05),1.2]:[0,.2,.4,.6,.8,1.2].map((c,k)=>c&&c<1?c+q.in(-.03,.03):c),tilt=cuts.map(()=>q.in(-.16,.16));
    return {i,x:x+q.in(-2,2),h:h*q.in(.95,1.04),w,lean:lean*q.in(.9,1.1),at,back,L,R,ridge,second,cuts,tilt,key:q()*60,top:q.in(-.5,.5),strata:q.in(17,25),
      parts:cuts.slice(1).map((_,k)=>({late:i?1+k*1.4+q.in(0,1):[0,1.5,3.4,5.1,7][k]+q.in(0,.6),vx:(i?(i===1?-1:1)*q.in(.4,1.4):[-.5,1.3,-1.5,1.9,-2.2][k]*q.in(.8,1.2)),turn:(k&1?1:-1)*q.in(.018,.05)*(1+k*.3),bits:Array.from({length:i?2:3},()=>({P:block(q),s:q.in(3.4,8)*(i?.8:1),vx:q.in(-3.2,3.2),vy:q.in(1.2,4.2),turn:q.in(-.22,.22)}))}))};
  });
  return {
    own:q()*90,stones,
    slabs:Array.from({length:13},(_,i)=>{const k=i/12,d=30+k*(SPAN-74)+q.in(-2,2);return {d,at:when(d),w:mix(8,14,k)*q.in(.85,1.15),up:mix(7,21,k**1.2)*q.in(.82,1.18),t:mix(6,11,k)*q.in(.9,1.1),tip:q.in(.24,.52),life:q.in(6.5,9),near:i%2,key:q()*60};}),
    lip:Array.from({length:7},(_,i)=>{const s=i<3?-1:1;return {s,x:s*[17,26,35,16,25,34,42][i]+q.in(-1.5,1.5),w:q.in(5,8.5),tip:s*q.in(.3,.62),up:q.in(3,6.5),late:abs([17,26,35,16,25,34,42][i]-16)*.03,near:i&1};}),
    collar:Array.from({length:9},(_,i)=>{const d=(i-4)/4;return {d,x:d*52+q.in(-3,3)+4,w:q.in(9,14)*(1-.2*abs(d)),tip:d*q.in(.7,1.05)+(i===4?-.24:0),up:q.in(9,17)*(1-.35*abs(d)),t:q.in(8,12),near:i%2===0||i===4,down:SINK+q.in(0,12),late:q.in(0,.7)};}),
    seams:[split(q,0,SPAN-10,.36)],foot:[split(q,PI,40,.5),split(q,.55,36,.5),split(q,PI-.6,30,.4)],near:[split(q,PI,66,.6),split(q,0,92,.6),split(q,.5,50,.5),split(q,PI-.5,44,.5)],
    // stone of three weights
    heavy:Array.from({length:6},(_,i)=>({P:block(q),s:[12.5,8,10.5,7.4,9.4,8.4][i]*q.in(.93,1.07),vx:[-5.2,3.6,6.6,-2.6,9,-7.6][i]*q.in(.9,1.1),vy:[8.6,13.4,9.6,15.2,7.2,11][i]*q.in(.94,1.06),x:[-24,16,30,-8,38,-30][i],late:[.6,.2,.9,0,.5,1.1][i],turn:q.in(.06,.15)*(q()<.5?-1:1),life:q.in(66,80),u:q()*256,v2:q()*256})),
    mid:Array.from({length:12},(_,i)=>({P:piece(q,q.in(1,1.4),q.in(.6,.95)),s:q.in(2.8,5.2),vx:(i%3?1:-1)*q.in(1,9),vy:q.in(9,17),x:q.in(-26,30),late:q.in(0,1.2),turn:q.in(.14,.36)*(q()<.5?-1:1),life:q.in(46,72)})),
    chips:Array.from({length:44},()=>{const u=q.in(-1,1.1),v=q.in(8,20)*(1-.3*abs(u));return {vx:sin(u*.8)*v-1,vy:cos(u*.8)*v,x:u*24,late:q.in(0,1.4),life:q.in(26,64),c:floor(q.in(2,6)),wide:q()<.4};}),
    kick:Array.from({length:14},(_,i)=>({P:piece(q,1.3,.7),s:q.in(1.6,3.8),vx:(i%3?1:-1)*q.in(1.4,6),vy:q.in(3,8.5),late:q.in(0,1),turn:q.in(-.5,.5),life:q.in(14,26)})),
    puffs:Array.from({length:14},(_,i)=>cloud({s:i&1?1:-1,v:q.in(2,8),up:q.in(.05,.5),r:q.in(8,14),life:q.in(13,24),at:q.in(0,1.4)})),
    skirt:Array.from({length:32},(_,i)=>cloud({s:i&1?1:-1,x:q.in(6,34),v:q.in(2,10),up:q.in(.03,.42),r:q.in(11,21),life:q.in(30,54),at:q.in(.4,3.6)})),
    fallen:Array.from({length:24},(_,i)=>cloud({s:i&1?1:-1,x:q.in(0,30),v:q.in(.8,5),up:q.in(.1,.8),r:q.in(10,19),life:q.in(22,40),at:q.in(3,15)})),
    lines:Array.from({length:12},()=>({x:q.in(-40,46),y:q.in(4,50),l:q.in(22,54),v:q.in(9,17),late:q.in(0,1.6)})),
    slip:Array.from({length:12},()=>({u:q.in(.3,.95),s:q()<.5?-1:1,at:q.in(4,22),c:floor(q.in(2,5)),v:q.in(-.5,.5)})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),E=easel(W,H),{back,front,put,halo,trail,poly,chunk,seam}=E,{spike}=strokes(E,W,H);
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),s0=t-STOMP,h=t-RAM,g=t+.15,sink=smooth(SINK,SINK+20,g),fade=1-smooth(86,100,g),shine=(x,y,r,p,wide=1)=>halo(LAMP,x,y,r,p,wide);
  const hot=v=>FIRE[clamp(round(v),0,7)];
  // a cloud: puffs [x, y, radius, how far gone, two numbers for its grain] add up, so that it is thick where many meet and thins at the rim
  const smoke=(L,ink)=>{
    let a=W,b=0,c=H,d=0;for(const p of L)if(p[2]>=.8&&p[3]<1){a=min(a,p[0]-p[2]);b=max(b,p[0]+p[2]);c=min(c,p[1]-p[2]);d=max(d,p[1]+p[2]);}
    a=max(1,floor(a)-2);b=min(W-2,ceil(b)+2);c=max(1,floor(c)-2);d=min(H-2,ceil(d)+2);if(b<=a||d<=c)return;
    const w=b-a+1,Z=new Float32Array(w*(d-c+1)),D=new Float32Array(Z.length);
    for(const [x,y,r,thin,u,v] of L){
      if(r<.8||thin>=1)continue;const s=max(.9,20/r);
      for(let j=max(c+1,floor(y-r));j<=min(d-1,y+r);j++)for(let i=max(a+1,floor(x-r));i<=min(b-1,x+r);i++){
        const X=i+.5-x,Y=j+.5-y,e=(X*X+Y*Y)/r/r;if(e>=1)continue;const f=grain(X*s+u,Y*s+v),m=(1-e)*(.35+1.2*f)-thin*1.05;if(m<=0)continue;
        const o=(j-c)*w+i-a;D[o]+=m;Z[o]=max(Z[o],(1-e)*r*(.55+.7*f));
      }
    }
    for(let j=c+1;j<d;j++)for(let i=a+1;i<b;i++){const o=(j-c)*w+i-a,m=D[o];if(m<.09)continue;const p=Z[o+1]-Z[o-1],e=Z[o+w]-Z[o-w];ink(i,j,(.45*p+.72*e+1.9)/sqrt(p*p+e*e+12),m<.2?.2:m<.36?.4:m<.6?.62:.82);}
  };
  const low=[],near=[],puff=(L,x,y,r,p,a)=>{const u=a/p.life;if(a>0&&u<1)L.push([x,min(OY+3-r*.2,y),r*(.5+.85*sqrt(u)),max(0,u*1.14-.1),p.u+a*.4,p.v2]);};
  // a slab of the floor: its worn top, its broken front, tipped by `r` and lifted by `up`; what was torn off below glows for a while
  const slab=(f,x,up,w,r,T,heat,key,y0=OY)=>{
    const c=cos(r),s=sin(r),X=c*w,Y=s*w,y=y0-up,foot=OY+8;
    poly(f,[[x-X,y-Y],[x+X,y+Y],[x+X*.82-Y*.4,y+Y+T],[x-X*.76-Y*.4,y-Y+T+2]],(i,j)=>{if(j>foot)return 0;const d=(j+.5-y)*c-(i+.5-x)*s,v=(i+.5-x)*c+(j+.5-y)*s;if(d<1.7)return ROCK[5];if(d<3.4)return ROCK[4];if(heat>0&&d>T*.55-heat*2+1.8*soft(i/4+key,j/3))return hot(1.4+heat*4.4*(d/T));return ROCK[v>w*.3?1:soft(i/5+key,j/4)>.4?1:2];},fade);
  };

  // ---- the boot. The floor gives way under it: a dent with a raised lip, held for two frames; light only in the crack
  if(s0>=0){
    const cool=clamp(1-s0/13),deep=min(1,(s0+1.4)/2)*(1-smooth(40,70,s0)*.6);
    for(let j=-5;j<=7;j++)for(let i=-30;i<=30;i++){const d=(i/27)**2+((j-1)/(5.2*deep))**2+.2*soft(i/6+P.own,j/2);if(d>1)continue;const e=cool*(1.25-d);put(back,PX+i,OY+j,e>.32?hot(e*5.4):ROCK[d<.5?0:j<0?1:4],fade);}
    for(const c of P.foot)seam(back,c,PX,OY+1,.28,s0<2?17:26,s0+.7,15,FIRE.slice(0,7),ROCK[0],ROCK[4],fade*(1-smooth(30,48,g)),(x,y,e)=>shine(x,y,13,.24*e));
    // the lip: pressed up on both sides, it hangs there and falls back when the wave has gone
    for(const p of P.lip){const b=s0-p.late;if(b<0||b>11)continue;const up=p.up*(b<1.5?1.05:b<4?1.35-.1*b:max(0,1-(b-4)/7));if(up<.6&&b>6)continue;slab(p.near?front:back,PX+p.x,up,p.w,p.tip*min(1,.7+b*.2)*(1-smooth(4,11,b)*.8),7,cool*1.05,p.x);}
    if(s0<5){
      // the air is pressed out flat to both sides along the floor
      for(const [a,l,w] of [[-.05,1,1],[PI+.06,.7,.8],[-.3,.5,.7],[PI+.34,.4,.6]])spike(front,PX,OY-2,a,[10,14,26,38,48][s0],l*[34,50,50,44,34][s0],w*[5.4,5,3.4,2.2,1.2][s0],{cool:[0,.8,1.8,2.8,3.6][s0],heart:s0?6:7,low:OY+3});
      shine(PX,OY-3,46,.46*exp(-s0/2),1.5);
    }
    for(const p of P.kick){const b=s0-1.2-p.late;if(b<=0||b>=p.life)continue;const [x,y,m]=toss(p.vx,p.vy,1,.9,.25,b);chunk(front,p.P,PX+p.vx*2+x,OY-y-p.s*.5,p.s*min(1,(p.life-b)/6),p.turn*(m>1?12:b),b<2?[FIRE[1],FIRE[2],FIRE[4]]:ROCK,{k:fade,land:OY+2});}
    for(const p of P.puffs){const b=s0-1-p.at;puff(low,PX+p.s*(10+p.v*slow(b,.15)),OY-3-p.up*slow(b,.1),p.r,p,b);}
    // ---- the seam, and the wave that runs along it
    const reach=run(g);if(reach>0)for(const c of P.seams)for(const [a,b,X,Y,d0,d1,w] of c.L){
      const m=max(1,ceil(max(abs(X-a),abs(Y-b)*.16)));for(let i=0;i<=m;i++){const d=mix(d0,d1,i/m);if(d>reach)break;const e=clamp(1.1-(g-when(d))/15-(1-w)*.3),x=PX+8+mix(a,X,i/m),y=OY+2+mix(b,Y,i/m)*.16;for(let k=0;k<max(1,w*3);k++)put(back,x,y+k,e>.1?hot(e*6.4-k):ROCK[0],fade*(1-sink));put(back,x,y-1,ROCK[4],fade*(1-sink)*.7);if(e>.5&&(i&7)===0)shine(x,y,15,.3*e);}
    }
  }
  for(const p of P.slabs){
    const b=g-p.at+.6;if(b<=0)continue;const u=b/p.life;
    // it goes up fast, hangs, and drops; the later ones are heavier and hang longer
    if(u<1){const up=p.up*(u<.3?sin(u/.3*PI/2):cos((u-.3)/.7*PI/2)**.8);slab(p.near?front:back,PX+p.d,up,p.w,-p.tip*(u<.35?u/.35:1-(u-.35)/.65)*1.1,p.t,clamp(.78-u*1.1),p.key);if(u<.4)shine(PX+p.d,OY,20,.26*(1-u));}
    const f=b-p.life;puff(low,PX+p.d+(p.near?5:-4),OY-3-.2*max(0,f),p.w*(.9+.02*p.up),{u:p.key*3,v2:p.key*7,life:18},f);puff(low,PX+p.d-6,OY-5-.5*b,p.w*.9,{u:p.key*5,v2:p.key,life:15},b-1.5);
  }

  // ---- the floor swells under the target and holds until frame 14; then it is burst open and its slabs lean round the stone
  const swell=smooth(9.5,14.5,g);
  if(swell>0&&sink<1){
    for(const c of P.near)seam(back,c,TX+4,OY+2,.26,h<0?9:20,h<0?(g-9.5):h+4,h<0?40:24,FIRE.slice(0,h<0?5:7),ROCK[0],ROCK[4],fade*(1-sink*.8),h<0?null:(x,y,e)=>shine(x,y,14,.26*e));
    for(const p of P.collar){
      const e=h<0?0:min(1,(h+1-p.late)/1.6),jolt=h>=0?6*exp(-h/2.6)*abs(cos(h*1.2+p.d)):0,s=smooth(p.down,p.down+12,g),up=(11*(1-p.d*p.d*.8)*swell*(1-e)+p.up*e+jolt)*(1-s)-s*9;
      if(s<1)slab(p.near?front:back,TX+4+p.d*8*e+p.x*(.62+.38*max(swell*.7,e)),up,p.w,p.tip*(.34*swell*(1-e)+e)*(1-s*.6),p.t,h<0?.24*swell:clamp(.95-h/9),p.x);
    }
    if(h<0)shine(TX+4,OY,34,.16*swell,1.5);
  }

  // ---- the stones
  const at=(L,u)=>{for(let i=1;i<L.length;i++)if(u<=L[i][0]||i===L.length-1){const [a,b]=L[i-1],[c,d]=L[i];return b+(d-b)*(u-a)/(c-a);}return 0;};
  // one cell of a stone: `u` from its foot to its top, `v` across from its middle line. 0 is outside
  const cell=(s,u,v,heat,b)=>{
    const l=at(s.L,u),r=at(s.R,u);if(u>1+s.top*.12*(v/s.w)||v<l||v>r)return 0;
    const m=at(s.ridge,u),k=at(s.second,u),face=v<m?0:v<k?1:2;let c=[3,2,1][face];if(face===0&&soft(v/7+s.key*2,u*s.h/13)>.1)c=4;
    if(abs(v-m)<1)c=5;else if(abs(v-k)<.8)c=2;
    const layer=((u*s.h+v*(face===0?.35:-.28)+s.key)%s.strata+s.strata)%s.strata;if(soft(v/9+s.key,u*s.h/11)>-.25){if(layer<1.4)c=max(0,c-2);else if(layer<2.4&&face<2)c=min(5,c+1);}
    if(soft(u*s.h/5+s.key,v/5+face*9)>.62)c=max(0,c-1);
    if(v-l<1.5)c=5;if(r-v<1.6)c=0;
    if(heat>0){const e=heat-u*s.h/44+.26*soft(v/5+s.key,u*s.h/7);if(e>.1)return hot(e*4.6+(face===0?.8:face===2?-1:0));}
    return ROCK[c];
  };
  const broken=g>=BREAK,climb=smooth(CRACK,BREAK-1,g);
  for(const s of P.stones){
    const f=s.back?back:front,X0=TX+s.x,base=OY+4,b=h-s.at;if(b<0)continue;
    // the line of a crack: its height on the stone at `v`
    const crack=(k,v)=>s.cuts[k]+s.tilt[k]*v/s.w+.018*soft(v/3.2+s.key,k*7);
    if(!broken){
      const up=rise(b),hid=(1-up)*s.h,heat=clamp(.86-b/9);
      for(let y=floor(base-s.h*1.12-4);y<=base;y++)for(let x=floor(X0-s.w*1.4-abs(s.lean));x<=X0+s.w*1.4+abs(s.lean);x++){
        const u=(base-y-.5+hid)/s.h;if(u<0||u>1.08)continue;const v=x+.5-X0-s.lean*u;let c=cell(s,u,v,heat,b);if(!c)continue;
        if(climb>0)for(let k=1;k<s.cuts.length-1;k++){const d=abs(u-crack(k,v))*s.h;if(d<.7+1.3*climb&&u<climb*1.25){c=hot(d<.8?2+4*climb:1+2*climb);if(((x+k)&15)===0)shine(x,y,15,.26*climb);}}
        put(f,x,y,c);
      }
      if(b>4)for(const p of P.slip){const a=b-p.at,u=p.u-a*a*.004;if(s.i||a<=0||a>16||u<.06)continue;const v=p.s<0?at(s.L,u)-1:at(s.R,u)+1;put(front,X0+s.lean*u+v,base-u*s.h,ROCK[p.c]);put(front,X0+s.lean*u+v+1,base-u*s.h+1,ROCK[p.c-1]);}
      continue;
    }
    s.parts.forEach((p,k)=>{
      const lo=s.cuts[k],hi=min(1,s.cuts[k+1]),mid=(lo+hi)/2,cx=X0+s.lean*mid,cy=base-mid*s.h,half=(hi-lo)*s.h/2,fall=max(0,OY-half*.72-cy),b=g-BREAK-p.late,T=sqrt(2*fall/.95),a=clamp(b,0,T+.01),r=p.turn*a,x0=cx+p.vx*a*.9,y0=cy+.475*a*a;
      if(b<T+(k?1.2:3)){
        const c=cos(r),z=sin(r),R=ceil(hypot(s.w*1.3,half+6)),glow_=clamp(1-max(0,b)/7);
        for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const X=i*c+j*z,Y=j*c-i*z,u=mid-Y/s.h,v=X-s.lean*(u-mid);if(y0+j>OY+5||u<0)continue;const d0=(u-(k?crack(k,v):-1))*s.h,d1=((k<s.cuts.length-2?crack(k+1,v):9)-u)*s.h;if(d0<0||d1<0)continue;const q=cell(s,u,v,0,99);if(!q)continue;const e=min(d0,d1);put(f,x0+i,y0+j,e<1.7?(glow_>.12?hot(1+glow_*4.4):ROCK[4]):q);}
        if(glow_>.3&&k)shine(x0,y0+half,22,.24*glow_);
      }
      if(b>T){
        for(const q of p.bits){const d=b-T,[x,y,m]=toss(q.vx+p.vx*.5,q.vy,2,.95,.25,d);if(sink<1)chunk(front,q.P,x0+x,OY-y-q.s*.55+sink*q.s*2,q.s*(1-sink*.45),q.turn*(m>1?12:min(d,16)),ROCK,{rim:ROCK[5],land:OY+3+sink*14,k:fade});}
        for(const w of [-1,1])puff(low,x0+w*(5+5*slow(b-T,.15)),OY-4-.12*(b-T),half*.55+7,{u:p.vx*40+w*9+90,v2:p.late*31,life:19},b-T);
      }
    });
  }

  // ---- the blow. The head of the stone is under the sack: a hot edge where they meet, chips torn off it, lines of air drawn up
  if(h>=0){
    if(h<5){
      // where its lit side leans on the sack: the light is squeezed out to the left, along the skin, and up its edge
      const x=TX-4-h*2,y=OY-34-[0,9,14,15,14][h];
      for(const [a,l,w] of [[-2.95,1,1],[-2.42,.8,.85],[2.72,.5,.7],[-1.72,.6,.6]])spike(front,x,y,a,[3,9,18,28,38][h],l*[26,40,40,34,26][h],w*[5.6,5,3.4,2.2,1.2][h],{cool:[0,.7,1.7,2.6,3.4][h],heart:h?6:7});
      if(h<3)for(let i=-20;i<=20;i++){const e=1-(i/20)**2,w=[4.4,3.2,2][h]*e;for(let d=0;d<w;d++)put(front,x+d+i*.24,y+i,hot([7,6,5][h]-d*1.2-abs(i)*.1));}
      shine(x,y,64,.5*exp(-h/2));shine(TX+4,OY-2,58,.44*exp(-h/3.4),1.5);
    }
    for(const p of P.lines){const b=h-p.late;if(b<0||b>5)continue;for(let i=0;i<p.l*(1-b/6);i++)put(back,TX+4+p.x,min(OY-1,OY-p.y-p.v*slow(b,.2)+i),i<4?FIRE[5]:DUST[i<p.l*.4?3:2],(1-b/5.4)*(1-i/p.l));}
    for(const p of P.chips){const b=h-p.late;if(b<=0||b>=p.life)continue;const [x,y]=toss(p.vx,p.vy,2,.82,.3,b),k=min(1,(p.life-b)/8)*fade,X=TX+4+p.x+x;put(front,X,OY-1-y,b<3?FIRE[5]:ROCK[p.c],k);if(p.wide)put(front,X+1,OY-1-y,b<3?FIRE[3]:ROCK[p.c-1],k);}
    for(const p of P.mid){const b=h-p.late;if(b<=0||b>=p.life)continue;const [x,y,m]=toss(p.vx,p.vy,3,.92,.28,b);chunk(front,p.P,TX+4+p.x+x,OY-y-p.s*.55,p.s*min(1,(p.life-b)/8),p.turn*(m>1?18:min(b,20)),b<2.4?[FIRE[3],FIRE[2],ROCK[2],ROCK[3],ROCK[5]]:ROCK,{land:OY+3,k:fade});}
    for(const p of P.heavy){
      const b=h-p.late;if(b<=0)continue;const T=(p.vy+sqrt(p.vy*p.vy+6*1.02))/1.02,[x,y]=toss(p.vx,p.vy,3,1.02,.16,b),s=smooth(p.life-15,p.life,h),still=min(b,T+3);
      // a heavy one leaves the ground slowly, turns little, and does not jump again
      if(s<1)chunk(front,p.P,TX+4+p.x+x,OY-y-p.s*.55+s*p.s*2,p.s,p.turn*still,b<2.2?[FIRE[4],FIRE[2],FIRE[1],ROCK[3],ROCK[4],ROCK[5]]:b<4.4?[FIRE[2],FIRE[1],ROCK[2],ROCK[3],ROCK[4],ROCK[5]]:ROCK,{rim:ROCK[5],land:OY+4+s*p.s*2.4,k:fade});
      for(const w of [-1,1])puff(low,TX+4+p.x+p.vx*T+w*(3+p.s*.9*slow(b-T,.2)),OY-3-.1*(b-T),p.s*.95,{u:p.u+w*30,v2:p.v2,life:20},b-T);
    }
    for(const p of P.skirt){const b=h-p.at;puff(p.s<0||p.x>16?low:near,TX+4+p.s*(p.x+p.v*slow(b,.1)),OY-5-p.up*b,p.r,p,b);}
    for(const p of P.fallen){const b=g-BREAK-p.at;puff(low,TX+4+p.s*(p.x+p.v*slow(b,.12)),OY-5-p.up*slow(b,.05),p.r,p,b);}
  }
  const warm=h>=0&&h<5?.86-h/6:0,dust=f=>(x,y,l,m)=>{if(y>OY+9)return;const e=warm*clamp(1.1-hypot(x-TX-4,(y-OY)*1.6)/80)-(l>.6?.15:0);put(f,x,y,e>.4?FIRE[e>.68?3:2]:DUST[l>.76?3:l>.48?2:l>.16?1:0],m*(f===front?.7:1));};
  if(low.length)smoke(low,dust(back));if(near.length)smoke(near,dust(front));
  E.develop(40);
  return {back,front};
}

export const render=(n,seed=1)=>whole(halves(n,seed));
