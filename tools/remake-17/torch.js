// A second drawing of fire/torch, twice as fine, from its own code: nothing is scaled up from the old frames.
// The iron plate with its rivets, the ring, the tapered stick, the soaked wrap, the slim flame, the brown smoke, the
// embers and the warm light are the original's, and so is every place and size. The iron is beaten and worn bright at
// its edges, the stick is split wood, the wrap is strips of cloth laid over each other, tied with cord and burnt black
// toward the top. This is one flame on a wick, not a fire in a bowl or on logs: it is fed by the cloth, so it clings to
// the sides of the wrap, closes above it into one swaying body and only then parts into two points that rise by turns
// and let go of pieces. Burning pitch drips from the cloth. One pulse drives the height of the flame, the glow in the
// folds, the light on iron and wood and the light in the air.
// 60 frames; every clock turns a whole number of times in them.
import {clamp,dice,glow,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=144,H=240,OX=72,OY=188,T=60,TAU=Math.PI*2,{sin,floor,ceil,min,max,abs,sqrt,hypot,exp,asin,PI}=Math;
const TOP=-35,FOOT=-18,STEP=256/T;
const F=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffc23d #ffe26b #fff3a6 #ffffff'),FIRE=[255,140,56],GOLD=[255,196,96];
const IRON=ramp('#0d0b12 #1e1b26 #2a2633 #363242 #48434f #5b5566 #726c7e #8a8396'),IRONLIT=ramp('#1e1b26 #37292d #563c38 #7d5647 #a87752 #d09a66 #efc48c #ffe6bd');
const WOOD=ramp('#0e080a #24130f #301a13 #3b2216 #4a2b1b #5a3520 #72472a #8a5a34'),WOODLIT=ramp('#24130f #4a2815 #6d3f1e #935c2c #b9803f #d9a055 #f0c67c #ffe5ad');
const CLOTH=ramp('#160d0c #2a1a14 #3f2a1f #573c2b #70503a #8b694b #a78660 #c0a47c'),CLOTHLIT=ramp('#2a1610 #55301a #82502a #ad763c #d09c54 #ecc278 #fbe0a0 #fff3cc');
const CHAR=ramp('#0a070a #130d10 #1e1619 #2c2123 #40302f #5c4844'),SMOKE=ramp('#382f3a #4c4049 #655350 #83685c');
const pick=(set,v)=>set[clamp(floor(v*set.length),0,set.length-1)],wrap=n=>((n%T)+T)%T;

// Iron, wood and cloth do not move. They are cast once for a seed: where a cell faces, what it is made of, how bright
// it is without the fire and how much of the fire it sees.
const PLATE=1,STICK=2,RING=3,RAG=4,CORD=5;
const plan=keep(seed=>{
  const roll=dice(seed,1711),a=()=>roll()*TAU,cells=new Map(),u0=roll()*200,v0=roll()*200;
  const lay=(x,y,z,nx,ny,nz,made,tone,more)=>{const l=hypot(nx,ny,nz);cells.set((OY+y)*W+OX+x,{x,y,z,nx:nx/l,ny:ny/l,nz:nz/l,made,tone,...more});};
  // The plate: corners cut off, a raised rim, shallow dents of the hammer, a round rivet by each corner.
  for(let y=-12;y<=23;y++)for(let x=-12;x<=11;x++){
    const X=x+.5,Y=y+.5-6,ex=11.6-abs(X),ey=17.6-abs(Y),cut=(ex+ey)-1.7,e=min(ex,ey,cut*.72);if(e<0)continue;
    let nx=0,ny=0,nz=1,tone=-.04;
    if(e<1){tone=-.5;}
    else if(e<2.6){const k=.8;if(cut*.72<=min(ex,ey)){nx=Math.sign(X)*k*.7;ny=Math.sign(Y)*k*.7;}else if(ex<ey)nx=Math.sign(X)*k;else ny=Math.sign(Y)*k;tone=(grain(x*9+u0,y*9+v0)>.8?.14:0)-(ey<ex&&Y<0?.1:0);}
    else{const h=(i,j)=>grain((x+i)*8.5+u0,(y+j)*8.5+v0);nx=(h(1,0)-h(-1,0))*.3;ny=(h(0,1)-h(0,-1))*.3;tone=-.1+(grain(x*4.2+u0,y*4.2+v0)<.3?-.09:0)+(grain(x*14+u0,y*3+v0)>.9?.1:0);if(e<3.7)tone=-.26;}
    for(const [rx,ry] of [[-6.5,-5.5],[6.5,-5.5],[-6.5,17.5],[6.5,17.5]]){const dx=X-rx,dy=y+.5-ry,d=hypot(dx,dy);if(d<1.7){nx=dx*.5;ny=dy*.5;nz=.7;tone=.2;}else if(d<2.9&&dy+dx>-.4)tone-=.26;}
    // The stick and the ring keep the light off what lies to their right and below.
    if(X>3&&X<7.6&&y>-9)tone-=.2;if(y>4&&y<8&&abs(X)<8)tone-=.16;
    lay(x,y,-9,nx,ny,nz,PLATE,tone,{rust:grain(x*5+v0,y*2.2+u0)>.8&&y>0});
  }
  // The stick: a rod that thins downwards, long fibres, one split, a knot.
  const knot=roll.in(8,14);
  for(let y=-26;y<=29;y++){
    const half=2.7+clamp((28-y)/52)*1.8-(y>27?.9*(y-27):0);
    for(let x=-7;x<=6;x++){
      const X=x+.5+.35*sin(y*.13+u0),q=X/half;if(abs(q)>=1)continue;
      const turn=asin(q)*half,fibre=grain(turn*13+u0,y*1.4+v0+3*sin(turn)),split=abs(turn+1.1+.5*sin(y*.3))<.5&&y>6&&y<24,k=hypot((turn-.6)/1.6,(y-knot)/2.4);
      lay(x,y,sqrt(1-q*q)*half,q+(fibre-.5)*.5,0,sqrt(1-q*q)+.1,STICK,(abs(q)>.8?-.2:0)+(fibre<.24?-.2:fibre>.78?.09:0)+(split?-.3:0)+(k<.5?-.24:k<1?.1:0)+(y>3&&y<8?-.2:0)+(y<-15?-.18:0));
    }
  }
  // The ring that holds it: a band bent round the stick, its two feet on the plate.
  for(let y=-5;y<=4;y++)for(let x=-8;x<=7;x++){
    const X=x+.5,q=X/7.6,bow=1.1*(1-q*q),Y=y+.5-bow;if(abs(q)>1||Y<-4.4||Y>3.2)continue;
    const edge=Y<-3.4?1:Y>2.2?-1:0;lay(x,y,7+3*sqrt(1-q*q),q*.9,edge?-edge*.8:.08*(grain(x*9,y*9+v0)-.5),sqrt(1-q*q)*.8+.25,RING,edge<0?-.24:edge?.12:abs(q)>.88?-.18:0);
  }
  // The wrap: strips of cloth wound upwards round the head, each lying on the one below; near the foot two turns of cord.
  const lean=roll()<.5?-1:1;
  for(let y=TOP;y<=FOOT;y++){
    const v=(y-TOP)/(FOOT-TOP),half=(9.5-4.1*v**1.25)*(1+.05*sin(y*1.5));
    for(let x=-11;x<=10;x++){
      const X=x+.5,q=X/half;if(abs(q)>=1)continue;
      const round_=asin(q)*half,rag=grain(x*7+u0,y*3+v0);if(y<TOP+2&&rag<.36+.2*(TOP+1-y))continue;
      const nz=sqrt(1-q*q);
      if(v>.8){const c=(y*.5+round_*.09*lean+20)%1;lay(x,y,nz*half,q,(c-.5)*1.2,nz,CORD,c<.3?-.3:.1,{v});continue;}
      const s=(y-round_*.42*lean+60)/4.9,b=s-floor(s),fold=grain(round_*3.4+floor(s)*37,y*2+u0);
      lay(x,y,nz*half,q+(fold-.5)*.7,(b-.42)*1.5,nz*.9,RAG,(b<.16?-.42:b>.86?-.16:.05)+(fold<.2?-.2:0)+((x+y)&1?.035:-.035),{v,seam:b<.18||fold<.06,burnt:clamp(1.16-v*1.75+(grain(x*5+v0,y*4+u0)-.5)*.75),b,p:grain(round_*4+u0,y*6+v0)});
    }
  }
  const lit=[...cells.entries()].map(([i,c])=>{
    let take=0;for(const [lx,ly,lz,p] of [[0,-56,9,1.15],[0,-40,15,.5]]){const dx=lx-c.x,dy=ly-c.y,dz=lz-c.z,d=hypot(dx,dy,dz)||1;take+=p*max(0,(c.nx*dx+c.ny*dy+c.nz*dz)/d*.8+.2)*max(0,1-d/104)**1.25;}
    return {...c,i,take,sky:.33+.33*max(0,c.nx*-.55+c.ny*-.6+c.nz*.45)+c.tone};
  });
  // Outlines: a dark cell outside every edge that has nothing behind it.
  const rim=[];for(const i of cells.keys())for(const j of [i-1,i+1,i-W,i+W])if(!cells.has(j)&&(floor(j/W)-OY>FOOT-2))rim.push(j);
  // What burns: [x, foot, height, half its width]; the middle one parts into two.
  const tongue=([x,y,tall,wide],k)=>({x,y,tall,wide,p:a(),q:a(),r:a(),k:3+(k%2),m:5+(k%3),b:3+(k*2)%5});
  const body=[[0,-34,49,8.2],[-6.2,-33,27,4.1],[6.3,-33,30,4]].map(tongue),side=[[-8.6,-27,17,2.2],[8.6,-28,19,2.1]].map(tongue),front=[[-4,-31,9,1.5],[3.4,-32.5,10,1.6]].map(tongue);
  const torn=Array.from({length:5},(_,i)=>({at:(i+roll.in(-.25,.25))/5*T,side:i%2?1:-1,life:roll.in(11,17),vy:roll.in(1.5,2.1),r:roll.in(2.2,3.7),p:a(),u:roll()*200}));
  const puffs=Array.from({length:7},(_,i)=>({at:(i+roll.in(-.3,.3))/7*T,life:roll.in(40,58),vy:roll.in(1.05,1.4),x:roll.in(-3,3),r:roll.in(3.2,4.4),grow:roll.in(4.5,7),p:a(),u:roll()*200,v:roll()*200}));
  const light=Array.from({length:12},()=>({at:roll()*T,life:roll.in(12,25),x:roll.in(-6,6),y:-roll.in(44,70),vx:roll.in(-.9,.9),vy:roll.in(2.6,4.2),p:a()}));
  const ember=Array.from({length:8},(_,i)=>({at:(i+roll.in(-.3,.3))/8*T,life:roll.in(42,72),x:roll.in(-6,6),y:-roll.in(40,62),vx:roll.in(-.35,.55),vy:roll.in(1.25,1.9),p:a(),m:roll.in(3,8),big:i%3===0}));
  const heavy=Array.from({length:4},(_,i)=>{const s=i%2?1:-1;return {at:(i+roll.in(-.3,.3))/4*T,x:s*roll.in(5,8),y:-roll.in(34,42),vx:s*roll.in(.45,1.15),vy:roll.in(1,2.2),life:roll.in(24,32)};});
  const drip=[{at:roll()*T,x:-6.5*lean,y:-23},{at:0,x:5.4*lean,y:-21}];drip[1].at=drip[0].at+T*roll.in(.4,.6);
  return {lit,rim,body,side,front,torn,puffs,light,ember,heavy,drip,lean,p:a(),q:a(),u:roll()*256,v:roll()*256};
});

const DEEP=new Float32Array(W*H),HEART=new Float32Array(W*H);
export function render(n,seed=4){
  n=wrap(floor(n));
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},S=plan(seed),ph=n/T*TAU,ink=f.color,up=n*STEP;
  // The pulse of the fire, from -1 to 1, and the air that leans it.
  const beat=(.5*sin(ph*3+S.p)+.32*sin(ph*5+S.q)+.18*sin(ph*8+S.p*2)),level=.84+.16*beat,wind=1.7*sin(ph+S.p)+1.1*sin(ph*2+S.q)+.6;
  const lives=(p,draw)=>{for(let age=wrap(n-p.at);age<p.life;age+=T)draw(age,age/p.life);};
  // Where the flame stands at height `h` above the wrap: bends run up through it.
  const spine=(h,p=0)=>{const q=max(0,h)/45;return q*(3.1*sin(h*.105-ph*3+S.p+p)+1.9*sin(h*.19-ph*5+S.q+p))+wind*(1.1*q+1.3*q*q);};

  // 1. Smoke: a few thin shreds off the tips. They stretch, lean and wear through; the fire still warms the lowest.
  for(const p of S.puffs)lives(p,(age,k)=>{
    const h=44+p.vy*age,r=p.r+p.grow*k,tall=r*(1.7+.5*sin(p.p)),x=OX+spine(44)*.9+p.x+wind*.05*age+age*.15,y=OY+TOP-h,show=smooth(0,.14,k);if(y<6)return;
    for(let j=-ceil(tall*1.2);j<=ceil(tall*1.2);j++){
      const Y=floor(y)+j,py=(Y+.5-y)/tall,bend=(1.6+3.4*k)*sin(Y*.115+ph*2+p.p*.3)+(1+2*k)*sin(Y*.23+ph*4+p.p),w=r*(.95-.25*py);if(Y<4)continue;
      for(let X=floor(x+bend-w*1.3);X<=x+bend+w*1.3;X++){
        if(X<4||X>W-5)continue;
        const px=(X+.5-x-bend)/w,g=grain(px*15+p.u,(Y+h*1.5)*2+p.v),e=grain(px*34+p.v,(Y+h*1.5)*4.6+p.u),m=.92-px*px*.75-py*py*.8+(g-.5)*2+(e-.5)*.7-.42-.95*k;
        if(m<=0)continue;
        dot(f,X,Y,SMOKE[clamp(floor(.8+(g-.5)*2+py*.8+(1-k)*1.5),0,3)],(m>.5?.42:.25)*show*(1-.5*k));
      }
    }
  });

  // 2. Iron, wood and cloth under one light that goes with the pulse.
  for(const i of S.rim)ink[i]=IRON[0];
  const cx=spine(20)*.05;
  for(const c of S.lit){
    const hot=c.take*level*(1+c.nx*cx),v=c.sky,i=c.i;
    if(c.made===PLATE||c.made===RING)ink[i]=c.tone<=-.45?IRON[0]:hot>(c.made===PLATE?.34:.26)?pick(IRONLIT,v*.55+hot*.56-.05):pick(IRON,v*.92+hot*.45-(c.rust?.1:0));
    else if(c.made===STICK)ink[i]=hot>.2?pick(WOODLIT,v*.72+hot*.78-.06):pick(WOOD,v*1.1+hot*.7);
    else if(c.made===CORD)ink[i]=hot>.24?pick(CLOTHLIT,v*.6+hot*.8-.12):pick(CLOTH,v+hot*.5);
    else{
      const breath=.5+.5*sin(ph*(2+floor(c.p*3))+c.p*40),ember=c.burnt*(.62+.3*beat*.6+.35*breath);
      if(c.burnt>.42){
        // Burnt through: black folds, and the fire sits in the gaps between the strips.
        if(c.seam&&ember>.4)ink[i]=F[ember>.98?6:ember>.82?5:ember>.66?4:ember>.52?3:2];
        else if(c.p>.72&&ember>.7)ink[i]=F[ember>.95?4:3];
        else if(c.p>.6&&ember>.62)ink[i]=F[1];
        else ink[i]=pick(CHAR,v*.55+hot*.62);
      }else ink[i]=c.burnt>.26?pick(CLOTH,v*.62+hot*.5-.06):hot>.22?pick(CLOTHLIT,v*.62+hot*.82-.12):pick(CLOTH,v+hot*.6);
    }
  }
  // The loose end of a strip, stirred by the air the flame draws in.
  for(let k=0;k<9;k++){
    const s=S.lean,x=OX+s*(5.2+k*.38+(k/9)**1.5*(1.5*sin(ph*2-k*.34)+.8*sin(ph*5-k*.6))),y=OY-21+k*.95;
    dot(f,x,y,pick(CLOTHLIT,.62-k*.045+.08*beat));dot(f,x+s,y,k===8?CLOTH[1]:pick(CLOTH,.6-k*.04));if(k<8)dot(f,x+2*s,y,CLOTH[0],.85);
  }

  // 3. The flame. How deep a cell lies in it decides its colour; tongues that come near each other grow together.
  const burn=(list,cool,thin)=>{
    DEEP.fill(-99);HEART.fill(-99);let y0=H,y1=0;
    const sink=(y,c,half,to=DEEP)=>{for(let x=max(3,floor(c-half-4));x<=min(W-4,c+half+4);x++){const i=y*W+x,a=half-abs(x+.5-c),b=to[i],h=max(0,3-abs(a-b))/3;to[i]=max(a,b)+h*h*.7;}};
    for(const t of list){
      const main=t.wide>6,tall=t.tall*(1+.17*beat+.1*sin(ph*t.b+t.p)+.07*sin(ph*(t.b+4)+t.q)),foot=OY+t.y;
      for(let r=0;r<=tall;r++){
        const u=r/tall,y=floor(foot-r);if(y<4)break;y0=min(y0,y);y1=max(y1,y);
        // Slim where it leaves the cloth, full a little above it, then drawn out; necks climb through it.
        const neck=.06+.42*u*u,full=t.wide*(main?.72+.42*smooth(0,.2,u):.16+.96*smooth(0,.3,u))*(1-u)**.72,half=full*(1+neck*sin(r*.24-ph*t.m+t.q)),above=max(0,r+TOP-t.y),c=OX+t.x*(1-(main?0:.55)*smooth(.05,.75,u))+spine(above,main?0:t.p*.12)*(thin?.5:1)+(main?0:sin(r*.2-ph*t.k-ph+t.r)*1.6*u);
        if(main&&u>.38){
          // Two points: while one stretches the other sinks back.
          const w=u-.38,s=w*tall*(.36+.08*sin(ph*2+t.r)),turn=sin(ph*3+t.q)*.3;
          for(const side of [-1,1]){const reach=.9+side*turn*.42,v=u/reach;if(v<1)sink(y,c+side*s+side*1.6*sin(r*.17-ph*4+side),half*(1-.42*smooth(0,.16,w))*(1-v**6)-.2);}
        }else sink(y,c,half);
        if(main){const v=u/(.58+.12*beat);if(v<1)sink(y,c-.5*sin(r*.2-ph*4),t.wide*.66*smooth(-.1,.28,v)*(1-v)**.9*(1+.24*sin(r*.23-ph*5+t.r)),HEART);}
      }
    }
    for(let y=y0;y<=y1;y++)for(let x=3;x<W-3;x++){
      const i=y*W+x;if(DEEP[i]<-4)continue;
      const h=OY+TOP-y,q=max(0,h)/45,X=x-OX-spine(h),g=grain(X*5.2+S.u,h*1.7-up*2),k=grain(X*10+S.v,h*3.6-up*4),tear=smooth(.45,1.25,q);
      const d=DEEP[i]+(g-.5)*(1.9+4.2*q)+(k-.5)*1.5-tear*2.6*grain(X*7+S.v,h*1.9-up*2);if(d<=0)continue;
      const heat=d*(1.16-.3*q)+(g-.5)*2+(k-.45)*1.3-1.2*q-cool,e=HEART[i]+(g-.5)*3+(k-.5)*1.2;
      let s=heat<-.5?1:heat<.6?2:heat<1.7?3:heat<3.2?4:heat<5?5:6;
      if(e<=-.4)s=min(s,thin?6:5);else s=e>1.7?(e>3.7&&g>.45?8:7):6;
      // Next to the cloth the flame is thin and the black folds show through.
      over(ink,i,F[s],thin?(s>3?.92:.7):h+(g-.5)*9<.5?.72:h+(k-.5)*9<4?.87:.97);
    }
  };
  burn(S.body,0);burn(S.side,.7,true);burn(S.front,.9,true);
  // Pieces that the two points let go: they shrink from their edges and burn out red.
  for(const p of S.torn)lives(p,(age,k)=>{
    const h=41+p.vy*age,x=OX+spine(h)*.95+p.side*(3.4+age*.1),y=OY+TOP-h,r=p.r*(1-k)**.7,long=1.7+.5*sin(age*.6+p.p);
    for(let j=-ceil(r*long);j<=ceil(r*long);j++)for(let i=-ceil(r);i<=ceil(r);i++){
      const X=floor(x)+i,Y=floor(y)+j,py=(Y+.5-y)/(r*long),px=(X+.5-x-py*py*1.5*p.side)/(r*(py<0?1+py*.55:1)),m=1-px*px-py*py-(grain(X*6+p.u,Y*4+up*2)-.3)*.9*(.4+k);
      if(m>0)dot(f,X,Y,F[clamp(floor((m>.55?5:m>.25?4:3)-k*2.2+(py>.1?.6:0)),1,5)],.95);
    }
  });

  // 4. What flies, by weight. The lightest shoot up and are gone; embers climb slowly, swing and cool; heavy bits of
  // cloth are thrown aside and fall; pitch gathers at the wrap, lets go and drops straight.
  for(const p of S.light)lives(p,(age,k)=>{
    const go=(1-exp(-.05*age))/.05,x=OX+p.x+spine(TOP-p.y)*.6+p.vx*go+wind*.05*age,y=OY+p.y-p.vy*go;if(y<6||x<5||x>W-6)return;
    const c=k<.3?7:k<.55?5:k<.8?4:3;dot(f,x,y,F[c]);if(k<.7)dot(f,x-p.vx*.3,y+1,F[c-2]);if(k<.35)dot(f,x-p.vx*.6,y+2,F[2],.8);
    glow(f,x,y,5,GOLD,.2*(1-k));
  });
  for(const p of S.ember)lives(p,(age,k)=>{
    const x=OX+p.x+p.vx*age+wind*.035*age+p.m*(sin(age*.09+p.p)-sin(p.p))*min(1,age*.03),y=OY+p.y-p.vy*age*(1-.22*k);if(y<6||x<6||x>W-7||k>.4&&sin(age*.9+p.p)<-.62)return;
    const c=k<.15?7:k<.32?6:k<.55?4:k<.8?3:2;dot(f,x,y,F[c]);dot(f,x,y+1,F[max(1,c-2)],.9);
    if(p.big){dot(f,x+1,y,F[max(1,c-1)]);dot(f,x+1,y+1,F[max(1,c-3)],.9);}
    glow(f,x,y,p.big?9:6,FIRE,.26*(1-k));
  });
  for(const p of S.heavy)lives(p,(age,k)=>{
    const x=OX+p.x+p.vx*age*(1-.2*k)+1.3*sin(age*.5+p.x),y=OY+p.y-p.vy*age+.085*age*age;if(x<6||x>W-7||y>H-10)return;
    const flat=sin(age*.55+p.y)>0,c=k<.25?5:k<.5?4:k<.75?3:1;
    dot(f,x,y,F[c]);dot(f,flat?x+1:x,flat?y:y+1,k<.6?F[max(1,c-2)]:CHAR[2]);dot(f,flat?x-1:x,flat?y:y-1,CHAR[k<.5?3:1],.9);
    if(k<.7)glow(f,x,y,7,FIRE,.2*(1-k));
  });
  for(const p of S.drip){
    const age=wrap(n-p.at),hang=9,s=Math.sign(p.x);if(age>33)continue;
    if(age<hang){const k=age/hang;for(let j=0;j<=k*3;j++)dot(f,OX+p.x,OY+p.y+j,F[j>k*3-1?6:3]);if(k>.5)dot(f,OX+p.x-s,OY+p.y+k*3,F[4]);glow(f,OX+p.x,OY+p.y+2,8,FIRE,.2*k);continue;}
    const t=age-hang,y=OY+p.y+3+.115*t*t,k=t/24,x=OX+p.x+s*.05*t;if(y>H-14)continue;
    // A round drop below, a thin tail that burns out above it.
    const tail=min(7,1+t*.45);for(let j=ceil(tail);j>1;j--)dot(f,x,y-j,F[clamp(floor(5-k*2-j*.5),1,5)],j>4?.75:1);
    for(let j=0;j<2;j++)for(let i=0;i<2;i++)dot(f,x+i,y-j,F[clamp(floor((i+j?5.4:6.6)-k*2.4),1,7)]);
    glow(f,x,y,10,FIRE,.28*(1-k));
  }

  // 5. Light in the air, spent before the border. Flame, iron and wood have their own colours and take little of it.
  const gx=OX+spine(18),gy=OY+TOP-17-2*beat;
  glow(f,gx,gy,68,FIRE,.34*level,1.36);glow(f,gx,gy,36,GOLD,.12*level*level,1.3);
  for(let i=0;i<W*H;i++){const v=f.light[i];if(!v)continue;const x=i%W,y=i/W|0,b=min(x,y,W-1-x,H-1-y),a=ink[i]>>>24,k=min(1,b/14)*(a>200?.34:1);if(k<1)f.light[i]=(v&255)*k|(v>>>8&255)*k<<8|(v>>>16&255)*k<<16;}
  return f;
}
