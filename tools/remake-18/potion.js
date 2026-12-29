// A second drawing of pickups/potion, twice as fine, from its own code: nothing is scaled up from the old frames.
// The round flask with neck, lip and cork, how it hangs and rocks, how high the brew stands, the ten bubbles, the seven
// wisps, the two glints in a loop, the light on the floor and every pink are the original's. The glass has a thickness
// now: an outer and an inner skin with a dark gap between them, thicker at the bottom, and it is clear, so the ground
// shows through where it is empty. The brew is a body with a surface seen a little from above. Seen through the round
// glass everything in it is drawn toward the rim and grows in the middle, and light from the upper left is gathered at
// the lower right. The brew is heavy: its surface is worked out as a weight on a spring that the rocking drags along,
// so it comes late, runs up the wall, swings on, and leaves a wet film behind that creeps down.
// 72 frames; every clock turns a whole number of times in them.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=112,H=144,OX=56,OY=128,T=72,TAU=Math.PI*2,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,exp,PI}=Math;
const R=14,HOVER=34,NECK=5,LIP=-24,CORK=-32,SEE=.3;
// The original's eight pinks with steps between them, dark to light.
const PINK=ramp('#1a0516 #3d0a33 #560f49 #701560 #901a78 #b0228f #d22fb0 #f53cd1 #fa61dc #ff86e6 #ffacee #ffd2f6 #ffffff'),INK=ramp('#120d1a')[0];
const GLASS=ramp('#2a2236 #40324f #6b4a78 #9a6fa6 #cfa6d6 #f6e4fb'),BARK=ramp('#2a160c #3c2110 #4e2c16 #643b1e #7a4a26 #915d30 #a8703a #bc8549 #d09a5a #e2b57c');
const wrap=n=>((n%T)+T)%T,pick=(set,v)=>set[clamp(floor(v),0,set.length-1)];
const pose=n=>{const a=n/T*TAU;return {y:-HOVER-2.8*sin(a),tilt:.13*sin(a+.4),a};};

// The outline of the glass as it is turned on its own axis: half its width at a height, outside and inside.
const outer=y=>{
  if(y>=-9.6)return sqrt(max(0,R*R-y*y));
  if(y>=-15.5){const u=(-9.6-y)/5.9,a=sqrt(R*R-9.6*9.6);return mix(a,NECK,1-(1-u)**2.3)+.25*(1-u)*u;}
  if(y>=LIP+3)return NECK;
  if(y>=LIP-1){const u=(LIP+3-y)/4;return NECK+2.4*sin(min(1,u*1.35)*PI*.62);}
  return 0;
};
const wall=y=>y>2?mix(1.7,3,smooth(4,R,y)):y>-9.6?1.7:1.5;

const plan=keep(seed=>{
  const roll=dice(seed,1811);
  // The surface: `lean` follows the flask, `hump` is the wave between the walls. Three turns are run first, so that the
  // loop closes.
  const lean=new Float32Array(T),hump=new Float32Array(T);let s=0,v=0,h=0,w=0;const N=4;
  for(let i=0;i<T*N*9;i++){
    const n=i/N,a=n/T*TAU,k=1/N,drive=.13*sin(a+.4)+.05*sin(a*2+.9),push=cos(a*2+.3)*.5+sin(a+.4)*.3;
    v+=(-.0125*(s-drive*1.15)-.028*v)*k;s+=v*k;w+=(-.062*(h-push)-.05*w)*k;h+=w*k;
    if(i>=T*N*8&&i%N===0){lean[n%T]=-s;hump[n%T]=h;}
  }
  const bubbles=Array.from({length:10},(_,i)=>({born:(i+roll.in(-.3,.3))/10*T,x:roll.in(-8,8),z:roll.in(-.5,.8),r:roll.in(1.2,3.3),vy:roll.in(.46,.82),p:roll()*TAU,f:roll.in(.17,.3)}));
  const wisps=Array.from({length:7},(_,i)=>({born:(i+roll.in(-.3,.3))/7*T,life:roll.in(36,54),f:roll.in(.1,.15),p:roll()*TAU,vy:roll.in(.73,1.05),x:roll.in(-2,2),side:roll()<.5?-1:1}));
  return {lean,hump,bubbles,wisps,u:roll()*200,v:roll()*200};
});
// Height of the brew at `x` and depth `z` (-1 the back of the flask, 1 the front), in cells below the flask's middle.
const level=(S,n,x,z=0)=>{const a=n/T*TAU,m=wrap(round(n)),q=x/R;return -1+S.lean[m]*x*1.02+S.hump[m]*1.5*(q*q*1.6-.45)*(1+.2*z)+.75*sin(x*.42+a*3+z)*(1-.3*abs(z))+.3*sin(x*.9-a*5+z*2);};

