// A second drawing of moves/meteor-call, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a circle draws itself round the caster, ring by ring, a star in it and eight signs that light one
// after another, a column of light fires up and breaks into glints, a burning rock comes from the upper left and strikes the
// target; crater, fire, stones, brands and long smoke; the violets, the fires, the sizes, the times; 193 frames, once.
// New: one thing leads to the next. While he chants, the pebbles round him lose their weight and rise; when he points, they
// drop, the signs are swept round the column, and a slit of the same light opens overhead for the rock to come through. The
// rock tumbles, white where it cuts the air, and leaves its fire hanging on its way. It lands with all its weight: slabs
// of the floor stand up round the hole, earth goes up in a fountain and falls back, mostly away from where it came, the rock
// itself lies there in pieces, glowing through its cracks, and only then does the smoke rise.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
// Outside the hundred and ninety-three frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=760,H=480,LAST=193,OX=184,OY=424,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const ARC=ramp('#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff');
const FIRE=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffc23d #ffe26b #fff3a6 #ffffff');
const ROCK=ramp('#120e16 #2a2230 #463a4a #6a5a66 #94828a');
const STONE=ramp('#1f1a2c #2f2843 #4a3f69 #6f6296 #8f84ae');
const SMOKE=ramp('#26222e #3d3846 #5a5463 #7e7887 #a7a1ad');
const WARM=[255,118,4],VIOLET=[126,16,255];
// frames: he points, the rock comes, it strikes, the column breaks up, the circle is gone
const POINT=45.6,COME=42.9,HIT=61.5,BREAK=72.6,GONE=103.5,TX=OX+340,FX=TX-224,FY=OY-284,BY=OY-16,UX=.633,UY=.774,FAR=346,TOP=38,FLAT=.3;
// how far along its way the rock is: it speeds up a little as it falls
const along=a=>{const u=a/(HIT-COME);return FAR*(.65*u+.35*u*u);};
// a crack: a broken line that wanders along `a`, with forks; the way along it is counted from where it starts
const split=(q,a,long,fork=.5)=>{
  const L=[],go=(x,y,a,d,end,w)=>{let b=a;while(d<end){const s=min(q.in(6,15),end-d+1);b+=(a-b)*.5+q.in(-.7,.7);const X=x+cos(b)*s,Y=y+sin(b)*s;L.push([x,y,X,Y,d,d+s,w]);if(w>.6&&d>8&&q()<fork)go(X,Y,b+(q()<.5?-1:1)*q.in(.5,1.1),d+s,d+s+q.in(.15,.4)*long,.5);x=X;y=Y;d+=s;}};
  go(0,0,a,0,long,1);return {L,long};
};

