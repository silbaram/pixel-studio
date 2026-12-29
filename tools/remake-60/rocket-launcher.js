// A second drawing of moves/rocket-launcher, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the kick, the blast out of both ends of the tube, a steel rocket with a red nose that crawls out
// and gathers speed, a thick trail, then a flash, rings, a fireball that cools into a tall violet column, rocks, brands
// that go on burning where they fall and a glowing scorch; a hundred and ninety-seven frames, once.
// New: weight. The rocket sags as it leaves the tube and is caught by its own jet; the trail is thickest where it was
// slowest, lit from inside while the flame is near, and it sinks and rolls afterwards. The blast goes on in the direction
// of the flight: bent plates of the hull fly farthest, stone drops short, the column leans, and the target smokes on.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
// Outside the hundred and ninety-seven frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=960,H=488,LAST=197,OX=356,OY=396,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const FIRE=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffc23d #ffe26b #fff3a6 #ffffff');
const METAL=ramp('#0f0d16 #25243a #3e4058 #61667f #8e97b0 #c4cce0 #f2f6ff');
const PAINT=ramp('#3a0d14 #7c1a22 #bd2f2c #ec5a45 #ff9b7e');
const SMOKE=ramp('#26222e #3d3846 #5a5463 #7e7887 #a7a1ad #d0cad2');
const STONE=ramp('#1f1a2c #2f2843 #4a3f69 #6f6296 #8f84ae');
const LAMP=[255,122,4];
// frames: it is fired, it strikes; the mouth and the rear of the tube as it is thrown back, and the middle of the blast
const FIRED=18,HIT=34.8,MX=OX+42,MY=OY-50,RX=OX-34,RY=OY-42,BX=OX+392,BY=OY-34;
const way=a=>OX+88+300*(clamp(a,0,17)/16.8)**1.5,sag=a=>OY-42+7*sin(PI*clamp(a/9))*(1-a/22);
// a crack: a broken line that wanders along `a`, with forks; the way along it is counted from where it starts
const split=(q,a,long,fork=.5)=>{
  const L=[],go=(x,y,a,d,end,w)=>{let b=a;while(d<end){const s=min(q.in(6,15),end-d+1);b+=(a-b)*.5+q.in(-.7,.7);const X=x+cos(b)*s,Y=y+sin(b)*s;L.push([x,y,X,Y,d,d+s,w]);if(w>.6&&d>8&&q()<fork)go(X,Y,b+(q()<.5?-1:1)*q.in(.5,1.1),d+s,d+s+q.in(.15,.4)*long,.5);x=X;y=Y;d+=s;}};
  go(0,0,a,0,long,1);return {L,long};
};

