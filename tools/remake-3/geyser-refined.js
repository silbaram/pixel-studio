// A pool that heaves and spits ever faster until the pressure breaks through: ropes of water twist up round
// each other, part at the top and curl over into crests that fall apart into drops, and each drop leaves its
// ring where it lands. Thin white vapour climbs off it in threads and is lost in the air. Then the pressure goes, the column sinks and thins, the pool gurgles twice and dries.
// Drawn for twice the density of cells. 150 frames of a thirtieth of a second. Where a drop is depends on the
// frame alone, so any frame can be asked for.
import {Relief,clamp,dice,glow,grain,hex,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';
import {soften} from './vapor-ink.js';
import {breathe,settle} from './refined-air.js';

const W=368,H=336,OX=184,OY=292,T=150,SY=.22,G=1.82,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,sqrt,round,exp,hypot}=Math;
const C=ramp('#0a1630 #123063 #1b5596 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff'),M={water:1,crest:2,foam:3};
const mats=[null,
  {ramp:ramp('#123063 #1b5596 #2370b4 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff'),base:.42,key:.47,shade:.5,rim:.12},
  {ramp:ramp('#1b5596 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff'),base:.38,key:.52,shade:.45,rim:.14},
  {ramp:ramp('#2a7fc4 #45a9e3 #86d3f5 #b4e6fb #dcf6ff #ffffff'),base:.36,key:.6,shade:.6,rim:.12}];

const ERUPT=34.5,FALL=78,GONE=105,TALL=200;
// How tall the column stands: a blast, a surge that breathes, and a slump that begins and ends gently.
const tall=(n,k)=>n<ERUPT?0:TALL*(1-(1-clamp((n-ERUPT)/9))**3)*(.93+.08*grain(n*2.4+k,k))*(1-smooth(FALL,GONE,n));
const crown=n=>smooth(ERUPT+1.5,ERUPT+9,n)*(1-smooth(FALL+2,FALL+17,n));
const pool=n=>2*(12+7*smooth(0,30,n)+15*(1-(1-clamp((n-ERUPT)/36))**3))*(1-.25*smooth(99,138,n));
// Small spurts while it builds and as it dies: when, how high, to which side they lean.
const SPURTS=[[13.8,15,-.1],[21.6,25,.14],[27.6,19,-.16],[31.2,32,.07],[107,30,.1],[119,16,-.12]];