const plan=keep(seed=>{
  const q=dice(seed,673),puff=o=>({u:q()*256,v2:q()*256,...o});
  return {
    signs:Array.from({length:8},()=>{const L=[[q.in(-.3,.3),0,q.in(-.3,.3),1]],n=2+floor(q()*2);for(let i=0;i<n;i++){const y=q.in(.1,.75),s=q()<.5?-1:1;L.push([0,y,s*q.in(.7,1),clamp(y+q.in(-.35,.4))]);if(q()<.4)L.push([0,y,-s*q.in(.6,1),clamp(y+q.in(-.3,.35))]);}return L;}),
    pebbles:Array.from({length:24},(_,i)=>({x:(i&1?1:-1)*q.in(20,104),z:q.in(-14,18),r:q.in(1.3,5),lift:q.in(14,58),at:q.in(20,38),ph:q()*TAU,rate:q.in(.12,.26),turn:q.in(-.1,.1),s:floor(q()*99),vx:q.in(-1.4,1.4),life:q.in(22,40)})),
    glitter:Array.from({length:70},(_,i)=>({at:1+i/70*28,vx:q.in(-.7,.7),up:q.in(.5,1.7),life:q.in(8,18),w:q.in(0,1)})),
    rush:Array.from({length:34},()=>({at:q.in(35,43),a:q()*TAU,d:q.in(60,112),life:q.in(5,8)})),
    strands:Array.from({length:7},()=>({o:q.in(-.8,.8),f:q.in(.05,.13),ph:q()*TAU,w:q.in(1,2.4),s:q.in(.012,.03)})),
    halos:Array.from({length:7},(_,i)=>({at:POINT+1.5+i*3.7,k:q()*99,lean:q.in(-.1,.1)})),
    flung:Array.from({length:46},()=>{const s=q()<.5?-1:1;return {x:s*q.in(4,40),vx:s*q.in(2,11),vy:q.in(1,12),life:q.in(9,24),r:floor(q()*3)};}),
    glints:Array.from({length:84},()=>({x:q.in(-20,20),y:q()**.8*340,vx:q.in(-.7,.7),up:q.in(.4,2.6),at:q.in(-4,13),life:q.in(12,30),r:floor(q()*3),ph:q()*9})),
    shed:Array.from({length:76},(_,i)=>{const b=(i+q.in(0,.9))/76*18.4;return puff({b,side:q.in(-10,10),v:q.in(.5,5),drift:q.in(-1,1),r:q.in(7,15),life:q.in(9,24),heat:q.in(.8,1.12)});}),
    haze:Array.from({length:74},(_,i)=>{const b=(i+q.in(0,.9))/74*18;return puff({b,side:q.in(-1,1)*q.in(2,15),up:q.in(.03,.5),r:q.in(8,22),life:q.in(44,82),at:q.in(6,12),sway:q.in(-1,1)});}),
    sparks0:Array.from({length:50},(_,i)=>({b:i/50*18,vx:q.in(-3,8),vy:q.in(-4,7),life:q.in(8,20)})),
    press:Array.from({length:26},(_,i)=>puff({s:i&1?1:-1,v:q.in(4,13),r:q.in(8,15),life:q.in(20,34),at:q.in(-6,-1),up:q.in(.02,.3)})),
    slabs:Array.from({length:12},(_,i)=>{const s=i&1?1:-1,d=q.in(.62,1.15);return {x:s*d*74,z:q.in(-5,9),w:q.in(9,19),t:q.in(6,12),tip:s*q.in(.35,1.05),up:q.in(4,14),at:q.in(0,1.6),k:q()*50};}),
    earth:Array.from({length:62},(_,i)=>{const a=PI/2-.22+q.in(-1,1)*(i<40?.62:1.1),v=q.in(8,20);return puff({vx:cos(a)*v,vy:sin(a)*v,r:q.in(9,19),life:q.in(24,46),at:q.in(0,3),x:q.in(-22,22)});}),
    roll:Array.from({length:38},(_,i)=>puff({s:i%5<3?1:-1,v:q.in(5,20),r:q.in(14,27),life:q.in(38,74),at:q.in(0,3),up:q.in(.02,.4)})),
    fire:Array.from({length:44},(_,i)=>{const a=PI/2-.3+q.in(-1.35,1.35),v=q.in(3,16);return puff({vx:cos(a)*v,vy:-sin(a)*v,r:q.in(13,27),life:q.in(13,32),at:q.in(0,2.4),heat:q.in(.84,1.16),spin:q.in(-.7,.7)});}),
    stem:Array.from({length:40},(_,i)=>puff({x:q.in(-34,40),y:q.in(6,46),lean:q.in(.1,1),up:q.in(2.2,8),r:q.in(17,33),life:q.in(60,99),at:q.in(5,22)})),
    wisps:Array.from({length:18},(_,i)=>puff({at:44+i*2.5,x:q.in(-24,30),y:q.in(4,70),r:q.in(8,15),life:q.in(28,39),up:q.in(.8,1.7),sway:q.in(-1,1)})),
    stones:Array.from({length:46},(_,i)=>{const r=i<9?q.in(8,13):q.in(2.4,7),v=q.in(8,24)*(1.12-r*.03);return {vx:q.in(-9,15)*(r>8?.7:1),vy:v,x:q.in(-22,22),r,turn:q.in(-.42,.42),ph:q()*TAU,s:floor(q()*99),life:q.in(84,122),hot:q()<.35};}),
    grit:Array.from({length:120},()=>{const u=q.in(-1,1.2),v=q.in(7,25)*(1-.35*abs(u));return {vx:sin(u*.8)*v+1,vy:cos(u*.8)*v,x:u*26,life:q.in(44,104),c:floor(q.in(1,5))};}),
    sparks:Array.from({length:84},()=>{const a=PI/2-.2+q.in(-1.45,1.45),v=q.in(11,34);return {vx:cos(a)*v,vy:sin(a)*v,life:q.in(7,24)};}),
    brands:Array.from({length:10},()=>({vx:q.in(-10,15),vy:q.in(9,19),life:q.in(64,112),h:q.in(9,24),w:q.in(3.6,6),ph:q()*9})),
    lumps:[[-20,5,12],[6,8,16],[27,4,10],[-3,-2,9],[42,8,6.5],[-38,7,7]].map(([x,y,r])=>({x:x+q.in(-3,3),y,r:r*q.in(.9,1.1),s:floor(q()*99),a:q()*TAU,k:q()*60,at:q.in(0,2)})),
    embers:Array.from({length:70},()=>({x:q.in(-58,70),y:q.in(2,66),up:q.in(.6,3),vx:q.in(-.8,1.5),at:q.in(1,58),life:q.in(28,63),ph:q()*9})),
    cracks:Array.from({length:10},(_,i)=>split(q,(i+q.in(.2,.8))/10*TAU,q.in(56,122),.55)),
    rays:Array.from({length:15},(_,i)=>{const a=PI+(i+q.in(.1,.9))/15*PI;return {a,l:q.in(58,104)*(1+.4*cos(a+.9)),w:q.in(8,14)};}),
  };
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.1,c0=g-POINT,a=g-COME,h=g-HIT,slow=(a,k)=>(1-exp(-a*k))/k,end=1-smooth(150,186,g),q=dice(seed,9000+t);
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
  // a wave that runs over the floor: a ring, and what it throws up standing on it. Its far side goes behind
  const wall=(x,y,r,flat,high,ink)=>{
    const N=ceil((r+high*.5)*6.6);for(let i=0;i<N;i++){const a=i/N*TAU,c=cos(a),s=sin(a),h=max(1,high*(.35+.8*grain(a*41+90,t*5))*(.62+.38*abs(c))),f=s<0?back:front;for(let j=0;j<h;j++){const p=ink(j/h,a);if(p)put(f,x+c*(r+j*.45),y+s*r*flat-j,p[0],p[1]);}}
  };
  // the crack opens at `run` cells a frame, is hot at first and cools to a dark seam with a lit lip
  const seam=(f,c,x,y,flat,run,h,cool,hot,dark,lip,fade=1)=>{
    for(const [a,b,X,Y,d0,d1,w] of c.L){
      const n=max(1,ceil(max(abs(X-a),abs(Y-b)*flat)));
      for(let i=0;i<=n;i++){const d=mix(d0,d1,i/n);if(d>h*run)break;const e=clamp(1.15-(h-d/run)/cool-d/c.long*.4-(1-w)*.2),px=x+mix(a,X,i/n),py=y+mix(b,Y,i/n)*flat,fat=w*2.8*(1-d/c.long*.7);
        for(let k=0;k<max(1,fat);k++)put(f,px,py+k,e>.1?hot[clamp(round(e*hot.length-.6-k*.8),1,hot.length-1)]:dark,fade);put(f,px,py-1,lip,fade*.7);if(e>.3&&(i&7)===0)shine(px,py,18,.32*e*fade);}
    }
  };
  // a turning star of light: four long rays that taper, four short ones
  const glint=(f,x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(f,x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
  };
  const veil=new Float32Array(W*H),gleam=(x,y,r,p,wide=1)=>{for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const d=((i+.5-x)/wide)**2+(j+.5-y)**2;if(d<r*r){const v=p*(1-sqrt(d)/r)**1.7,o=j*W+i;if(v>veil[o])veil[o]=v;}}};
  const dab=(f,x,y,r,k,c=6)=>{put(f,x,y,ARC[c],k);if(r>0)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])put(f,x+i,y+j,ARC[c-1],k*.9);if(r>1)for(const [i,j] of [[2,0],[-2,0],[0,2],[0,-2]])put(f,x+i,y+j,ARC[c-2],k*.75);};
  const hot=(e,lo=0)=>FIRE[clamp(round(e),lo,8)];

  // ---- the circle: strokes of light that are bright where the pen has just been, and swell as the signs light up
  if(g<GONE){
    const swell=g<27?.5:g<POINT?.5+.42*smooth(27,POINT,g):c0<2.2?1.3:g<BREAK?.88:.88*(1-smooth(BREAK,GONE,g)),dim=clamp(swell/.3),front_=A=>abs(((A-PI/2)%TAU+TAU+PI)%TAU-PI)/PI;
    const spot=(A,r,when,k=1,low=0)=>{const age=g-when;if(age<0)return;const z=sin(A),e=age<1.6?7:age<5?6:2.2+swell*4+(z>0?.7:0);put(z<0?back:front,OX+cos(A)*r,OY+1+z*r*FLAT,ARC[clamp(round(e-low),1,7)],k*dim);};
    const run=g>27&&g<BREAK?(g-27)*.16+(g-27)**2*.0045:-1;
    for(let i=0;i<2400;i++){const A=i/2400*TAU,o=front_(A);spot(A,80,1.2+o*11.4);spot(A,78.6,1.2+o*11.4,1,1.6);if(run>=0){const d=((A-run)%PI+PI)%PI;if(d>PI-.5)spot(A,80,g-.5-(PI-d)*8,1);}
      if(i<2100){const B=i/2100*TAU;spot(B,70,3+front_(B)*11.4,1,.6);}
      if(i<1500){const B=i/1500*TAU-PI/2;spot(B,48,9+i/1500*9);spot(B,46.8,9+i/1500*9,.9,1.8);}}
    for(let j=0;j<40;j++){const A=(j+.5)/40*TAU+(g>POINT?(g-POINT)*.012:0),w=4+front_(A)*11.4;for(let r=j%5?74:70;r<80;r+=.7)spot(A,r,w,1,j%5?1.6:0);}
    // two triangles, edge by edge
    for(let k=0;k<3;k++)for(const s of [-1,1]){const A=s*PI/2+k*TAU/3,B=A+TAU/3;for(let i=0;i<=170;i++){const u=i/170,w=15.6+k*3.6+u*3.6,X=mix(cos(A),cos(B),u)*47,Y=mix(sin(A),sin(B),u)*47;spot(atan2(Y,X),hypot(X,Y),w,1,.5);}}
    gleam(OX,OY,g<POINT?60+26*swell:104,.2+.34*min(1,swell),1.35);
    // the pens shed glitter
    for(const p of P.glitter){const b=g-p.at,u=b/p.life;if(b<=0||u>=1)continue;let x,y;if(p.at<12.6){const A=PI/2+(p.w<.5?-1:1)*(p.at-1.2)/11.4*PI;x=cos(A)*80;y=sin(A)*80;}else if(p.at<18){const A=-PI/2+(p.at-9)/9*TAU;x=cos(A)*48;y=sin(A)*48;}else{const k=floor((p.at-15.6)/3.6),A=(p.w<.5?-1:1)*PI/2+k*TAU/3,v=(p.at-15.6)/3.6-k;x=mix(cos(A),cos(A+TAU/3),v)*47;y=mix(sin(A),sin(A+TAU/3),v)*47;}dab(y<0?back:front,OX+x+p.vx*b,OY+y*FLAT-1-p.up*slow(b,.07),b<3?1:0,1-u*.6,u<.4?7:5);}
  }
  // the eight signs: each lights, stands up, and is swept round when he points; they go out one by one
  for(let k=0;k<8;k++){
    const lit=g-(27+k*1.72),gone=(g-(BREAK+5+k*2.3))/6;if(g<10+k||gone>=1)continue;
    const turn=c0>0?.9*slow(c0,.045)*.16*9:0,A=-PI/2+(k+.5)/8*TAU+turn,x=OX+cos(A)*60,f=sin(A)<0?back:front,up=lit>0?(9+(c0>0?22*(1-exp(-c0/9)):0))*(1-exp(-lit/3)*cos(lit*.8))+sin(g*.17+k)*1.4:0,y=OY+sin(A)*60*FLAT-up,m=1-clamp(gone),s=(5.2+.9*sin(A))*(c0>0?max(.35,abs(cos(A*1))*.3+.7):1);
    for(const [ox,oy,c] of [[1,1,lit>0?2:1],[0,0,lit<=0?3:lit<2||c0>0&&c0<2?7:6]])for(const [a0,b0,a1,b1] of P.signs[k]){const L=ceil(hypot((a1-a0)*s,(b1-b0)*15))+1;for(let i=0;i<=L*1.5;i++){const u=i/L/1.5,X=x+mix(a0,a1,u)*s+ox,Y=y-mix(b0,b1,u)*15+oy;if(gone>0&&grain(X*5,Y*5)<gone*1.1)continue;put(f,X,Y,ARC[c],lit>0?m:.7);if(!ox&&lit>0)put(f,X+1,Y,ARC[c-1],m);}}
    if(lit>0){if(lit<4)glint(f,x,y-7,14*(1-lit/4),.4,ARC[7],ARC[5]);gleam(x,y-7,22,.42*m);}
  }
  // the pebbles that have lost their weight
  for(const p of P.pebbles){
    const b=g-p.at;if(b<=0)continue;const up=v=>{const e=1-exp(-v/9);return p.lift*e+3*sin(v*p.rate+p.ph)*e;},z=OY+p.z*.6;
    if(c0<0){const y=up(b);rock(p.z<0?back:front,OX+p.x,z-y-p.r*.6,p.r,p.ph+p.turn*b*(1+b*.02),p.s,STONE,min(1,b/3));if(y>8)for(let i=-p.r;i<=p.r;i++)put(back,OX+p.x+i,z+1,STONE[0],.5);}
    else{const y0=up(max(0,POINT-p.at));if(c0>=p.life||p.at>POINT)continue;const [x,y,m]=toss((p.x>0?1:-1)*3.4+p.vx,1.2,y0,1,.3,c0);rock(p.z<0?back:front,OX+p.x+x,z-y-p.r*.6,p.r,p.ph+p.turn*(m>2?0:c0*4),p.s,STONE,min(1,(p.life-c0)/7));}
  }
  for(const p of P.rush){const b=g-p.at,u=b/p.life;if(u<=0||u>=1||c0>1)continue;const at=v=>{const e=v*v;return [OX+cos(p.a)*p.d*(1-e),OY-2-10*e+sin(p.a)*p.d*FLAT*(1-e)];},[x,y]=at(u),[X,Y]=at(max(0,u-.24));trail(sin(p.a)<0?back:front,x,y,X,Y,min(1,u*4),v=>ARC[clamp(round(7-v*3),3,7)],2);}

  // ---- he points: the column. Most of it stands behind him, only its strands pass in front
  if(c0>-6.6&&c0<0){const u=(c0+6.6)/6.6,y1=mix(OY-90,TOP+4,1-(1-u)**3);for(let y=OY-92;y>y1;y--)if(grain(y*1.3+g*9,4)<.35+.6*u)put(back,OX+sin(y*.05+g)*1.4*u,y,ARC[y<y1+12?7:6],.4+.6*u);gleam(OX,y1,26,.5*u);}
  if(c0>0&&g<BREAK+15){
    const brk=clamp((g-BREAK)/13),w=22*(g<BREAK?1+.42*exp(-c0/3.4):1-.7*brk*brk),y0=max(TOP,OY-(c0<1?150:400));
    for(let y=y0;y<=OY+6;y++){const d=OY-y,flare=1+.55*exp(-max(0,d)/14),e=w*flare*(.94+.1*grain(d*.9-g*5,9)),band_=((d*.022-c0*.17)%1+1)%1<.09?1:0,thin=y<TOP+46?1-(y-TOP)/46:0;
      for(let x=-ceil(e*1.25);x<=e*1.25;x++){const v=abs(x+.5)/e,z=grain(x*2.3+60,d*.34-g*6.4),z2=grain(x*4.4+20,d*.9-g*11);if(brk>0&&grain(x*3.2,d*1.05-(g-BREAK)*8+30)<brk*1.2-.06)continue;if(v>1&&z2<.55+(v-1)*2||thin>0&&z2*.9+.06<thin)continue;
        let l=6.1-v*2.9+(z-.5)*2.8+band_*1.1;if(c0<2)l+=.7;put(back,OX+x,y,ARC[clamp(round(l),2,7)],v>.86?.8:.96);if(c0<1.1&&v<.9)put(front,OX+x,y,ARC[clamp(round(l),4,7)],.62);}}
    for(const s of P.strands)for(let d=-4;d<OY-y0;d++){const x=OX+w*sin(s.ph+d*s.s+c0*s.f)*(.5+.5*abs(s.o))+s.o*6,z=grain(d*1.1-g*9+s.ph*30,s.ph*9);if(z<.44+brk*.6)continue;const near=cos(s.ph+d*s.s+c0*s.f)>0;for(let i=0;i<s.w;i++)put(near?front:back,x+i,OY-d,ARC[z>.62?7:6],(near?.8:1)*(1-smooth(OY-TOP-60,OY-TOP,d)));}
    for(const p of P.halos){const b=g-p.at,u=b/24;if(u<=0||u>=1)continue;const r=w*(1.5+u*.7),y=OY-8-250*(1-(1-u)**1.9);for(let i=0;i<r*8;i++){const A=i/(r*8)*TAU,z=grain(A*24+p.k,3);if(z<u*1.2-.2)continue;for(let d=0;d<3.4*(1-u);d++)put(sin(A)<0?back:front,OX+cos(A)*(r-d),y+sin(A)*(r-d)*FLAT+cos(A)*r*p.lean,ARC[clamp(round(7-u*2.4-d),3,7)],1-u*.5);}}
    for(let i=0;i<9;i++)gleam(OX,mix(OY-10,y0+30,i/8),(c0<2?96:62)*(1-.5*brk),(c0<2?.62:.4)*(1-brk));
  }
  if(c0>0){
    for(const [at,r1,k] of [[0,172,16],[2.4,120,9]]){const u=(c0-at)/15;if(u>0&&u<1){const r=34+(r1-34)*(1-(1-u)**2.4);wall(OX,OY+1,r,.29,k*(1-u)**1.4+2,(v,A)=>{const z=grain(A*46+at*9,c0*2.4+v*16);if(u>.3&&z<(u-.3)*1.5||v>.45&&z<v-.25)return 0;return [ARC[clamp(round(6.8-v*3.4-u*2.6+z-.5),2,7)],1-u*.5];});}}
    for(const p of P.flung){if(c0>=p.life)continue;const u=c0/p.life,[x,y]=toss(p.vx,p.vy,2,.55,.4,c0);dab(front,OX+p.x+x*.8,OY-1-y,p.r*(u<.6?1:0),1-u*.5,u<.4?7:5);}
  }
  for(const p of P.glints){const b=g-BREAK-p.at,u=b/p.life;if(b<=0||u>=1||sin(b*.6+p.ph)<-.5)continue;const x=OX+p.x*(1+b*.03)+p.vx*b,y=OY-6-p.y-p.up*slow(b,.03);if(y>TOP)dab(p.x>0?front:back,x,y,p.r*(u<.6?1:0),1-smooth(.6,1,u),u<.35?7:u<.7?6:5);}

  // ---- the slit in the air that the rock comes through
  if(a>-3&&a<13){const o=a<0?smooth(-3,0,a):1-smooth(4,13,a),R=34*o,r=11*o;if(R>2)for(let i=0;i<R*12;i++){const A=i/(R*12)*TAU,z=grain(A*26,g*2);for(let d=0;d<1+3.4*z*o;d++){const p=cos(A)*(R-d*.6),s=sin(A)*(r-d*.5);put(sin(A)<0?back:front,FX-p*UY+s*UX,FY+p*UX+s*UY,ARC[clamp(round(7-d*1.1),2,7)],o);}}if(a<3){for(let j=-r;j<=r;j++)for(let i=-R;i<=R;i++)if((i/R)**2+(j/r)**2<.72)put(back,FX-i*UY+j*UX,FY+i*UX+j*UY,ARC[grain(i*2,j*4+g*5)>.5?2:1],.9*o);glint(front,FX,FY,30*o,.5,ARC[7],ARC[5],o);}gleam(FX,FY,66,.5*o);}

  // ---- everything that is smoke, laid down as one
  const low=[],add=(x,y,r,thin,p,b,tag)=>{if(thin<1)low.push([x,y,r,thin,p.u+b*.35,p.v2,tag]);},head=clamp(a,0,HIT-COME),S=along(head),MX=FX+UX*S,MY=FY+UY*S;
  if(a>0)for(const p of P.haze){const b=a-p.b-p.at,u=b/p.life;if(b<=0||u>=1)continue;const d=along(p.b);add(FX+UX*d-UY*p.side+sin(b*.06+p.sway*4)*6*u,FY+UY*d+UX*p.side-p.up*b,p.r*(.6+.8*sqrt(u)),.26+u*.8,p,b,0);}
  for(const p of P.press){const b=h-p.at,u=b/p.life;if(b>0&&u<1)add(TX+p.s*(16+p.v*slow(b,.1)),OY-5-p.up*b,p.r*(.45+.8*sqrt(u)),u*1.12-.06,p,b,1);}
  if(h>0){
    for(const p of P.earth){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const e=slow(b,.05),y=p.vy*e-.27*b*b;if(y<-14)continue;add(TX+p.x+p.vx*e,OY-6-max(0,y),p.r*(.5+.75*sqrt(u)),max(0,u*1.2-.14),p,b,2);}
    for(const p of P.roll){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;add(TX+p.s*(20+p.v*slow(b,.095)),OY-6-p.r*.3-p.up*b,p.r*(.55+.75*sqrt(u)),u*1.12-.06,p,b,1);}
    for(const p of P.stem){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const e=slow(b,.026);add(TX+p.x*(1+b*.009)+p.lean*b*.55,OY-p.y-p.up*e,p.r*(.6+.85*sqrt(u)),.08+u*.98,p,b,3);}
    for(const p of P.wisps){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;add(TX+p.x+sin(b*.1+p.sway*4)*6*u+b*.3,OY-p.y-p.up*b,p.r*(.5+.8*u),.22+u*.8,p,b,0);}
  }
  if(low.length)smoke(low,(x,y,l,m,c)=>{if(y>OY+14)return;
    const near=max(a>0&&h<0?clamp(1.05-hypot(x-MX,y-MY)/86):0,h>0&&h<22?clamp(1.2-hypot(x-TX,(y-OY+34)*1.1)/128)*(1-h/22):0),e=near+(grain(x*2.5+70,y*2.5)-.5)*.5-abs(l-.45)*.35;
    put(c===2&&x>TX+30?front:back,x,y,e>.42?FIRE[e>.84?5:e>.64?4:e>.52?3:2]:c===1?STONE[l>.76?4:l>.42?3:l>.12?2:1]:c===2?STONE[l>.8?3:l>.44?2:l>.14?1:0]:SMOKE[l>.9?4:l>.6?3:l>.24?2:1],m);});

  // ---- the hole it makes
  if(h>0){
    const heat=clamp(1-h/78),open=min(1,(h+.6)/2.2);
    for(let j=-13;j<=14;j++)for(let i=-76;i<=76;i++){const d=(i/(72*open))**2+(j/12.4)**2,w=grain(i*2.2+30,j*5);if(d+w*.34>1.1)continue;const e=heat**1.35*(1.2-d)-w*.42;put(back,TX+i,OY+2+j,e>.05?FIRE[clamp(round(e*7.6),1,8)]:d>.74?STONE[j<0?0:3]:ROCK[w>.6?1:0],end*(d>.9?.75:.95));}
    for(const c of P.cracks)seam(back,c,TX,OY+2,.24,30,h,62,FIRE.slice(0,8),STONE[0],STONE[3],end);
    shine(TX,OY-2,112,.52*heat,1.5);
  }
  // slabs of the floor thrown up on edge round it, and the pieces of the rock itself lying in the middle
  const slab=(f,x,y,w,r,T,k)=>{const X=cos(r)*w,Y=sin(r)*w;poly(f,[[x-X,y-Y],[x+X,y+Y],[x+X*.84-Y*.34,min(OY+12,y+Y+T)],[x-X*.78-Y*.34,min(OY+12,y-Y+T+2)]],(i,j)=>{const d=(j+.5-y)*cos(r)-(i+.5-x)*sin(r),z=grain(i*3.6+k*90,j*4),glow=h<26&&abs(i-TX)<abs(x-TX)-w*.1&&z>.3+h/40;return glow?FIRE[clamp(round(6-h*.16),2,6)]:d<1.6?STONE[4]:d<3.2?STONE[3]:STONE[clamp(round(2.4-(d-3)*.16+(z-.5)*1.4),0,3)];},end);};
  if(h>0){
    for(const p of P.slabs){const b=h-p.at+.7;if(b<=0)continue;const u=min(1,b/3.4),e=u*(2-u),over=exp(-max(0,b-3.4)/4)*cos(b*.9)*.18;slab(p.z<0?back:front,TX+p.x*(.72+.28*e),OY+p.z-p.up*e*(1+over)-abs(sin(p.tip))*p.w*.7*e,p.w,p.tip*(e+over),p.t,p.k);}
  }
  // a broken piece of rock: flat faces round a flat crown, each turned to the light in its own way, and cracks that glow
  const lumpy=(f,x,y,r,turn,k,heat,s,lead)=>{
    const m=7+s%3,C=[],R=ceil(r*1.25)+1;for(let i=0;i<m;i++){const b=turn+(i+.34*sin(s*5.1+i*2.7))/m*TAU,l=r*(.92+.26*sin(s*2.3+i*4.1));C.push([cos(b)*l,sin(b)*l]);}
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      if(y+j>OY+10)continue;let w=1e9,l=0,id=0;for(let e=0;e<m;e++){const p=C[e],o=C[(e+1)%m],X=o[0]-p[0],Y=o[1]-p[1],L=hypot(X,Y),d=(X*(j-p[1])-Y*(i-p[0]))/L;if(d<w){w=d;id=e;l=(Y*.5-X*.86)/L*-1;}}
      if(w<-1)continue;if(w<0){put(f,x+i,y+j,lead?FIRE[i*UX+j*UY>0?6:2]:ROCK[0],k);continue;}
      const c=cos(-turn),n=sin(-turn),X=(i*c-j*n)/r,Y=(i*n+j*c)/r,g1=grain(X*17+s*9+90,Y*17+40),g2=grain(X*34+s*5+50,Y*34+90),crown=w>r*(.34+.1*sin(id*2.4+s)),face=(i*UX+j*UY)/r;
      const e=lead?heat*(face*1.05+.18)+(g2-.5)*.34:-1,crack=abs(g1-.5)<.03+.05*heat||abs(w-r*.36)<.5&&g2>.62;
      const tone=(crown?2.3:l>.45?3.4:l>0?2.7:l>-.5?1.5:.7)+(g2-.5)*1.5-(lead?.9:0);
      put(f,x+i,y+j,e>.34?FIRE[clamp(round(2.6+e*5.6),3,8)]:crack&&heat>.08?FIRE[clamp(round(1.4+heat*4.4+(g2-.5)*2),1,7)]:ROCK[clamp(round(tone),0,lead?2:4)],k);
    }
  };
  if(h>0)for(const p of P.lumps){const b=h-p.at;if(b<=0)continue;const jump=b<9?abs(sin(b*.7))*9*exp(-b/3.2):0;lumpy(p.y<3?back:front,TX+p.x*min(1,.4+b*.2),OY+p.y-p.r*.55-jump,p.r,p.a+min(b,9)*.12,end,clamp(1.15-h/84)*(h>84?0:1),p.s,0);if(h<70)shine(TX+p.x,OY-4,30,.36*(1-h/70));}

  // ---- the rock on its way
  if(a>0&&h<0){
    const x=MX,y=MY,r=14,L=min(112,S+10),flow=g*24,R=ceil(L)+26;
    // fire that the wind lays along it; none of it reaches back beyond the slit
    for(let j=-R;j<=36;j++)for(let i=-R;i<=36;i++){const s=-(i*UX+j*UY),e=i*UY-j*UX,u=max(0,s/L);if(s<-r-7||s>L)continue;const n1=grain(s*1.05-flow+(e>0?80:0),e*.45+g),w=(s<0?(r+7)*sqrt(max(0,1-(s/(r+7))**2)):(r+7)*(1-u*.72))*(.56+.66*n1)*(u<.68?1:(1-u)/.32),v=abs(e);if(v>w)continue;const n2=grain(s*1.6-flow*1.1+30,e*2.4),f=7.6-v/w*3.7-u*4.4+(n2-.5)*3.4+(s<-r*.5?1:0);if(f<.6||u>.4&&n2<u*.66-.14)continue;put(front,x+i,y+j,hot(f,1));}
    lumpy(front,x+UX*1.5,y+UY*1.5,r+1.5,g*.23,1,1,3,1);
    // the pressed air ahead of it
    for(let i=-30;i<=30;i++){const v=i/30,z=grain(i*4+g*23,8);if(z<.26+.4*abs(v))continue;const s=r+9-v*v*25;for(let d=0;d<(1-abs(v))*2.4;d++)put(front,x+UX*(s-d)-UY*i*.95,y+UY*(s-d)+UX*i*.95,FIRE[d?6:8],.95);}
    shine(x,y,104,.5);if(S>70)shine(x-UX*46,y-UY*46,74,.34);
    const k=smooth(6,18,a);shine(TX,OY,96*k+10,.46*k*k,1.7);
  }
  if(a>0){
    const L=[];for(const p of P.shed){const b=a-p.b-.5,u=b/p.life;if(b<=0||u>=1)continue;const d=along(p.b)-12+p.v*slow(b,.14);if(d<4)continue;L.push([FX+UX*d-UY*p.side*(.7+u*.8),FY+UY*d+UX*p.side*(.7+u*.8)+p.drift*b*.3-b*b*.03,p.r*(1.05-.35*u),max(0,u*1.3-.28),p.u+b*2,p.v2,round(255*clamp(p.heat-u*.95))]);}
    if(L.length)billow(L,(x,y,l,c)=>{const e=c/255+(l-.45)*.42;put(x>TX-70&&h>-3?front:back,x,y,hot(min(7,e*7.4)),e<.15?.7:1);},.6,3,.34);
    for(const p of P.sparks0){const b=a-p.b,u=b/p.life;if(b<=0||u>=1)continue;const d=along(p.b),at=s=>[FX+UX*d+p.vx*s,min(OY-1,FY+UY*d+p.vy*s+.16*s*s)],[x,y]=at(b),[X,Y]=at(max(0,b-1.3));trail(front,x,y,X,Y,1,v=>hot(7.4-u*4.4-v*2.4,1),u<.4?2:1);}
  }

  // ---- it strikes
  if(h>0){
    const f=t-62;
    for(const [at,far,hi,k0] of [[0,214,26,1],[4,150,13,.8]]){const u=(h-at)/20;if(u>0&&u<1){const r=30+(far-30)*(1-(1-u)**2.5);wall(TX,OY+2,r,.2,hi*(1-u)**1.3+3,(v,A)=>{const z=grain(A*58+at*7,h*2.6+v*18);if(u>.3&&z<(u-.3)*1.5||v>.5&&z<(v-.5)*1.6)return 0;const e=(1-u*2.7)-v*.55+z*.2;return e>.06?[FIRE[clamp(round(e*8),2,7)],k0]:[STONE[clamp(round(4-v*2.6+z-.5),1,4)],k0*.92*(1-smooth(.7,1,u))];});}}
    const L=[];for(const p of P.fire){const b=h-p.at,u=b/p.life;if(b<=0||u>=1)continue;const e=slow(b,.2);L.push([TX+p.vx*e+p.spin*b*.3,min(OY-p.r*.3,OY-20+p.vy*e-b*b*.03-b*.5),p.r*(.58+.62*(1-(1-min(1,b/5))**2))*(u>.6?1-(u-.6)*1.3:1),max(0,u*1.35-.34),p.u+b,p.v2,round(255*clamp(p.heat*(1.02-u*1.02)))]);}
    if(L.length)billow(L,(x,y,l,c)=>{if(y>OY+6)return;const e=c/255+(l-.45)*.44;put(front,x,y,hot(e*7.7),e<.15?.72:1);},.55,3,.36);
    if(f<3){const k=[.8,1.15,1.25][f],th=[1,.62,.28][f];for(const [grow,sh,c] of f<2?[[3,1,2],[.4,.86,4],[-2.8,.7,6],[-5,.52,8]]:[[.6,1,2],[-1,.8,4]])for(const p of P.rays){const l=p.l*k*sh,X=cos(p.a),Y=sin(p.a),b0=l*.28,z=p.w*th+grow,s0=[0,.08,.4][f]*l;if(z>.6)poly(front,[[TX+X*s0,OY-8+Y*s0],[TX+X*b0-Y*z,OY-8+Y*b0+X*z],[TX+X*l,OY-8+Y*l],[TX+X*b0+Y*z,OY-8+Y*b0-X*z]],(x,y)=>y<OY+3?FIRE[c]:0);}
      if(f<2){const r=f?25:34;for(let j=-r;j<=r;j++)for(let i=-r*1.3;i<=r*1.3;i++){const d=hypot(i/1.3,j)/r+(grain(i*3+f*40,j*3)-.5)*.24;if(d<1&&BY+2+j<OY+3)put(front,TX+i,BY+2+j,FIRE[d<.5?8:d<.74?7:d<.9?5:3]);}}}
    for(const p of P.sparks){if(h>=p.life)continue;const at=s=>[TX+p.vx*s,min(OY-1,OY-10-p.vy*s+.44*s*s)],[x,y]=at(slow(h,.07)),[X,Y]=at(slow(max(0,h-1.4),.07)),u=h/p.life;trail(front,x,y,X,Y,1,v=>hot(8-u*4.6-v*2.4,1),u<.4?2:1);}
    if(h>1.2){
      for(const p of P.grit){if(h>=p.life)continue;const [x,y]=toss(p.vx,p.vy,0,.86,.3,h),k=min(1,(p.life-h)/9);put(front,TX+p.x+x,OY-1-y,h<6?FIRE[5]:STONE[p.c],k);if(p.c>2)put(front,TX+p.x+x+1,OY-1-y,h<6?FIRE[3]:STONE[p.c-1],k);}
      for(const p of P.stones){if(h>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,3,.92,.28,h),k=min(1,(p.life-h)/12),X=TX+p.x+x,Y=OY-y-p.r*.62;if(X<12||X>W-12)continue;rock(front,X,Y,p.r,p.ph+p.turn*(b>2?26:h),p.s,h<(p.hot?14:4)?FIRE.slice(h<8?2:1):STONE,k);if(p.hot&&y>2&&h>3)for(let i=1;i<9;i++){const [u,v]=toss(p.vx,p.vy,3,.92,.28,max(0,h-i*.4));put(front,TX+p.x+u,OY-v-p.r*.6,FIRE[clamp(round(5-i*.5),1,5)],1-i/11);}}}
    for(const p of P.brands){if(h>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,14,.72,.16,h),u=h/p.life,k=1-smooth(.7,1,u),X=TX+x,Y=OY-y;if(X<14||X>W-14)continue;
      if(b<1)for(let i=0;i<24;i++){const [u2,v2]=toss(p.vx,p.vy,14,.72,.16,max(0,h-i*.17)),v=i*.23;put(front,TX+u2,OY-v2,hot(7-v,2),1-i/34);if(i<14)put(front,TX+u2,OY-v2+1,hot(5-v,1));}
      else{const hh=p.h*k*(.7+.6*grain(t*24+p.ph*30,9)),w=p.w*(.4+.6*k);for(let j=0;j<hh;j++){const v=j/hh,e=w*(v<.22?.45+.55*sqrt(v/.22):((1-v)/.78)**.85),c=X+sin(v*3.6-p.ph-g*.6)*w*.75*v;for(let d=-e-.5;d<=e+.5;d+=.8){const m=grain((c+d)*2.6+90,(OY-2-j)*1.7+t*7);if(v>.4&&m<(v-.4)*.7)continue;put(front,c+d,OY-2-j,hot(6.9-abs(d)/max(1,e)*2.7-v*2.7+(m-.5)*2.6,2));}}for(let i=-3;i<=3;i++)put(front,X+i,OY-1,ROCK[0],k*2);if(k>.2)shine(X,OY-6,28,.32*k);}}
    for(const p of P.embers){const b=h-p.at,u=b/p.life;if(b<=0||u>=1||sin(b*.8+p.ph)<-.4)continue;const x=TX+p.x+p.vx*b+sin(b*.17+p.ph)*6,y=OY-p.y-p.up*slow(b,.018);put(front,x,y,FIRE[u<.35?6:u<.65?4:2]);if(u<.5)put(front,x+1,y,FIRE[u<.3?4:2]);}
    shine(TX,OY-30,200,h<1?.54:.58*exp(-h/9));
  }
  // two lights, the fire's and the circle's
  for(let y=1,o=W;y<H-1;y++)for(let x=0;x<W;x++,o++){const e=glow[o],v=veil[o];if(e+v<=.01)continue;const k=smooth(0,14,min(x,W-1-x,y,H-1-y)),c=i=>min(255,round((WARM[i]*min(1,e)+VIOLET[i]*min(1,v)*max(0,1-e*6.4))*k));if((e+v)*k>.01)front.light[o]=c(0)|c(1)<<8|c(2)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
