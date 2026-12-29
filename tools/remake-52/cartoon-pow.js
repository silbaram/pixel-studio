// A second drawing of explosions/cartoon-pow, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: an inked star, yellow outside and orange inside, slams in past its size and shudders; POW! drops in
// letter by letter, white going warm, with an ink edge and a deep red side; short lines and a ring fly out; at frame 20 it
// swells, turns and snaps shut, and little stars are left. The seven colours, the sizes, the beats; thirty-two frames, once.
// New: everything in it is rubber. Every point of the star is a spring of its own, long ones slow and short ones quick, so the
// outline ripples from the slam and calms down. A letter comes down stretched, lands flat and wide, jumps, and settles; the
// star gives under each landing. Fat balls of cloud are blown out from behind the star, held back by the air, and are sucked in
// again when it goes. The shade is printed in dots that grow towards the dark side.
// `halves` gives nothing behind and all of it in front; `render` puts the one over the other. Outside the thirty-two frames
// there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=368,H=288,LAST=32,CX=184,CY=144,IN=1.5,GO=19.8,END=24,N=28,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;
const SUN=ramp('#1a0e14 #6e1a12 #c8361a #f47a24 #ffc23c #fff07a #ffffff'),INK=SUN[0];
// the light it gives, taken from its own ink; no blue in it, so it does not bleach a pale ground
const LAMP=[(SUN[4]&255)*.4,(SUN[4]>>>8&255)*.36,2];
// the letters as strokes on a grid 32 wide and 40 high, and how far every cell lies from them; ink stands out 5 round it
const FAT=5.6,PAD=8,LETTERS=[['P',31,'5.6,34 5.6,6 20,6 25.4,10 25.4,16 20,20.6 7,20.6'],['O',34,'11,5.6 23,5.6 28.4,11 28.4,29 23,34.4 11,34.4 5.6,29 5.6,11 11,5.6'],['W',42,'5.6,5 9.8,34 13,34 21,15 29,34 32.2,34 36.4,5'],['!',15,'7.6,4.6 7.6,20','7.6,33.6 7.7,33.6']].map(([c,wide,...L])=>{
  const S=L.map(l=>l.split(' ').map(p=>p.split(',').map(Number))),w=wide+PAD*2,h=40+PAD*2,sd=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let d=99;for(const l of S)for(let i=1;i<l.length;i++){const [ax,ay]=l[i-1],bx=l[i][0]-ax,by=l[i][1]-ay,X=x-PAD+.5-ax,Y=y-PAD+.5-ay,k=clamp((X*bx+Y*by)/(bx*bx+by*by||1));d=min(d,max(abs(X-bx*k),abs(Y-by*k))*.45+hypot(X-bx*k,Y-by*k)*.55);}sd[y*w+x]=d-(c==='!'&&y-PAD<24?FAT+1.6-(y-PAD)*.13:FAT);}
  return {wide,w,h,sd};
}),LONG=LETTERS.reduce((s,l)=>s+l.wide+3,-3);

const plan=keep(seed=>{
  const q=dice(seed,311);
  return {
    turn:q.in(-.14,-.06),
    points:Array.from({length:N},(_,i)=>{const long=i%2===0;return {r:long?q.in(.86,1.05):q.in(.51,.6),amp:long?q.in(.12,.22):q.in(.05,.12),beat:long?q.in(.95,1.25):q.in(1.5,2),calm:long?q.in(3.6,5):q.in(2.2,3.2),ph:q.in(-.4,.4)};}),
    balls:Array.from({length:15},(_,i)=>({a:(i+q.in(.15,.85))/15*TAU,far:q.in(68,84),r:i%2?q.in(24,31):q.in(17,24),at:IN+q.in(-.2,1.1),calm:q.in(2.4,3.6),u:q()*256,late:q.in(-1.2,.6)})),
    lines:Array.from({length:16},(_,i)=>({a:(i+q.in(.2,.8))/16*TAU,r:q.in(.92,1.08),long:q.in(18,32),at:q.in(0,1.8)})),
    sparks:Array.from({length:24},()=>{const v=q.in(12,24),a=q()*TAU;return {vx:cos(a)*v,vy:sin(a)*v,x:cos(a)*28,y:sin(a)*20,life:q.in(3.6,9),ink:q()};}),
    stars:Array.from({length:14},(_,i)=>{const a=(i+q.in(.1,.9))/14*TAU,v=q.in(4,9.6);return {x:cos(a)*40,y:sin(a)*30,vx:cos(a)*v,vy:sin(a)*v-1.4,life:q.in(7,12),s:q.in(3.4,7),turn:q.in(-.35,.35),ph:q()*TAU,ink:q()<.35?6:q()<.55?5:4};}),
  };
});