const setup=keep(seed=>{
  const R=dice(seed,31),k=R()*256,strands=[],crests=[],heads=[],drops=[],steam=[],collar=[],bubbles=[];
  for(let i=0;i<5;i++)strands.push({a:(i+R.in(-.25,.25))/5*TAU,twist:R.in(.7,1.15),size:R.in(.32,.5),out:R.in(.62,.82),u:R()*256,v:R()*256,tone:R.in(-.09,.08)});
  for(let i=0;i<24;i++){const a=(i+R.in(-.35,.35))/24*TAU,big=i%3===0;crests.push({a,out:R.in(1.2,big?3.4:2.7),up:R.in(5.4,big?10.2:8.6),long:R.in(9,big?17:13),size:big?R.in(4.6,6.6):R.in(2.6,4.4),low:R.in(4,34),u:R()*256,v:R()*256,beat:R()*256,tone:R.in(-.08,.06)});}
  for(let i=0;i<15;i++)heads.push({a:i*2.4+R.in(-.3,.3),r:R.in(3,18),size:R.in(3,6.8),y:R.in(-7,9),u:R()*256,v:R()*256,beat:R()*256});
  for(let i=0;i<11;i++)collar.push({a:(i+R.in(-.3,.3))/11*TAU,out:R.in(1.3,2.7),up:R.in(3.2,6.2),size:R.in(2.6,4.4),u:R()*256,v:R()*256,beat:R()*256});
  // A drop flies in an arc from where it is born; when and where it lands is known at once.
  const drop=(at,x,h,z,vx,vz,vy,size,more)=>{
    const fly=(vy+sqrt(vy*vy+2*G*h))/G,far=abs(x+vx*fly);
    if(far>158)vx*=158/far;
    drops.push({at,x,h,z,vx,vz,vy,size,land:at+fly,X:x+vx*fly,Z:clamp(z+vz*fly,-150,140)});
    if(size>2&&!more)for(let i=0;i<2;i++)drop(at+fly,x+vx*fly,1,z+vz*fly,R.in(-1.8,1.8),R.in(-1.6,1.6),R.in(2.8,5.6),1,true);
  };
  const size=(big,mid)=>{const v=R();return v<big?3:v<big+mid?2:1;},ring=(lo,hi)=>{const a=R()*TAU,v=R.in(lo,hi);return [v*cos(a),v*sin(a)];};
  for(let i=0;i<62;i++){const [x,z]=ring(1.6,7);drop(ERUPT+R.in(0,4),x,R.in(4,20),z,x*R.in(.6,1),z,R.in(10,25),size(.16,.4));}
  for(let i=0;i<150;i++){const at=R.in(41,87),[x,z]=ring(.7,3.7),h=tall(at,k);if(h>30)drop(at,x*5,h+R.in(-14,8),z*4,x,z,R.in(-1.5,4.5),size(.1,.36));}
  for(let i=0;i<58;i++){const at=FALL+3+22*R()**1.3,[x,z]=ring(.6,3.4),h=tall(at,k);drop(at,x*4,h+R.in(-10,8),z*3,x,z,R.in(-2.5,4),size(.14,.4));}
  for(let i=0;i<76;i++){const at=R.in(37,98),[x,z]=ring(.9,3.1);drop(at,x*4,2,z*4,x,z,R.in(4,10.5)*(1-.4*smooth(82,98,at)),size(.03,.3));}
  for(const [at,h,lean] of SPURTS)for(let i=0;i<5+h/5;i++){const [x,z]=ring(.4,2);drop(at+R.in(1.5,4),lean*h,h*.8,0,x+lean*4,z,R.in(1,5),size(0,.35));}
  for(let i=0;i<24;i++){const at=34*R()**.55,[x,z]=ring(.3,1.5);drop(at,x*6,4,z*6,x,z,R.in(3.4,7),1);bubbles.push({at,x:x*8+R.in(-4,4),y:-R.in(3,8),r:R.in(2,3.6)});}
  for(let i=0;i<9;i++)steam.push({at:R.in(2,30),x:R.in(-14,14),y:R.in(4,12),vx:R.in(-.5,.5),up:R.in(.6,1.2),size:R.in(9,15),life:R.in(24,40),a:.2});
  for(let i=0;i<10;i++){const s=i%2?1:-1;steam.push({at:ERUPT+R.in(0,5),x:s*R.in(8,20),y:R.in(4,12),vx:s*R.in(1.6,3.6),up:R.in(.3,.9),size:R.in(14,22),life:R.in(32,52),a:.26,drag:16});}
  for(let i=0;i<17;i++){const at=R.in(42,94),h=tall(at,k);steam.push({at,x:R.in(-18,18),y:h+R.in(-4,14),vx:R.in(-1.5,1.7),up:R.in(.9,2),size:R.in(15,25),life:R.in(26,42),a:.17,drag:18});}
  for(const p of steam)Object.assign(p,{u:R()*256,v:R()*256});
  drops.sort((a,b)=>a.Z-b.Z);
  return {k,strands,crests,heads,collar,drops,steam,bubbles};
});

