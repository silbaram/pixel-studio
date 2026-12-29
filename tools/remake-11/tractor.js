// Hovering salvage pod. The rock schedule is driven by the source seed.
// The chassis, field, tumbling debris and disturbed soil use independent clocks.
import {Relief,block,clamp,dice,glow,grain,keep,mix,smooth,turn} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';
import {Rng} from '../../upstream/src/core/math.js';

const W=240,H=264,X=120,G=228,T=90;
const {sin,cos,abs,round,floor,ceil,sqrt,hypot,PI}=Math,TAU=2*PI;
const sea=ramp('#06161a #0b2e33 #11505a #1a7f84 #2bb5a8 #7ef0c8 #b0ffe3 #d6fff0 #ffffff');
const metal=ramp('#0d0f17 #1c2030 #2e3448 #4a5470 #7a86a8 #b8c4e0 #effcff');
const ore=ramp('#151321 #2e2838 #4a4258 #6d6480 #9a90aa #a4bcd4');
const aqua=[39,211,190],mint=[109,255,221];
const px=(f,x,y,c,k=1)=>{if(k>0)dot(f,X+x+.5,y+.5,c,k);};
const age=(n,t)=>(n-t+T)%T;
const plan=keep(seed=>{
  const source=new Rng(seed),rnd=dice(seed,17);
  const rocks=Array.from({length:7},(_,i)=>{
    const born=T*i/7+source.range(-1.8,1.8),r=source.range(16,50);
    const start=(i%2?0:PI)+source.range(-.45,.45),dir=source.sign();
    const size=source.range(4.8,8.8),angle=source.range(0,TAU),spin=source.range(-7,7);
    const axis=[rnd.in(-1,1),rnd.in(.35,1),rnd.in(-1,1)];
    const shape=block(rnd,size,{long:rnd.in(1,1.27),thick:rnd.in(1.05,1.52)});
    const chips=Array.from({length:11},()=>[rnd.in(-2.3,2.3),rnd.in(1.1,3.5),rnd.in(-4,4),rnd()]);
    return {born,r,start,dir,size,angle,spin,axis,shape,chips};
  });
  const motes=Array.from({length:53},(_,i)=>({at:rnd()*T,life:rnd.in(17,43),a:rnd()*TAU,
    radius:rnd.in(.14,.95),turns:rnd.in(.35,1.4),dust:i%3===0,offset:rnd()*9}));
  return {rocks,motes,phase:rnd()*TAU};
});

// A rotating row of windows sits under a stationary faceted dome.
function pod(f,t,y,power){
  const top=y-11;
  for(let j=-24;j<=12;j++)for(let x=-42;x<=42;x++){
    const u=x/41,v=(j+1)/10,d=u*u+v*v,z=sqrt(Math.max(0,1-u*u));
    const a=x/18,b=(j+9)/13,q=a*a+b*b;
    let c;
    if(j<-7&&q<=1){
      const edge=q>.8,reflection=abs(a+.4+.28*b);
      c=sea[edge?1:b>-.21?2:reflection<.09?8:reflection<.2?6:q>.65?5:a<0?4:3];
      if(b>-.3&&b<-.17)c=metal[1];
    }else if(j<=1&&d<1){
      const sheen=abs(u+.47+.19*v);
      const rib=abs(x)-round(23+1.7*(j+6));
      c=metal[d>.88?0:j>0?1:j===0?4:j===-1?2:j===-2?0:
        rib===0?1:rib===-1?5:sheen<.055?6:sheen<.19?5:u<-.12?4:u<.28?3:2];
      if(j===-3&&abs(u)<.91)c=metal[u<0?5:4];
    }else if(j>=2&&abs(x)<40-2.65*(j-1)){
      const edge=40-2.65*(j-1)-abs(x),panel=(abs(x)+round(1.5*j))%9;
      c=edge<1.7?metal[0]:j<=3?metal[1]:j===4?metal[3]:j===5?metal[0]:
        panel<2?metal[1]:j>8?sea[3]:metal[2];
    }
    if(j<=1&&j>=-1&&z>.2&&abs(x)>29)c=j===0?metal[5]:metal[0];
    if(c)px(f,x,top+j,c);
  }
  for(let x=-39;x<=39;x++){
    const a=x/39,h=sqrt(1-a*a);
    px(f,x,top-2-2*h,metal[abs(a+.5)<.16?6:4]);
    px(f,x,top+3+2*h,metal[0]);
    if(abs(x)%7===1&&abs(x)<32)px(f,x,top+6,metal[4]);
  }
  for(let i=0;i<9;i++){
    const x=(i-4)*8,k=.5+.5*cos(t*4-i*TAU/9);
    for(let j=-2;j<=2;j++)for(let v=0;v<=2;v++)px(f,x+j,top+v+1,
      abs(j)===2||v===2?metal[0]:sea[k>.84?7:k>.56?5:k>.24?3:2]);
    if(k>.65)glow(f,X+x,top+2,6,aqua,.5*k);
  }
  for(let x=-18;x<=18;x++)for(let j=-5;j<=5;j++){
    const d=(x/18)**2+(j/5)**2;
    if(d>1)continue;
    px(f,x,y+j,d>.8?metal[0]:d>.65?sea[4]:d>.47?sea[2]:d>.28?sea[6]:sea[8]);
  }
  glow(f,X,y+2,48,mint,.45+.4*power,.68);
  glow(f,X,y+2,19,mint,.43+.35*power);
}