export function render(n,seed=5){
  n=wrap(floor(n));
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},S=plan(seed),{y:lift,tilt,a:ph}=pose(n),ct=cos(tilt),st=sin(tilt),CY=OY+lift,pulse=.5+.5*sin(ph*2);
  const put=(x,y,c,a=1)=>dot(f,OX+x,CY+y,c,a),turn=(x,y)=>[x*ct-y*st,x*st+y*ct];

  // 1. The floor: a shadow that draws together as the flask sinks, and the brew's light on it, with bright lines that
  // run when the brew runs.
  const near=clamp((lift+HOVER+2.8)/5.6),m0=wrap(n);
  for(let j=-4;j<=4;j++)for(let i=-19;i<=19;i++){const d=hypot((i+.5)/(17-2.4*near),(j+.5)/3.4);if(d<1)dot(f,OX+i,OY+1+j,PINK[0],(d<.6?.62:.36)*(.8+.2*near));}
  for(let j=-7;j<=8;j++)for(let i=-40;i<=40;i++){
    const x=OX+i,y=OY+1+j,d=hypot((i+.5)/40,(j+.5)/7.5);if(d>=1)continue;
    const X=i*.15+S.lean[m0]*7,Y=j*.62,web=abs(sin(X+1.3*sin(Y+ph)+.6*sin(X*1.7-ph*2))+sin(Y*1.2-ph+.8*sin(X*.8+ph))*.8),k=(1-d)**1.5*(.3+.05*pulse)+(web<.2&&d<.8?.3*(1-d):0);
    f.light[y*W+x]=min(255,255*k*.62)|min(255,120*k*.62)<<8|min(255,226*k*.62)<<16;
  }

  // 2. Wisps off the cork: one thin thread each, swaying wider as it climbs, breaking up at its end.
  const [kx,ky]=turn(0,CORK);
  for(const p of S.wisps){
    const age=wrap(n-p.born);if(age>=p.life)continue;
    const at=b=>[kx+p.x+sin(b*p.f+p.p)*(1.2+b*.17)*p.side,ky-1.5-b*p.vy],long=9+age*.12;
    for(let i=0;i<long;i+=.5){
      const b=age-i*.95;if(b<0)break;
      const [x,y]=at(b),k=(1-age/p.life)*min(1,age/5)*(1-i/long);if(k<.07||i>4&&grain(b*9+p.p*30,i*3)>.35+k*1.6)continue;
      put(x,y,PINK[i<1.5&&k>.4?11:k>.45?9:k>.25?8:7],min(1,.35+k*1.1));
    }
    const [x,y]=at(age);glow(f,OX+x,CY+y,8,[255,134,230],.2*(1-age/p.life)*min(1,age/5));
  }

  // 3. The flask. For every cell: is it cork, lip, wall or hollow, and what is seen through it.
  const film=Float32Array.from({length:W},(_,X)=>{let top=99;for(let k=2;k<20;k+=2)top=min(top,level(S,n-k,X+.5-OX,.6)+k*.3);return top;});
  const y0=max(1,floor(CY-38)),y1=min(H-2,ceil(CY+R+2)),kind=new Uint8Array(W*H);
  for(let Y=y0;Y<=y1;Y++)for(let X=OX-24;X<=OX+24;X++){
    const x=X+.5-OX,y=Y+.5-CY,u=x*ct+y*st,v=y*ct-x*st,i=Y*W+X;
    // The cork: pressed into the lip, wider above it, with pores and a paler cut top seen from above.
    if(v<LIP-.4&&v>=CORK-1.4){
      const half=4.35+.05*(LIP-v)-(v<CORK+.4?.5:0),q=u/half;
      if(abs(q)<1&&v>=CORK-1.3*sqrt(1-q*q)){
        const top=v<CORK+1.5*sqrt(1-q*q),g=grain(u*21+S.u,v*17+S.v),pore=grain(u*11+S.v,v*26+S.u);
        let c=top?7.7-1.3*q+(g-.5)*2:5.4-3.4*q-(abs(q)>.8?1.1:0)+(g-.5)*2.4-(v>LIP-2?1.4:0);
        if(pore>.86)c-=top?2.2:3;else if(pore<.1)c+=1.3;
        f.color[i]=pick(BARK,c);kind[i]=5;continue;
      }
    }
    const out=outer(v);if(!out||abs(u)>=out)continue;
    const thick=wall(v),bulb=v>-9.6,d=bulb?hypot(u,v):0,edge=bulb?R-d:out-abs(u),lit=bulb?(-u*.72-v*.69)/max(1,d):-u/out;
    // The lip: a rolled ring of solid glass.
    if(v<LIP+2.6){const k=u/out;f.color[i]=k<-.72?GLASS[3]:k<-.3?(v<LIP+1?GLASS[5]:GLASS[4]):v<LIP+.6?GLASS[3]:k>.7?GLASS[1]:GLASS[2];kind[i]=4;continue;}
    const h=bulb?sqrt(max(0,1-(d/R)**2)):sqrt(max(0,1-(u/out)**2));
    // Looking through the round front: near the rim the ray is bent outwards.
    const lens=bulb?.72+.28*(d/R)**2:1,sx=u*lens,front=level(S,n,x,.7)+SEE*2.2*sqrt(max(0,1-(x/(R-2))**2)),back=level(S,n,x,-.7)-SEE*8.5*sqrt(max(0,1-(x/(R-2))**2));
    if(edge<thick&&bulb||!bulb&&edge<thick){
      // The wall: outer skin, dark gap, inner skin. Under the brew's level the pink shines into it.
      const wet=y>level(S,n,x)-.5,skin=edge<.95,seam=edge>thick-.85;
      let c;
      if(skin)c=lit>.86?GLASS[5]:lit>.55?GLASS[4]:lit>.1?GLASS[3]:wet?PINK[lit<-.72?8:lit<-.3?6:5]:GLASS[2];
      else if(seam)c=wet?PINK[lit>.35?3:lit<-.6?9:5]:GLASS[lit>.4?3:lit<-.5?2:1];
      else c=wet?PINK[lit<-.6?6:lit>.3?1:3]:GLASS[0];
      over(f.color,i,c,wet||skin?1:.82);kind[i]=wet?3:1;continue;
    }
    if(bulb&&y>front){
      // The brew. Dark where it is thin at the upper left, deep pink in the middle, light gathered at the lower right;
      // slow streaks turn in it, drawn as the glass shows them.
      const sy=v*lens,far=hypot(u-5.2,v-7)/9,swirl=grain(sx*5.5+16*cos(ph)+S.u+3*sin(sy*.5+ph),sy*8+16*sin(ph)+S.v),heart=1-hypot(u*.9,v-3.2)/R;
      let c=3.6+4.6*heart+2.9*max(0,1-far)**1.4*(.85+.3*pulse)+(swirl-.5)*2.5-max(0,lit-.35)*2.2+.45*pulse;
      if(y<front+1)c=x<-2&&x>-9?11.2:9.4;else if(y<front+2.1)c=max(3,c-1.6);
      f.color[i]=pick(PINK,min(c,10.4+(y<front+1?1:0)));kind[i]=3;continue;
    }
    if(bulb&&y>back){
      // Its surface, a flat lake seen from above: lighter toward the back rim, with the ripples on it.
      const k=(y-back)/max(1,front-back),wave=sin(x*.5+ph*3+k*2.4)+.5*sin(x*.8-ph*2-k*2);
      f.color[i]=pick(PINK,k<.2?9.2:7.1+(wave>.85?1.5:wave<-.85?-1.3:0)+1.1*(1-k));kind[i]=3;continue;
    }
    // Empty glass: clear, a little violet. Where the brew has just been a pink film still runs down.
    const wetTop=film[X];
    if(bulb&&y>wetTop&&y<back+1){const run=grain(x*13+S.u,y*2.4+S.v);over(f.color,i,y<wetTop+1?PINK[7]:PINK[run>.55?5:4],y<wetTop+1?.72:run>.55?.6:.46);kind[i]=2;continue;}
    over(f.color,i,GLASS[h>.75?0:1],h>.75?.5:.62);kind[i]=2;
  }

  // Tilting leaves single cells sticking out of the cork and the lip: take those off.
  const stray=[];
  for(let i=W;i<W*(H-1);i++)if(kind[i]>3&&(kind[i-1]>0)+(kind[i+1]>0)+(kind[i-W]>0)+(kind[i+W]>0)<2)stray.push(i);
  for(const i of stray)f.color[i]=kind[i]=0;

  // 4. Bubbles in the brew. They grow a little as they rise and are drawn as the glass shows them; at the surface they
  // stand for a moment as a dome, then burst into a ring and two drops.
  for(const b of S.bubbles){
    const age=wrap(n-b.born),wob=sin(age*b.f+b.p)*1.3,deep=11.4-b.vy*age,x3=b.x*(1-.012*age)+wob+S.lean[m0]*6;
    const surf=level(S,n,x3,b.z)+(b.z>0?SEE*2.2*b.z:SEE*8.5*b.z)*sqrt(max(0,1-(x3/(R-2))**2)),d=hypot(x3,deep);
    if(deep>surf+1.2){
      if(d>R-3.4)continue;
      const lens=1/(.74+.26*(d/R)**2),x=x3*min(1.22,lens*.92),y=deep,r=b.r*(.6+.4*min(1,age/12))*(1.12-.35*(d/R)**2);
      if(r<1.05){put(x,y,PINK[10]);if(r>.8)put(x+1,y+1,PINK[4]);continue;}
      const m=ceil(r+.5);
      for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){
        const X=floor(OX+x)+i,Y=floor(CY+y)+j,px=X+.5-OX-x,py=Y+.5-CY-y,q=hypot(px,py)/r;if(q>1.08||kind[Y*W+X]!==3)continue;
        // Air in a dark brew: dim where the light comes from, bright on the far side.
        const side=(px+py)/r;if(q>1-.8/r)dot(f,X,Y,PINK[side<-.7?4:side<.35?8:10]);else dot(f,X,Y,PINK[side<0?6:8],.55);
      }
      put(x-r*.35,y-r*.35,PINK[12]);
    }else{
      const since=(surf+1.2-deep)/b.vy;if(since>11||abs(x3)>R-3.5)continue;
      const y=surf-.6,r=b.r;
      if(since<4){for(let w=PI;w<=TAU+.01;w+=.25)put(x3+cos(w)*(r+.4),y+sin(w)*(r+.2),PINK[w<PI*1.55?11:9]);put(x3-r*.4,y-r*.5,PINK[12]);}
      else{
        const k=(since-4)/7,wide=r+1+k*3.4;
        for(let w=0;w<TAU;w+=.42)if(grain(w*30+b.p*20,9)>k*.8)put(x3+cos(w)*wide,y+sin(w)*wide*.34,PINK[k<.4?11:9],1-.5*k);
        for(const s of [-1,1]){const q=since-4,Y=y-(1.5+.25*s)*q+.16*q*q;if(Y>-9||abs(x3)<6)put(x3+s*q*.5,Y,PINK[s<0?11:9]);}
      }
    }
  }

  // 5. What the glass itself shows: a bent window of light at the upper left, its faint echo at the lower right, a thin
  // line down the neck. Where the window crosses the level of the brew it breaks and shifts.
  for(let w=3.36;w<4.42;w+=.045){
    const rr=R-4,wet=sin(w)*rr>level(S,n,cos(w)*rr,.7),x=cos(w+tilt)*(rr-(wet?1.4:0)),y=sin(w+tilt)*(rr-(wet?1.4:0)),c=w>3.62&&w<4.12;
    put(x,y,c?PINK[12]:GLASS[4],c?1:.85);if(c&&w>3.72&&w<4.02)put(x+.9,y+.9,GLASS[5],.8);
  }
  for(let w=.32;w<1.12;w+=.06)put(cos(w+tilt)*(R-4.4),sin(w+tilt)*(R-4.4),PINK[w>.5&&w<.9?10:8],.7);
  for(let v=LIP+4;v<-13;v+=.8){const [x,y]=turn(-2.6,v);put(x,y,GLASS[v<-16&&v>LIP+5?5:4],.85);const [x2,y2]=turn(2.7,v);put(x2,y2,GLASS[2],.6);}
  {const [x,y]=turn(5,-6.5);put(x,y,GLASS[5]);}
  // A dark line round it all, weaker where the light falls on it.
  for(let Y=y0-1;Y<=y1+1;Y++)for(let X=OX-25;X<=OX+25;X++){
    const i=Y*W+X;if(kind[i])continue;
    if(kind[i-1]||kind[i+1]||kind[i-W]||kind[i+W]){const x=X-OX,y=Y-CY;over(f.color,i,INK,-x*.7-y*.7>9&&y>-14?.62:.95);}
  }

  // 6. Light: the brew's own, wide and soft; twice in a loop a glint on the shoulder. What has colour takes little of it.
  glow(f,OX,CY+3,52,[245,60,209],.2+.03*pulse);glow(f,OX,CY+4,24,[255,134,230],.17+.05*pulse);
  const g=((n/T+.2)%.5)/.5;
  if(g<.17){const s=sin(g/.17*PI),[x,y]=turn(-8,-8);for(let i=1;i<=5.4*s;i++){const c=PINK[i<3?12:i<4.5?11:9];put(x+i,y,c);put(x-i,y,c);put(x,y+i,c);put(x,y-i,c);}put(x,y,PINK[12]);glow(f,OX+x,CY+y,11,[255,210,246],.3*s);}
  for(let i=0;i<W*H;i++){const v=f.light[i];if(!v)continue;const x=i%W,y=i/W|0,k=min(1,min(x,y,W-1-x,H-1-y)/10)*(kind[i]===3?.2:kind[i]?.34:1);if(k<1)f.light[i]=(v&255)*k|(v>>>8&255)*k<<8|(v>>>16&255)*k<<16;}
  return f;
}
