// The candle of candle.js once more, with one thing changed: the air round the flame.
// There the glow was painted as six flat amber rings, which showed as bands and stayed when the light was switched off.
// Here the air holds no paint at all. Its glow is light only: it falls off evenly from the length of the flame, red
// reaching further than yellow, and is dimmer below the rim, where the candle stands in its own light. It is warm
// rather than bright, so that a pale ground keeps its colour. Flame, wax, brass, smoke, motes and floor are as before.
//
// fire/candle, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the size of dish, candle and flame, the calm of its 120 frames (the flame leans and stretches
// by the very same slow noise, for every seed), a blue root, the bead of wax that swells for 36 frames, runs down until
// 102 and sets, a thread of smoke, motes in the light, wax and brass colours.
// New: the flame is a body of layers. A cup of clear blue sits on the wick, above it lies the dark breathing hollow of a
// candle flame, then the bright heart, a gold body and a thin orange skin. When it stretches it is drawn narrow and its
// tip is sharp; when it leans the tip comes after. The wax is round and lets light in at the top, holds a melted pool in
// an uneven lip and hangs in heavy runs; the dish is turned brass that carries a small picture of the flame.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=112,H=152,OX=56,OY=128,T=120,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,imul,PI}=Math,TAU=PI*2;
const FIRE=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffa632 #ffc23d #ffd253 #ffe26b #fff3a6 #fffbe0'),BLUE=ramp('#141d5c #1b2a8a #2a45b8 #3a62e0 #5c8bf2 #7fb4ff #b4d6ff');
const WAX=ramp('#3a2218 #5a3826 #7c5238 #9c6e4c #b98a62 #cfa478 #dfba8e #ebcda2 #f3dcb6 #f9e8c8 #fdf2da #fffbee'),HOT=ramp('#6e2a16 #8e3a1c #b05024 #cc6a30 #e0843e #ee9c4e #f7b262 #fcc67a #ffd794 #ffe6b0 #fff2cc #fffbe6'),WARM=ramp('#9c4a26 #c46a34 #e08c48 #f0ab5e #f9c67e #ffdea0 #fff0c4'),BRASS=ramp('#2a1a10 #452d16 #6a4a1e #8f6826 #b4862e #cea247 #e8c060 #f6da8c #fff0b0'),SMOKE=ramp('#5c5560 #77707c #948d99');
const RIM=-32,WICK=-38,HALF=8.6,S=.26,RUN={y0:RIM+3,y1:-12};
const wrap=(t,n=T)=>((t%n)+n)%n;
// The slow noise of the original, number for number, so that the flame leans at the same moments.
const chance=(...ns)=>{let h=0x9e3779b9;for(const n of ns){h=imul(h^(n|0),0x85ebca6b);h^=h>>>13;h=imul(h,0xc2b2ae35);h^=h>>>16;}return (h>>>0)/4294967296;};
const wave=(t,rate,seed)=>{const P=max(1,round(rate*4)),x=wrap(t)/T*P,i=floor(x),f=x-i,u=f*f*(3-2*f);return mix(chance(wrap(i,P),seed),chance(wrap(i+1,P),seed),u)*2-1;};
const burning=(t,s)=>{
  const glow=.86+.08*wave(t,2,s+1)+.06*wave(t,7,s+2),stretch=max(0,wave(t,.75,s+3)-.3)*.6;
  return {glow,stretch,tall:26*(1+stretch)*(.94+.06*glow),lean:2*(wave(t,.5,s+4)*1.6+wave(t,1.5,s+5)*.5)};
};
// Wax with light inside it: seven steps from cold cream to glowing honey.
const blend=(a,b,k)=>[0,8,16].reduce((c,h)=>c|round(mix(a>>>h&255,b>>>h&255,k))<<h,0xff000000)>>>0,GLOW=Array.from({length:7},(_,k)=>WAX.map((c,i)=>blend(c,HOT[i],k/6)));
const pick=(set,v)=>set[clamp(floor(v),0,set.length-1)];