export function halves(n,seed=5){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),f=front,g=t-IN,out=t-GO;
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const star=(f,x,y,s,k,a,b)=>{const r=round(s);for(let i=-r;i<=r;i++){const c=abs(i)*2<=r?a:b,q=k*(1-abs(i)/(r+1)*.55);put(f,x+i,y,c,q);if(i)put(f,x,y+i,c,q);}};

  // when each letter lands, and what the star feels of it
  const lands=LETTERS.map((_,i)=>IN+1.2+i*1.5+2.4),dent=lands.reduce((s,a)=>s+(t>=a?exp(-(t-a)/1.6)*cos((t-a)*1.6):0),0);
  const shut=clamp(out/(END-GO)),size=t<IN?.25+.6*clamp((t+.4)/IN):out<0?1+.22*exp(-g/2.1)*cos(g*1.32)-.035*dent:max(0,1+.26*sin(min(1,shut*1.9)*PI*.5)*(1-shut)-shut**2.4*1.02),shake=t<9&&t>=IN?(1-t/9)*4.4:0,sx=round(sin(t*3.23)*shake),sy=round(cos(t*2.77)*shake+dent*2.2),turn=P.turn+(out>0?.1*out+.025*out*out:0),X0=CX+sx,Y0=CY+sy;

  // the cloud: balls blown out from behind the star, inked, lit from above, and drawn back in at the end
  if(t>=IN&&t<END+1){
    const live=P.balls.map(b=>{const a=t-b.at;if(a<0)return null;const go=1-exp(-a/b.calm),back_=smooth(0,1,clamp((out-b.late)/3.6)),far=b.far*(.34+.76*go+.1*exp(-a/3)*sin(a*1.1))*(1-back_),r=b.r*(1-exp(-a/1.9))*(1+.13*exp(-a/3.2)*cos(a*1.25))*(1-back_*.9);return r<2?null:{x:X0+cos(b.a)*far,y:Y0+sin(b.a)*far*.84-a*.18,r,u:b.u};}).filter(Boolean);
    for(const pass of [0,1])for(const b of live){const R=b.r+(pass?0:3);for(let j=-ceil(R);j<=R;j++)for(let i=-ceil(R);i<=R;i++){
      const a=atan2(j,i),lump=1+.022*sin(a*3+b.u),d=hypot(i,j)/lump;if(d>R)continue;
      if(!pass){put(f,b.x+i,b.y+j,INK);continue;}
      const l=(-i*.45-j*.9)/b.r+(grain((i+90)*1.3+b.u,(j+90)*1.3)-.5)*.16;put(f,b.x+i,b.y+j,SUN[l>-.18?6:l>-.62?5:4]);
    }}
  }

  // the star: a red side under it, an ink edge, dots that swell towards its dark side, an inked heart, a hot middle
  if(size>.02){
    const R=100*size,rad=P.points.map(p=>p.r*(1+(g>0?p.amp*exp(-g/p.calm)*cos(g*p.beat+p.ph):0)+(out>0?-.1*shut:0))),reach=ceil(R*1.32+12);
    const edge=(dx,dy)=>{const Y=dy/.82,u=wrap((atan2(Y,dx)-turn)/TAU,1)*N,i=floor(u)%N,k=u-floor(u);return hypot(dx,Y)/(rad[i]+(rad[(i+1)%N]-rad[i])*k);};
    const side=round(7*min(1,size));
    for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i++){
      const e=edge(i,j);
      if(e>R+5){if(e<R+44&&side>2){const e2=edge(i-side,j-side);if(e2<=R+4)put(f,X0+i,Y0+j,e2>R+1?INK:SUN[2]);}continue;}
      let c;
      if(e>R)c=INK;
      else if(e>R*.68+4){const dark=(i*.6+j*.8)/R,s=6,a=wrap((i+j)*.7071,s)-s/2,b=wrap((i-j)*.7071,s)-s/2,dot=clamp((dark+.12)*3.4,0,2.7);c=dark<-.52&&e>R*.86&&e<R*.93?SUN[6]:hypot(a,b)<dot?SUN[4]:SUN[5];}
      else if(e>R*.68)c=INK;
      else if(e>R*.47+3*sin(i*.21)*cos(j*.19))c=(i*.6+j*.8)/R>.2&&wrap(i-j,5)<2?SUN[2]:SUN[3];
      else c=e<R*.17?SUN[6]:e<R*.3?SUN[5]:SUN[4];
      put(f,X0+i,Y0+j,c);
    }
    shine(X0,Y0,R*1.35,.34*min(1,size)+(t<3?.25:0),1.1);
  }

  // lines and the ring: thrown out, slowing, worn away from behind
  for(const p of P.lines){
    const u=(g-p.at)/9.6;if(u<=0||u>=1)continue;
    const r0=(92+48*(1-(1-u)**3))*p.r,L=p.long*(1-u),c=cos(p.a),s=sin(p.a)*.84;
    for(let i=0;i<L;i++){const k=i/L,h=k<.6?1:0;for(let d=-h;d<=h;d++)put(f,CX+c*(r0+i)-s*d,CY+s*(r0+i)+c*d,k<.5?SUN[6]:SUN[4]);put(f,CX+c*(r0+i)-s*(h+1),CY+s*(r0+i)+c*(h+1),SUN[1],.6);}
  }
  if(g>0&&g<7.4){const u=g/7.4,r=60+72*(1-(1-u)**3),w=max(1,6*(1-u));for(let j=-134;j<=134;j++)for(let i=-134;i<=134;i++){const d=abs(hypot(i,j)-r);if(d<w/2+1&&(u<.45||wrap(atan2(j,i)*7+3*sin(atan2(j,i)*3),1)>u*1.1-.25))put(f,CX+i,CY+j,d<w/2?SUN[u<.4?6:5]:SUN[3],d<w/2?1:.5);}}

  // the word, letter by letter
  let x=-LONG/2;
  LETTERS.forEach((l,i)=>{
    const a=t-(IN+1.2+i*1.5),mid=x+l.wide/2;x+=l.wide+3;if(a<=0)return;
    const land=a-2.4,away=clamp((out-i*.28)/(END-GO-1.1));if(away>=1)return;
    // stretched as it falls, flat as it lands, then a spring about its foot
    const hop=land<0?0:exp(-land/2.7)*cos(land*1.18),tall=(land<0?1.42-.1*a:1-.4*hop)*(away?1+.3*sin(min(1,away*2)*PI)*(1-away)-away**2:1),wide=(land<0?.76:1+.3*hop)*(away?1-away**2*.9:1),drop=land<0?-58*(land/2.4)**2:-9*max(0,exp(-land/3)*sin(land*1.18)),tilt=(i-1.5)*.05+(land<0?0:(i&1?-1:1)*.11*exp(-land/3.4)*cos(land*.9))+away*(i-1.5)*.2;
    if(tall<.08||wide<.08)return;
    const ox=X0+mid*(1-away*.7),oy=Y0+21-i*3+drop+away*12,c=cos(tilt),s=sin(tilt),RX=ceil(l.wide*.8+18),deep=5;
    const at=(dx,dy)=>{const u=(dx*c+dy*s)/wide+l.wide/2+PAD,v=(dy*c-dx*s)/tall+40+PAD,p=floor(u),q=floor(v);return p<0||q<0||p>=l.w||q>=l.h?99:l.sd[q*l.w+p]*min(1,(wide+tall)/2);};
    const cells=[];for(let j=-ceil(46*tall+16);j<=20;j++)for(let i2=-RX;i2<=RX;i2++){let d=at(i2,j);if(d<=4){cells.push([i2,j,d]);continue;}for(let k=1;k<=deep;k++){d=at(i2-k,j-k);if(d<=3.4){cells.push([i2,j,d>2.3||k>deep-1?99:98]);break;}}}
    for(const [i2,j,d] of cells){const v=(j*c-i2*s)/tall+40;put(f,ox+i2,oy+j,d===98?SUN[1]:d>0?INK:d>-1.5&&at(i2+1,j+2)>0?SUN[3]:v<17?SUN[6]:v<27?SUN[5]:SUN[4]);}
  });

  // sparks of the slam, and the little stars it leaves
  for(const p of P.sparks){const a=g;if(a<0||a>=p.life)continue;const go=v=>{const s=(1-exp(-v*.09))/.09;return [CX+p.x+p.vx*s,CY+p.y+p.vy*s+.25*v*v];},[x1,y1]=go(a),[x2,y2]=go(max(0,a-.8)),u=a/p.life,L=max(1,round(hypot(x1-x2,y1-y2)));for(let i=0;i<=L;i++)put(f,mix(x1,x2,i/L),mix(y1,y2,i/L),SUN[u<.4?6:p.ink<.5?4:3],1-i/L*.5);}
  if(out>=0)for(const p of P.stars){
    const a=out-.4;if(a<0||a>=p.life)continue;
    const s=(1-exp(-a*.16))/.16,u=a/p.life,r=p.s*(1-u*u)*(a<1?1.3:1),x1=CX+p.x+p.vx*s,y1=CY+p.y+p.vy*s+.16*a*a,ph=p.ph+p.turn*a;
    for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){const d=hypot(i,j),k=abs(wrap((atan2(j,i)-ph)/TAU*5,1)-.5)*2,e=r*(.42+.62*k**1.3);if(d<=e+1.4)put(f,x1+i,y1+j,d>e?SUN[1]:d<e*.45?SUN[6]:SUN[p.ink]);}
    shine(x1,y1,r*2.6,.3*(1-u));
  }
  // the glint where it struck
  if(g>0&&g<4)star(f,X0+68,Y0-44,13*(1-g/4)+1,1,SUN[6],SUN[5]);
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=5){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