export function render(n,seed){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=T-1)return out;
  const S=setup(seed),h=tall(n,S.k),hk=crown(n),rad=pool(n),wet=smooth(-1,6,n)*(1-smooth(127,149,n)),flow=smooth(ERUPT,ERUPT+3,n)*(1-smooth(FALL+6,GONE,n)*.62);
  const sway=v=>((grain(n*1.5+v*26,S.k+9)-.5)*9+(grain(n*3.1+v*60,S.k+77)-.5)*4)*v,trunk=v=>(7.2+9.5*v**1.9)*flow;
  // 1. The pool: dark water with light on its far rim, rings that run outward, the column's shine in it, foam round the foot.
  const dry=smooth(119,151,n)*1.3,froth=smooth(ERUPT,ERUPT+8,n)*(1-smooth(97,132,n)),Y0=ceil(rad*SY);
  if(wet>0)for(let y=-Y0;y<=Y0;y++)for(let x=-ceil(rad);x<=rad;x++){
    const X=(x+.5)/rad,Z=(y+.5)/(rad*SY),q=sqrt(X*X+Z*Z),a=Math.atan2(Z,X)/TAU+.5,g=grain(a*512,q*70+S.k),edge=1-.07*g-dry*(.72+.5*g);
    if(q>edge)continue;
    const r=q*rad,wave=sin(r*.55-n*.62+g*2.4),i=(OY+y)*W+OX+x;
    let c=q<.42?C[2]:C[1],al=.66;
    if(wave>.7+.24*abs(X)/q&&g>.3){c=Z<0?C[4]:C[3];al=.85;}
    if(q>edge-(.02+.085*abs(Z)/q)){c=Z<-.2?C[5]:g>.45?C[4]:C[2];al=.9;}
    // Foam is carried outward and opens into a net of holes.
    const net=grain(a*768+n*.7,r*2.6-n*2.1),far=(17+27*froth)*froth;
    if(r<far&&abs(net-.5)<.17*(1-r/far)+.05){c=net>.5?C[7]:C[6];al=1;}
    else if(h>8&&abs(x)<trunk(0)*1.5+3&&Z>0&&grain(x*2.4,y*30-n*22)>.55){c=C[4];al=.9;}
    over(out.color,i,c,al*(wet>.5?1:.4+wet*1.2));
  }
  // 2. Rings: the one the blast throws, and one for every drop that has landed.
  const ripple=(X,Z,r,c,al,gap,key)=>{
    const m=ceil(r*5)+6;
    for(let i=0;i<m;i++){const a=i/m*TAU;if(grain(i/m*512+key,key)<gap)continue;dot(out,OX+X+r*cos(a),OY+(Z+r*sin(a))*SY,c,al);}
  };
  const burst=(n-ERUPT)/13;
  if(burst>0&&burst<1)for(const [lag,c] of [[0,burst<.35?C[7]:C[6]],[.12,C[5]],[.26,C[4]]]){const q=burst-lag;if(q>0){const r=14+92*(1-(1-q)**3),gap=.12+.8*burst**1.6;if(!lag)ripple(0,5,r,C[3],.8,gap,S.k);ripple(0,0,r,c,1,gap,S.k+lag*90);}}
  for(const p of S.drops){
    const s=(n-p.land)/(6+p.size*2.4);
    if(s<0||s>=1)continue;
    const r=1.5+(4+p.size*3.4)*(1-(1-s)**2),home=hypot(p.X,p.Z)<rad;
    ripple(p.X,p.Z,r,home?s<.4?C[6]:C[5]:s<.4?C[5]:C[4],home?.95:.8,.15+.75*s,p.at*37%256);
    if(p.size>1&&s>.3)ripple(p.X,p.Z,r*.5,C[4],.8,.3+.6*s,p.at*53%256);
    // The little crown that stands up where it struck.
    if(s<.42){const up=(p.size*2.2)*sin(PI*s/.42);dot(out,OX+p.X,OY+p.Z*SY-up,C[7]);if(p.size>1)for(const d of [-1,1])dot(out,OX+p.X+d*(1+p.size*s*4),OY+p.Z*SY-up*.8,C[6]);}
  }
  // Vapour: each breath climbs, is drawn out upward, opens and is gone thread by thread.
  const air=new Float32Array(W*H);
  for(const p of S.steam){
    const t=n-p.at,s=t/p.life;
    if(t<=0||s>=1)continue;
    const go=p.drag?p.drag*(1-exp(-t/p.drag)):t,b=p.size*(.62+.6*(1-exp(-t/9))),high=p.y>40;
    breathe(air,W,H,OX+p.x+p.vx*go+4*sin(t*.09+p.u)*s,OY-p.y-p.up*t*(high?1.15:1),b*(high?1.15:1.35),b*(high?1.5+.7*s:1.05+.5*s),(high?.98:.92)*smooth(0,.14,s),p.u,p.v+t*.55,.95*smooth(.12,1,s)**1.15);
  }
  settle(out,air,[C[4],C[5],C[6]]);
  // 3. The water itself.
  const f=new Relief(W,H,OX,OY,SY),K=f.c;
  if(n<ERUPT+2||n>104&&n<130){
    // The mound that heaves over the vent, beating faster and faster.
    const q=clamp(n/ERUPT),late=n>104,beat=late?.5*(1-smooth(108,128,n)):max(0,sin(n/30*(8+18*q*q)))**3,a=late?16*(1-smooth(104,130,n)):8+7*q+3*beat,b=late?5*(1-smooth(106,130,n)):3+6*q+6.5*beat;
    f.lump(OX,OY+1,0,a*1.12,b,0,{made:M.water,u:S.k+n*1.5,v:n*.9,scale:1.7,across:1.5,rough:.2,puff:.35,bump:2,floor:OY+1,tone:.08});
    f.lump(OX-a*.3,OY-b*.45,4,a*.5,b*.55,0,{made:M.crest,u:S.k+n*2.2,v:40,scale:2,rough:.3,puff:.5,floor:OY+1,tone:.04});
  }
  for(const [at,high,lean] of SPURTS){
    const s=(n-at)/7.5;
    if(s<=0||s>=1)continue;
    const top=high*sin(PI*s**.8);
    f.roll(12,k=>[lean*top*k*k*1.6,top*k/K,0,(4.8-3.3*k)*(1-.4*s)],{made:M.crest,u:-n*9,v:at*9,length:top,scale:1,across:4,rough:.3,torn:k=>.25*k+.8*s*k,tone:()=>.08});
    f.lump(OX+lean*top*1.6,OY-top-1,6,3.2*(1-.4*s),3*(1-.4*s),0,{made:M.foam,u:at*7,v:n*4,scale:3,rough:.35,tone:.1});
  }
  if(h>3){
    const spent=smooth(FALL+4,GONE,n),steps=max(8,round(h/6)),span={length:h*.55,scale:.55};
    // A core, and ropes that wind round it and lead into the crests; when the pressure goes they part from the top.
    f.roll(steps,v=>[sway(v),h*v/K,0,trunk(v)*(1-.35*spent*v)],{...span,made:M.water,u:S.k-n*9,v:S.k,across:11,rough:.24,bump:1.5,deep:.7,torn:v=>v>.86?.3+.8*spent:.9*spent*v,tone:v=>-.05-.1*spent+.05*v});
    for(const p of S.strands)f.roll(steps,v=>{const a=p.a+p.twist*TAU*v-n*.36,r=trunk(v)*p.out*(1+.4*v**4*hk);return [sway(v)+r*cos(a),h*(v*1.02)/K,r*sin(a),trunk(v)*p.size*(1-.4*spent*v)*(1-.35*smooth(.7,1,v))+.4];},
      {...span,made:M.crest,u:p.u-n*9,v:p.v,across:8,rough:.3,bump:1.6,torn:v=>.12*v+1.1*spent*v,tone:v=>p.tone-.12*max(0,cos(p.a+p.twist*TAU*v-n*.36))});
    // The collar where it leaves the ground.
    for(const p of S.collar){const live=(.6+.8*grain(n*4+p.beat,p.beat))*flow,c=cos(p.a+n*.03),s=sin(p.a+n*.03);f.roll(9,k=>{const t=k*2*p.up*live/G*.96;return [c*(6+p.out*live*t),(p.up*live*t-G*t*t/2)/K,s*(6+p.out*live*t),p.size*(1-.6*k)*live];},{made:M.crest,u:p.u-n*7,v:p.v,length:30,scale:1.3,across:3,rough:.4,torn:k=>.85*smooth(.35,1,k),tone:()=>.02});}
  }
  // 4. The crests: water that has lost its speed, parts, bends over and frays into drops.
  if(hk>.02){
    const x0=sway(1);
    for(const p of S.crests){
      const live=(.72+.56*grain(n*3.2+p.beat,p.beat))*(.35+.65*hk),c=cos(p.a),s=sin(p.a),r=9+4*hk;
      f.roll(22,k=>{const t=k*p.long*live,bead=k<.4?1:mix(1,smooth(.34,.62,grain(p.u+k*p.long*6-n*6,p.beat)),smooth(.4,.6,k));return [x0+c*(r+p.out*live*t),(h-p.low*.55+p.up*live*t-G*t*t/2)/K,s*(r+p.out*live*t)*1.1,p.size*hk*(.5+.8*sin(PI*min(1,k*1.4+.1)))*(1-.55*k)*bead];},
        {made:M.crest,u:p.u-n*7.5,v:p.v,length:p.long*6.5,scale:.9,across:3.6,rough:.5,bump:2.2,fray:2.4,torn:k=>.16+1.12*smooth(.16,.95,k)+(1-hk)*.5,tone:k=>p.tone+(s<0?-.12:0)-.06*k});
    }
    for(const p of S.heads){
      const g=grain(n*3+p.beat,p.beat),a=p.a+n*.05,b=p.size*(.8+.45*g)*hk,[x,y,z]=f.view(x0+p.r*1.25*cos(a),(h+p.y+7*(g-.5))/K,p.r*sin(a)+5);
      f.lump(x,y,z,b*1.15,b,0,{made:M.foam,u:p.u+n*2.4,v:p.v-n*1.8,scale:1.9,across:1.1,rough:.36,puff:.8,bump:1.9,torn:.75*(1-hk),tone:.02});
    }
    if(h>6&&n<FALL)for(let i=0;i<5;i++){const a=i*2.4+n*.21,[x,y,z]=f.view(9*cos(a),3+2*sin(n*.5+i*2),9*sin(a)+2);f.lump(x,y,z,6.5,4.6,0,{made:M.foam,u:i*40+n*4,v:i*70,scale:2.1,rough:.4,puff:.7,floor:OY+3});}
  }
  const water=new Uint32Array(W*H);
  f.paint(water,mats,[],[-.55,-.6,.58]);
  // Its rim is thin: there it lets through what lies behind.
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++)if(water[i])over(out.color,i,water[i],x&&x<W-1&&water[i-1]&&water[i+1]?1:.72);
  // 5. Drops: a bright head and a tail along the way they fly.
  for(const p of S.drops){
    const t=n-p.at;
    if(t<0||n>=p.land)continue;
    const vy=p.vy-G*t,x=OX+p.x+p.vx*t,y=OY+(p.z+(p.Z-p.z)*t/(p.land-p.at))*SY-(p.h+p.vy*t-G*t*t/2),v=hypot(p.vx,vy)||1,ux=p.vx/v,uy=-vy/v,long=min(3+p.size*2.4,1+v*.34);
    if(p.Z<-20&&hypot(x-OX,0)<trunk(.3)&&y>OY-h)continue;
    for(let q=ceil(long);q>=1;q--){const k=q/long;dot(out,x-ux*q,y-uy*q,k>.66?C[3]:C[4],k>.66?.75:1);if(p.size>2&&k<.5)dot(out,x-ux*q+1,y-uy*q,C[4]);}
    dot(out,x,y,C[7]);
    if(p.size>1){dot(out,x+1,y,C[6]);dot(out,x,y+1,C[5]);dot(out,x+1,y+1,C[4]);}
    if(p.size>2){dot(out,x-1,y,C[6]);dot(out,x,y-1,C[7]);dot(out,x+1,y-1,C[5]);dot(out,x+2,y,C[3]);dot(out,x,y+2,C[3]);dot(out,x-1,y+1,C[4]);}
  }
  for(const p of S.bubbles){const s=(n-p.at)/4;if(s>=0&&s<1)for(const [dx,dy] of [[1,0],[-1,0],[.7,-.7],[-.7,-.7],[0,-1]])dot(out,OX+p.x+dx*(p.r+6*s),OY+p.y+dy*(p.r+6*s),s<.5?C[7]:C[5]);}
  // 6. Light: the column, its crest, the pool, and the blast itself.
  const lit=[134,211,245],deep=[69,169,227],blast=n-ERUPT;
  if(h>4){glow(out,OX,OY-h/2,46,deep,.34*flow,(h/2+34)/46);glow(out,OX+sway(1),OY-h-4,78,lit,.36*hk);}
  if(n<ERUPT)glow(out,OX,OY-8,34+30*n/ERUPT,lit,.12+.26*n/ERUPT);
  glow(out,OX,OY,104,deep,.26*max(hk,.35*wet),.5);
  if(blast>0&&blast<18)glow(out,OX,OY-50,128,lit,.44*(1-blast/18)**1.5);
  if(blast>0&&blast<3)glow(out,OX,OY-10,46,[205,241,255],.6*(1-blast/3.5));
  soften(out);
  return out;
}