const plan=keep(seed=>{
  const roll=dice(seed,2002);
  // Runs of wax round the pillar: where, how far down, how wide. The original's two are the first ones.
  const runs=[{a:.88,end:-12,w:2.5,main:1},{a:-.98,end:-15,w:2.3},{a:-.2,end:-21.5+roll.in(-1.5,1.5),w:1.9},{a:1.55,end:-20,w:1.8},{a:-1.65,end:-23,w:1.7}];
  const smoke=Array.from({length:6},(_,i)=>({born:(i+roll())*T/6,vx:roll.in(-.1,.1),vy:roll.in(.5,.8),life:roll.in(42,66),p:roll()*TAU,w:roll.in(.8,1.3)}));
  const motes=Array.from({length:10},()=>({born:roll()*T,x:roll.in(-40,40),y:roll.in(-88,-16),vx:roll.in(-.2,.2),vy:roll.in(-.27,.13),life:roll.in(75,118),p:roll()*TAU}));
  return {seed,runs,smoke,motes,u:roll()*200,v:roll()*200,p:roll()*TAU};
});

// Light mostly stays on what is drawn; clear air takes a little, so that a pale ground is not burnt white.
function gleam(f,x,y,rx,ry,[a,b,c],k,air,solid=1){
  for(let j=max(1,floor(y-ry));j<=min(H-2,y+ry);j++)for(let i=max(1,floor(x-rx));i<=min(W-2,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;
    const o=j*W+i,q=(1-d)**2*k*mix(air,solid,(f.color[o]>>>24)/255)*clamp(min(i,j,W-1-i,H-1-j)/12),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;
  }
}
const put=(f,x,y,c,a)=>dot(f,OX+x,OY+y,c,a);

// The glow of the air, on clear cells only. Rounding is spread over a fixed 4x4 order, one step of 255 at most, so that
// the faint outer part shows no contour lines; the order never moves.
const REACH=50,AIR=[96,49,3],ORDER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
function air(f,F,top){
  const x0=OX,y0=OY+WICK,vx=top.tipX*.7,vy=4-F.tall,vv=vx*vx+vy*vy;
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,free=1-(f.color[o]>>>24)/255;if(free<=0)continue;
    const x=i+.5-x0,y=j+.5-y0,e=clamp((x*vx+y*vy)/vv),d=hypot(x-vx*e,y-vy*e);if(d>=REACH)continue;
    // Below the rim part of the flame is hidden behind the edge of the candle: a soft half-shade, open to the sides.
    const dy=j+.5-OY-RIM,hid=dy>0?9*dy/(max(0,abs(x)-9)+5):0,seen=mix(.3,1,smooth(F.tall+4,0,hid));
    const fall=(1-(d/REACH)**2)**2,w=F.glow*seen*free*fall*(.46/(1+(d/7)**2)+.36*fall),l=f.light[o],up=ORDER[(j&3)*4+(i&3)];
    f.light[o]=min(255,(l&255)+floor(AIR[0]*w+up))|min(255,(l>>>8&255)+floor(AIR[1]*w**1.1+up))<<8|min(255,(l>>>16&255)+floor(AIR[2]*w+up))<<16;
  }
}