const plan=keep(seed=>{
  const q=dice(seed,603),puff=o=>({u:q()*256,v2:q()*256,...o});
  return {
    trail:Array.from({length:44},(_,i)=>{const b=(i+q.in(0,.9))/44*16.2;return puff({b,vx:-q.in(1.2,4.6)*(1-b/26),up:q.in(.05,.42),sway:q.in(-1,1),r:q.in(13,24)*(1.12-b/46),life:q.in(36,74),off:q.in(-3,3)});}),
    rear:Array.from({length:30},(_,i)=>{const s=i/30;return puff({vx:-q.in(5,31),vy:q.in(-1,1)*(3+s),r:q.in(12,25),life:q.in(24,48),at:q.in(0,3.4),up:q.in(0,.4)});}),
    floor:Array.from({length:14},()=>puff({vx:-q.in(3,15),r:q.in(11,19),life:q.in(20,38),at:q.in(.4,2.6),up:q.in(.05,.4)})),
    mouth:Array.from({length:8},()=>puff({vx:q.in(1,8),vy:q.in(-2.2,1.4),r:q.in(10,17),life:q.in(20,40),at:q.in(0,2),up:q.in(.1,.5)})),
    spit:Array.from({length:34},(_,i)=>{const b=i%3>0,a=(b?PI:0)+q.in(-.34,.34),v=q.in(12,36);return {b,vx:cos(a)*v,vy:-sin(a)*v+1,life:q.in(5,15),at:q.in(0,1.4)};}),
    fire:Array.from({length:44},(_,i)=>{const a=q()*TAU,v=q.in(2,15)*(i<30?1:1.5);return puff({vx:cos(a)*v+2.4,vy:sin(a)*v*.78-2.2,r:i<30?q.in(17,31):q.in(9,17),life:q.in(14,30),at:q.in(0,1.4),heat:q.in(.86,1.2),spin:q.in(-1,1)});}),
    stem:Array.from({length:30},(_,i)=>puff({x:q.in(-30,34),vx:q.in(-.5,1.1),up:q.in(3,9.4),r:q.in(17,33),life:q.in(54,98),at:q.in(3,15),dark:q.in(-.12,.12)})),
    roll:Array.from({length:30},(_,i)=>puff({s:i%5<3?1:-1,v:q.in(4,17),r:q.in(13,25),life:q.in(32,62),at:q.in(0,2.6),up:q.in(.02,.4)})),
    sparks:Array.from({length:74},()=>{const a=q()*TAU,v=q.in(10,33);return {vx:cos(a)*v+4,vy:-sin(a)*v+4,life:q.in(6,21),at:q.in(0,1)};}),
    plates:Array.from({length:10},()=>({vx:q.in(-4,15),vy:q.in(8,19),l:q.in(5,11),w:q.in(2.4,4.6),turn:q.in(-.9,.9),ph:q()*TAU,red:q()<.4,life:q.in(80,120)})),
    rocks:Array.from({length:20},()=>{const r=q.in(2.4,8);return {vx:q.in(-9,12),vy:q.in(9,21)*(1.14-r*.045),x:q.in(-16,16),r,turn:q.in(-.5,.5),ph:q()*TAU,s:floor(q()*99),life:q.in(80,118)};}),
    grit:Array.from({length:80},()=>{const u=q.in(-1,1),v=q.in(7,22)*(1-.4*abs(u));return {vx:sin(u*.7)*v+1.4,vy:cos(u*.7)*v,x:u*20,life:q.in(44,104),c:floor(q.in(1,5))};}),
    brands:Array.from({length:9},(_,i)=>({vx:q.in(-11,14),vy:q.in(10,19),life:q.in(66,126),h:q.in(9,17),w:q.in(3.4,5.4),ph:q()*9})),
    embers:Array.from({length:48},()=>({x:q.in(-40,46),y:q.in(4,60),up:q.in(.6,2.7),vx:q.in(-.9,1.4),at:q.in(1,44),life:q.in(28,70),ph:q()*9})),
    cracks:Array.from({length:9},(_,i)=>split(q,(i+q.in(.2,.8))/9*TAU,q.in(34,82),.5)),
    wisps:Array.from({length:16},(_,i)=>puff({at:34+i*4.4,x:q.in(-16,16),y:q.in(30,96),r:q.in(6,11),life:q.in(26,40),sway:q.in(-1,1)})),
    rays:Array.from({length:15},(_,i)=>{const a=(i+q.in(-.3,.3))/15*TAU,f=max(0,cos(a));return {a,l:q.in(62,92)*(1+.45*f)*(i&1?.66:1),w:q.in(10,15)};}),
  };
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.12,a=g-FIRED,h=g-HIT,slow=(a,k)=>(1-exp(-a*k))/k;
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
  // many lumps laid into one relief and lit as one mass; each is [x,y,radius,how far it is eaten away,two numbers for its grain,tag]
  const billow=(L,ink,rough=.5,flat=2,bump=.4)=>{
    let a=W,b=0,c=H,d=0;for(const p of L)if(p[2]>=.8&&p[3]<1){a=min(a,p[0]-p[2]);b=max(b,p[0]+p[2]);c=min(c,p[1]-p[2]);d=max(d,p[1]+p[2]);}
    a=max(1,floor(a)-2);b=min(W-2,ceil(b)+2);c=max(1,floor(c)-2);d=min(H-2,ceil(d)+2);if(b<=a||d<=c)return;
    const w=b-a+1,Z=new Float32Array(w*(d-c+1)),Q=new Uint8Array(Z.length);
    for(const [x,y,r,thin,u,v,tag] of L){
      if(r<.8||thin>=1)continue;
      const s=max(1.1,26/r);
      for(let j=max(c+1,floor(y-r));j<=min(d-1,y+r);j++)for(let i=max(a+1,floor(x-r));i<=min(b-1,x+r);i++){
        const X=i+.5-x,Y=j+.5-y,q=X*X+Y*Y;if(q>r*r)continue;
        const g=grain(X*s+u,Y*s+v),e=q/(r*(1-rough+rough*g))**2;if(e>=1||thin>0&&grain(X*s*.7+v,Y*s*.7+u)+(1-e)*.25<thin*1.25)continue;
        const z=sqrt(1-e)*r+r*bump*g,o=(j-c)*w+i-a;if(z>Z[o]){Z[o]=z;Q[o]=tag;}
      }
    }
    for(let j=c+1;j<d;j++)for(let i=a+1;i<b;i++){
      const o=(j-c)*w+i-a;if(!Z[o])continue;
      const p=clamp(Z[o+1]-Z[o-1],-5,5),q=clamp(Z[o+w]-Z[o-w],-5,5);ink(i,j,(.45*p+.72*q+.55*flat)/sqrt(p*p+q*q+flat*flat),Q[o],Z[o]);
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
  // a wave that runs over the floor: a ring, and what it throws up standing on it. Its far side goes behind
  const wall=(x,y,r,flat,high,ink)=>{
    const N=ceil((r+high*.5)*6.6);for(let i=0;i<N;i++){const a=i/N*TAU,c=cos(a),s=sin(a),h=max(1,high*(.35+.8*grain(a*41+90,t*5))*(.62+.38*abs(c))),f=s<0?back:front;for(let j=0;j<h;j++){const p=ink(j/h,a);if(p)put(f,x+c*(r+j*.45),y+s*r*flat-j,p[0],p[1]);}}
  };
  // a tongue of flame standing on (x,y): a hot foot, a rim, a tip that wavers
  const lick=(f,x,y,h,w,ph,hot,k=1)=>{for(let j=0;j<h;j++){const v=j/h,e=w*(1-v)**.75*(.55+.45*sin(PI*min(1,v*1.6+.25))),c=x+sin(v*3.4-ph)*w*.7*v;for(let d=-e;d<=e;d+=.8)put(f,c+d,y-j,hot[clamp(round(hot.length-1.6-abs(d)/max(1,e)*1.8-v*2.8),1,hot.length-1)],k);}};

  // ---- the scorch and its cracks
  if(h>0){
    const fade=1-smooth(118,156,h),heat=clamp(1-h/62)**1.3;
    for(let j=-9;j<=11;j++)for(let i=-58;i<=58;i++){const d=(i/56)**2+(j/9.4)**2,w=grain(i*2.4+30,j*6);if(d+w*.4>1.12)continue;const e=heat*(1.15-d)-w*.42;put(back,BX+i,OY+1+j,e>.1?FIRE[clamp(round(e*7),1,7)]:STONE[d<.55?0:1],fade*(d>.75?.7:.92));}
    for(const c of P.cracks)seam(back,c,BX,OY+1,.2,22,h,58,FIRE.slice(0,8),STONE[0],STONE[2],fade);
    shine(BX,OY,96,.5*heat,1.7);
  }

  // ---- all the smoke, laid down as one: from behind the tube, from the jet, from the blast
  const low=[],add=(x,y,r,thin,p,b,tag)=>{if(thin<1)low.push([x,y,r,thin,p.u+b*.4,p.v2,tag]);};
  if(a>0){
    for(const p of P.rear){const b=a-p.at,u=b/p.life;if(b<=0||u>=1)continue;const e=slow(b,.17);add(RX-6+p.vx*e,min(OY-4,RY+p.vy*e*.7-p.up*b),p.r*(.45+.95*sqrt(u)),u*1.12-.06,p,b,b<4?110+floor(b*32):0);}
    for(const p of P.floor){const b=a-p.at,u=b/p.life;if(b<=0||u>=1)continue;add(OX-32+p.vx*slow(b,.13),OY-6-p.up*b,p.r*(.5+.8*sqrt(u)),u*1.12-.06,p,b,1);}
    for(const p of P.mouth){const b=a-p.at,u=b/p.life;if(b<=0||u>=1)continue;add(MX+6+p.vx*slow(b,.16),MY+p.vy*slow(b,.16)-p.up*b,p.r*(.5+.8*sqrt(u)),u*1.12-.06,p,b,b<3?100+floor(b*40):0);}
    for(const p of P.trail){const b=a-p.b,u=b/p.life;if(b<=0||u>=1)continue;const x=way(p.b)-58+p.vx*slow(b,.09),y=sag(p.b)+p.off-p.up*b+sin(b*.13+p.sway*3)*p.sway*min(9,b*.3)+b*b*.0016;add(x,min(OY-8,y),p.r*(.4+.8*(1-exp(-b*.13))),max(0,u*1.16-.14),p,b,b<7?100+floor(b*20):0);}
  }
  if(h>0){
    for(const p of P.roll){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;add(BX+p.s*(10+p.v*slow(b,.1)),OY-6-p.r*.3-p.up*b,p.r*(.6+.7*sqrt(u)),u*1.12-.06,p,b,1);}
    for(const p of P.stem){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const e=slow(b,.034);add(BX+p.x*(1+b*.011)+p.vx*b*.7,BY-16-p.up*e,p.r*(.6+.75*sqrt(u)),max(0,u*1.18-.16),p,b,b<9?3:4);}
    for(const p of P.wisps){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;add(OX+400+p.x+sin(b*.14+p.sway*4)*5+b*.3,OY-p.y-b*1.5,p.r*(.5+.8*u),.25+u*.8,p,b,0);}
  }
  if(low.length){
    const jx=a>0&&h<0?way(a)-60:-999,jy=OY-42;
    smoke(low,(x,y,l,m,q)=>{if(y>OY+16)return;
      const near=max(jx>0?clamp(1.1-hypot(x-jx,(y-jy)*1.5)/96):0,a>0&&a<4?clamp(1.2-hypot(x-RX+30,(y-RY)*1.4)/120)*(1-a/4):0,h>0&&h<16?clamp(1.2-hypot(x-BX,y-BY)/150)*(1-h/16):0);
      const w=grain(x*2.6+90,y*2.6),e=max(q>=100?1.05-(q-100)/140:0,near)+(w-.5)*.5-abs(l-.45)*.35;let c;if(e>.4)c=FIRE[e>.88?6:e>.72?5:e>.54?4:3];else if(q===1)c=STONE[l>.76?4:l>.42?3:2];else c=SMOKE[clamp((q===4?(l>.78?4:l>.5?3:l>.16?2:1):q===3?(l>.7?4:l>.36?3:2):(l>.8?5:l>.56?4:l>.26?3:2)),0,5)];
      put(back,x,y,c,m);});
  }

  // ---- fired: flame out of both ends, a ring off the mouth, and sparks along the floor
  if(a>0&&a<7){
    const f=t-FIRED-0,jet=(x,y,s,L,wd,k)=>{for(let i=0;i<L;i++){const v=i/L,e=wd*(.35+.65*sin(PI*min(1,v*1.5+.1)))*(1-v)**.6*(.72+.56*grain(i*2.4+f*61,s*40+9));for(let d=-e;d<=e;d+=.8){const m=abs(d)/e;if(grain(i*3+f*33,d*5+60)<v*k)continue;put(front,x+s*i,y+d+s*i*.05,FIRE[clamp(round((m<.35?8:m<.62?6.4:m<.84?4.4:2.6)-v*3-f*.7),1,8)]);}}};
    if(f<4){jet(RX,RY,-1,[92,118,96,66][f],[20,22,16,10][f],.35+f*.16);jet(MX,MY,1,[50,62,40,22][f],[17,15,10,6][f],.4+f*.16);shine(RX-34,RY,96,.62-f*.13,1.5);shine(MX+20,MY,76,.6-f*.14);}
    const u=a/7,r=12+34*(1-(1-u)**2.2);for(let i=0;i<200;i++){const b=i/200*TAU;if(grain(b*24,7)<u*1.2-.2)continue;for(let d=0;d<3.4*(1-u);d++)put(cos(b)<0?back:front,MX+14+u*20+cos(b)*(r*.3-d),MY+sin(b)*(r-d),u<.4?FIRE[u<.2?7:5]:SMOKE[4],1-u*.6);}
  }
  for(const p of P.spit){const b=a-p.at;if(b<=0||b>=p.life)continue;const at=s=>[(p.b?RX-10:MX+8)+p.vx*s,min(OY-1,(p.b?RY:MY)-p.vy*s+.3*s*s)],[x,y]=at(slow(b,.09)),[X,Y]=at(slow(max(0,b-1.2),.09)),u=b/p.life;trail(front,x,y,X,Y,1,v=>FIRE[clamp(round(7-u*3.6-v*2.4),1,7)],u<.4?2:1);}

  // ---- the rocket. Its jet is short while it crawls and stretches as it gathers speed
  if(a>0&&h<0){
    const x=way(a),y=sag(a),v0=(way(a+.5)-way(a-.5)),lean=clamp(.06*cos(PI*a/9)*(1-a/20),-.06,.08),c=cos(lean),s=sin(lean),J=30+v0*1.7+7*grain(t*37,5);
    for(let i=0;i<J;i++){const u=i/J,e=(5+4.6*u**.7)*(1-u*u)*(.86+.28*grain(i*4+t*71,3)),X=x-28-i,Y=y-(28+i)*s;for(let d=-e;d<=e;d+=.7){const m=abs(d)/e,k=abs((i%9.6)-4.8)/4.8;put(front,X,Y+d,FIRE[clamp(round((m<.3?(k<.42&&u<.62?8:7):m<.58?6:m<.82?4.4:2.6)-u*3.2),1,8)]);}}
    for(let j=-18;j<=18;j++)for(let i=-31;i<=29;i++){
      const u=i*c+j*s,d=j*c-i*s,nose=clamp((u-11)/16),b=nose>0?6.6*sqrt(max(0,1-nose*nose)):6.6;let p=0;
      const tone=d/max(1,b),shade=tone<-.78?4:tone<-.42?6:tone<-.1?5:tone<.24?4:tone<.55?3:tone<.82?2:1;
      if(u>=-24&&u<=27&&abs(d)<=b){p=u>11||u>-19&&u<-14?PAINT[clamp(round(shade*.72)-(u>11?0:1),0,4)]:METAL[shade];if(abs(u+4)<.6||abs(u-10.6)<.6)p=METAL[max(0,shade-3)];if(u>13&&u<20&&d<-1.4&&d>-3)p=METAL[6];}
      else if(u>=-28&&u<-24&&abs(d)<=4.6+(-24-u)*.5)p=u<-27?FIRE[abs(d)<3?8:5]:METAL[d<-1?3:1];
      else{const o=abs(d)-6.2;if(o>=0&&o<9&&u>-29&&u<-15-o*.62){const edge=u>-16.6-o*.62;p=METAL[d<0?(edge?6:o>6?5:4):(edge?4:o>6?1:2)];}}
      if(abs(d)<1.1&&u<-15&&u>-27)p=METAL[u>-17?5:2];
      if(p)put(front,x+i,y+j,p);
    }
    shine(x-40,y,84,.55,1.4);shine(x-30,OY-3,60,.18,2);
  }

  // ---- it strikes
  if(h>0){
    const f=t-35;
    // the wave along the floor
    const u=clamp(h/19);
    if(u<1){const r=26+178*(1-(1-u)**2.5),ink=(v,b)=>{const q=grain(b*60+7,h*3+v*20);if(u>.3&&q<(u-.3)*1.5||v>.5&&q<(v-.5)*1.5)return 0;const e=(1-u*2.6)-v*.55+q*.16;return e>.04?[FIRE[clamp(round(e*8),2,7)],1]:[STONE[clamp(round(4-v*2.4+q-.5),1,4)],.9*(1-smooth(.7,1,u))];};wall(BX,OY+1,r,.17,26*(1-u)**1.4+3,ink);}
    // a bare ring of pressed air round the fire
    if(h<8){const w=h/8,r=34+78*(1-(1-w)**2.4);for(let i=0;i<r*7;i++){const b=i/(r*7)*TAU,y=BY+sin(b)*r;if(y>OY-1||grain(b*30,3+w*4)<w*1.1-.15)continue;for(let d=0;d<4*(1-w);d++)put(front,BX+cos(b)*(r-d)+w*10,BY+sin(b)*(r-d),FIRE[w<.3?6:w<.6?4:2],1-w*.5);}}
    // the fire: lumps thrown out and stopped by the air, each cooling from the rim; it rises as it cools
    const L=[];for(const p of P.fire){const b=h-p.at,w=b/p.life;if(b<=0||w>=1)continue;const e=slow(b,.24);L.push([BX+p.vx*e+p.spin*b*.3,min(OY-p.r*.3,BY+p.vy*e-b*b*.028-b*.5),p.r*(.62+.62*(1-(1-min(1,b/5))**2))*(w>.7?1-(w-.7)*1.6:1),max(0,w*1.2-.34),p.u+b*.9,p.v2,round(255*clamp(p.heat*(1.02-w*1.02)))]);}
    if(L.length)billow(L,(x,y,l,q)=>{if(y>OY+6)return;const e=q/255*1.02+(l-.45)*.42;put(front,x,y,FIRE[clamp(round(e*8),0,8)],e<.14?.75:1);},.5,3,.34);
    if(f<3){const k=[.72,1.12,1.26][f],th=[1,.6,.26][f];for(const [grow,sh,c] of f<2?[[3,1,2],[.6,.88,4],[-2.4,.72,6],[-5,.52,8]]:[[.6,1,2],[-1,.8,4]])for(const p of P.rays){const l=p.l*k*sh,b0=l*.3,X=cos(p.a),Y=sin(p.a),q=p.w*th+grow;if(q>.6)poly(front,[[BX+X*l*[0,.1,.4][f],BY+Y*l*[0,.1,.4][f]],[BX+X*b0-Y*q,BY+Y*b0+X*q],[BX+X*l,BY+Y*l],[BX+X*b0+Y*q,BY+Y*b0-X*q]],(x,y)=>y<OY?FIRE[c]:0);}
      if(f<2){const r=f?26:36;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const d=hypot(i,j)/r+(grain(i*3+f*40,j*3)-.5)*.22;if(d<1&&BY+j<OY)put(front,BX+i,BY+j,FIRE[d<.55?8:d<.78?7:d<.92?5:3]);}}}
    for(const p of P.sparks){const b=h-p.at;if(b<=0||b>=p.life)continue;const at=s=>[BX+p.vx*s,min(OY-1,BY-p.vy*s+.42*s*s)],[x,y]=at(slow(b,.075)),[X,Y]=at(slow(max(0,b-1.4),.075)),w=b/p.life;trail(front,x,y,X,Y,1,v=>FIRE[clamp(round(8-w*4.4-v*2.4),1,8)],w<.4?2:1);}
    if(h>1.3)for(const p of P.grit){if(h>=p.life)continue;const [x,y]=toss(p.vx,p.vy,0,.85,.3,h),k=min(1,(p.life-h)/9);put(front,BX+p.x+x,OY-1-y,h<5?FIRE[5]:STONE[p.c],k);if(p.c>2)put(front,BX+p.x+x+1,OY-1-y,h<5?FIRE[3]:STONE[p.c-1],k);}
    if(h>1.3)for(const p of P.rocks){if(h>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,4,.88,.3,h),k=min(1,(p.life-h)/10);rock(front,BX+p.x+x,OY-y-p.r*.62,p.r,p.ph+p.turn*(b>2?26:h),p.s,h<4?FIRE.slice(1):STONE,k);}
    // plates of the hull: light, they flutter, and lie down flat
    if(h>1.3)for(const p of P.plates){if(h>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,34,.66,.2,h),k=min(1,(p.life-h)/10),r=b>1?.05:p.ph+p.turn*h,X=cos(r)*p.l,Y=sin(r)*p.l,z=b>1?.4:max(.25,abs(cos(h*p.turn*.8+p.ph))),A=p.red?PAINT:METAL,px=BX+x,py=OY-2-y;poly(front,[[px-X-Y*p.w/p.l*z,py-Y+X*p.w/p.l*z],[px+X-Y*p.w/p.l*z,py+Y+X*p.w/p.l*z],[px+X*.8+Y*p.w/p.l*z,py+Y*.8-X*p.w/p.l*z],[px-X+Y*p.w/p.l*z,py-Y-X*p.w/p.l*z]],(i,j)=>h<5?FIRE[5]:A[(i-px)*Y-(j-py)*X>0?(p.red?1:3):(p.red?3:5)],k);}
    // brands: they trail smoke as they fly and burn on where they fall
    for(const p of P.brands){if(h>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,30,.7,.18,h),w=h/p.life,k=1-smooth(.72,1,w),X=BX+x,Y=OY-y;if(X<14||X>W-14)continue;
      if(b<1)for(let i=0;i<30;i++){const z=toss(p.vx,p.vy,30,.7,.18,max(0,h-i*.16)),v=i*.2;put(front,BX+z[0],OY-z[1],FIRE[clamp(round(7-v),2,7)],1-i/40);if(i<18)put(front,BX+z[0],OY-z[1]+1,FIRE[clamp(round(5-v),1,7)]);}
      else{lick(front,X,OY-1,p.h*k*(.75+.5*grain(t*23+p.ph*30,9)),p.w*(.5+.5*k),p.ph+t*.62,FIRE,1);for(let i=-3;i<=3;i++)put(front,X+i,OY-1,STONE[0]);if(k>.2)shine(X,OY-6,28,.34*k);}}
    for(const p of P.embers){const b=h-p.at;if(b<=0||b>=p.life)continue;const w=b/p.life;if(sin(b*.8+p.ph)<-.45)continue;const x=BX+p.x+p.vx*b+sin(b*.17+p.ph)*6,y=OY-p.y-p.up*slow(b,.018);put(front,x,y,FIRE[w<.35?6:w<.65?4:2]);if(w<.5)put(front,x+1,y,FIRE[w<.3?4:2]);}
    shine(BX,BY,168,h<1?.52:.56*exp(-h/7));
  }
  for(let y=1,o=W;y<H-1;y++)for(let x=0;x<W;x++,o++){let v=glow[o];if(v<=.01)continue;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
