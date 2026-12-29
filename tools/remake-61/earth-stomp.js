// A second drawing of moves/earth-stomp, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the boot comes down, the floor cracks with light and swells under the target, a faceted spike with
// two shards rams up through it in chips, grit and dust, stands, cracks with light and comes down as rubble; the browns, the
// orange glow, the sizes; a hundred and four frames, once.
// New: the blow can be followed. A wave runs through the floor from the boot to the target, lifting one slab after another
// and leaving a glowing seam. The spike does not grow, it is pushed up out of the ground whole, overshoots and settles.
// When it breaks it breaks along the very cracks that were seen: the foot gives way, the upper pieces drop in turn, each
// one with its own faces still on it, and burst where they land.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
// Outside the hundred and four frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=580,H=284,LAST=104,OX=100,OY=256,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const ROCK=ramp('#120c0c #251917 #3b2a24 #553d31 #715440 #8f6e52 #b8966e #e6d0a8');
const GLOW=ramp('#4a1a0c #a8401a #ff8a2a #ffd27a #fff4d0');
const DUST=ramp('#5a4a45 #816a60 #a48e7f #c6b5a4');
const LAMP=[255,120,4];
// frames: the boot, the spike starts, it hits, light climbs in it, it breaks, the rubble sinks
const STOMP=1.8,PUSH=12,RAM=14.7,CRACK=37.2,BREAK=46.8,SINK=66,PX=OX+22,TX=OX+224,RUN=(TX-PX)/10.2;
// a crack: a broken line that wanders along `a`, with forks; the way along it is counted from where it starts
const split=(q,a,long,fork=.5)=>{
  const L=[],go=(x,y,a,d,end,w)=>{let b=a;while(d<end){const s=min(q.in(6,15),end-d+1);b+=(a-b)*.5+q.in(-.7,.7);const X=x+cos(b)*s,Y=y+sin(b)*s;L.push([x,y,X,Y,d,d+s,w]);if(w>.6&&d>8&&q()<fork)go(X,Y,b+(q()<.5?-1:1)*q.in(.5,1.1),d+s,d+s+q.in(.15,.4)*long,.5);x=X;y=Y;d+=s;}};
  go(0,0,a,0,long,1);return {L,long};
};
// the shape of a stone at height `u` (0 floor, 1 tip): where its middle is, how wide it is to the left and right, and its two edges
const wide=(s,u)=>u>1?0:s.w*(u<0?1-u*.25:(1-u)**.84)*(1+.09*sin(u*17+s.k*3)+(grain(u*52+s.k*40,s.k*9)-.5)*.16);
const face=(s,u,v)=>{ // v runs from -1 at the left rim to 1 at the right
  const a=-.34+.2*sin(u*7+s.k*5)*(1-u)+s.slope*u,b=.36+.16*sin(u*9+s.k*2),q=grain(u*s.h*.8+s.k*31,v*s.w*1.6+u*30+60),layer=(u*s.h*.11+v*.34+s.k)%1;
  let c=v<a?5.5:v<b?3.9:2.3;if(abs(v-a)<.09)c+=1.1;if(abs(v-b)<.07)c-=.7;if(layer<.09)c-=1.2;else if(layer<.17)c+=.5;
  return c+(q-.5)*1.7+(v<-.86?1:0)-(v>.88?1:0);
};