// Turned brass: an outer lip, a hollow, a foot. Rings of light and dark run round it, as metal shows its surroundings.
function dish(f,F,M){
  for(let y=-6;y<=10;y++)for(let x=-24;x<=23;x++){
    const px=x+.5,py=y+.5;let v=-1;
    const lip=hypot(px/21,(py-1.6)/5.9),well=hypot(px/18.2,(py-1.2)/4.5);
    if(well<1){
      // The hollow: its far wall is in shade, the near floor mirrors the flame as an upright streak.
      const r=well,a=py-1.2;v=r>.86?(a<0?1.6:6.2):r>.8?(a<0?4.8:2.4):4.2+1.5*cos(px*.24)-(a<-1?1.4:0)+.9*sin(r*19);
      v+=3.2*F.glow*Math.exp(-(((px-F.lean*.5)/3.4)**2))*(a>.4?1:.2)-1.8*smooth(13,7,abs(px-3.4))*smooth(3.6,1,abs(py-1.9));v=max(v,.6);
    }else if(lip<1){const a=Math.atan2((py-1.6)*3.4,px);v=(py>1.6?5.4:3.4)+1.7*cos(a*2+2.1)+2.3*Math.exp(-(((a-1.95)/.3)**2))+1.4*F.glow*Math.exp(-(((a-.95)/.2)**2));if(lip>.955)v=py>1.6?2.6:4.4;}
    // The turned edge under the lip, then the foot.
    else if(py>1.6&&py<10){
      const drop=py-1.6-5.9*sqrt(max(0,1-(px/21)**2));
      if(abs(px)<21&&drop<2.2)v=drop<1.1?1.4+1.6*Math.exp(-(((px+9)/4)**2)):.4;
      else{const e=hypot(px/15.5,(py-5.6)/4.2);if(e<1)v=e>.9?0:1.6+2.9*Math.exp(-(((px+6.5)/3.2)**2))+1.5*Math.exp(-(((px-7)/2)**2));}
    }
    if(v<0)continue;
    // The flame again, small and stretched, in the hollow on either side and on the rolled lip in front.
    const near=py-1.4,m1=hypot((px-F.lean*.7+15.2)/1.7,near/2.1),m2=hypot((px-F.lean*.7-15.6)/1.2,near/1.7),m3=hypot((px-F.lean*.9+5)/(4.4*F.glow),(py-1.6-5.9*sqrt(max(0,1-(px/21)**2))+.9)/1.1),m=min(m1,m2*1.15,m3);
    put(f,x,y,m<.5?FIRE[10]:m<.8?FIRE[8]:m<1.15?FIRE[6]:m<1.5?FIRE[5]:pick(BRASS,v+(grain(px*7+M.u,py*19)-.5)*.5));
  }
  // Old wax that has run down and set on the brass.
  for(let y=-3;y<=5;y++)for(let x=-14;x<=16;x++){const a=Math.atan2((y+.5-1)*3,x+.5),r=hypot((x+.5)/12.4,(y+.5-.9)/3.3)/(1+.12*sin(a*3+M.p)+.1*sin(a*5+1));if(r<1)put(f,x,y,pick(WAX,r>.84?(y>0?4.4:6.5):8.4-1.4*(x+6)/12+(y<0?.4:0)));}
}

