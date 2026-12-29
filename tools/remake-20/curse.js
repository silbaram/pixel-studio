// A curse falls in four beats. The light runs from the crown down the figure,
// then the very seams that caught that light divide the bone into tumbling pieces.
import {clamp,dice,glow,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=224,H=248,X=112,Y=96,FLOOR=216;
const {min,max,abs,sqrt,cos,sin,hypot,floor,ceil,round,exp,PI}=Math,T=2*PI;
const C=ramp('#0d0823 #211139 #34165b #4c1e89 #7133bf #a35bf0 #d292ff #edd3ff #fff6ff');
const K=ramp('#150d28 #382256 #58417a #7b649f #a08ac0 #c2b1db #e0d5f3 #fff6ff');
const amethyst=[142,63,244],lilac=[204,126,255];
const pulse=(x,c,w)=>exp(-(((x-c)/w)**2));
function spot(f,x,y,r,c,a=1,ry=r){
  for(let j=ceil(y-ry);j<=y+ry;j++)for(let i=ceil(x-r);i<=x+r;i++){
    if(((i-x)/r)**2+((j-y)/ry)**2<=1)dot(f,i,j,c,a);
  }
}
function star(f,x,y,r,a){
  for(let j=-floor(r);j<=r;j++){
    const b=abs(j)/r;
    dot(f,x,y+j,C[b<.36?8:6],a*(1-.57*b));
    if(j&&b<.78)dot(f,x+j,y,C[b<.32?8:6],a*(1-.63*b));
  }
  if(r>2)glow(f,x,y,r*2.5,lilac,.32*a);
}

// A small relief in bone tones. The sockets slope down toward the bridge.
function bone(x,y){
  const u=abs(x),v=y+4,sk=(u/19.2)**2+(v/16.3)**2;
  const cheek=((u-12)/5.7)**2+((y-6)/4.4)**2;
  const jaw=u<10.6-.12*(y-9)&&y>7&&y<18.6-.019*x*x;
  if(sk>=1&&cheek>1&&!jaw)return -1;
  const brow=1.6-.36*(u-7),eye=((u-8.5)/6.1)**2+((y-brow)/(y<brow?3.1:5.5))**2;
  if(eye<1)return eye<.76?0:1;
  if(y>5.4&&y<10.3&&u<.64*(y-4.5)&&y<9+.76*u)return 0;
  if(y>=11.6&&u<11){
    const gap=(u+.45)%4;
    if(u>8.8&&y>14.1)return -1;
    if(gap<1.04&&y>11.9+cos(u*2))return 1;
    return y>16-.014*x*x||u>8.8?3:gap<2.1?6:5;
  }
  if(cheek<1&&y>=4.4&&u>9)return y>7.3?2:y<5.6?6:x<0?5:4;
  if(y<1.9&&eye<1.52&&u>2)return y<brow-3?7:3;
  if(eye<1.37&&y>0)return 3;
  const z=sqrt(max(0,1-sk)),l=.77*z-.38*x/19-.54*v/16;
  if(x>13&&sk>.84)return 5;
  if(u<3&&y>=0&&y<6)return x<=0?6:4;
  return clamp(floor(3.85+3.17*l),2,7);
}
const layout=keep(seed=>{
  const rnd=dice(seed,2031);
  // Fracture cells share the same crooked boundary before and after break-up.
  const pieces=[];
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
    const x=i*8+rnd.in(-2.7,2.7),y=j*8+rnd.in(-3,3);
    pieces.push({x,y,dx:.135*x+rnd.in(-.9,.9),dy:rnd.in(-4.1,-.4)+y*.084,
      spin:rnd.in(.1,.36)*(x<0?-1:1),lane:rnd.in(-5,6),cells:[],life:rnd.in(31,40)});
  }
  const pool=new Map();
  for(let y=-22;y<=20;y++)for(let x=-21;x<=21;x++){
    let col=bone(x,y);if(col<0)continue;
    if([bone(x+1,y),bone(x-1,y),bone(x,y+1),bone(x,y-1)].includes(-1))col=0;
    const px=x+.76*sin(1.4*y)+.47*cos(3*x+y),py=y+.63*sin(1.17*x-y*.5);
    let score=1e6,part;
    for(const p of pieces){
      const d=(p.x-px)**2+(p.y-py)**2;
      if(d<score){score=d;part=p;}
    }
    const cell={x,y,col,part,split:clamp(.024*(y+20)+abs(x)*.014-.19+rnd.in(-.055,.055))};
    pool.set(x+y*48,cell);part.cells.push(cell);
  }
  for(const [i,c] of pool)c.seam=[pool.get(i-1),pool.get(i-48)].some(k=>k&&k.part!==c.part);
  for(const p of pieces){
    const k=clamp(p.cells.length/80);
    p.dx*=1.13-.43*k;p.spin*=1.45-.69*k;
    p.hit=(-p.dy+sqrt(p.dy*p.dy+.98*(FLOOR-Y+p.lane-4-p.y)))/.49;
    p.life=min(41,max(p.life,p.hit+8));
    // Limit horizontal travel by increasing air resistance for fast chips.
    const limit=(98-abs(p.x))/(p.hit+.25);
    p.dx=limit*Math.tanh(p.dx/limit);
  }
  const orbit=Array.from({length:38},(_,i)=>({a:rnd()*T,r:rnd.in(46,91),start:rnd.in(-4,9),w:rnd.in(.78,1.2),big:i<6}));
  const embers=Array.from({length:58},(_,i)=>({a:T*(i+rnd())/58,v:rnd.in(2.1,5.9),life:rnd.in(8,19),
    from:rnd.in(20,58),side:i%2?1:-1,h:rnd.in(.7,1.6),noise:rnd()*T}));
  return {pieces:pieces.filter(p=>p.cells.length),pool,orbit,embers};
});