const plan=keep(seed=>{
  const q=dice(seed,611),puff=o=>({u:q()*256,v2:q()*256,...o});
  const stones=[{x:-21,h:66,w:14,lean:-18,at:1.3,back:1},{x:0,h:126,w:23,lean:q.in(-4,4),at:0},{x:25,h:52,w:13,lean:16,at:2.4}].map((s,i)=>({...s,k:q.in(1,30),slope:q.in(-.2,.2),off:[-3,0,2.4][i],
    veins:Array.from({length:i===1?4:2},(_,j)=>{const L=[[q.in(-.5,.5),.02+j*.2]];while(L.length<9){const [v,u]=L[L.length-1];L.push([clamp(v+q.in(-.42,.42),-.9,.9),u+q.in(.03,.075)]);}return L;})}));
  // the pieces that each stone breaks into: slanted cuts across it, and one down the middle
  const pieces=[];stones.forEach((s,i)=>{const cuts=i===1?[-.04,.17,.36,.55,.74,1.02]:[-.04,.34,.68,1.02];for(let c=0;c<cuts.length-1;c++)for(const side of c>cuts.length-3?[0]:[-1,1])pieces.push({i,a:cuts[c],b:cuts[c+1],side,cut:q.in(-.05,.05),late:c*q.in(1.15,1.6)+q.in(0,.8),vx:(side||q.in(-1,1))*q.in(.5,2.2),turn:(side||(q()<.5?-1:1))*q.in(.015,.075),bits:Array.from({length:3},()=>({vx:q.in(-3.6,3.6),vy:q.in(1.6,5.4),r:q.in(3,6.6),ph:q()*TAU,turn:q.in(-.35,.35),s:floor(q()*99)}))});});
  return {
    stones,pieces,
    slabs:Array.from({length:15},(_,i)=>({x:PX+16+i*13.4+q.in(-2,2),w:q.in(7.5,10.5),k:q(),tip:q.in(-.12,.12),s:q.in(.75,1.2)})),
    mound:Array.from({length:7},(_,i)=>{const d=(i-3)/3;return {d,x:TX+d*46+q.in(-3,3),w:q.in(9,13),tip:d*q.in(.55,.85)+(i===3?.2:0),k:q()};}),
    seams:[split(q,0,TX-PX-6,.32)],near:[split(q,PI,70,.6),split(q,0,78,.6),split(q,PI-.5,40,.5),split(q,.6,44,.5)],foot:[split(q,PI,34,.5),split(q,.5,30,.5),split(q,PI+.6,26,.4)],
    scuff:Array.from({length:18},(_,i)=>{const s=i&1?1:-1;return puff({s,v:q.in(1.4,7),up:q.in(.05,.7),r:q.in(8,15),life:q.in(12,24),at:q.in(0,1)});}),
    wake:Array.from({length:26},(_,i)=>{const x=mix(14,206,(i+q())/26);return puff({x,at:x/RUN+q.in(.4,2),up:q.in(.2,1.2),r:q.in(7,14),life:q.in(14,28),v:q.in(-.4,1.4)});}),
    skirt:Array.from({length:34},(_,i)=>{const s=i&1?1:-1;return puff({s,x:q.in(4,26),v:q.in(2,9.6),up:q.in(.03,.5),r:q.in(11,21),life:q.in(28,52),at:q.in(-.6,2.4)});}),
    fallen:Array.from({length:26},(_,i)=>{const s=i&1?1:-1;return puff({s,x:q.in(0,26),v:q.in(.8,5.4),up:q.in(.1,1),r:q.in(10,19),life:q.in(22,42),at:q.in(3,15)});}),
    spray:Array.from({length:20},()=>({vx:q.in(-7,7),vy:q.in(5,15),x:q.in(-16,16),r:q.in(2.4,6.6),turn:q.in(-.5,.5),ph:q()*TAU,s:floor(q()*99),at:q.in(-1.4,1),life:q.in(50,82)})),
    grit:Array.from({length:84},()=>{const u=q.in(-1,1),v=q.in(5,17)*(1-.35*abs(u));return {vx:sin(u)*v,vy:cos(u)*v,x:u*20,at:q.in(-1.8,1.4),life:q.in(30,74),c:floor(q.in(3,8))};}),
    lines:Array.from({length:14},()=>({x:q.in(-34,34),y:q.in(10,70),l:q.in(22,60),v:q.in(9,18),at:q.in(-2,.6)})),
    slip:Array.from({length:12},()=>({u:q.in(.3,.92),s:q()<.5?-1:1,at:q.in(3,30),c:floor(q.in(3,7))})),
    sparks:Array.from({length:22},()=>{const a=PI/2+q.in(-1.2,1.2),v=q.in(8,20);return {vx:cos(a)*v,vy:sin(a)*v,life:q.in(5,13),at:q.in(-1,.8)};}),
  };
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.15,s0=g-STOMP,h=g-RAM,slow=(a,k)=>(1-exp(-a*k))/k,sink=smooth(SINK,SINK+20,g),fade=1-smooth(84,99,g);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink,fat=1)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y)))),up=abs(X-x)>abs(Y-y);for(let i=0;i<=L;i++){const u=i/L,c=ink(u),q=k*(1-u*.6),w=round(fat*(1-u*.7));for(let d=0;d<max(1,w);d++)put(f,mix(x,X,u)+(up?0:d),mix(y,Y,u)+(up?d:0),c,q);}};
  // fills a shape row by row; `pick` gives the colour of a cell, or 0
  const poly=(f,P,pick,k=1)=>{
    let a=1e9,b=-1e9;for(const p of P){a=min(a,p[1]);b=max(b,p[1]);}
    for(let y=max(1,ceil(a-.5));y<=min(H-2,floor(b-.5));y++){
      const X=[];for(let i=0,j=P.length-1;i<P.length;j=i++){const p=P[i],q=P[j];if(p[1]>y+.5!==q[1]>y+.5)X.push(p[0]+(y+.5-p[1])*(q[0]-p[0])/(q[1]-p[1]));}
      X.sort((p,q)=>p-q);for(let i=0;i+1<X.length;i+=2)for(let x=max(1,ceil(X[i]-.5));x<=min(W-2,ceil(X[i+1]-.5)-1);x++){const c=pick(x,y);if(c)put(f,x,y,c,k);}
    }
  };
  // a cloud: puffs [x,y,radius,how far gone,two numbers for its grain,tag] add up, so that it is thick where many meet and thins at the rim
  const smoke=(L,ink)=>{
    let a=W,b=0,c=H,d=0;for(const p of L)if(p[2]>=.8&&p[3]<1){a=min(a,p[0]-p[2]);b=max(b,p[0]+p[2]);c=min(c,p[1]-p[2]);d=max(d,p[1]+p[2]);}
    a=max(1,floor(a)-2);b=min(W-2,ceil(b)+2);c=max(1,floor(c)-2);d=min(H-2,ceil(d)+2);if(b<=a||d<=c)return;
    const w=b-a+1,Z=new Float32Array(w*(d-c+1)),D=new Float32Array(Z.length),Q=new Uint8Array(Z.length);
    for(const [x,y,r,thin,u,v,tag] of L){
      if(r<.8||thin>=1)continue;
      const s=max(.9,20/r);
      for(let j=max(c+1,floor(y-r));j<=min(d-1,y+r);j++)for(let i=max(a+1,floor(x-r));i<=min(b-1,x+r);i++){
        const X=i+.5-x,Y=j+.5-y,q=(X*X+Y*Y)/r/r;if(q>=1)continue;
        const g=grain(X*s+u,Y*s+v),m=(1-q)*(.35+1.2*g)-thin*1.05;if(m<=0)continue;
        const o=(j-c)*w+i-a,z=(1-q)*r*(.55+.7*g);D[o]+=m;if(z>Z[o]){Z[o]=z;Q[o]=tag;}
      }
    }
    for(let j=c+1;j<d;j++)for(let i=a+1;i<b;i++){
      const o=(j-c)*w+i-a,m=D[o];if(m<.09)continue;
      const p=Z[o+1]-Z[o-1],q=Z[o+w]-Z[o-w];ink(i,j,(.45*p+.72*q+1.9)/sqrt(p*p+q*q+12),m<.2?.2:m<.36?.4:m<.6?.62:.82,Q[o]);
    }
  };
  // a broken lump of stone turned by `a`: every side of it takes the light its own way
  const rock=(f,x,y,r,a,s,T,k=1)=>{
    if(r<1.7){put(f,x,y,T[2],k);put(f,x+1,y,T[1],k);if(r>1.1)put(f,x,y-1,T[3],k);return;}
    const n=5+s%3,C=[],R=ceil(r);for(let i=0;i<n;i++){const b=a+(i+.3*sin(s*7.3+i*2.1))/n*TAU,l=r*(.84+.2*sin(s*3.1+i*4.7));C.push([cos(b)*l,sin(b)*l]);}
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      let m=1e9,l=0;for(let e=0;e<n;e++){const p=C[e],q=C[(e+1)%n],X=q[0]-p[0],Y=q[1]-p[1],L=hypot(X,Y),d=(X*(j-p[1])-Y*(i-p[0]))/L;if(d<m){m=d;l=(-Y*.5+X*.86)/-L;}}
      if(m<0)continue;put(f,x+i,y+j,T[m>r*.42?2:m<1&&l<-.2?0:l>.35?3:l>-.35?2:1],k);
    }
  };
  // thrown up at `vy` from `h` above the floor: how far along it is after `g` frames and how high; it bounces with what is left
  const toss=(vx,vy,h,G,b,g)=>{
    let x=0;for(let i=0;i<4;i++){const v=sqrt(vy*vy+2*G*h),T=(vy+v)/G;if(g<T)return [x+vx*g,h+vy*g-G*g*g/2,i];x+=vx*T;g-=T;vy=v*b;h=0;vx*=.55;if(vy<.35)break;}
    return [x,0,9];
  };
  // the crack opens at `run` cells a frame, is hot at first and cools to a dark seam with a lit lip
  const seam=(f,c,x,y,flat,run,h,cool,hot,dark,lip,fade=1)=>{
    for(const [a,b,X,Y,d0,d1,w] of c.L){
      const n=max(1,ceil(max(abs(X-a),abs(Y-b)*flat)));
      for(let i=0;i<=n;i++){const d=mix(d0,d1,i/n);if(d>h*run)break;const e=clamp(1.15-(h-d/run)/cool-d/c.long*.4-(1-w)*.2),px=x+mix(a,X,i/n),py=y+mix(b,Y,i/n)*flat,fat=w*2.8*(1-d/c.long*.7);
        for(let k=0;k<max(1,fat);k++)put(f,px,py+k,e>.1?hot[clamp(round(e*hot.length-.6-k*.8),1,hot.length-1)]:dark,fade);put(f,px,py-1,lip,fade*.7);if(e>.3&&(i&7)===0)shine(px,py,18,.32*e*fade);}
    }
  };
  const pick=(c,hot)=>hot>.16?GLOW[clamp(round(hot*4.4+(c-4)*.16),0,4)]:ROCK[clamp(round(c),1,7)];
  // a slab of the floor: its worn top, its broken front, tipped by `r` and lifted by `up`
  const slab=(f,x,up,w,r,k,hot)=>{const X=cos(r)*w,Y=sin(r)*w,y=OY-up,T=7+k*4;poly(f,[[x-X,y-Y],[x+X,y+Y],[x+X*.86-Y*.4,min(OY+7,y+Y+T)],[x-X*.8-Y*.4,min(OY+7,y-Y+T+2)]],(i,j)=>{const d=(j+.5-y)*cos(r)-(i+.5-x)*sin(r),q=grain(i*4+k*90,j*5);return d<1.7?ROCK[r<.1?7:6]:d<3.4?ROCK[5]:hot>0&&d>T-3?GLOW[d>T-1?3:2]:ROCK[clamp(round(3.9-(d-3)*.24+(q-.5)*1.6),1,5)];},fade);};

  // ---- dust, laid down as one: at the boot, along the wave, thrown out by the spike, and from the fall
  const low=[],lay=(x,y,r,p,a,tag)=>{const u=a/p.life;if(a>0&&u<1)low.push([x,min(OY-r*.22,y),r*(.5+.85*sqrt(u)),max(0,u*1.16-.1),p.u+a*.4,p.v2,tag]);};
  for(const p of P.scuff){const a=s0-p.at;lay(PX+p.s*(4+p.v*slow(a,.16)),OY-3-p.up*slow(a,.1),p.r,p,a,0);}
  for(const p of P.wake){const a=s0-p.at;lay(PX+p.x+p.v*a,OY-4-p.up*slow(a,.07),p.r,p,a,0);}
  for(const p of P.skirt){const a=h-p.at;lay(TX+p.s*(p.x+p.v*slow(a,.1)),OY-5-p.up*a,p.r,p,a,1);}
  for(const p of P.fallen){const a=g-BREAK-p.at;lay(TX+p.s*(p.x+p.v*slow(a,.12)),OY-5-p.up*slow(a,.05),p.r,p,a,0);}
  if(low.length)smoke(low,(x,y,l,m,q)=>{if(y>OY+7)return;const e=q&&h<9?clamp(1.1-hypot(x-TX,(y-OY)*1.6)/90)*(1-max(0,h)/9)+(grain(x*2.6,y*2.6+40)-.5)*.4:0;put(back,x,y,e>.42&&l<.75?GLOW[e>.72?3:2]:DUST[l>.76?3:l>.48?2:l>.16?1:0],m);});

  // ---- the boot: a flat star, cracks round it, chips
  if(s0>0){
    for(const c of P.foot)seam(back,c,PX,OY+1,.32,13,s0,15,GLOW,ROCK[1],ROCK[5],fade*(1-smooth(26,44,g)));
    for(const c of P.seams)seam(back,c,PX+8,OY+1,.17,RUN,s0,h>0?26:22,GLOW,ROCK[1],ROCK[5],fade*(1-sink));
    if(s0<4){const f=floor(s0),k=[1,1.25,1.2,1][f],th=[1,.62,.3,.16][f];for(const [grow,sh,c] of [[1.6,1,1],[.2,.8,3],[-1.2,.6,4]])for(const [a,l,w] of [[-3.06,40,5],[-2.5,24,4],[-1.9,17,4],[-1.2,20,4],[-.6,28,4],[-.06,46,5]]){const L=l*k*sh,b=L*.24,X=cos(a),Y=sin(a),e=w*th+grow;if(e>.4)poly(front,[[PX,OY-1],[PX+X*b-Y*e,OY-1+Y*b+X*e],[PX+X*L,OY-1+Y*L],[PX+X*b+Y*e,OY-1+Y*b-X*e]],(x,y)=>y<=OY+3?(c===1?DUST[2]:GLOW[c-(f>1?1:0)]):0);}
      shine(PX,OY-6,64,.5*(1-s0/4.4));}
  }
  // ---- the wave in the floor: slabs go up one after another, tip forward, and drop
  for(const p of P.slabs){const a=(g-(STOMP+(p.x-PX)/RUN))+1.4;if(a<=0||a>=6.4||p.x>TX-50)continue;const u=a/6.4,k=(p.x-PX)/(TX-PX),up=(8+11*k)*p.s*sin(PI*u**.8);slab(p.x<OX+52?back:front,p.x,up,p.w,p.tip+(.5-u)*-.95,p.k,1);if(u<.7&&up>4)shine(p.x,OY-2,26,.34*(1-u));}
  // the floor swells under the target, is burst open, and its slabs lean there until all of it sinks
  if(g>7&&sink<1){const swell=smooth(7.5,13,g),burst=h>-2?smooth(-2,.6,h):0,kick=h>0?5*exp(-h/3)*abs(cos(h*1.1)):0;
    for(const c of P.near)seam(back,c,TX,OY+1,.3,9,g-8,h>0?34:50,GLOW,ROCK[1],ROCK[5],fade*(1-sink*.8));
    if(swell>.09)for(const p of P.mound){const up=(15*(1-p.d*p.d*.75)*swell*(1-burst*.42)+kick*(1-abs(p.d)*.4)+burst*4)*(1-sink)-sink*7;slab(abs(p.d)<.4&&burst>.5?back:front,p.x+p.d*burst*10,up,p.w,p.tip*swell*(.5+burst*.75)*(1-sink*.5),p.k,h<18?1:0);}
    if(h<0)for(let i=0;i<4;i++)shine(TX+(i-1.5)*20,OY-6,34,.52*swell);}

  // ---- the stones
  const out=s=>{const a=(g-PUSH-s.at)/2.7;if(a<=0)return 0;if(a>=1){const b=(a-1)*2.7;return 1+.085*exp(-b/2)*cos(b*1.25);}return a*(2-a)*1.085;},broken=g>=BREAK;
  const body=(s,k)=>{
    const f=s.back?back:front,rise=(1-k)*s.h+sink*4,X0=TX+s.x,base=OY+3,hot=h<16?(1-max(0,h)/16):0,climb=smooth(CRACK,BREAK-1,g);
    for(let y=floor(base-s.h-6);y<=base;y++){
      const u=(base-y-.5+rise)/s.h;if(u>1||u<-.2)continue;const c=X0+s.lean*u,w=wide(s,u);if(w<.4)continue;
      for(let x=ceil(c-w-.5);x<c+w-.5;x++){const v=(x+.5-c)/w,low=clamp(1.02-(base-y)/(9+21*hot+s.h*.06*grain(x*3+70,y*1.5))),e=hot*low*(1.15-abs(v)*.3)+(grain(x*4+9,y*4)-.5)*.3*hot;put(f,x,y,pick(face(s,u,v)+(h>-1&&h<1.6?1.2:0),e));}
      put(f,c-w-1,y,ROCK[1],.9);put(f,c+w,y,ROCK[0],.95);
    }
    if(climb>0)for(const L of s.veins)for(let i=1;i<L.length;i++){const [v0,u0]=L[i-1],[v1,u1]=L[i];for(let j=0;j<=14;j++){const u=mix(u0,u1,j/14),v=mix(v0,v1,j/14);if(u>climb*1.05||u>.95)continue;const w=wide(s,u),x=X0+s.lean*u+v*w,y=base-u*s.h,e=climb*(1.2-u*.4)+(grain(t*31+u*40,9)-.5)*.3;put(f,x,y,GLOW[clamp(round(e*3.6),1,4)]);if(climb>.55)put(f,x+1,y,GLOW[clamp(round(e*2.4),0,3)]);if((j&7)===0)shine(x,y,20,.34*climb);}}
  };
  if(!broken){for(const s of P.stones){const k=out(s);if(k>0)body(s,k);}
    if(h>0&&h<34)for(const p of P.slip){const a=h-p.at;if(a<=0||a>16)continue;const s=P.stones[1],u=p.u-a*a*.0042;if(u<.04)continue;const x=TX+s.lean*u+p.s*(wide(s,u)+1.5);put(front,x,OY+3-u*s.h,ROCK[p.c]);put(front,x,OY+2-u*s.h,ROCK[p.c-1]);}}
  else for(const p of P.pieces){
    const s=P.stones[p.i],mid=(max(0,p.a)+min(1,p.b))/2,wm=wide(s,mid),b=g-BREAK-p.late-(p.i===1?0:-1),cx=TX+s.x+s.lean*mid+p.side*wm*.45,cy=OY+3-mid*s.h,rest=max(2,(min(1,p.b)-max(0,p.a))*s.h*.3),fall=max(0,OY-rest-cy),T=sqrt(2*fall/.95),a=clamp(b,0,T),r=p.turn*a*1.4,f=s.back?back:front;
    if(b<T+.6){
      const x0=cx+p.vx*a*.8,y0=cy+.475*a*a,c=cos(r),z=sin(r),R=ceil(hypot(wm*1.2,(p.b-p.a)*s.h*.62))+2,flash=b<0?.75+.25*sin(t*3+p.a*9):max(0,.8-b*.13);
      for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const X=i*c+j*z,Y=j*c-i*z,u=mid-Y/s.h,m=TX+s.x+s.lean*u,w=wide(s,u);if(w<.4)continue;const v=(cx+X-m)/w;
        if(abs(v)>1||u<p.a+p.cut*v||u>p.b+p.cut*v+(p.b>1?.1:0)||p.side&&v*p.side<-.03+.1*sin(u*40))continue;if(y0+j>OY+3)continue;
        const rim=min(u-p.a-p.cut*v,p.b+p.cut*v-u)*s.h,in_=p.side?abs(v)*w:9;put(f,x0+i,y0+j,min(rim,in_)<1.6&&flash>.1&&p.b<1?GLOW[clamp(round(flash*3.4),1,4)]:min(rim,in_)<1.4||abs(v)>.94?ROCK[1]:pick(face(s,u,v),0));}
      if(flash>.3)shine(x0,y0,34,.3*flash);
    }
    if(b>T)for(const q of p.bits){const d=b-T,[x,y,m]=toss(q.vx+p.vx*.5,q.vy,2,.9,.3,d),k=fade;if(sink<1)rock(f,cx+p.vx*T*.8+x,OY-y-q.r*.6+sink*q.r*1.7,q.r*(1-sink*.35),q.ph+q.turn*(m>2?14:d),q.s,ROCK.slice(2),k);}
  }

  // ---- what is thrown up when it breaks through
  if(h>-3){
    for(const p of P.lines){const a=h-p.at;if(a<=0||a>5)continue;for(let i=0;i<p.l*(1-a/6);i++)put(front,TX+p.x,min(OY-1,OY-p.y-p.v*slow(a,.2)+i),i<4?GLOW[3]:DUST[i<p.l*.4?3:2],(1-a/5.4)*(1-i/p.l));}
    for(const p of P.sparks){const a=h-p.at;if(a<=0||a>=p.life)continue;const at=s=>[TX+p.vx*s,min(OY-1,OY-6-p.vy*s+.42*s*s)],[x,y]=at(slow(a,.07)),[X,Y]=at(slow(max(0,a-1.3),.07)),u=a/p.life;trail(front,x,y,X,Y,1,v=>GLOW[clamp(round(4-u*2.4-v*1.6),0,4)],u<.4?2:1);}
    for(const p of P.grit){const a=h-p.at;if(a<=0||a>=p.life)continue;const [x,y]=toss(p.vx,p.vy,0,.86,.3,a),k=min(1,(p.life-a)/8)*fade;put(front,TX+p.x+x,OY-1-y,a<3?GLOW[3]:ROCK[p.c],k);if(p.c>4)put(front,TX+p.x+x+1,OY-1-y,a<3?GLOW[2]:ROCK[p.c-2],k);}
    for(const p of P.spray){const a=h-p.at;if(a<=0||a>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,3,.9,.3,a),k=min(1,(p.life-a)/9)*fade;rock(front,TX+p.x+x,OY-y-p.r*.62,p.r,p.ph+p.turn*(b>2?20:a),p.s,ROCK.slice(2),k);}
    if(h>-1&&h<18){shine(TX,OY-22,112,h<1.4?.5:.42*exp(-h/6));shine(TX,OY-2,70,.5*exp(-max(0,h)/9),1.5);}
  }
  for(let y=1,o=W;y<H-1;y++)for(let x=0;x<W;x++,o++){let v=glow[o];if(v<=.01)continue;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