// The pillar with its runs: one round relief, turned past the eye in fine steps; what lies in front is seen.
// Lit from the front left, and from above, through the wax, by the flame.
const STEPS=170,SPAN=1.7;
function wax(f,F,M,t){
  const run=t/T,swell=smooth(0,.3,run),slide=smooth(.3,.85,run),set=smooth(.85,1,run),old=smooth(.55,0,run),fall=slide*slide*.45+slide*.55;
  const lip=a=>RIM+.9*sin(a*2+M.p)+.6*sin(a*5+1.3),main=M.runs[0],by=mix(RUN.y0,RUN.y1,fall),long=2.4+4.5*sin(PI*slide)**.8,size=2.9*swell*(1-.4*set);
  // How far the wax stands off the pillar at the angle a and the height y, and whether it is still liquid there.
  const relief=(a,y)=>{
    let h=0,wet=0;
    for(const q of M.runs){
      const e=q.end+(q.main?0:.4*sin(TAU*run+q.a*4)),fat=q.main?1+.25*max(set,old):1,x=(a-q.a)*HALF,w=q.w*(1-.3*smooth(RIM,e,y)),r=q.w*1.12*fat;
      if(abs(x)<w&&y<e)h=max(h,1.7*sqrt(1-(x/w)**2));
      const k=(x/r)**2+((y-e)/(y<e?r*2:r*1.15))**2;if(k<1)h=max(h,2.7*fat*sqrt(1-k));
    }
    // The bead: it gathers at the lip, is drawn long by its own weight and leaves a wet film behind.
    const x=(a-main.a)*HALF,dy=y-by;
    if(size>.4&&set<1){const k=(x/(size*(1-.12*sin(PI*slide))))**2+(dy/(dy>0?size*1.1:size*.8+long))**2;if(k<1){h+=2.6*swell*(1-set)*sqrt(1-k);wet=1;}}
    if(slide>0&&abs(x)<1.3&&y>RUN.y0&&y<by)wet=max(wet,.5*(1-set));
    return [h,wet];
  };
  const kind=new Uint8Array(W*H),N=99,deep=new Float32Array(N),who=new Int16Array(N),da=2*SPAN/STEPS;
  let up=null,here=null,down=null;const row=y=>Array.from({length:STEPS+1},(_,i)=>relief(-SPAN+i*da,y));
  for(let y=RIM-3;y<=4;y++){
    up=here??row(y-.5);here=down??row(y+.5);down=row(y+1.5);deep.fill(-1);who.fill(-1);
    for(let i=0;i<=STEPS;i++){const a=-SPAN+i*da,R=HALF+here[i][0],z=R*cos(a),top=lip(a)+S*z*.9;if(y+.5<top||y+.5>-1.2+S*z)continue;const c=floor((R*sin(a)+16.5)*3);for(let e=c-1;e<=c+1;e++)if(e>=0&&e<N&&z>deep[e]){deep[e]=z;who[e]=i;}}
    for(let x=0;x<33;x++){
      let n=0,v=0,heat=0,wet=0,shine=0;
      for(let e=x*3;e<x*3+3;e++){
        const i=who[e];if(i<0)continue;n++;
        const a=-SPAN+i*da,h=here[i][0],l=here[max(0,i-3)][0],g=here[min(STEPS,i+3)][0],na=a-Math.atan((g-l)/(6*da*(HALF+h))),ny=clamp((down[i][0]-up[i][0])/2,-1.2,1.2),len=hypot(1,ny);
        const nx=sin(na)/len,nz=cos(na)/len,ey=ny/len,day=nx*-.58+nz*.58+ey*.42,z=deep[e],top=lip(a)+S*z*.9,d=y+.5-top;
        // A run throws a small shade to its right and below it.
        const shade=clamp(max(here[max(0,i-9)][0],up[max(0,i-6)][0])-h-.5,0,1.4);
        v+=3.4+6.4*day+(h>.5?.9:0)-1.1*shade-1.4*smooth(-9,2,y)*(1-day)+(d<1.1?1.8:0);
        heat+=F.glow*1.12*Math.exp(-(((max(0,d-1)+1.4*sin(a*3.1+M.p)+.8*sin(a*7+M.v))/11)**2))*(1+.05*F.lean*sin(a))-.12*shade;
        wet+=here[i][1];shine=max(shine,nx*-.46+ey*.52+nz*.72);
      }
      if(n<2)continue;
      v/=n;heat/=n;wet/=n;let c=pick(GLOW[clamp(round(heat*6),0,6)],v);
      if(wet>.6)c=shine>.94?WAX[11]:pick(GLOW[6],max(v+1.4,shine<.35?6.4:4.6));else if(wet>.2)c=pick(GLOW[6],v+.8);else if(shine>.985&&here[clamp(who[x*3+1],0,STEPS)][0]>1.2)c=pick(GLOW[2],v+1.6);
      put(f,x-16,y,c);kind[(OY+y)*W+OX+x-16]=1;
    }
  }
  // The melted pool inside the lip: clear, bright round the wick, with the far wall of the lip behind it.
  for(let y=RIM-4;y<=RIM+4;y++)for(let x=-9;x<=8;x++){
    const px=x+.5,py=y+.5-RIM,d=hypot(px/8.5,py/(S*9.4));if(d>=1)continue;
    const p=hypot((px-F.lean*.12)/6.7,(py-.35)/(S*7)),ripple=sin(p*9-t/T*TAU*6)*.35;let c;
    if(d>.84)c=py<0?WARM[2]:WARM[6];else if(p<1)c=pick(WARM,2.9+2.8*(1-p)+ripple+(py>.6?.9:0));else c=WARM[py<0?3:5];
    if(p<.8&&abs(px-F.lean*.25)<1&&py>.4)c=FIRE[10];put(f,x,y,c);kind[(OY+y)*W+OX+x]=1;
  }
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(kind[i])continue;if(y<OY+RIM+5&&(kind[i-W]&&kind[i+W]||kind[i-1]&&(kind[i+1]||kind[i+2])||kind[i+1]&&kind[i-2])){over(f.color,i,WARM[y<OY+RIM?2:4],1);continue;}if((kind[i-1]||kind[i+1]||kind[i-W])&&y<OY+1||kind[i+W]){if(y>OY-5&&f.color[i]>>>24>250)over(f.color,i,WAX[4],.55);else over(f.color,i,WAX[kind[i+W]&&!kind[i-1]&&!kind[i+1]?3:0],.92);}}
}

