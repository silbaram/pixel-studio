// A second drawing of arcane/arcane-missiles, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: five violet bolts leave the hand one after the other, each on a heading of its own, curl round and
// home in harder and faster; two strands twist behind each; four brackets close on the target and jump as each one lands; a
// flash, a cross, a ring, sparks and stars; the violets, the places, the sizes; fifty-three frames, once.
// New: a bolt is a thing with a point: a cut dart that rolls about its own length, so its faces catch the light by turns, and
// it always looks where it is going. What it leaves is laid in the air and stays there, opens out, rises a little and goes
// out; it is not dragged along. They land on the beats the target is struck on (0.77, 0.85, 0.95, 1.08 and 1.2 seconds), and
// what they throw off goes on the way they were going. The last one is the heaviest.
// The caster and the target are not drawn. `halves` gives the light behind the target and the rest in front; `render` puts the
// one over the other. Outside the fifty-three frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=480,H=232,LAST=53,HX=82,HY=128,TX=356,TY=132,FLOOR=176,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const ARC=ramp('#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff'),arc=v=>ARC[clamp(round(v),0,7)];
// the light it gives, taken from its own ink; little green in it, so it does not bleach a pale ground
const LAMP=[(ARC[4]&255)*.52,(ARC[4]>>>8&255)*.22,(ARC[4]>>>16&255)*.52];
const HITS=[23.1,25.5,28.5,32.4,36],FAN=[-1.05,.7,-.5,1.1,-1.4];

const plan=keep(seed=>{
  const q=dice(seed,337);
  // every bolt is flown once: it steers harder and goes faster the longer it has been under way
  const bolts=FAN.map((f,i)=>{
    const a=f+q.in(-.12,.12),v=q.in(4.3,5.5),X=TX+q.in(-6,6),Y=TY+q.in(-12,12),way=[[HX,HY]];let x=HX,y=HY,vx=cos(a)*v,vy=sin(a)*v;
    for(let k=1;k<400;k++){const g=k/4,dx=X-x,dy=Y-y,d=hypot(dx,dy);if(d<4)break;const go=5+.0207*g*g,turn=min(1,(.047+.0167*g)/4);vx+=(dx/d*go-vx)*turn;vy+=(dy/d*go-vy)*turn;x+=vx/4;y+=vy/4;way.push([x,y]);}
    return {from:1.5+i*3,way,roll:q()*TAU,turn:(q()<.5?-1:1)*q.in(.75,1.05),u:q()*256};
  });
  // the first to get there lands on the first beat, and so on: each one's time is stretched by a hair to fit
  bolts.map(b=>[b.from+b.way.length/4,b]).sort((a,b)=>a[0]-b[0]).forEach(([,b],i)=>{b.hit=HITS[i];b.big=i===4?1.36:1;b.rate=(b.way.length-1)/(b.hit-b.from);b.rank=i;
    b.at=v=>{const k=clamp((v-b.from)*b.rate,0,b.way.length-1),i0=min(b.way.length-2,floor(k)),e=k-i0,p=b.way[i0],r=b.way[i0+1];return [p[0]+(r[0]-p[0])*e,p[1]+(r[1]-p[1])*e];};
    // how far it has come by each quarter of a frame, so that the twist belongs to the place and not to the time
    b.far=[0];for(let k=1;k<b.way.length;k++)b.far.push(b.far[k-1]+hypot(b.way[k][0]-b.way[k-1][0],b.way[k][1]-b.way[k-1][1]));
    const [ex,ey]=b.way[b.way.length-1],[px,py]=b.way[max(0,b.way.length-8)],l=hypot(ex-px,ey-py);b.end=[ex,ey];b.dir=[(ex-px)/l,(ey-py)/l];
    const base=atan2(b.dir[1],b.dir[0]);
    b.shards=Array.from({length:round(20*b.big)},(_,k)=>{const on=k%5<3,a=on?base+q.in(-.85,.85):q()*TAU,v=q.in(5,14)*(on?1.05:.8)*b.big;return {vx:cos(a)*v,vy:sin(a)*v-2,life:q.in(5,14),fat:q()<.35};});
    b.stars=Array.from({length:7},()=>{const a=q.in(-PI,.3),v=q.in(2.6,8.4);return {vx:cos(a)*v,vy:sin(a)*v,life:q.in(8,15),s:q.in(1.6,4.4),ph:q()*TAU};});
    b.kick=Array.from({length:6},()=>{const [ax,ay]=b.way[min(4,b.way.length-1)],a=atan2(ay-HY,ax-HX)+q.in(-.7,.7),v=q.in(3.6,8.6);return {vx:cos(a)*v,vy:sin(a)*v,life:q.in(3.6,7)};});
    b.shed=Array.from({length:18},(_,k)=>({at:b.from+(k+q())/18*(b.hit-b.from),vx:q.in(-1.5,1.5),vy:q.in(-1.8,1.1),life:q.in(6,12),ink:q()<.5?6:5}));
  });
  return bolts;
});