// The violet wash is the only visible part of this bowed, hooded figure.
// Anchor the boots. A recoil passes through the knees and spine into the head.
function victim(f,n){
  const a=1-smooth(65,83,n);if(n<18||a<=0)return;
  const mask=new Uint8Array(76*96),cx=38;
  const bow=smooth(17,23,n)*(1-smooth(56,83,n)),lean=bow*5+2*pulse(n,23,2.5);
  const waist=-34+6*bow,shoulder=waist-19,face=shoulder-11+2*bow;
  function limb(x,y,u,v,r,s,c){
    for(let j=floor(min(y-r,v-s)-1);j<=max(y+r,v+s)+1;j++)for(let i=floor(min(x-r,u-s)-1);i<=max(x+r,u+s)+1;i++){
      const t=clamp(((i-x)*(u-x)+(j-y)*(v-y))/max(.01,(u-x)**2+(v-y)**2));
      const w=mix(r,s,t),dx=i-mix(x,u,t),dy=j-mix(y,v,t),d=hypot(dx,dy);
      if(d<=w+.75)mask[(j+84)*76+cx+i]=d>w-.5?1:clamp(c+floor((-.5*dx-.74*dy)/w*2),2,6);
    }
  }
  limb(5,waist,12,-17,5,4,3);limb(12,-18,11,-5,4.5,3.7,3);
  limb(10,-3,18,-2,4,2.2,3);
  limb(-4,waist,-9+7*bow,-18,6,4.8,4);limb(-9+7*bow,-17,-10,-5,5,3.6,4);
  limb(-10,-3,-2,-2,4.4,2.2,4);
  limb(lean+6,shoulder,14,-35,5,4,3);limb(14,-35,17,-28,3.8,3,3);
  limb(0,waist+4,lean,shoulder,9.7,10.5,4);
  limb(-8,waist,8,waist-2,2,2,3);
  limb(-4+lean,shoulder,lean+1,face,11.2,9.4,4);
  limb(lean+4,face+1,lean+10,face+6,6,3.2,2);
  limb(lean+5,face+2,lean+9,face+3,1,.7,6);
  limb(lean-8,shoulder,-12,shoulder+14,6,4.4,4);
  limb(-12,shoulder+14,lean+3,shoulder+6,4.4,3.7,5);
  limb(lean+3,shoulder+6,lean+7,shoulder+2,3.6,3,5);
  const front=-78+85*smooth(17,29,n),band=-80+((n-19)*3.9)%105;
  for(let j=-79;j<3;j++)for(let i=-22;i<23;i++){
    const k=(j+84)*76+cx+i,c=mask[k];if(!c)continue;
    const d=front-j+2.9*sin(i*.39+n*.41)+1.75*cos(i*.86-n*.49);if(d<0)continue;
    const eye=j===round(face+2)&&i>lean+4&&i<=lean+9;
    const edge=!mask[k-1]||!mask[k+1]||!mask[k-76]||!mask[k+76];
    const light=abs(j-band+3*cos(i*.26))<1.8&&n>31;
    const shade=eye?7:d<1.6?7:edge?(cos(n*.34-j*.14+i*.18)>.1?6:4):min(7,max(1,c-1)+(light?2:0));
    dot(f,X+i,FLOOR+j,C[shade],a*(edge?.94:.87)*smooth(0,1.35,d));
  }
  glow(f,X,FLOOR-37,49,amethyst,.22*a*smooth(22,32,n),.94);
  glow(f,X,FLOOR,35,amethyst,.27*a*smooth(27,35,n),.2);
}