// The flame: half its width at the height q (0 root, 1 tip) and where its middle is. It hangs together like a drop.
function flame(f,F,M,t){
  const s=M.seed,pull=clamp(F.stretch/.32),wide=5.5*(1-.2*pull),tall=F.tall,base=WICK+2.6;
  const mid=q=>{const b=burning(t-q*5,s);return b.lean*q**1.75+.55*q*q*sin(TAU*(t/T*9-q*.8)+M.p);};
  const half=q=>q<0||q>1?0:wide*(q<.27?sqrt(max(0,1-((.27-q)/.31)**2)):(1-((q-.27)/.73)**(1.45-.35*pull))**(.95+.25*pull))*(1+.035*sin(TAU*(t/T*13-q*1.6)+M.p*2));
  // Each row first gets its two ends; none may stick out beyond both of its neighbours.
  const y0=floor(base-tall-1),ends=[];
  for(let y=y0;y<=base+1;y++){const q=(base-y-.5)/tall,w=half(q),m=mid(clamp(q)),v=max(w,.55);ends.push(w<.3&&!(q>.94&&q<1)?null:[ceil(m-v-.5),ceil(m+v-.5)-1]);}
  const calm=ends.map((e,i)=>{const a=ends[i-1],b=ends[i+1];return e&&a&&b?[max(e[0],min(a[0],b[0])),min(e[1],max(a[1],b[1]))]:e;});
  for(let y=y0;y<=base+1;y++)for(let x=-14;x<=14;x++){
    const e=calm[y-y0];if(!e||x<e[0]||x>e[1])continue;
    const q=(base-y-.5)/tall,w=half(q),m=mid(clamp(q)),u=clamp((x+.5-m)/max(w,.55),-1,1),r=abs(u);
    // Layers from the skin inward; each has its own height, as the light of a candle has.
    const deep=(1-r)*w,heart=hypot(u*.98/(.62-.12*pull),(q-.43)/.3),hollow=hypot(u/.5,(q-.13)/.15),blue=smooth(.36,.02,q-.1*(r>.6?r:0));
    let c;
    if(q<.3&&blue>.32+(r<.6?.36:0)&&!(r<.72&&q>.13)){c=pick(BLUE,1.2+3.6*(1-r*r)+(q<.07?1.4:0)+(r>.8?1.2:0));over(f.color,(OY+y)*W+OX+x,c,q<.07?.95:.9);continue;}
    if(hollow<1)c=pick(FIRE,3.6+2.6*hollow+(q>.17?1.2:0));
    else if(heart<.5)c=FIRE[10];else if(heart<.78)c=FIRE[9];else if(heart<1.02)c=FIRE[8];
    else c=deep<1&&q>.22||q>.93?FIRE[q>.8?3:4]:deep<1.9||q>.84?FIRE[q>.72?5:6]:FIRE[7];
    over(f.color,(OY+y)*W+OX+x,c,1);
  }
  return {tipX:mid(1),tipY:base-tall,base};
}