// Broken ripples in the contact pool, then a chain of travelling elliptical waves.
function wave(f,y,r,k,t,front,base=false){
  const Ry=r*.17,steps=ceil(r*3.6);
  for(let i=0;i<=steps;i++){
    const a=PI*i/steps*(front?1:-1),s=sin(a),c=cos(a);
    const arc=cos(a*3+t*3)+.38*sin(7*a-t*5);
    const x=r*c,v=y+Ry*s;
    if(!front){
      px(f,x,v,sea[3],.67*k);continue;
    }
    px(f,x,v+1,sea[2],.67*k);
    px(f,x,v,sea[arc>.56?7:arc>-.53?6:4],k);
    if(arc>.63)px(f,x,v-1,sea[5],.55*k);
    if(base&&arc>.08)px(f,x*1.08,v+1.7*s,sea[4],k*.68);
  }
}
function pool(f,t){
  for(let y=-12;y<=12;y++)for(let x=-67;x<=67;x++){
    const d=hypot(x/66,y/11);
    if(d>1)continue;
    const ripple=sin(d*23+6*t+.8*sin(x*.17+3*t));
    const k=.25+.36*(1-d)+.09*ripple;
    px(f,x,G+y,sea[d>.85?3:ripple>.8?6:d<.5?5:4],k);
  }
  glow(f,X,G,87,aqua,.28,.28);
  wave(f,G,66,1,t,false,true);
}
function beam(f,y,t,phase){
  for(let j=y+2;j<=G;j++){
    const v=(j-y)/(G-y),r=mix(11,64,v);
    for(let x=-ceil(r)-1;x<=r+1;x++){
      const u=x/r,z=abs(u),edge=r-abs(x);
      const band=sin(18*u+phase+1.3*sin(t*2+v*3)+3*v);
      const flow=cos(31*v+6*t+.53*band);
      const shaft=cos(36*u+phase+sin(t+u*4)*1.6+5*v);
      if(edge<0){if(edge>-1.4)px(f,x,j,sea[2],.86);continue;}
      if(edge<1.6){px(f,x,j,sea[v<.16||flow>.7?7:5],.88);continue;}
      const depth=(1-z*z)*(1-v);
      let a=.1+.15*z**4+.31*depth*depth;
      if(shaft>.9)a+=.12*(.6+.4*flow);
      if(band>.66)a+=.13;
      if(flow>.9)a+=.06;
      px(f,x,j,sea[shaft>.96?5:band>.64?4:3],clamp(a));
      const focus=(1-smooth(.015,.34+.09*band,v))*(1-z*.7);
      if(focus>0)px(f,x,j,sea[6],focus*.84);
    }
    if((j-y)%18===0)glow(f,X,j,35,aqua,.17-.09*v,1.03);
    if((j-y)%8===0)for(const d of [-1,1])glow(f,X+d*r,j,11,aqua,.21);
  }
}