function gather(f,S,n){
  const u=n/17,fade=smooth(-1,5,n);
  glow(f,X,Y,26+34*u,amethyst,.17+.42*u);
  for(const p of S.orbit){
    if(n<p.start)continue;
    const q=(n-p.start)/(17-p.start),a=3.7*p.w*q+p.a;
    for(let j=p.big?29:4;j>=0;j--){
      const z=q-j*(p.big?.008:.014);
      if(z<0)continue;
      const b=a+(z-q)*p.w*3.7,d=p.r*(1-z*z)+4;
      const x=X+cos(b)*d,y=Y+sin(b)*d*.82;
      const k=clamp(z*6)*fade*(1-j/(p.big?30:5));
      if(p.big){
        const wide=.56+3*k*sin((1-j/30)*PI*.8);
        spot(f,x,y,wide,C[j<6?6:j<15?4:3],k*.88);
        dot(f,x-cos(b)*wide*.55,y-sin(b)*wide*.55,C[7],k*.83);
      }else dot(f,x,y,C[j<2?7:5],k);
      if(!j&&p.big)star(f,x,y,2+q*2,k);
    }
  }
  const r=68*(1-u*u)+3;
  for(let i=0;i<ceil(8*r);i++){
    const a=i*T/ceil(8*r),k=cos(4*a-9*u);
    if(k<-.8)continue;
    const d=r+1.6*sin(3*a-9*u);
    dot(f,X+d*cos(a),Y+d*sin(a),C[k>.78?7:4],fade*.88);
    if(k>0)dot(f,X+(d-3)*cos(a),Y+(d-3)*sin(a),C[4],fade*.72);
  }
}