export function render(n,seed=2){
  const M=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)),F=burning(t,seed);
  // The shadow of the dish and the warm ground round it, both broken at the rim.
  for(let j=0;j<=14;j++)for(let i=-46;i<=46;i++){const d=hypot((i+.5)/43,(j-4.5)/8.5);if(d<1&&grain(i*6+M.u,j*19+M.v)>d*1.25-.25)put(f,i,j,FIRE[d<.6?4:3],(.2-.12*d)*F.glow);}
  for(let j=2;j<=12;j++)for(let i=-24;i<=24;i++){const d=hypot((i+.5)/21,(j-7.2)/3.8);if(d<1)put(f,i,j,WAX[0],d<.7?.6:.34);}
  dish(f,F,M);wax(f,F,M,t);
  const top=flame(f,F,M,t);
  // The wick, in one piece from the pool into the flame: charred, bent over a little, its end aglow.
  for(let k=0;k<=7;k++)put(f,(k>3?(k-3)*.36:0)-.5,RIM+.5-k,k>6?FIRE[6]:k>5?FIRE[2]:k>0?WAX[0]:WAX[2],k>4?1:.94);

  // Thin threads of smoke off the tip, one after another: each is drawn row by row, so it never breaks.
  for(const p of M.smoke){
    const age=wrap(t-p.born);if(age>=p.life)continue;const y0=WICK+1-F.tall,x0=top.tipX,rise=p.vy*age,long=min(rise,17),fade=1-age/p.life;
    for(let y=floor(y0-rise);y<=y0-rise+long;y++){
      const up=y0-y,e=(y-(y0-rise))/17;if(up<1||OY+y<5)continue;const x=x0*Math.exp(-up/26)+(.4+up*.075)*sin(up*.17-t/T*TAU*2+p.p*.35)+p.vx*up,a=.62*fade*sin(PI*clamp(e*.86+.12))*min(1,up/4);
      put(f,x,y,SMOKE[fade>.6?1:2],a);if(up>16)put(f,x+(sin(up*.17+p.p)>0?1:-1),y,SMOKE[2],a*.4);
    }
  }
  // Motes that catch the light when they pass near.
  const cy=WICK-F.tall*.42;
  for(const p of M.motes){
    const age=wrap(t-p.born);if(age>=p.life)continue;const s=age/30,x=p.x+p.vx*age+4*sin(s*1.3+p.p),y=p.y+p.vy*age,k=min(1,age/15,(p.life-age)/15)*clamp(1.25-hypot(x,y-cy)/54);
    if(k<.18||abs(x)>OX-4||OY+y<4)continue;put(f,x,y,FIRE[k>.62?9:k>.4?7:5],k>.3?1:.65);if(k>.6){put(f,x+1,y,FIRE[5],.8);put(f,x,y+1,FIRE[4],.7);}gleam(f,OX+x,OY+y,5,5,[255,190,90],.16*k,.5);
  }
  // Light: what falls on flame, wax and brass is that of the first drawing; the air between has its own.
  gleam(f,OX+F.lean*.3,OY+cy,58*F.glow,58*F.glow,[255,150,64],.3*F.glow,0,.22);
  gleam(f,OX+top.tipX*.4,OY+WICK-F.tall*.36,17,21,[255,160,60],.22*F.glow,0,.12);
  gleam(f,OX,OY+5,44,9,[255,150,70],.16*F.glow,.5,.7);
  air(f,F,top);
  return f;
}