// Fragments kicked outward by a lift have a short ballistic arc. Only fine dust
// is light enough to follow the upward current straight away.
function earth(f,rock,a){
  const sx=rock.r*cos(rock.start),sy=G+rock.r*sin(rock.start)*.12;
  const time=clamp(a/24),stretch=1-(1-time)**2;
  for(let i=0;i<rock.chips.length;i++){
    const [dx,dy,h,u]=rock.chips[i];
    const x=sx+dx*stretch*13;
    if(i<6){
      const rad=(2+stretch*7)*(.8+u*.43),y=sy-stretch*(4+dy*2)-time*time*9;
      for(let q=-ceil(rad);q<=rad;q++)for(let p=-ceil(rad);p<=rad;p++){
        const d=(q*1.6/rad)**2+(p/rad)**2;
        if(d+.84*time+grain(p+50*u,q-dy*6+time*8)*.67>1.2)continue;
        px(f,x+p,y+q, q<-1?sea[5]:ore[3],.48*(1-time));
      }
    }else{
      const life=dy/.19;
      if(a>life)continue;
      const y=sy+h-a*dy+.19*a*a;
      px(f,x,y,ore[1]);px(f,x+1,y,ore[3]);px(f,x,y-1,sea[5]);
    }
  }
}
function lift(f,S,n,lens){
  const mesh=new Relief(W,H,X,G,0);
  let flare=0;
  for(const rock of S.rocks){
    const a=age(n,rock.born);
    if(a>54.6)continue;
    if(a<24)earth(f,rock,a);
    const k=clamp((a-12.6)/42),s=k**1.8,free=smooth(0,4,a);
    const tremor=sin(a*1.7+rock.start)*free*(1-smooth(11,21,a));
    const theta=rock.start+rock.dir*1.3*TAU*s;
    const r=rock.r*(1-.87*s)*(1-.5*s),z=r*sin(theta);
    const x=r*cos(theta)+.95*tremor;
    const h=mix(rock.size*(free-.4)+smooth(3,13,a)*4+tremor,G-lens-1,s);
    const y=G-h+z*.12;
    const scale=1.1*(1-.54*k**2.5)*(1-smooth(.952,1,k)*.76);
    const angle=rock.angle+rock.spin*(a*.008+k*k*1.9)+tremor*.058;
    // Carve each chipped solid at its actual depth, with no billboard rotations.
    mesh.chunk(rock.shape,[x,G-y,z],turn(...rock.axis,angle),{top:1,side:2,under:3,size:scale});
    if(k>.14){
      for(let i=1;i<=13;i++){
        const u=k-i*.007,prior=u**1.8,angle=rock.start+rock.dir*1.3*TAU*prior;
        const radius=rock.r*(1-.87*prior)*(1-.5*prior);
        const dx=radius*cos(angle),dy=G-mix(rock.size*.6+4,G-lens-1,prior)+radius*sin(angle)*.12;
        const tail=(1-i/14)*smooth(.14,.42,k);
        px(f,dx,dy,sea[5],tail*.68);
        px(f,dx+1,dy,sea[4],tail*.45);
      }
    }
    if(a<29){
      const v=1-smooth(7,28,a);
      for(let dx=-10;dx<=10;dx++)for(let dy=-2;dy<=2;dy++){
        const d=(dx/10)**2+(dy/2)**2;
        if(d<1)px(f,x+dx,G+z*.12+dy,sea[0],.58*(1-d)*v);
      }
    }
    if(a>48)flare=Math.max(flare,smooth(48,52,a)*(1-smooth(52,54.6,a)));
  }
  // Narrow rim toward the lens, hard facets on dry stone. The far side of
  // the current tints the stone, but the unlit underside stays dark.
  for(let y=lens-7;y<=G+2;y++)for(let x=X-72;x<=X+72;x++){
    const i=y*W+x;if(!mesh.made[i])continue;
    const z=mesh.z[i],a=mesh.nx[i],b=mesh.ny[i],c=mesh.nz[i];
    const l=-.85*b-.29*a+.19*c+mesh.tone[i]*.61;
    const edge=mesh.z[i-W]<z-5||mesh.z[i-W+Math.sign(X-x)]<z-5;
    const ix=clamp(floor(2.32+l*3.15),0,5);
    const tint=clamp(.16-z*.011,0,.43);
    f.color[i]=edge?sea[l>.39?7:5]:mesh.z[i+W]<z-6?ore[0]:ore[ix];
    if(tint>0)over(f.color,i,sea[4],tint);
    if(y<lens+15)over(f.color,i,sea[6],clamp(1-(y-lens)/15));
    f.light[i]=0;
  }
  return flare;
}
function spiral(f,S,n,lens,front){
  for(const d of S.motes){
    const u=age(n,d.at)/d.life;
    if(u>=1)continue;
    const s=u*u,a=d.a+TAU*d.turns*s,r=d.radius*(62-55*s);
    const z=sin(a);
    if(front!==(z>0))continue;
    const k=smooth(0,.12,u)*(1-smooth(.81,1,u))*(front?.96:.54);
    const x=r*cos(a),y=mix(G-2,lens+2,s)+z*r*.14;
    if(d.dust){
      const w=3*(1-s)+.4;
      for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)
        if(i*i+j*j<w*w)px(f,x+i,y+j,sea[j<-1?6:4],k*.36);
      continue;
    }
    const len=ceil(1+14*s),sign=d.offset>4;
    for(let j=0;j<len;j++){
      const q=j/len,ax=a-.23*q*d.turns*s;
      px(f,(r+2*q*s)*cos(ax),y+j,sea[j===0&&sign?7:q<.28?5:4],k*(1-q));
    }
    if(front&&sign){
      glow(f,X+x,y,9,mint,k*.67);
      if(k>.75&&d.offset>6)for(const offset of [-1,1]){px(f,x+offset,y,sea[6],k);px(f,x,y+offset,sea[7],k);}
    }
  }
}
export function render(n,seed=9){
  n=((floor(n)%T)+T)%T;
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  const t=TAU*n/T,S=plan(seed),lens=60+round(3*sin(2*t));
  const rings=[];
  for(let j=0;j<5;j++){
    const u=age(n,j*18)/33;
    if(u<1)rings.push([mix(G,lens+4,u*u),66-53*u*u,smooth(0,.09,u)*(1-smooth(.87,1,u))]);
  }
  pool(f,t);
  for(const row of rings)wave(f,...row,t,false);
  spiral(f,S,n,lens,false);
  beam(f,lens,t,S.phase);
  const hot=lift(f,S,n,lens);
  spiral(f,S,n,lens,true);
  for(const row of rings)wave(f,...row,t,true);
  wave(f,G,66,1,t,true,true);
  pod(f,t,lens,hot+.16*sin(6*t));
  if(hot>0){
    for(let j=-13;j<=13;j++)px(f,j,lens+4,sea[7],hot*(1-abs(j)/14));
    for(let j=0;j<10;j++)px(f,0,lens+3+j,sea[7],hot*(1-j/10));
  }
  return f;
}