function shock(f,S,t){
  if(t>=20)return;
  const power=1-smooth(0,9,t);
  glow(f,X,Y,78,amethyst,.8*power);
  if(t<5){
    for(const side of [-1,1])for(let i=0;i<66;i++){
      const r=i/66,d=side*(i+12),width=1+floor(6*(1-r)**3);
      for(let j=-width;j<=width;j++){
        dot(f,X+d,Y+j,C[abs(j)<.9?8:5],(1-r*r)*power);
        dot(f,X+j,Y+d*.88,C[abs(j)<.9?8:5],(1-r*r)*power);
      }
    }
  }
  for(const p of S.embers){
    const a=p.a,q=t/p.life;if(q>=1)continue;
    const d=16+p.v*t*(1-.4*q);
    for(let i=0;i<7;i++){
      const r=d-i*(1-q);
      dot(f,X+cos(a)*r,Y+sin(a)*r-1.3*t+.07*t*t,C[i<2?7:5],(1-i/7)*(1-q));
    }
  }
  if(t<2||t>12)return;
  const h=(t-2)/10,r=23+52*(1-(1-h)**3);
  for(let i=0;i<620;i++){
    const a=i*T/620,k=.38*sin(7*a)+.27*sin(21*a+.6*t)+.35*cos(3*a);
    if(k+.98<h*1.35)continue;
    const d=r+1.5*k,x=cos(a),y=sin(a);
    for(let j=-1;j<4*(1-h);j++)dot(f,X+(d-j)*x,Y+4+(d-j)*y,C[j<0?3:j===0?8:5],1-h*h);
  }
}

function haunt(f,S,n){
  if(n<=19)return;
  for(const p of S.embers){
    let t=n-p.from;if(t<0||t>p.life)continue;
    const k=1-t/p.life;
    if(p.life<11){
      const x=X+p.side*(3+sin(p.a)*6),y=Y+17+t*(2.7+.08*t);
      spot(f,x,y,1.3,C[6],k,2.2);dot(f,x,y,C[8],k);
    }else{
      const x=X+p.side*(9+1.1*t+sin(p.a+.31*t)*4),y=Y-1-t*p.h*2;
      if(p.h<1.1)spot(f,x,y,1+4*(1-k),C[4],k*.42);
      else star(f,x,y,1+1.8*k,k);
    }
  }
  const fade=smooth(19,25,n)*(1-smooth(57,65,n));
  if(!fade)return;
  // A droplet always finds the hood. Two unequal curls peel off the rim.
  for(let j=0;j<2;j++){
    const u=((n+8*j)%16)/16,fall=u*u*30,x=X+sin(n*.26+j*PI)*3;
    for(let i=0;i<11;i++){
      const v=i/11,dx=(1-v)*sin(i*.48-n*.37+j)*1.7;
      dot(f,x+dx,Y+18+fall-i*u,C[i<3?7:5],fade*(1-v)*(.94-.8*u*u));
    }
    glow(f,x,Y+18+fall,9,amethyst,.36*fade);
  }
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const h=(j===0?55:j===1?37:26)+6*sin(n*.26+s*1.9+j);
    for(let i=0;i<h;i++){
      const u=i/h,a=n*.31+s*1.4+j*2.1-u*5.8;
      const d=sin(a)*(2+u*6)+sin(a*2)*u*2.5;
      const x=X+s*(21+5*sin(PI*u)+j*4+d-7*u),y=Y+11-i-j*5;
      const k=sin(PI*u)**.63*fade;
      const r=1+(j===0?4:1.7)*k*(1+.44*cos(a*1.81));
      for(let l=-floor(r);l<=r;l++){
        const b=s*l/r;
        dot(f,x+l,y,C[b<-.59?5:b<-.16?4:3],k*(j?.52:.9)*(1-.44*abs(b)));
      }
    }
  }
}
function mask(f,S,n){
  const t=n-17,stamp=1-smooth(0,3,t),q=max(0,t-2.5);
  const split=smooth(51,60,n),flash=1-smooth(0,2.5,t);
  const sx=1+.14*exp(-q*.58)*sin(q*1.56)+.54*stamp;
  const sy=1-.18*exp(-q*.55)*sin(q*1.56)+.54*stamp;
  const dx=X+round(1.55*split*sin(n*2.14)),dy=Y+round(2.2*sin(.166*q)-7*stamp);
  glow(f,dx,dy,43,amethyst,.41+.12*sin(n*.4));
  for(let y=-ceil(22*sy);y<=22*sy;y++)for(let x=-ceil(21*sx);x<=21*sx;x++){
    const b=S.pool.get(round(x/sx)+48*round(y/sy));if(!b)continue;
    const cut=b.seam&&split>b.split&&b.col>0;
    let c=cut?(split-b.split<.18||n>=59?C[7]:C[1]):K[b.col?min(7,b.col+(b.col<6&&flash>.43?1:0)):0];
    const i=(dx+x)+(dy+y)*W;
    f.color[i]=c;f.light[i]=0;
  }
  for(let side of [-1,1]){
    const ex=dx+side*8*sx,ey=dy+2*sy;
    const k=.32+.68*smooth(19,23,n);
    for(let j=0;j<3;j++){
      const h=k*(j===0?18+4*sin(n*.43+side):8+3*cos(n*.53+j))* (1+split*.23);
      for(let i=0;i<h;i++){
        const u=i/h,v=1-u;
        const x=ex+side*((j===0?0:j===1?3:-2)+3*u+sin(i*.36-n*.52+side)*2.4*u);
        spot(f,x,ey-i,.55+v*(j?1.1:2.2),C[u>.7?4:u>.34?5:6],v**.36);
        if(!j)dot(f,x,ey-i,C[u>.46?6:8],v);
      }
    }
    glow(f,ex,ey,11,lilac,.65*k);
    star(f,ex,ey,3.2,1);
  }
}