export function halves(n,seed=3){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const star=(f,x,y,s,k,a,b)=>{const r=round(s);for(let i=-r;i<=r;i++){const c=abs(i)*2<=r?a:b,q=k*(1-abs(i)/(r+1)*.55);put(f,x+i,y,c,q);if(i)put(f,x,y+i,c,q);}};
  const trail=(f,x,y,X,Y,k,ink)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=L;i++)put(f,mix(x,X,i/L),mix(y,Y,i/L),ink(i/L),k*(1-i/L*.6));};

  // the lock: it closes, turns, and springs out at every blow
  const shut=smooth(0,6.6,t+.6),lock=shut*(1-smooth(35,44,t));
  if(lock>.02){
    const kick=P.reduce((s,b)=>{const g=t-b.hit;return s+(g>=0&&g<12?b.big*exp(-g/2.6)*cos(g*1.05):0);},0),r=18+22*(1-shut)**2+7*kick+(t>35?(t-35)*.9:0),spin=t*.05+1.1*(1-shut);
    for(let i=0;i<4;i++)for(let a=-.4;a<=.4;a+=.022){const b=spin+i*TAU/4+a,end=abs(a)>.33;for(let w=0;w<3;w++)put(front,TX+cos(b)*(r+w),TY+sin(b)*(r+w),w===1?arc(kick>.4?7:end?6:5):ARC[2],lock*(w===1?1:.7));if(end)for(let w=-3;w<0;w++)put(front,TX+cos(b)*(r+w),TY+sin(b)*(r+w),arc(kick>.4?7:5),lock*.9);}
    shine(TX,TY,26,.16*lock);
  }

  // what the bolts lay in the air behind them
  for(const b of P){
    if(t<=b.from)continue;
    const newest=min(t,b.hit);
    // cell by cell along the way it came, so that the line is whole however fast it went
    for(let i=max(0,floor((t-15-b.from)*b.rate));i<b.way.length-1&&i<(newest-b.from)*b.rate;i++)for(let l=hypot(b.way[i+1][0]-b.way[i][0],b.way[i+1][1]-b.way[i][1])||1,e0=0;e0<l;e0+=.85){
      const v=b.from+(i+e0/l)/b.rate,age=t-v,u=age/15;if(u>=1||age<0)continue;
      const [x1,y1]=b.way[i],[x2,y2]=b.way[i+1],nx=-(y2-y1)/l,ny=(x2-x1)/l,x=x1+(x2-x1)*e0/l,y=y1+(y2-y1)*e0/l,far=b.far[i]+e0,up=-.012*age*age,w=4.6*(1-u)**.8;
      for(let d=-w;d<=w;d+=.8){const e=abs(d)/w;if(u>.35&&grain(b.u+far*1.6,d*7+40)<(u-.35)*1.3)continue;put(front,x+nx*d,y+ny*d+up,arc(6.8-e*1.7-u*4.4),(1-u)*1.25*(e>.7?.75:1));}
      for(const s of [0,PI]){
        const ph=far*.115+b.roll+s,open=w+2+7*u,o=sin(ph)*open,z=cos(ph);if(z<-.35&&u<.4)continue;
        const fat=u<.4&&z>0?1:0;for(let d=0;d<=fat;d++)put(front,x+nx*(o+d),y+ny*(o+d)+up,arc(5.4+z*1.5-u*3.6),(1-u)*(z>0?1.2:.6));
      }
      if(e0===0&&!(i&3))shine(x,y,16*(1-u)+4,.3*(1-u));
    }
    for(const p of b.shed){const g=t-p.at;if(g<0||g>=p.life||p.at>b.hit)continue;const [x,y]=b.at(p.at),u=g/p.life,s=(1-exp(-g*.12))/.12;put(front,x+p.vx*s,y+p.vy*s,arc(p.ink-u*2),min(1,(1-u)*2));if(u<.35)put(front,x+p.vx*s+1,y+p.vy*s,arc(p.ink-1),1);}
  }

  // the hand: a flash at each launch and what is flicked off with it
  for(const b of P){
    const g=t-b.from;if(g<-1.5||g>8)continue;
    if(g<0){star(front,HX,HY,3+3*(1+g/1.5),1,ARC[7],ARC[5]);shine(HX,HY,22,.4);continue;}
    if(g<4){const u=g/4,r=4+15*(1-(1-u)**2);star(front,HX,HY,11*(1-u)+2,1-u*.6,ARC[7],ARC[5]);for(let a=0;a<TAU;a+=.05)if(grain(a*30,b.u+t*30)>u*.9)put(front,HX+cos(a)*r*.6,HY+sin(a)*r,arc(6.4-u*3),1-u*.6);shine(HX,HY,54*(1-u*.4),.75*(1-u));}
    for(const p of b.kick)if(g<p.life){const go=v=>(1-exp(-v*.2))/.2,s=go(g),e=go(max(0,g-.7));trail(front,HX+p.vx*s,HY+p.vy*s,HX+p.vx*e,HY+p.vy*e,min(1,(1-g/p.life)*2),v=>arc(6.8-v*3));}
  }

  // the darts: cut like a stone, rolling, sharp in front
  for(const b of P){
    if(t<b.from||t>=b.hit)continue;
    const [x,y]=b.at(t),[ax,ay]=b.at(t+.2),[cx,cy]=b.at(t-.2),l=hypot(ax-cx,ay-cy)||1,c=(ax-cx)/l,s=(ay-cy)/l,go=min(1,(t-b.from+.8)/3),nose=17*(.7+.3*go)*min(1.35,.75+l*.9),tail=9,half=6.2*(1.1-.1*go),roll=b.roll+t*b.turn,ridge=sin(roll)*.62,R=ceil(nose+4);
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const u=i*c+j*s,v=j*c-i*s;if(u>nose+1.5||u<-tail-1.5)continue;
      const w=u>0?half*(1-u/nose)**.85:half*(1+u/tail),e=abs(v);if(!(w>=0)&&e>1.4)continue;
      if(e>max(0,w)+1.4)continue;
      const f=v/max(.5,w),k=f<ridge?cos(roll)>0?6:5:cos(roll)>0?4.6:6.4;
      put(front,x+i,y+j,e>w?ARC[2]:abs(f-ridge)<.2&&w>1.6?ARC[7]:arc(k+(u>nose*.62?1:0)-(u<-tail*.45?1:0)),e>w?.85:1);
    }
    // two fins that turn with it
    for(const z of [0,PI]){const o=sin(roll+z)*(half+5),d=cos(roll+z);for(let k=0;k<8;k++){const u=-2-k,v=o*(1-k/11);put(front,x+u*c-v*s,y+u*s+v*c,arc(5+d*1.6-k*.2),d<-.3?.5:1);}}
    shine(x,y,46,.52);shine(x+c*4,y+s*4,14,.55);
  }

  // the blows: what is thrown off keeps the way of the bolt
  for(const b of P){
    const g=t-b.hit;if(g<0||g>=17)continue;
    const [x,y]=b.end,[dx,dy]=b.dir,m=b.big;
    if(g<5.6){const u=g/5.6,r=17*m*(1-u)**.8+2;for(let j=-ceil(r+3);j<=r+3;j++)for(let i=-ceil(r+3);i<=r+3;i++){const on_=i*dx+j*dy,e=hypot(i-dx*on_*.22,j-dy*on_*.22)/r*(1+.13*sin(atan2(j,i)*9+b.u)),hollow=hypot(i+dx*r*u*1.5,j+dy*r*u*1.5)<r*u*1.15;if(e>1.14||hollow)continue;put(front,x+i,y+j,e>1?ARC[3]:e>.8?ARC[4]:e>.62?ARC[5]:e>.4?ARC[6]:ARC[7],e>1?.75:1);}}
    if(g<8){const u=g/8,L=34*m*(1-u)+4;for(let i=-L;i<=L;i++){const e=abs(i)/L,h=e<.3&&u<.5?1:0;for(let d=-h;d<=h;d++){put(front,x+i,y+d,arc(7-e*3),1.1-e*.7);put(front,x+d,y+i*.62,arc(7-e*3),1.1-e*.7);}}}
    if(g<11){const u=g/11,r=(6+38*(1-(1-u)**3))*m,w=max(1,6*(1-u));for(let j=-ceil(r+4);j<=r+4;j++)for(let i=-ceil(r+4);i<=r+4;i++){const e=abs(hypot(i,j)-r);if(e>w/2+.7)continue;const a=atan2(j,i);if(u>.35&&grain(a*26+b.u,u*12+9)<(u-.3)*1.35)continue;put(front,x+i,y+j,arc((u<.3?7:6)-u*2.4-(e>w/2-.4?1.6:0)),1.2-u);}}
    for(const p of b.shards){if(g>=p.life)continue;const go=v=>{const s=(1-exp(-v*.075))/.075,Y=y+p.vy*s+.4*v*v;return [x+p.vx*s,Y>FLOOR-2?FLOOR-2-min(8,(Y-FLOOR+2)*.35)*max(0,1-v/p.life):Y];},[X,Y]=go(g),[X2,Y2]=go(max(0,g-.75)),u=g/p.life;trail(front,X,Y,X2,Y2,min(1,(1-u)*2.4),v=>arc(7-u*2.4-v*2.6));if(p.fat&&u<.5)put(front,X,Y+1,arc(5.4-u));}
    for(const p of b.stars){if(g>=p.life)continue;const s=(1-exp(-g*.11))/.11,u=g/p.life,tw=.55+.45*sin(g*1.1+p.ph);star(front,x+p.vx*s,y+p.vy*s+.03*g*g,p.s*(1-u)*tw+.5,min(1,(1-u)*2),ARC[7],ARC[5]);}
    shine(x,y,(118-g*4)*m*.8,.78*exp(-g/3.2));
    for(let i=-40;i<=40;i++)for(let j=-4;j<=3;j++){const e=(i/40)**2+(j/4.4)**2;if(e<1&&g<13)put(back,x+i,FLOOR-3+j,ARC[2],.45*(1-e)*(1-g/13)**2);}
  }
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=3){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