// Rigid fragments keep their cut edges. Long pieces turn slowly. After contact
// their horizontal speed drops, while hot ash continues to rise above them.
function breakApart(f,S,n){
  const t=n-59,fade=1-smooth(22,41,t);
  glow(f,X,Y,47,amethyst,.56*(1-smooth(0,8,t)));
  for(const p of S.pieces){
    if(t>=p.life)continue;
    const a=max(0,t-p.hit),q=min(p.hit,t),k=1-smooth(min(p.life-5,p.hit+1),p.life,t);
    const ang=p.spin*(q+min(a,9)*.5),c=cos(ang),s=sin(ang);
    const dx=X+p.x+p.dx*(q-3*(q/p.hit)**2+min(a,9)*.31);
    const dy=Y+p.y+p.dy*q+.245*q*q-max(0,2.26*a-.26*a*a);
    if(a>0&&a<9)spot(f,dx-p.dx*a*.31,FLOOR+p.lane,2+a,C[4],k*.4*(1-a/9),.8+.11*a);
    const scale=(.64+.36*exp(-t*.18))*min(1,1.5*k);
    for(const b of p.cells){
      if(b.seam&&t>4)continue;
      const u=(b.x-p.x)*scale,v=(b.y-p.y)*scale;
      const x=dx+c*u-s*v,y=dy+s*u+c*v;
      const shade=clamp(b.col+round(1.7*sin(ang)-1.2*min(t/16,1)),1,7);
      dot(f,x,y,b.seam?C[4]:K[shade],k);
    }
  }
  for(const p of S.embers){
    const q=t/(p.life*1.65);if(q>=1)continue;
    const k=1-q;
    const d=10+p.v*t*.44*(1-.6*q),x=X+d*cos(p.a),y=Y+d*sin(p.a);
    if(p.h<1.13){
      const r=1+7*sin(PI*q);
      for(let j=0;j<6;j++){
        const z=j/6,spin=p.a+p.noise-t*.19+z*3.5;
        const xx=x+r*cos(spin),yy=y-t*.91+r*sin(spin);
        spot(f,xx,yy,r*(1-.73*z),C[j>3?5:j>1?3:2],k*(.26-.1*z),r*(.64-.4*z));
      }
    }else{
      const v=y-t*1.9+.186*t*t;
      if(v<FLOOR)star(f,x,v,.9+k*1.5,k*fade);
    }
  }
}

export function render(n,seed=9){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=102)return f;
  const S=layout(seed);
  if(n<17)gather(f,S,n);
  else {
    victim(f,n);
    shock(f,S,n-17);
    haunt(f,S,n);
    if(n<60)mask(f,S,n);
    else breakApart(f,S,n);
  }
  return f;
}
